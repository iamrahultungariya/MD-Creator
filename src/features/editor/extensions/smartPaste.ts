import { EditorState, TransactionSpec } from '@codemirror/state';
import { syntaxTree } from '@codemirror/language';
import { EditorView, keymap } from '@codemirror/view';
import {
  extractClipboardMarkdown,
  parseTsvTable,
} from '../../../utils/clipboardTableParser';
import { ParsedTable, serializeMarkdownTable } from '../../../utils/markdownTable';

export type PasteMode = 'smart' | 'plain' | 'raw' | 'code';

export interface ClipboardPayload {
  plainText: string;
  html?: string;
}

export interface SmartPasteHandlerOptions {
  onPasteImageRef: { current: ((file: File) => void) | undefined };
}

/**
 * Checks whether the given document position is inside a Markdown code block or inline code.
 */
export function isInsideCodeContext(state: EditorState, pos: number): boolean {
  const tree = syntaxTree(state);
  let node: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(pos, -1);
  while (node) {
    if (
      node.name === 'FencedCode' ||
      node.name === 'CodeBlock' ||
      node.name === 'InlineCode' ||
      node.name === 'CodeText'
    ) {
      return true;
    }
    node = node.parent;
  }
  return false;
}

/**
 * Returns true if the trimmed clipboard text is a single http(s) URL with no whitespace.
 */
export function isSingleUrl(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return /^https?:\/\/[^\s<>"{}|\\^`[\]]+$/i.test(trimmed);
}

/**
 * Parses a single CSV line handling double-quoted fields and escaped quotes.
 */
function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim().replace(/\|/g, '\\|'));
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim().replace(/\|/g, '\\|'));
  return cells;
}

/**
 * Attempts to parse CSV text into a Markdown table.
 * Conservative heuristics avoid false-positives on normal prose with commas.
 */
