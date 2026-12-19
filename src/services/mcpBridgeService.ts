import { RealtimeChannel } from '@supabase/supabase-js';
import {
  createNewDocument,
  createRevisionSnapshot,
  db,
  deleteDocument,
  DocumentMetadata,
  saveDocument,
} from '../db';
import { supabase } from '../lib/supabase';
import { useMcpStore } from '../stores/useMcpStore';
import type {
  McpContextMode,
  McpProposalPayload,
  McpRequest,
  McpSearchResultItem,
  McpSectionEdit,
} from '../types/mcp';

const DEVICE_ID_STORAGE_KEY = 'writermd_mcp_device_id';
const LEADER_LOCK_NAME = 'writermd_mcp_bridge_leader';
const LEADER_CHANNEL_NAME = 'writermd_mcp_bridge_election';

/** Returns a stable per-browser device identifier for Primary Bridge routing. */
export function getOrCreateBridgeDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated = `dev_${crypto.randomUUID().slice(0, 12)}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Pure eligibility rule for WriterMD MCP.
 * Strictly excludes zero-cloud local-only, AI-excluded, and trashed documents.
 */
export function isDocumentMcpEligible(doc: Pick<DocumentMetadata, 'isLocalOnly' | 'isAiExcluded' | 'isDeleted'>): boolean {
  return !doc.isLocalOnly && !doc.isAiExcluded && !doc.isDeleted;
}

/** Computes SHA-256 hex digest of document content (used as version conflict token). */
export async function computeContentHash(content: string): Promise<string> {
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Extracts requested markdown heading sections from full content.
 * Matches H1-H6 heading text case-insensitively and returns each section up to the next sibling/higher heading.
 */
export function extractSectionsFromMarkdown(
  content: string,
  requestedHeadings: string[],
): Array<{ heading: string; content: string; found: boolean }> {
  if (!requestedHeadings.length) return [];
  const lines = content.split(/\r?\n/);
  const headings: Array<{ level: number; text: string; startLine: number }> = [];

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (m) {
      headings.push({ level: m[1].length, text: m[2].trim(), startLine: i });
    }
  }

  return requestedHeadings.map((reqHeading) => {
    const target = reqHeading.trim().toLowerCase();
    const idx = headings.findIndex((h) => h.text.toLowerCase() === target);
    if (idx === -1) {
      return { heading: reqHeading, content: '', found: false };
    }
    const start = headings[idx].startLine;
    const level = headings[idx].level;
    let end = lines.length;
    for (let j = idx + 1; j < headings.length; j++) {
      if (headings[j].level <= level) {
        end = headings[j].startLine;
        break;
      }
    }
    return {
      heading: headings[idx].text,
      content: lines.slice(start, end).join('\n'),
      found: true,
    };
  });
}

async function getAllowedDocIdsForConnection(connectionId: string, scopeMode: 'selected' | 'all_eligible'): Promise<Set<string> | null> {
  if (scopeMode === 'all_eligible') return null;
  if (!supabase) return new Set();
  const { data } = await supabase
    .from('mcp_connection_documents')
    .select('doc_id')
    .eq('connection_id', connectionId);
  return new Set((data || []).map((r: { doc_id: string }) => r.doc_id));
}

/** Executes an explicitly approved local search against IndexedDB. */
export async function executeApprovedLocalSearch(request: McpRequest): Promise<McpSearchResultItem[]> {
  const conn = useMcpStore.getState().connections.find((c) => c.id === request.connection_id);
  const scopeMode = conn?.scope_mode ?? 'selected';
  const allowedSet = await getAllowedDocIdsForConnection(request.connection_id, scopeMode);
  const query = (request.request_meta?.query || '').trim().toLowerCase();
  if (!query) return [];

  const allDocs = await db.documents.toArray();
  const eligible = allDocs
    .filter((d) => isDocumentMcpEligible(d) && (allowedSet === null || allowedSet.has(d.id)))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const results: McpSearchResultItem[] = [];
  for (const doc of eligible) {
    const titleMatch = doc.title.toLowerCase().includes(query);
    const snippetMatch = doc.snippet.toLowerCase().includes(query);
    let matchedSnippet = doc.snippet;

    if (!titleMatch && !snippetMatch) {
      const cached = await db.document_cache.get(doc.id);
      const body = cached?.content || '';
      const pos = body.toLowerCase().indexOf(query);
      if (pos === -1) continue;
      const start = Math.max(0, pos - 40);
      const end = Math.min(body.length, pos + query.length + 80);
      matchedSnippet = body.slice(start, end).replace(/\s+/g, ' ').trim();
    }

    results.push({
      doc_id: doc.id,
      title: doc.title,
      snippet: matchedSnippet,
      updated_at: doc.updatedAt,
      tags: doc.tags,
    });
    if (results.length >= 200) break;
  }

  return results;
}

/** Lists eligible documents (metadata index) respecting scope & optional tag filter. */
export async function executeApprovedLocalList(request: McpRequest): Promise<{
  total: number;
  offset: number;
  limit: number;
  items: McpSearchResultItem[];
}> {
  const conn = useMcpStore.getState().connections.find((c) => c.id === request.connection_id);
  const scopeMode = conn?.scope_mode ?? 'selected';
  const allowedSet = await getAllowedDocIdsForConnection(request.connection_id, scopeMode);
  const limit = Math.min(Math.max(Number(request.request_meta?.limit) || 200, 1), 500);
  const offset = Math.max(Number(request.request_meta?.offset) || 0, 0);
  const tagFilter = (request.request_meta?.tag || '').trim().toLowerCase();

  const allDocs = await db.documents.toArray();
  const eligible = allDocs
    .filter((d) => isDocumentMcpEligible(d) && (allowedSet === null || allowedSet.has(d.id)))
    .filter((d) => !tagFilter || (d.tags || []).some((t) => t.toLowerCase() === tagFilter))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const items = eligible.slice(offset, offset + limit).map((doc) => ({
    doc_id: doc.id,
    title: doc.title,
    snippet: doc.snippet,
    updated_at: doc.updatedAt,
    tags: doc.tags,
  }));

  return { total: eligible.length, offset, limit, items };
}

function tokenizeKeywords(text: string): Set<string> {
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'have', 'has', 'not', 'but', 'your', 'you']);
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !stop.has(w)),
  );
}

/** Finds related eligible documents ranked by tag, title, and snippet keyword overlap. */
export async function executeApprovedLocalRelated(request: McpRequest): Promise<
  Array<McpSearchResultItem & { score: number; matched_terms: string[] }>
> {
  const conn = useMcpStore.getState().connections.find((c) => c.id === request.connection_id);
  const scopeMode = conn?.scope_mode ?? 'selected';
  const allowedSet = await getAllowedDocIdsForConnection(request.connection_id, scopeMode);
  const limit = Math.min(Math.max(Number(request.request_meta?.limit) || 15, 1), 50);

  const allDocs = await db.documents.toArray();
  const eligible = allDocs.filter((d) => isDocumentMcpEligible(d) && (allowedSet === null || allowedSet.has(d.id)));

  let targetKeywords = tokenizeKeywords(request.request_meta?.query || '');
  let targetTags = new Set<string>();
  const targetDocId = request.doc_id;

  if (targetDocId) {
    const targetDoc = eligible.find((d) => d.id === targetDocId);
    if (targetDoc) {
      const cached = await db.document_cache.get(targetDoc.id);
      targetKeywords = tokenizeKeywords(`${targetDoc.title} ${targetDoc.snippet} ${(cached?.content || '').slice(0, 1200)}`);
      targetTags = new Set((targetDoc.tags || []).map((t) => t.toLowerCase()));
    }
  }

  if (targetKeywords.size === 0 && targetTags.size === 0) return [];

  const scored: Array<McpSearchResultItem & { score: number; matched_terms: string[] }> = [];
  for (const doc of eligible) {
    if (targetDocId && doc.id === targetDocId) continue;
    let score = 0;
    const matched = new Set<string>();

    for (const t of doc.tags || []) {
      const lt = t.toLowerCase();
      if (targetTags.has(lt)) {
        score += 4;
        matched.add(`#${t}`);
      }
    }

    const titleWords = tokenizeKeywords(doc.title);
    for (const w of titleWords) {
      if (targetKeywords.has(w)) {
        score += 3;
        matched.add(w);
      }
    }

    const snippetWords = tokenizeKeywords(doc.snippet);
    for (const w of snippetWords) {
      if (targetKeywords.has(w)) {
        score += 1;
        matched.add(w);
      }
    }

    if (score > 0) {
      scored.push({
        doc_id: doc.id,
        title: doc.title,
        snippet: doc.snippet,
        updated_at: doc.updatedAt,
        tags: doc.tags,
        score,
        matched_terms: Array.from(matched).slice(0, 8),
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score || b.updated_at - a.updated_at).slice(0, limit);
}

export interface McpOutlineHeading {
  id: string;
  level: number;
  text: string;
  line: number;
}

export interface McpOutlineLiveBlock {
  id: string;
  type: 'chart' | 'calculator' | 'datatable' | 'layout' | 'mermaid';
  start_line: number;
  end_line: number;
  heading: string;
  title?: string;
  raw: string;
}

export interface McpDocumentOutline {
  word_count: number;
  line_count: number;
  headings: McpOutlineHeading[];
  live_blocks: Array<Omit<McpOutlineLiveBlock, 'raw'>>;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

function parseLiveBlocksWithLines(content: string): {
  headings: McpOutlineHeading[];
  blocks: McpOutlineLiveBlock[];
  lines: string[];
} {
  const lines = content.split(/\r?\n/);
  const headings: McpOutlineHeading[] = [];
  const blocks: McpOutlineLiveBlock[] = [];
  const headingCounts = new Map<string, number>();

  let currentHeading = '(Top of document)';
  let blockIdx = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect fenced live blocks: ```chart, ```calculator, ```datatable, ```mermaid
    const fenceOpen = line.match(/^```(chart|calculator|datatable|mermaid)\s*$/i);
    if (fenceOpen) {
      const blockType = fenceOpen[1].toLowerCase() as McpOutlineLiveBlock['type'];
      const start = i;
      let end = lines.length - 1;
      for (let j = i + 1; j < lines.length; j++) {
        if (/^```\s*$/.test(lines[j])) {
          end = j;
          break;
        }
      }
      const raw = lines.slice(start, end + 1).join('\n');
      const titleMatch = raw.match(/^\s*title\s*:\s*(.+)$/im);
      blockIdx++;
      blocks.push({
        id: `blk_${blockIdx}`,
        type: blockType,
        start_line: start + 1,
        end_line: end + 1,
        heading: currentHeading,
        title: titleMatch ? titleMatch[1].trim().replace(/^["']|["']$/g, '') : undefined,
        raw,
      });
      i = end;
      continue;
    }

    // Detect top-level layout directive blocks (:::columns, :::tabs, :::details, :::metric, :::progress)
    const dirOpen = line.match(/^:{3,4}(columns|tabs|details|metric|progress)\b/i);
    if (dirOpen) {
      const start = i;
      let depth = 1;
      let end = lines.length - 1;
      for (let j = i + 1; j < lines.length; j++) {
        if (/^:{3,4}[a-zA-Z][\w-]*/.test(lines[j].trim())) depth++;
        else if (/^:{3,4}\s*$/.test(lines[j].trim())) {
          depth--;
          if (depth === 0) {
            end = j;
            break;
          }
        }
      }
      const raw = lines.slice(start, end + 1).join('\n');
      const titleMatch = raw.match(/(?:title|label)="([^"]+)"/i);
      blockIdx++;
      blocks.push({
        id: `blk_${blockIdx}`,
        type: 'layout',
        start_line: start + 1,
        end_line: end + 1,
        heading: currentHeading,
        title: titleMatch ? titleMatch[1].trim() : undefined,
        raw,
      });
      i = end;
      continue;
    }

    // Skip generic code fences when scanning headings
    if (/^```/.test(line)) {
      let end = lines.length - 1;
      for (let j = i + 1; j < lines.length; j++) {
        if (/^```\s*$/.test(lines[j])) {
          end = j;
          break;
        }
      }
      i = end;
      continue;
    }

    const hMatch = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (hMatch) {
      const text = hMatch[2].trim();
      const baseSlug = slugifyHeading(text);
      const count = (headingCounts.get(baseSlug) || 0) + 1;
      headingCounts.set(baseSlug, count);
      const id = count === 1 ? baseSlug : `${baseSlug}-${count}`;
      headings.push({ id, level: hMatch[1].length, text, line: i + 1 });
      currentHeading = text;
    }
  }

  return { headings, blocks, lines };
}

