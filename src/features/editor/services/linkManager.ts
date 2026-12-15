import { parser as baseMarkdownParser, GFM } from '@lezer/markdown';

const gfmParser = baseMarkdownParser.configure(GFM);

export interface ManagedHeading {
  text: string;
  slug: string;
  level: number;
  line: number;
  from: number;
  to: number;
}

export interface ManagedLink {
  id: string;
  kind: 'inline' | 'reference';
  text: string;
  url: string;
  refId?: string;
  line: number;
  from: number;
  to: number;
  isInternal: boolean;
  isBrokenInternal: boolean;
  isDuplicateUrl: boolean;
}

export interface ManagedReferenceDef {
  refId: string;
  url: string;
  line: number;
  from: number;
  to: number;
  isUnused: boolean;
}

export interface ManagedFootnote {
  id: string;
  line: number;
  from: number;
  hasDefinition: boolean;
  definitionLine?: number;
}

export interface LinkAnalysisResult {
  headings: ManagedHeading[];
  links: ManagedLink[];
  references: ManagedReferenceDef[];
  footnotes: ManagedFootnote[];
  duplicateUrls: string[];
  brokenInternalCount: number;
  unusedReferenceCount: number;
}

export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function getLineNumber(doc: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < doc.length; i++) {
    if (doc[i] === '\n') line++;
  }
  return line;
}

function getCodeRanges(doc: string): Array<{ from: number; to: number }> {
  const tree = gfmParser.parse(doc);
  const ranges: Array<{ from: number; to: number }> = [];
  tree.iterate({
    enter(node) {
      if (
        node.name === 'FencedCode' ||
        node.name === 'CodeBlock' ||
        node.name === 'InlineCode' ||
        node.name === 'CodeText'
      ) {
        ranges.push({ from: node.from, to: node.to });
        return false;
      }
    },
  });
  return ranges;
}

export function analyzeLinksAndReferences(doc: string): LinkAnalysisResult {
  const codeRanges = getCodeRanges(doc);
  const isInsideCode = (pos: number) =>
    codeRanges.some((r) => pos >= r.from && pos <= r.to);

  const headings: ManagedHeading[] = [];
  const headingSlugs = new Set<string>();
  const refDefsMap = new Map<string, ManagedReferenceDef>();
  const usedRefs = new Set<string>();
  const links: ManagedLink[] = [];
  const footnoteDefs = new Map<string, number>();
  const footnotes: ManagedFootnote[] = [];

  const lines = doc.split('\n');
  let lineOffset = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    const lineNum = i + 1;
    const lineFrom = lineOffset;
    const lineTo = lineOffset + lineText.length;

    if (!isInsideCode(lineFrom)) {
      // Headings
      const hMatch = lineText.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/);
      if (hMatch) {
        const text = hMatch[2].trim();
        const slug = slugifyHeading(text);
        headingSlugs.add(slug);
        headings.push({
          text,
          slug,
          level: hMatch[1].length,
          line: lineNum,
          from: lineFrom,
          to: lineTo,
        });
      }

      // Footnote definitions [^id]: ...
      const fnDefMatch = lineText.match(/^\s{0,3}\[\^([^\]]+)\]:/);
      if (fnDefMatch) {
        footnoteDefs.set(fnDefMatch[1].trim(), lineNum);
      } else {
        // Reference definitions [id]: url
        const refDefMatch = lineText.match(/^\s{0,3}\[([^\]]+)\]:\s*(\S+)/);
        if (refDefMatch) {
          const refId = refDefMatch[1].trim().toLowerCase();
          refDefsMap.set(refId, {
            refId: refDefMatch[1].trim(),
            url: refDefMatch[2].trim(),
            line: lineNum,
            from: lineFrom,
            to: lineTo,
            isUnused: true,
          });
        }
      }
    }

    lineOffset += lineText.length + 1;
  }

  // Scan inline links [text](url) (excluding images ![...])
  const inlineLinkRegex = /(?<!!)\[([^\]\n]+)\]\(([^)\n]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = inlineLinkRegex.exec(doc)) !== null) {
    if (isInsideCode(m.index)) continue;
    const url = m[2].trim();
    const isInternal = url.startsWith('#');
    const targetSlug = isInternal ? url.slice(1).toLowerCase() : '';
    links.push({
      id: `inline-${m.index}`,
      kind: 'inline',
      text: m[1],
      url,
      line: getLineNumber(doc, m.index),
      from: m.index,
      to: m.index + m[0].length,
      isInternal,
      isBrokenInternal: isInternal && targetSlug.length > 0 && !headingSlugs.has(targetSlug),
      isDuplicateUrl: false,
    });
  }

  // Scan reference links [text][ref] or [ref][]
  const refLinkRegex = /(?<!!)\[([^\]\n^]+)\]\[([^\]\n]*)\]/g;
  while ((m = refLinkRegex.exec(doc)) !== null) {
    if (isInsideCode(m.index)) continue;
    const refRaw = (m[2].trim() || m[1].trim());
    const refLower = refRaw.toLowerCase();
    usedRefs.add(refLower);
    const def = refDefsMap.get(refLower);
    const url = def?.url ?? '';
    const isInternal = url.startsWith('#');
    const targetSlug = isInternal ? url.slice(1).toLowerCase() : '';
    links.push({
      id: `ref-${m.index}`,
      kind: 'reference',
      text: m[1],
      url,
      refId: refRaw,
      line: getLineNumber(doc, m.index),
      from: m.index,
      to: m.index + m[0].length,
      isInternal,
      isBrokenInternal: isInternal && targetSlug.length > 0 && !headingSlugs.has(targetSlug),
      isDuplicateUrl: false,
    });
  }

  // Scan footnote usages [^id] (not followed by :)
  const fnUsageRegex = /\[\^([^\]\n]+)\](?!:)/g;
  while ((m = fnUsageRegex.exec(doc)) !== null) {
    if (isInsideCode(m.index)) continue;
    const id = m[1].trim();
    const defLine = footnoteDefs.get(id);
    footnotes.push({
      id,
      line: getLineNumber(doc, m.index),
      from: m.index,
      hasDefinition: defLine !== undefined,
      definitionLine: defLine,
    });
  }

  // Mark duplicate URLs
  const urlCounts = new Map<string, number>();
  for (const link of links) {
    if (!link.url) continue;
    urlCounts.set(link.url, (urlCounts.get(link.url) ?? 0) + 1);
  }
  const duplicateUrls: string[] = [];
  for (const [url, count] of urlCounts.entries()) {
    if (count >= 2) duplicateUrls.push(url);
  }
  for (const link of links) {
    if (link.url && (urlCounts.get(link.url) ?? 0) >= 2) {
      link.isDuplicateUrl = true;
    }
  }

  // Mark unused references
  const references = Array.from(refDefsMap.values()).map((def) => ({
    ...def,
    isUnused: !usedRefs.has(def.refId.toLowerCase()),
  }));

  links.sort((a, b) => a.from - b.from);

  return {
    headings,
    links,
    references,
    footnotes,
    duplicateUrls,
    brokenInternalCount: links.filter((l) => l.isBrokenInternal).length,
    unusedReferenceCount: references.filter((r) => r.isUnused).length,
  };
}