export function parseCsvTable(plainText: string): ParsedTable | null {
  if (!plainText || !plainText.includes(',')) return null;

  const lines = plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2 || lines.length > 200) return null;

  // Reject if it looks like code or Markdown
  if (/^\s*(?:#{1,6}\s|[-*+]\s|\d+\.\s|>|```|\|)/.test(lines[0])) return null;
  if (/[{};]|=>|\b(function|const|let|var|import|export|class|def|return)\b/.test(plainText)) {
    return null;
  }

  const matrix = lines.map(splitCsvLine);
  const colCount = matrix[0].length;
  if (colCount < 2 || colCount > 15) return null;

  // Require uniform column count across all rows for CSV
  const allMatch = matrix.every((row) => row.length === colCount);
  if (!allMatch) return null;

  // Reject prose sentences (long cells ending in periods across rows)
  const avgCellLen =
    matrix.reduce((sum, row) => sum + row.reduce((s, c) => s + c.length, 0), 0) /
    (matrix.length * colCount);
  if (avgCellLen > 45) return null;

  return {
    headers: matrix[0],
    alignments: matrix[0].map(() => 'none'),
    rows: matrix.slice(1),
  };
}

/**
 * Heuristic detector for multi-line source code snippets.
 */
export function detectCodeSnippet(text: string): { isCode: boolean; lang: string } {
  const trimmed = text.trim();
  if (!trimmed) return { isCode: false, lang: '' };

  const lines = trimmed.split(/\r?\n/);
  if (lines.length < 2) return { isCode: false, lang: '' };

  // Do not wrap if already fenced or looks like Markdown document structure
  if (/^```|^~~~/.test(trimmed)) return { isCode: false, lang: '' };
  if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>\s|\|.*\|)/m.test(trimmed)) {
    return { isCode: false, lang: '' };
  }

  let score = 0;
  let lang = '';

  if (/^\s*\{[\s\S]*\}\s*$/.test(trimmed) && /"[^"]+"\s*:/.test(trimmed)) {
    return { isCode: true, lang: 'json' };
  }
  if (/^\s*import\s+.*\s+from\s+['"]/.test(trimmed) || /\binterface\s+\w+\s*\{/.test(trimmed) || /:\s*(?:string|number|boolean|void|unknown)\b/.test(trimmed)) {
    score += 3;
    lang = 'ts';
  }
  if (/\b(?:const|let|var|function|async|await|export)\b/.test(trimmed) || /=>\s*\{/.test(trimmed)) {
    score += 2;
    if (!lang) lang = 'js';
  }
  if (/^\s*(?:def|class)\s+\w+.*:\s*$/m.test(trimmed) || /^\s*from\s+\w+\s+import\s+/m.test(trimmed)) {
    score += 3;
    lang = 'python';
  }
  if (/\bSELECT\b[\s\S]*\bFROM\b/i.test(trimmed) || /\bCREATE\s+TABLE\b/i.test(trimmed)) {
    score += 3;
    lang = 'sql';
  }
  if (/^#!\/bin\/(?:ba)?sh/m.test(trimmed) || /^\s*(?:npm|npx|yarn|pnpm|git|docker|curl)\s+/m.test(trimmed)) {
    score += 2;
    lang = 'bash';
  }
  if (/^<\/?[a-z][\w-]*(?:\s+[^>]*)?>/im.test(trimmed) && /<\/[a-z][\w-]*>/i.test(trimmed)) {
    score += 2;
    if (!lang) lang = 'html';
  }

  const indentedOrBraceLines = lines.filter(
    (l) => /[{};]$/.test(l.trim()) || /^\s{2,}\S/.test(l)
  ).length;
  if (indentedOrBraceLines >= Math.ceil(lines.length * 0.5)) {
    score += 2;
  }

  return { isCode: score >= 3, lang };
}

/**
 * Converts simple semantic HTML (headings, lists, links, bold/italic, inline code, pre/code,
 * blockquotes, hr) into CommonMark/GFM Markdown.
 * Works both in browser (via DOMParser when available) and in Node tests (via lightweight fallback).
 */
export function convertHtmlToMarkdown(html: string): string | null {
  if (!html || !html.trim()) return null;

  // Only engage HTML conversion if there are semantic HTML tags (not just IDE syntax-colored spans/divs)
  const hasSemanticTags = /<(?:h[1-6]|p|ul|ol|li|a\s+[^>]*href|strong|b|em|i|blockquote|pre|code|table|hr|del|s)\b/i.test(
    html
  );
  if (!hasSemanticTags) return null;

  // Strip head, style, script, comments
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<(?:style|script|meta|link)[\s\S]*?<\/(?:style|script)>/gi, '')
    .replace(/<(?:meta|link)[^>]*>/gi, '');

  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(cleaned, 'text/html');
      const result = domNodeToMarkdown(doc.body, 0)
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return result || null;
    } catch {
      // Fallback below
    }
  }

  return fallbackHtmlToMarkdown(cleaned);
}

function domNodeToMarkdown(node: Node, listDepth: number): string {
  if (node.nodeType === 3) {
    return (node.textContent || '').replace(/\u00a0/g, ' ');
  }
  if (node.nodeType !== 1) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const childrenText = () =>
    Array.from(el.childNodes)
      .map((c) => domNodeToMarkdown(c, listDepth))
      .join('');

  if (/^h[1-6]$/.test(tag)) {
    const level = parseInt(tag[1], 10);
    return `\n\n${'#'.repeat(level)} ${childrenText().trim()}\n\n`;
  }
  if (tag === 'p') {
    const inner = childrenText().trim();
    return inner ? `\n\n${inner}\n\n` : '';
  }
  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n\n---\n\n';
  if (tag === 'strong' || tag === 'b') {
    const inner = childrenText().trim();
    return inner ? `**${inner}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const inner = childrenText().trim();
    return inner ? `*${inner}*` : '';
  }
  if (tag === 'del' || tag === 's') {
    const inner = childrenText().trim();
    return inner ? `~~${inner}~~` : '';
  }
  if (tag === 'code') {
    if (el.parentElement?.tagName.toLowerCase() === 'pre') {
      return el.textContent || '';
    }
    const inner = (el.textContent || '').trim();
    return inner ? `\`${inner}\`` : '';
  }
  if (tag === 'pre') {
    const codeEl = el.querySelector('code');
    const className = codeEl?.className || el.className || '';
    const langMatch = className.match(/language-([\w-]+)/);
    const lang = langMatch ? langMatch[1] : '';
    const code = (codeEl ? codeEl.textContent : el.textContent) || '';
    return `\n\n\`\`\`${lang}\n${code.replace(/\n$/, '')}\n\`\`\`\n\n`;
  }
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    const inner = childrenText().trim() || href;
    return href ? `[${inner}](${href})` : inner;
  }
  if (tag === 'blockquote') {
    const inner = childrenText().trim();
    const quoted = inner
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n');
    return `\n\n${quoted}\n\n`;
  }
  if (tag === 'ul' || tag === 'ol') {
    let idx = 1;
    const lines: string[] = [];
    for (const child of Array.from(el.children)) {
      if (child.tagName.toLowerCase() !== 'li') continue;
      const indent = '  '.repeat(listDepth);
      const checkbox = child.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      let prefix = tag === 'ol' ? `${idx++}. ` : '- ';
      if (checkbox) {
        prefix = checkbox.checked ? '- [x] ' : '- [ ] ';
      }
      const itemContent = Array.from(child.childNodes)
        .filter((c) => !(c.nodeType === 1 && (c as HTMLElement).tagName.toLowerCase() === 'input'))
        .map((c) => domNodeToMarkdown(c, listDepth + 1))
        .join('')
        .trim();
      lines.push(`${indent}${prefix}${itemContent}`);
    }
    return `\n${lines.join('\n')}\n`;
  }
  if (tag === 'div') {
    const inner = childrenText().trim();
    return inner ? `\n${inner}\n` : '';
  }

  return childrenText();
}