/** Extracts outline (headings, IDs, line numbers, word count, live block metadata) without full body text. */
export function extractDocumentOutline(content: string): McpDocumentOutline {
  const { headings, blocks, lines } = parseLiveBlocksWithLines(content);
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  return {
    word_count: words,
    line_count: lines.length,
    headings,
    live_blocks: blocks.map(({ raw: _raw, ...meta }) => meta),
  };
}

/** Finds a live block (including its raw markdown) by unique block ID (e.g. "blk_1"). */
export function extractLiveBlockById(content: string, blockId: string): McpOutlineLiveBlock | null {
  const { blocks } = parseLiveBlocksWithLines(content);
  return blocks.find((b) => b.id === blockId) ?? null;
}

/** Searches inside a single markdown document returning line number, enclosing heading, and context lines. */
export function searchInsideMarkdown(
  content: string,
  query: string,
  contextLines = 2,
  maxMatches = 50,
): {
  total_matches: number;
  matches: Array<{ line: number; heading: string; excerpt: string }>;
} {
  const needle = query.trim().toLowerCase();
  if (!needle) return { total_matches: 0, matches: [] };
  const pad = Math.min(Math.max(Math.floor(contextLines), 0), 6);
  const lines = content.split(/\r?\n/);

  let currentHeading = '(Top of document)';
  const matches: Array<{ line: number; heading: string; excerpt: string }> = [];
  let totalMatches = 0;

  for (let i = 0; i < lines.length; i++) {
    const hMatch = lines[i].match(/^(#{1,6})\s+(.+?)\s*$/);
    if (hMatch) currentHeading = hMatch[2].trim();

    if (lines[i].toLowerCase().includes(needle)) {
      totalMatches++;
      if (matches.length < maxMatches) {
        const start = Math.max(0, i - pad);
        const end = Math.min(lines.length, i + pad + 1);
        matches.push({
          line: i + 1,
          heading: currentHeading,
          excerpt: lines.slice(start, end).join('\n'),
        });
      }
    }
  }

  return { total_matches: totalMatches, matches };
}

/** Builds a Smart Context Mode payload for a single document. */
export function buildSmartContextPayload(
  doc: Pick<DocumentMetadata, 'id' | 'title' | 'snippet' | 'tags' | 'updatedAt'>,
  fullContent: string,
  versionHash: string,
  mode: McpContextMode,
  requestedSections: string[] = [],
) {
  const base = {
    doc_id: doc.id,
    title: doc.title,
    tags: doc.tags || [],
    updated_at: doc.updatedAt,
    version_hash: versionHash,
    mode,
  };

  if (mode === 'metadata') {
    const word_count = fullContent.trim() ? fullContent.trim().split(/\s+/).length : 0;
    return { ...base, word_count, snippet: doc.snippet };
  }
  if (mode === 'outline') {
    return { ...base, ...extractDocumentOutline(fullContent) };
  }
  if (mode === 'snippet') {
    return {
      ...base,
      snippet: doc.snippet || fullContent.slice(0, 400).replace(/\s+/g, ' ').trim(),
    };
  }
  if (mode === 'section' || (mode === 'full' && requestedSections.length > 0)) {
    return {
      ...base,
      sections: extractSectionsFromMarkdown(fullContent, requestedSections),
    };
  }
  return { ...base, content: fullContent };
}

/** Executes an explicitly approved local document read from IndexedDB (supports Smart Context Mode). */
export async function executeApprovedLocalRead(request: McpRequest) {
  if (!request.doc_id) throw new Error('Missing doc_id on read request.');
  const doc = await db.documents.get(request.doc_id);
  if (!doc || !isDocumentMcpEligible(doc)) {
    throw new Error('Document is unavailable or excluded from MCP (local-only, AI-excluded, or in Trash).');
  }

  const conn = useMcpStore.getState().connections.find((c) => c.id === request.connection_id);
  if (conn?.scope_mode === 'selected') {
    const allowedSet = await getAllowedDocIdsForConnection(request.connection_id, 'selected');
    if (allowedSet && !allowedSet.has(doc.id)) {
      throw new Error('Document access removed or outside selected scope.');
    }
  }

  const cached = await db.document_cache.get(doc.id);
  const fullContent = cached?.content ?? '';
  const versionHash = await computeContentHash(fullContent);
  const subAction = request.request_meta?.sub_action;

  if (subAction === 'outline') {
    return {
      doc_id: doc.id,
      title: doc.title,
      version_hash: versionHash,
      ...extractDocumentOutline(fullContent),
    };
  }

  if (subAction === 'search_in_doc') {
    const q = request.request_meta?.query || '';
    const ctxLines = request.request_meta?.context_lines ?? 2;
    return {
      doc_id: doc.id,
      title: doc.title,
      version_hash: versionHash,
      query: q,
      ...searchInsideMarkdown(fullContent, q, ctxLines),
    };
  }

  const requestedSections = request.request_meta?.sections ?? [];
  const mode: McpContextMode =
    request.request_meta?.context_mode ??
    (requestedSections.length > 0 ? 'section' : 'full');

  return buildSmartContextPayload(doc, fullContent, versionHash, mode, requestedSections);
}

/** Executes a single batched approval read across multiple documents (supports Smart Context Mode per doc). */
export async function executeApprovedLocalBatchRead(request: McpRequest) {
  const batchDocs = request.request_meta?.batch_docs ?? [];
  if (batchDocs.length === 0) return [];

  const conn = useMcpStore.getState().connections.find((c) => c.id === request.connection_id);
  const allowedSet =
    conn?.scope_mode === 'selected'
      ? await getAllowedDocIdsForConnection(request.connection_id, 'selected')
      : null;

  const results: Array<Record<string, unknown>> = [];
  for (const item of batchDocs.slice(0, 15)) {
    const doc = await db.documents.get(item.doc_id);
    if (!doc || !isDocumentMcpEligible(doc)) {
      results.push({ doc_id: item.doc_id, error: 'Document unavailable or excluded from MCP.' });
      continue;
    }
    if (allowedSet && !allowedSet.has(doc.id)) {
      results.push({ doc_id: item.doc_id, error: 'Outside selected scope.' });
      continue;
    }
    const cached = await db.document_cache.get(doc.id);
    const fullContent = cached?.content ?? '';
    const versionHash = await computeContentHash(fullContent);
    const sections = item.sections ?? [];
    const mode: McpContextMode = item.mode ?? (sections.length > 0 ? 'section' : 'full');
    results.push(buildSmartContextPayload(doc, fullContent, versionHash, mode, sections));
  }
  return results;
}

/** Detects whether markdown begins with a valid YAML frontmatter block (`--- ... ---`). */
export function hasYamlFrontmatter(content: string): boolean {
  return /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.test(content);
}

/**
 * Safely inserts content at the beginning (AFTER YAML frontmatter if present)
 * or at the end of a markdown document.
 */
export function insertWithFrontmatterSafety(
  content: string,
  addition: string,
  position: 'beginning' | 'end',
): { content: string; preservedFrontmatter: boolean } {
  const cleanAdd = addition.trim();
  if (!cleanAdd) return { content, preservedFrontmatter: false };

  if (position === 'end') {
    if (!content.trim()) return { content: cleanAdd, preservedFrontmatter: false };
    const sep = content.endsWith('\n\n') ? '' : content.endsWith('\n') ? '\n' : '\n\n';
    return { content: `${content}${sep}${cleanAdd}`, preservedFrontmatter: false };
  }

  // Beginning: preserve YAML frontmatter at top
  const fmMatch = content.match(/^(---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$))/);
  if (fmMatch) {
    const frontmatter = fmMatch[1];
    const rest = content.slice(frontmatter.length).replace(/^\r?\n+/, '');
    const prefix = frontmatter.endsWith('\n') ? frontmatter : `${frontmatter}\n`;
    const body = rest ? `\n${cleanAdd}\n\n${rest}` : `\n${cleanAdd}\n`;
    return { content: `${prefix}${body}`, preservedFrontmatter: true };
  }

  if (!content.trim()) return { content: cleanAdd, preservedFrontmatter: false };
  return { content: `${cleanAdd}\n\n${content}`, preservedFrontmatter: false };
}

export type ApplyEditsResult =
  | { ok: true; content: string; appliedCount: number }
  | { ok: false; reason: 'version_conflict' | 'substring_mismatch' | 'no_selection'; detail: string };

/**
 * Verifies SHA-256 base version hash and exact original substring match before
 * applying selected heading-scoped edits.
 */
export async function applySectionEditsWithVerification(
  currentContent: string,
  baseVersionHash: string,
  edits: McpSectionEdit[],
  selectedIds?: Set<string>,
): Promise<ApplyEditsResult> {
  const currentHash = await computeContentHash(currentContent);
  if (currentHash !== baseVersionHash) {
    return {
      ok: false,
      reason: 'version_conflict',
      detail: 'This document changed after the AI prepared its edits. Review the latest version and generate a new proposal.',
    };
  }

  const chosen = selectedIds ? edits.filter((e) => selectedIds.has(e.id)) : edits;
  if (chosen.length === 0) {
    return { ok: false, reason: 'no_selection', detail: 'No sections selected to apply.' };
  }

  let updated = currentContent;
  for (const edit of chosen) {
    if (!edit.original) {
      return {
        ok: false,
        reason: 'substring_mismatch',
        detail: `Section "${edit.heading}" is missing original text to verify.`,
      };
    }
    const idx = updated.indexOf(edit.original);
    if (idx === -1) {
      return {
        ok: false,
        reason: 'substring_mismatch',
        detail: `Could not find the exact original text in section "${edit.heading}". The document may have changed.`,
      };
    }
    updated = updated.slice(0, idx) + edit.replacement + updated.slice(idx + edit.original.length);
  }

  return { ok: true, content: updated, appliedCount: chosen.length };
}

/** Creates a new local document after explicit user approval. */
export async function executeApprovedLocalCreate(
  title: string,
  content: string,
  connectionId: string,
  allowFutureAccess: boolean,
): Promise<{ doc_id: string; title: string; future_access_granted: boolean }> {
  const cleanTitle = title.trim() || 'Untitled Document';
  const docId = await createNewDocument(cleanTitle, content);

  if (allowFutureAccess && supabase) {
    await supabase
      .from('mcp_connection_documents')
      .upsert({ connection_id: connectionId, doc_id: docId }, { onConflict: 'connection_id,doc_id' });
  }

  return { doc_id: docId, title: cleanTitle, future_access_granted: allowFutureAccess };
}

/** Applies an approved prepend/append edit with pre-edit revision snapshot & frontmatter safety. */
export async function executeApprovedLocalAdd(
  request: McpRequest,
  addition: string,
  position: 'beginning' | 'end',
  clientLabel: string,
): Promise<{ doc_id: string; new_version_hash: string; preserved_frontmatter: boolean }> {
  if (!request.doc_id) throw new Error('Missing doc_id.');
  const doc = await db.documents.get(request.doc_id);
  if (!doc || !isDocumentMcpEligible(doc)) {
    throw new Error('Document is unavailable or excluded from MCP.');
  }

  const cached = await db.document_cache.get(doc.id);
  const oldContent = cached?.content ?? '';

  await createRevisionSnapshot(doc.id, doc.title, oldContent, `MCP edit: ${clientLabel}`);
  const { content: nextContent, preservedFrontmatter } = insertWithFrontmatterSafety(oldContent, addition, position);
  await saveDocument(doc.id, doc.title, nextContent, doc.tags, doc.isLocalOnly);
  const newHash = await computeContentHash(nextContent);

  return { doc_id: doc.id, new_version_hash: newHash, preserved_frontmatter: preservedFrontmatter };
}

/** Applies approved section edits with version-hash verification and pre-edit revision snapshot. */
export async function executeApprovedLocalEdit(
  request: McpRequest,
  baseVersionHash: string,
  edits: McpSectionEdit[],
  selectedIds: Set<string>,
  clientLabel: string,
): Promise<
  | { ok: true; doc_id: string; applied_count: number; new_version_hash: string }
  | { ok: false; reason: 'version_conflict' | 'substring_mismatch' | 'no_selection'; detail: string }
> {
  if (!request.doc_id) throw new Error('Missing doc_id.');
  const doc = await db.documents.get(request.doc_id);
  if (!doc || !isDocumentMcpEligible(doc)) {
    throw new Error('Document is unavailable or excluded from MCP.');
  }

  const cached = await db.document_cache.get(doc.id);
  const oldContent = cached?.content ?? '';
  const result = await applySectionEditsWithVerification(oldContent, baseVersionHash, edits, selectedIds);
  if (!result.ok) {
    return result;
  }

  await createRevisionSnapshot(doc.id, doc.title, oldContent, `MCP edit: ${clientLabel}`);
  await saveDocument(doc.id, doc.title, result.content, doc.tags, doc.isLocalOnly);
  const newHash = await computeContentHash(result.content);
  return { ok: true, doc_id: doc.id, applied_count: result.appliedCount, new_version_hash: newHash };
}

/** Replaces a specific live block by ID with version-hash verification and pre-edit revision snapshot. */
export async function executeApprovedLocalEditLiveBlock(
  request: McpRequest,
  baseVersionHash: string,
  blockId: string,
  replacementBlock: string,
  clientLabel: string,
): Promise<
  | { ok: true; doc_id: string; block_id: string; new_version_hash: string }
  | { ok: false; reason: 'version_conflict' | 'block_not_found'; detail: string }
> {
  if (!request.doc_id) throw new Error('Missing doc_id.');
  const doc = await db.documents.get(request.doc_id);
  if (!doc || !isDocumentMcpEligible(doc)) {
    throw new Error('Document is unavailable or excluded from MCP.');
  }

  const cached = await db.document_cache.get(doc.id);
  const oldContent = cached?.content ?? '';
  const currentHash = await computeContentHash(oldContent);
  if (currentHash !== baseVersionHash) {
    return {
      ok: false,
      reason: 'version_conflict',
      detail: 'This document changed after the AI read its outline. Fetch the latest outline and retry.',
    };
  }

  const target = extractLiveBlockById(oldContent, blockId);
  if (!target) {
    return {
      ok: false,
      reason: 'block_not_found',
      detail: `Could not find live block "${blockId}" in this document.`,
    };
  }

  const lines = oldContent.split(/\r?\n/);
  const updated = [
    ...lines.slice(0, target.start_line - 1),
    replacementBlock,
    ...lines.slice(target.end_line),
  ].join('\n');

  await createRevisionSnapshot(doc.id, doc.title, oldContent, `MCP block edit (${blockId}): ${clientLabel}`);
  await saveDocument(doc.id, doc.title, updated, doc.tags, doc.isLocalOnly);
  const newHash = await computeContentHash(updated);
  return { ok: true, doc_id: doc.id, block_id: blockId, new_version_hash: newHash };
}

/** Soft-deletes a single document to Trash (never permanently deletes). */
export async function executeApprovedLocalTrash(request: McpRequest): Promise<{ doc_id: string; trashed: true }> {
  if (!request.doc_id) throw new Error('Missing doc_id.');
  const doc = await db.documents.get(request.doc_id);
  if (!doc || !isDocumentMcpEligible(doc)) {
    throw new Error('Document is unavailable or excluded from MCP.');
  }
  await deleteDocument(doc.id, false);
  return { doc_id: doc.id, trashed: true };
}

let activeChannel: RealtimeChannel | null = null;
let leaderAbortController: AbortController | null = null;
let currentBridgeUserId: string | null = null;

function detachRealtimeChannel() {
  if (activeChannel && supabase) {
    try {
      supabase.removeChannel(activeChannel);
    } catch {
      // ignore
    }
  }
  activeChannel = null;
}

async function handleFetchApprovedResult(requestId: string, nonce: string) {
  if (!supabase || !activeChannel) return;

  const { data: reqRow } = await supabase
    .from('mcp_requests')
    .select('*')
    .eq('id', requestId)
    .maybeSingle();

  if (!reqRow || reqRow.status !== 'approved' || Date.parse(reqRow.expires_at) < Date.now()) {
    await activeChannel.send({
      type: 'broadcast',
      event: 'mcp:approved_result',
      payload: { request_id: requestId, nonce, error: 'Request is no longer approved or has expired.' },
    });
    return;
  }

  try {
    const req = reqRow as McpRequest;
    const subAction = req.request_meta?.sub_action;
    const data =
      req.action === 'search'
        ? subAction === 'list'
          ? await executeApprovedLocalList(req)
          : subAction === 'related'
            ? await executeApprovedLocalRelated(req)
            : await executeApprovedLocalSearch(req)
        : subAction === 'batch_read'
          ? await executeApprovedLocalBatchRead(req)
          : await executeApprovedLocalRead(req);

    await activeChannel.send({
      type: 'broadcast',
      event: 'mcp:approved_result',
      payload: { request_id: requestId, nonce, data },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to read local document.';
    await activeChannel.send({
      type: 'broadcast',
      event: 'mcp:approved_result',
      payload: { request_id: requestId, nonce, error: message },
    });
  }
}

function attachRealtimeChannel(userId: string) {
  if (!supabase) return;
  detachRealtimeChannel();

  const channel = supabase.channel(`mcp-bridge:${userId}`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on('broadcast', { event: 'mcp:request_created' }, ({ payload }) => {
      if (payload?.request_id && payload?.proposal) {
        useMcpStore
          .getState()
          .setEphemeralProposal(String(payload.request_id), payload.proposal as McpProposalPayload);
      }
      // Auto-approve read-only requests (search/list/related/read) when 15-min Read-Only Session is active
      const store = useMcpStore.getState();
      const action = String(payload?.action || '');
      const connId = String(payload?.connection_id || '');
      const reqId = String(payload?.request_id || '');
      if (reqId && (action === 'read' || action === 'search')) {
        if (connId && store.isTrustReadActive(connId)) {
          void store.approveRequest(userId, reqId);
          return;
        }
      }
      void store.refreshPendingRequests(userId).then(() => {
        const latest = useMcpStore.getState();
        for (const req of latest.pendingRequests) {
          if (
            (req.action === 'read' || req.action === 'search') &&
            latest.isTrustReadActive(req.connection_id)
          ) {
            void latest.approveRequest(userId, req.id);
          }
        }
      });
    })
    .on('broadcast', { event: 'mcp:fetch_approved_result' }, ({ payload }) => {
      if (payload?.request_id && payload?.nonce) {
        void handleFetchApprovedResult(String(payload.request_id), String(payload.nonce));
      }
    })
    .subscribe((status) => {
      const store = useMcpStore.getState();
      if (status === 'SUBSCRIBED') {
        const primary = store.settings?.primary_device_id;
        if (primary && primary !== store.deviceId) {
          store.setBridgeStatus('wrong_device');
        } else {
          store.setBridgeStatus('connected');
        }
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        store.setBridgeStatus('disconnected');
      }
    });

  activeChannel = channel;
}

/**
 * Starts the Live Bridge with Web Locks API leader-tab election.
 * Only one tab per browser becomes leader and attaches to the Realtime Broadcast relay.
 */
export function startLiveBridge(userId: string): void {
  if (!supabase || currentBridgeUserId === userId) return;
  stopLiveBridge();
  currentBridgeUserId = userId;

  const deviceId = getOrCreateBridgeDeviceId();
  useMcpStore.getState().setDeviceId(deviceId);
  leaderAbortController = new AbortController();
  const signal = leaderAbortController.signal;

  const becomeLeader = () => {
    if (signal.aborted) return;
    useMcpStore.getState().setIsLeaderTab(true);
    attachRealtimeChannel(userId);
  };

  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    useMcpStore.getState().setBridgeStatus('standby_tab');
    void navigator.locks.request(LEADER_LOCK_NAME, { signal }, async () => {
      becomeLeader();
      // Hold lock until tab closes or stopLiveBridge() aborts
      await new Promise<void>((resolve) => {
        signal.addEventListener('abort', () => resolve(), { once: true });
      });
    }).catch(() => {
      // Aborted during cleanup
    });
  } else {
    // Fallback for environments without Web Locks API
    try {
      const bc = new BroadcastChannel(LEADER_CHANNEL_NAME);
      bc.onmessage = (ev) => {
        if (ev.data === 'who_is_leader') bc.postMessage('i_am_leader');
      };
      signal.addEventListener('abort', () => bc.close(), { once: true });
    } catch {
      // Ignore BroadcastChannel unavailability
    }
    becomeLeader();
  }
}

export function stopLiveBridge(): void {
  if (leaderAbortController) {
    leaderAbortController.abort();
    leaderAbortController = null;
  }
  detachRealtimeChannel();
  currentBridgeUserId = null;
  useMcpStore.getState().setIsLeaderTab(false);
  useMcpStore.getState().setBridgeStatus('disconnected');
}
