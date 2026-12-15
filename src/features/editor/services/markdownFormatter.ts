import { EditorState, TransactionSpec } from '@codemirror/state';
import { parser as baseMarkdownParser, GFM } from '@lezer/markdown';
import {
  parseMarkdownTable,
  serializeMarkdownTable,
} from '../../../utils/markdownTable';

const gfmParser = baseMarkdownParser.configure(GFM);

interface LineRange {
  startLine: number; // 0-based
  endLine: number;   // 0-based inclusive
}

/**
 * Finds protected 0-based line ranges that must never be modified by the formatter:
 * - YAML frontmatter at top of document
 * - FencedCode, CodeBlock, HTMLBlock from @lezer/markdown AST
 * - <privateDetail>...</privateDetail> blocks
 */
function findProtectedLineRanges(
  text: string,
  lines: string[],
  lineStarts: number[]
): LineRange[] {
  const ranges: LineRange[] = [];

  // 1. YAML Frontmatter at line 0
  if (lines[0]?.trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---' || lines[i].trim() === '...') {
        ranges.push({ startLine: 0, endLine: i });
        break;
      }
    }
  }

  // 2. <privateDetail>...</privateDetail> blocks
  let privateStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (privateStart === -1 && /<privateDetail\b/i.test(lines[i])) {
      privateStart = i;
      if (/<\/privateDetail>/i.test(lines[i])) {
        ranges.push({ startLine: privateStart, endLine: i });
        privateStart = -1;
      }
    } else if (privateStart !== -1 && /<\/privateDetail>/i.test(lines[i])) {
      ranges.push({ startLine: privateStart, endLine: i });
      privateStart = -1;
    }
  }

  // 3. AST FencedCode, CodeBlock, HTMLBlock
  const tree = gfmParser.parse(text);
  const posToLine = (pos: number): number => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lineStarts[mid] <= pos) lo = mid + 1;
      else hi = mid - 1;
    }
    return Math.max(0, hi);
  };

  const cursor = tree.cursor();
  do {
    if (
      cursor.name === 'FencedCode' ||
      cursor.name === 'CodeBlock' ||
      cursor.name === 'HTMLBlock'
    ) {
      const startLine = posToLine(cursor.from);
      const endPos = Math.max(cursor.from, cursor.to - 1);
      const endLine = posToLine(endPos);
      ranges.push({ startLine, endLine });
    }
  } while (cursor.next());

  return ranges;
}

function isLineProtected(lineIdx: number, ranges: LineRange[]): boolean {
  return ranges.some((r) => lineIdx >= r.startLine && lineIdx <= r.endLine);
}

/**
 * Formats a Markdown string using @lezer/markdown (GFM) AST awareness.
 * - Normalizes ATX heading spacing and surrounding blank lines
 * - Collapses consecutive blank lines (max 1 between blocks)
 * - Standardizes bullet markers (* / + -> -) and task checkboxes
 * - Aligns Markdown table columns
 * - Preserves fenced code blocks, frontmatter, <privateDetail>, and prose untouched
 */