function fallbackHtmlToMarkdown(html: string): string | null {
  let md = html;
  md = md.replace(/<pre[^>]*>\s*<code(?:\s+class=["'][^"']*language-([\w-]+)[^"']*["'])?[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_m, lang, code) => {
    return `\n\n\`\`\`${lang || ''}\n${decodeHtmlEntities(code).trim()}\n\`\`\`\n\n`;
  });
  md = md.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl, inner) => `\n\n${'#'.repeat(Number(lvl))} ${stripTags(inner).trim()}\n\n`);
  md = md.replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, inner) => `[${stripTags(inner).trim()}](${href})`);
  md = md.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_m, inner) => `**${stripTags(inner).trim()}**`);
  md = md.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_m, inner) => `*${stripTags(inner).trim()}*`);
  md = md.replace(/<(?:del|s)[^>]*>([\s\S]*?)<\/(?:del|s)>/gi, (_m, inner) => `~~${stripTags(inner).trim()}~~`);
  md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_m, inner) => `\`${decodeHtmlEntities(inner).trim()}\``);
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner) => {
    const lines = stripTags(inner).trim().split('\n').map((l) => `> ${l}`);
    return `\n\n${lines.join('\n')}\n\n`;
  });
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner) => `- ${stripTags(inner).trim()}\n`);
  md = md.replace(/<hr\s*\/?>/gi, '\n\n---\n\n');
  md = md.replace(/<br\s*\/?>/gi, '\n');
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_m, inner) => `\n\n${stripTags(inner).trim()}\n\n`);
  md = stripTags(md);
  md = decodeHtmlEntities(md).replace(/\n{3,}/g, '\n\n').trim();
  return md || null;
}