/**
 * Converts an inline link `[text](url)` at `[linkFrom, linkTo]` into `[text][ref]` + `[ref]: url`.
 */
export function convertInlineToReferenceLink(
  doc: string,
  linkFrom: number,
  linkTo: number,
  preferredRefId?: string
): string {
  const snippet = doc.slice(linkFrom, linkTo);
  const match = snippet.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (!match) return doc;

  const text = match[1];
  const url = match[2].trim();
  const analysis = analyzeLinksAndReferences(doc);
  const existing = analysis.references.find((r) => r.url === url);

  let refId = existing?.refId ?? (preferredRefId || slugifyHeading(text) || 'ref');
  if (!existing) {
    const usedIds = new Set(analysis.references.map((r) => r.refId.toLowerCase()));
    let suffix = 2;
    const base = refId;
    while (usedIds.has(refId.toLowerCase())) {
      refId = `${base}-${suffix++}`;
    }
  }

  let updated = doc.slice(0, linkFrom) + `[${text}][${refId}]` + doc.slice(linkTo);
  if (!existing) {
    const separator = updated.endsWith('\n\n') ? '' : updated.endsWith('\n') ? '\n' : '\n\n';
    updated = `${updated}${separator}[${refId}]: ${url}`;
  }
  return updated;
}

/**
 * Converts a reference link `[text][ref]` at `[linkFrom, linkTo]` into `[text](url)`.
 */
export function convertReferenceToInlineLink(
  doc: string,
  linkFrom: number,
  linkTo: number
): string {
  const snippet = doc.slice(linkFrom, linkTo);
  const match = snippet.match(/^\[([^\]]+)\]\[([^\]]*)\]$/);
  if (!match) return doc;

  const text = match[1];
  const refId = (match[2].trim() || text.trim()).toLowerCase();
  const analysis = analyzeLinksAndReferences(doc);
  const def = analysis.references.find((r) => r.refId.toLowerCase() === refId);
  if (!def) return doc;

  return doc.slice(0, linkFrom) + `[${text}](${def.url})` + doc.slice(linkTo);
}

/**
 * Renames a heading on `headingLine` (1-based) and updates all internal `#old-slug` links.
 */
export function renameHeadingAndUpdateLinks(
  doc: string,
  headingLine: number,
  newHeadingText: string
): string {
  const trimmedNew = newHeadingText.trim();
  if (!trimmedNew) return doc;

  const lines = doc.split('\n');
  const idx = headingLine - 1;
  if (idx < 0 || idx >= lines.length) return doc;

  const hMatch = lines[idx].match(/^(\s{0,3}#{1,6}\s+)(.+?)(\s*#*)$/);
  if (!hMatch) return doc;

  const oldText = hMatch[2].trim();
  const oldSlug = slugifyHeading(oldText);
  const newSlug = slugifyHeading(trimmedNew);

  lines[idx] = `${hMatch[1]}${trimmedNew}`;
  let updated = lines.join('\n');

  if (oldSlug && newSlug && oldSlug !== newSlug) {
    const escapedSlug = oldSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const anchorRegex = new RegExp(`(\\]\\(#)${escapedSlug}(\\))`, 'gi');
    updated = updated.replace(anchorRegex, `$1${newSlug}$2`);
    const refDefAnchorRegex = new RegExp(`(^\\s{0,3}\\[[^\\]]+\\]:\\s*#)${escapedSlug}(\\s*$)`, 'gim');
    updated = updated.replace(refDefAnchorRegex, `$1${newSlug}$2`);
  }

  return updated;
}

/**
 * Removes all unused `[ref]: url` reference definitions from the document.
 */
export function removeUnusedReferenceDefinitions(doc: string): string {
  const analysis = analyzeLinksAndReferences(doc);
  const unusedLines = new Set(
    analysis.references.filter((r) => r.isUnused).map((r) => r.line)
  );
  if (unusedLines.size === 0) return doc;

  return doc
    .split('\n')
    .filter((_, idx) => !unusedLines.has(idx + 1))
    .join('\n')
    .replace(/\n{3,}$/g, '\n');
}
