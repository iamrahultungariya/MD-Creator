/**
 * Deterministic client-side Plain Text (.txt) to structured Markdown converter,
 * plus shared import helpers for .md / .markdown / .txt files.
 */

const MARKDOWN_EXT_RE = /\.(md|markdown|mdown|mkd)$/i;
const TEXT_EXT_RE = /\.(txt|text|log)$/i;

export function isMarkdownFileName(fileName: string): boolean {
  return MARKDOWN_EXT_RE.test(fileName);
}

export function isTextFileName(fileName: string): boolean {
  return TEXT_EXT_RE.test(fileName);
}

export function isSupportedImportFile(file: File): boolean {
  if (isMarkdownFileName(file.name) || isTextFileName(file.name)) return true;
  if (file.type === 'text/plain' || file.type === 'text/markdown') return true;
  return false;
}

export function deriveDocumentTitle(fileName: string): string {
  const base = fileName
    .replace(MARKDOWN_EXT_RE, '')
    .replace(TEXT_EXT_RE, '')
    .trim();
  return `${base || 'Imported Document'}.md`;
}

function humanizeFileName(fileName: string): string {
  return fileName
    .replace(MARKDOWN_EXT_RE, '')
    .replace(TEXT_EXT_RE, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function isAllCapsHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 3 || trimmed.length > 65) return false;
  if (/[a-z]/.test(trimmed)) return false;
  if (!/[A-Z]{2,}/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  // Avoid lines that look like pure symbols/numbers or key-value headers
  if (/^[\d\s\-_=*#.:/\\]+$/.test(trimmed)) return false;
  return true;
}

function autoLinkBareUrls(line: string): string {
  // Wrap bare http(s) URLs that aren't already in [label](url) or <url>
  return line.replace(/(^|[\s(])(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'])/g, (full, prefix: string, url: string) => {
    if (prefix === '(') return full;
    return `${prefix}<${url}>`;
  });
}

function normalizeListLine(line: string): string | null {
  // Bullet variants: •, ◦, ▪, ‣, –, —, *
  const bulletMatch = line.match(/^(\s*)[•◦▪‣–—*]\s+(.+)$/);
  if (bulletMatch) {
    const indent = bulletMatch[1].replace(/\t/g, '  ');
    return `${indent}- ${bulletMatch[2].trim()}`;
  }

  // Numbered / parenthesized lists: 1) item or (1) item
  const numMatch = line.match(/^(\s*)(?:\((\d+)\)|(\d+)\))\s+(.+)$/);
  if (numMatch) {
    const indent = numMatch[1].replace(/\t/g, '  ');
    const num = numMatch[2] || numMatch[3];
    return `${indent}${num}. ${numMatch[4].trim()}`;
  }

  return null;
}

/**
 * Converts plain .txt content into clean, structured Markdown.
 */
export function txtToMarkdown(rawText: string, fileName?: string): string {
  const normalized = rawText.replace(/\r\n?/g, '\n');
  const rawLines = normalized.split('\n').map((l) => l.replace(/\s+$/g, ''));

  const out: string[] = [];
  let i = 0;
  let hasH1 = false;

  // Skip leading blank lines
  while (i < rawLines.length && rawLines[i].trim() === '') {
    i++;
  }

  // 1. Title extraction from first short line followed by blank line (or === underline)
  if (i < rawLines.length) {
    const first = rawLines[i].trim();
    const second = rawLines[i + 1]?.trim() ?? '';

    if (second && /^={3,}$/.test(second)) {
      out.push(`# ${first}`);
      out.push('');
      hasH1 = true;
      i += 2;
    } else if (
      first.length > 0 &&
      first.length < 80 &&
      !/[.!?]$/.test(first) &&
      !/^[A-Za-z][A-Za-z\s]{1,20}:\s+\S+/.test(first) &&
      second === ''
    ) {
      out.push(`# ${isAllCapsHeading(first) ? toTitleCase(first) : first}`);
      out.push('');
      hasH1 = true;
      i += 2;
    }
  }

  // Fallback H1 from filename if no H1 detected
  if (!hasH1 && fileName) {
    const fallbackTitle = humanizeFileName(fileName);
    if (fallbackTitle) {
      out.push(`# ${fallbackTitle}`);
      out.push('');
      hasH1 = true;
    }
  }

  // 2. Process remaining lines
  let inMetadataHeader = true;

  for (; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();
    const nextTrimmed = rawLines[i + 1]?.trim() ?? '';

    if (trimmed === '') {
      if (out.length > 0 && out[out.length - 1] !== '') {
        out.push('');
      }
      inMetadataHeader = false;
      continue;
    }

    // Setext headings: Title\n=== or Title\n---
    if (nextTrimmed && /^={3,}$/.test(nextTrimmed)) {
      out.push(`# ${trimmed}`);
      out.push('');
      i++;
      inMetadataHeader = false;
      continue;
    }
    if (nextTrimmed && /^-{3,}$/.test(nextTrimmed)) {
      out.push(`## ${trimmed}`);
      out.push('');
      i++;
      inMetadataHeader = false;
      continue;
    }

    // Leading key-value metadata lines (e.g. Date: 2026-12-09, Author: Rahul)
    if (inMetadataHeader) {
      const kvMatch = trimmed.match(/^([A-Za-z][A-Za-z0-9\s_-]{1,22}):\s+(.+)$/);
      if (kvMatch && !/^https?$/i.test(kvMatch[1])) {
        out.push(`**${kvMatch[1].trim()}:** ${autoLinkBareUrls(kvMatch[2].trim())}  `);
        continue;
      }
      inMetadataHeader = false;
    }

    // ALL-CAPS heading detection
    if (isAllCapsHeading(trimmed)) {
      if (out.length > 0 && out[out.length - 1] !== '') {
        out.push('');
      }
      out.push(`## ${toTitleCase(trimmed)}`);
      out.push('');
      continue;
    }

    // List normalization
    const listNormalized = normalizeListLine(line);
    if (listNormalized !== null) {
      out.push(autoLinkBareUrls(listNormalized));
      continue;
    }

    // Regular paragraph line
    out.push(autoLinkBareUrls(line));
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/**
 * Formats an imported file's raw text into Markdown when it's a .txt file,
 * or returns raw markdown untouched for .md/.markdown files.
 */
export function prepareImportedDocument(
  rawText: string,
  fileName: string
): { title: string; content: string; wasFormattedFromTxt: boolean } {
  const title = deriveDocumentTitle(fileName);
  if (isTextFileName(fileName)) {
    return {
      title,
      content: txtToMarkdown(rawText, fileName),
      wasFormattedFromTxt: true,
    };
  }
  return {
    title,
    content: rawText,
    wasFormattedFromTxt: false,
  };
}