function stripTags(input: string): string {
  return input.replace(/<[^>]+>/g, '');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/**
 * Pure, testable transaction builder for Smart Paste across all paste modes.
 */
export function computeSmartPasteTransaction(
  state: EditorState,
  payload: ClipboardPayload,
  mode: PasteMode = 'smart',
  nativeDataTransfer?: DataTransfer | null
): TransactionSpec | null {
  const { from, to } = state.selection.main;
  const plainText = payload.plainText ?? '';
  const html = payload.html ?? '';

  // Plain or Raw mode: bypass all smart formatting
  if (mode === 'plain' || mode === 'raw') {
    if (!plainText) return null;
    return {
      changes: { from, to, insert: plainText },
      selection: { anchor: from + plainText.length },
      scrollIntoView: true,
    };
  }

  // Paste as Code mode
  if (mode === 'code') {
    if (!plainText) return null;
    const isMultiLine = plainText.includes('\n');
    const detected = detectCodeSnippet(plainText);
    const wrapped = isMultiLine
      ? `\`\`\`${detected.lang}\n${plainText.replace(/\n$/, '')}\n\`\`\``
      : `\`${plainText}\``;
    return {
      changes: { from, to, insert: wrapped },
      selection: { anchor: from + wrapped.length },
      scrollIntoView: true,
    };
  }

  // Smart mode inside an existing code block/inline code -> paste raw plainText
  if (isInsideCodeContext(state, from)) {
    if (!plainText) return null;
    return {
      changes: { from, to, insert: plainText },
      selection: { anchor: from + plainText.length },
      scrollIntoView: true,
    };
  }

  // 1. URL over non-empty single-line selection -> [selectedText](url)
  if (from !== to && isSingleUrl(plainText)) {
    const selected = state.sliceDoc(from, to);
    if (!selected.includes('\n')) {
      const url = plainText.trim();
      const insert = `[${selected}](${url})`;
      return {
        changes: { from, to, insert },
        selection: { anchor: from + insert.length },
        scrollIntoView: true,
      };
    }
  }

  // 2. Existing rich clipboard table / article parser (uses DOM when available)
  if (nativeDataTransfer) {
    const clipResult = extractClipboardMarkdown(nativeDataTransfer);
    if (clipResult && clipResult.markdown) {
      const insert = `\n\n${clipResult.markdown}\n\n`;
      return {
        changes: { from, to, insert },
        selection: { anchor: from + insert.length },
        scrollIntoView: true,
      };
    }
  }

  // 3. TSV plainText -> aligned Markdown table
  if (plainText && plainText.includes('\t')) {
    const parsedTsv = parseTsvTable(plainText);
    if (parsedTsv && parsedTsv.headers.length >= 2) {
      const tableMd = serializeMarkdownTable(parsedTsv);
      if (tableMd.trim().length > 0) {
        const insert = `\n\n${tableMd}\n\n`;
        return {
          changes: { from, to, insert },
          selection: { anchor: from + insert.length },
          scrollIntoView: true,
        };
      }
    }
  }

  // 4. CSV plainText -> aligned Markdown table
  if (plainText && plainText.includes(',')) {
    const parsedCsv = parseCsvTable(plainText);
    if (parsedCsv) {
      const tableMd = serializeMarkdownTable(parsedCsv);
      const insert = `\n\n${tableMd}\n\n`;
      return {
        changes: { from, to, insert },
        selection: { anchor: from + insert.length },
        scrollIntoView: true,
      };
    }
  }

  // 5. Code snippet heuristic (before HTML so IDE-styled HTML doesn't mangle code)
  const codeCheck = detectCodeSnippet(plainText);
  if (codeCheck.isCode) {
    const insert = `\`\`\`${codeCheck.lang}\n${plainText.trimEnd()}\n\`\`\``;
    return {
      changes: { from, to, insert },
      selection: { anchor: from + insert.length },
      scrollIntoView: true,
    };
  }

  // 6. HTML clipboard -> clean CommonMark/GFM Markdown
  if (html) {
    const converted = convertHtmlToMarkdown(html);
    if (converted && converted !== plainText.trim()) {
      return {
        changes: { from, to, insert: converted },
        selection: { anchor: from + converted.length },
        scrollIntoView: true,
      };
    }
  }

  // Fallback: let CodeMirror handle standard plainText paste
  return null;
}

// Short-lived one-shot flag for Mod-Shift-v -> plain paste
let pendingPasteMode: PasteMode | null = null;
let pendingPasteModeTimer: ReturnType<typeof setTimeout> | null = null;

export function setPendingPasteMode(mode: PasteMode): void {
  pendingPasteMode = mode;
  if (pendingPasteModeTimer) clearTimeout(pendingPasteModeTimer);
  pendingPasteModeTimer = setTimeout(() => {
    pendingPasteMode = null;
    pendingPasteModeTimer = null;
  }, 300);
}

/**
 * Executes a specific paste mode via the async Clipboard API (for Command Palette actions).
 */
export async function executeClipboardPasteMode(
  view: EditorView,
  mode: PasteMode
): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) {
    return false;
  }
  try {
    const plainText = await navigator.clipboard.readText();
    if (!plainText) return false;
    const spec = computeSmartPasteTransaction(view.state, { plainText }, mode);
    if (!spec) return false;
    view.dispatch(spec);
    view.focus();
    return true;
  } catch {
    return false;
  }
}

export function createSmartPasteKeymap() {
  return keymap.of([
    {
      key: 'Mod-Shift-v',
      run: () => {
        setPendingPasteMode('plain');
        return false; // allow native paste event to fire and be intercepted with 'plain' mode
      },
    },
  ]);
}

/**
 * Handles paste events inside CodeMirror:
 * 1. Clipboard images (files / items) -> saved via onPasteImageRef
 * 2. Launch-image path guard
 * 3. Smart Markdown Paste Engine (smart / plain / raw / code)
 */
export function handleSmartPasteEvent(
  e: ClipboardEvent,
  view: EditorView,
  options: SmartPasteHandlerOptions
): boolean {
  const mode: PasteMode = pendingPasteMode ?? 'smart';
  pendingPasteMode = null;

  // 1. Check clipboardData.files for images
  const files = e.clipboardData?.files;
  if (files && files.length > 0) {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type.startsWith('image/')) {
        e.preventDefault();
        options.onPasteImageRef.current?.(file);
        return true;
      }
    }
  }

  // 2. Check clipboardData.items for images
  const items = e.clipboardData?.items;
  if (items) {
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          options.onPasteImageRef.current?.(file);
          return true;
        }
      }
    }
  }

  // 3. Guard against hardcoded launch-image paths
  const plainText = e.clipboardData?.getData('text/plain') || '';
  if (plainText.includes('launch-image.png')) {
    e.preventDefault();
    return true;
  }

  const html = e.clipboardData?.getData('text/html') || '';
  const spec = computeSmartPasteTransaction(
    view.state,
    { plainText, html },
    mode,
    e.clipboardData
  );

  if (spec) {
    e.preventDefault();
    view.dispatch(spec);
    return true;
  }

  return false;
}