export function formatMarkdown(input: string): string {
  if (!input) return input;

  const hasTrailingNewline = input.endsWith('\n');
  const normalizedInput = input.replace(/\r\n/g, '\n');
  const lines = normalizedInput.split('\n');
  if (hasTrailingNewline && lines[lines.length - 1] === '') {
    lines.pop();
  }

  const lineStarts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    lineStarts.push(offset);
    offset += line.length + 1;
  }

  const protectedRanges = findProtectedLineRanges(normalizedInput, lines, lineStarts);

  // Also locate GFM Table nodes via AST so we align entire table blocks cleanly
  const tree = gfmParser.parse(normalizedInput);
  const tableRanges: { startLine: number; endLine: number }[] = [];
  const posToLine = (pos: number): number => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lineStarts[mid] <= pos) lo = mid + 1;
      else hi = mid - 1;
    }
    return Math.max(0, hi);
  };

  const cursor = tree.cursor();
  do {
    if (cursor.name === 'Table') {
      const startLine = posToLine(cursor.from);
      const endLine = posToLine(Math.max(cursor.from, cursor.to - 1));
      if (!isLineProtected(startLine, protectedRanges)) {
        tableRanges.push({ startLine, endLine });
      }
    }
  } while (cursor.next());

  const tableStartMap = new Map<number, number>();
  for (const tr of tableRanges) {
    tableStartMap.set(tr.startLine, tr.endLine);
  }

  const output: string[] = [];
  let consecutiveBlanks = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // 1. Protected lines (frontmatter, code blocks, HTML, <privateDetail>): copy verbatim
    if (isLineProtected(i, protectedRanges)) {
      output.push(rawLine);
      consecutiveBlanks = rawLine.trim() === '' ? consecutiveBlanks + 1 : 0;
      continue;
    }

    // 2. Table block: parse & serialize with aligned columns
    if (tableStartMap.has(i)) {
      const endLine = tableStartMap.get(i)!;
      const rawTable = lines.slice(i, endLine + 1).join('\n');
      const parsed = parseMarkdownTable(rawTable);
      if (parsed) {
        const alignedLines = serializeMarkdownTable(parsed).split('\n');
        output.push(...alignedLines);
      } else {
        output.push(...lines.slice(i, endLine + 1));
      }
      consecutiveBlanks = 0;
      i = endLine;
      continue;
    }

    // 3. Blank lines: collapse to max 1 consecutive blank line
    if (rawLine.trim() === '') {
      if (output.length > 0 && consecutiveBlanks === 0) {
        output.push('');
        consecutiveBlanks = 1;
      }
      continue;
    }

    consecutiveBlanks = 0;

    // 4. ATX Headings: normalize "#   Title" -> "# Title" + blank line separation
    const headingMatch = rawLine.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*$/);
    if (headingMatch) {
      const normalizedHeading = `${headingMatch[1]} ${headingMatch[2]}`;
      if (output.length > 0 && output[output.length - 1] !== '') {
        output.push('');
      }
      output.push(normalizedHeading);
      // Ensure blank line after heading if next line exists and is not blank
      const nextLine = lines[i + 1];
      if (nextLine !== undefined && nextLine.trim() !== '') {
        output.push('');
        consecutiveBlanks = 1;
      }
      continue;
    }

    // 5. Task lists: standardize marker (* / + -> -) and checkbox casing
    const taskMatch = rawLine.match(/^(\s*)[-*+]\s+\[([ xX])\]\s*(.*)$/);
    if (taskMatch) {
      const indent = taskMatch[1];
      const mark = taskMatch[2].toLowerCase() === 'x' ? 'x' : ' ';
      output.push(`${indent}- [${mark}] ${taskMatch[3]}`);
      continue;
    }

    // 6. Bullet lists: standardize marker (* / + -> -) and single space after marker
    const bulletMatch = rawLine.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bulletMatch) {
      output.push(`${bulletMatch[1]}- ${bulletMatch[2]}`);
      continue;
    }

    // 7. Ordered lists: normalize spacing after "1." / "1)"
    const orderedMatch = rawLine.match(/^(\s*)(\d+[.)])\s+(.*)$/);
    if (orderedMatch) {
      output.push(`${orderedMatch[1]}${orderedMatch[2]} ${orderedMatch[3]}`);
      continue;
    }

    // 8. Prose / other lines: preserve untouched
    output.push(rawLine);
  }

  // Trim trailing extra blank lines while preserving original trailing newline convention
  while (output.length > 0 && output[output.length - 1] === '') {
    output.pop();
  }

  const joined = output.join('\n');
  return hasTrailingNewline ? `${joined}\n` : joined;
}

/**
 * Computes an atomic CodeMirror TransactionSpec for formatting either the current
 * selection (aligned to full lines) or the entire document.
 * Returns null if the target text is already formatted.
 */
export function computeFormatMarkdownTransaction(
  state: EditorState
): TransactionSpec | null {
  const sel = state.selection.main;
  const isSelection = !sel.empty;

  const from = isSelection ? state.doc.lineAt(sel.from).from : 0;
  const to = isSelection ? state.doc.lineAt(sel.to).to : state.doc.length;

  const original = state.doc.sliceString(from, to);
  const formatted = formatMarkdown(original);

  if (formatted === original) {
    return null;
  }

  const clampedCursor = Math.min(sel.head, from + formatted.length);

  return {
    changes: { from, to, insert: formatted },
    selection: isSelection
      ? { anchor: from, head: from + formatted.length }
      : { anchor: clampedCursor },
  };
}
