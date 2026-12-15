import { EditorState, TransactionSpec } from '@codemirror/state';
import {
  ColumnAlignment,
  ParsedTable,
  addColumnToTable,
  addRowToTable,
  moveColumnInTable,
  moveRowInTable,
  parseMarkdownTable,
  removeColumnFromTable,
  removeRowFromTable,
  serializeMarkdownTable,
  setColumnAlignment,
} from '../../../utils/markdownTable';

export interface ActiveTableContext {
  from: number;
  to: number;
  startLine: number;
  endLine: number;
  /** -1 = header row, -2 = separator row, 0..n = data row index */
  activeRowIndex: number;
  activeColIndex: number;
  parsed: ParsedTable;
  raw: string;
}

export function isTableLineText(text: string): boolean {
  return /^\s*\|.*\|\s*$/.test(text);
}

/**
 * Computes which column index (0-based) the cursor is inside on a pipe-delimited line.
 */
function getColumnIndexAtOffset(lineText: string, offsetInLine: number): number {
  const pipes: number[] = [];
  for (let i = 0; i < lineText.length; i++) {
    if (lineText[i] === '|') pipes.push(i);
  }
  if (pipes.length < 2) return 0;
  let col = 0;
  for (let i = 0; i < pipes.length - 1; i++) {
    if (offsetInLine >= pipes[i] && offsetInLine <= pipes[i + 1]) {
      return col;
    }
    if (offsetInLine > pipes[i + 1]) {
      col++;
    }
  }
  return Math.min(col, Math.max(0, pipes.length - 2));
}

/**
 * Computes the character offset inside a serialized table for the start of cell (rowIndex, colIndex).
 * rowIndex: -1 = header, -2 = separator, 0..n = data row.
 */
function getCellOffsetInSerializedTable(
  serialized: string,
  rowIndex: number,
  colIndex: number
): number {
  const lines = serialized.split('\n');
  const lineIdx = rowIndex === -1 ? 0 : rowIndex === -2 ? 1 : rowIndex + 2;
  const clampedLineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));

  let lineStart = 0;
  for (let i = 0; i < clampedLineIdx; i++) {
    lineStart += lines[i].length + 1;
  }

  const targetLine = lines[clampedLineIdx] || '';
  const pipes: number[] = [];
  for (let i = 0; i < targetLine.length; i++) {
    if (targetLine[i] === '|') pipes.push(i);
  }
  const clampedCol = Math.max(0, Math.min(colIndex, Math.max(0, pipes.length - 2)));
  if (pipes.length >= 2) {
    const pipePos = pipes[clampedCol];
    const spaceOffset = targetLine[pipePos + 1] === ' ' ? 2 : 1;
    return lineStart + Math.min(pipePos + spaceOffset, targetLine.length);
  }
  return lineStart;
}

/**
 * Locates the Markdown table surrounding the current selection head.
 */
export function locateTableAtCursor(state: EditorState): ActiveTableContext | null {
  const head = state.selection.main.head;
  const doc = state.doc;
  const currentLine = doc.lineAt(head);
  if (!isTableLineText(currentLine.text)) return null;

  let startLine = currentLine.number;
  while (startLine > 1 && isTableLineText(doc.line(startLine - 1).text)) {
    startLine--;
  }

  let endLine = currentLine.number;
  while (endLine < doc.lines && isTableLineText(doc.line(endLine + 1).text)) {
    endLine++;
  }

  const from = doc.line(startLine).from;
  const to = doc.line(endLine).to;
  const raw = doc.sliceString(from, to);
  const parsed = parseMarkdownTable(raw);
  if (!parsed) return null;

  const relLine = currentLine.number - startLine;
  const activeRowIndex = relLine === 0 ? -1 : relLine === 1 ? -2 : relLine - 2;
  const activeColIndex = Math.min(
    getColumnIndexAtOffset(currentLine.text, head - currentLine.from),
    parsed.headers.length - 1
  );

  return {
    from,
    to,
    startLine,
    endLine,
    activeRowIndex,
    activeColIndex,
    parsed,
    raw,
  };
}

/**
 * Computes an atomic TransactionSpec for Tab / Shift-Tab inside a Markdown table,
 * auto-aligning column widths and advancing/retreating to the target cell.
 */
export function computeTableTabTransaction(
  state: EditorState,
  direction: 'next' | 'prev'
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx) return null;

  const colCount = ctx.parsed.headers.length;
  const rowCount = ctx.parsed.rows.length;
  let targetRow = ctx.activeRowIndex;
  let targetCol = ctx.activeColIndex;
  let nextTable = ctx.parsed;

  if (direction === 'next') {
    if (targetCol < colCount - 1) {
      targetCol++;
    } else if (targetRow === -1) {
      // Skip separator row (-2) and jump to first data row (or append one if none)
      if (rowCount === 0) {
        nextTable = addRowToTable(nextTable);
      }
      targetRow = 0;
      targetCol = 0;
    } else if (targetRow === -2) {
      if (rowCount === 0) {
        nextTable = addRowToTable(nextTable);
      }
      targetRow = 0;
      targetCol = 0;
    } else if (targetRow < rowCount - 1) {
      targetRow++;
      targetCol = 0;
    } else {
      // Last cell of last row: append a new row
      nextTable = addRowToTable(nextTable);
      targetRow = rowCount;
      targetCol = 0;
    }
  } else {
    if (targetCol > 0) {
      targetCol--;
    } else if (targetRow > 0) {
      targetRow--;
      targetCol = colCount - 1;
    } else if (targetRow === 0 || targetRow === -2) {
      targetRow = -1;
      targetCol = colCount - 1;
    } else {
      return null;
    }
  }

  const aligned = serializeMarkdownTable(nextTable);
  const cellOffset = getCellOffsetInSerializedTable(aligned, targetRow, targetCol);

  if (aligned === ctx.raw) {
    return {
      selection: { anchor: ctx.from + cellOffset },
    };
  }

  return {
    changes: { from: ctx.from, to: ctx.to, insert: aligned },
    selection: { anchor: ctx.from + cellOffset },
  };
}

function buildTableTransformSpec(
  ctx: ActiveTableContext,
  updated: ParsedTable,
  targetRow: number,
  targetCol: number
): TransactionSpec {
  const aligned = serializeMarkdownTable(updated);
  const clampedRow =
    targetRow < 0
      ? targetRow
      : Math.max(0, Math.min(targetRow, Math.max(0, updated.rows.length - 1)));
  const clampedCol = Math.max(0, Math.min(targetCol, updated.headers.length - 1));
  const cellOffset = getCellOffsetInSerializedTable(aligned, clampedRow, clampedCol);

  return {
    changes: { from: ctx.from, to: ctx.to, insert: aligned },
    selection: { anchor: ctx.from + cellOffset },
  };
}

export function insertTableRowCommand(
  state: EditorState,
  where: 'above' | 'below'
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx) return null;
  const baseIdx = ctx.activeRowIndex < 0 ? 0 : ctx.activeRowIndex;
  const insertIdx = where === 'above' ? baseIdx : ctx.activeRowIndex < 0 ? 0 : baseIdx + 1;
  const updated = addRowToTable(ctx.parsed, insertIdx);
  return buildTableTransformSpec(ctx, updated, insertIdx, ctx.activeColIndex);
}

export function deleteTableRowCommand(state: EditorState): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx || ctx.activeRowIndex < 0 || ctx.parsed.rows.length <= 1) return null;
  const updated = removeRowFromTable(ctx.parsed, ctx.activeRowIndex);
  const nextRow = Math.min(ctx.activeRowIndex, updated.rows.length - 1);
  return buildTableTransformSpec(ctx, updated, nextRow, ctx.activeColIndex);
}

export function insertTableColumnCommand(
  state: EditorState,
  where: 'left' | 'right'
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx) return null;
  const insertIdx = where === 'left' ? ctx.activeColIndex : ctx.activeColIndex + 1;
  const updated = addColumnToTable(ctx.parsed, insertIdx);
  return buildTableTransformSpec(ctx, updated, ctx.activeRowIndex, insertIdx);
}

export function deleteTableColumnCommand(state: EditorState): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx || ctx.parsed.headers.length <= 1) return null;
  const updated = removeColumnFromTable(ctx.parsed, ctx.activeColIndex);
  const nextCol = Math.min(ctx.activeColIndex, updated.headers.length - 1);
  return buildTableTransformSpec(ctx, updated, ctx.activeRowIndex, nextCol);
}

export function moveTableRowCommand(
  state: EditorState,
  direction: 'up' | 'down'
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx || ctx.activeRowIndex < 0) return null;
  const updated = moveRowInTable(ctx.parsed, ctx.activeRowIndex, direction);
  if (updated === ctx.parsed) return null;
  const nextRow = direction === 'up' ? ctx.activeRowIndex - 1 : ctx.activeRowIndex + 1;
  return buildTableTransformSpec(ctx, updated, nextRow, ctx.activeColIndex);
}

export function moveTableColumnCommand(
  state: EditorState,
  direction: 'left' | 'right'
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx) return null;
  const updated = moveColumnInTable(ctx.parsed, ctx.activeColIndex, direction);
  if (updated === ctx.parsed) return null;
  const nextCol = direction === 'left' ? ctx.activeColIndex - 1 : ctx.activeColIndex + 1;
  return buildTableTransformSpec(ctx, updated, ctx.activeRowIndex, nextCol);
}

export function setTableAlignmentCommand(
  state: EditorState,
  alignment: ColumnAlignment
): TransactionSpec | null {
  const ctx = locateTableAtCursor(state);
  if (!ctx) return null;
  const updated = setColumnAlignment(ctx.parsed, ctx.activeColIndex, alignment);
  return buildTableTransformSpec(ctx, updated, ctx.activeRowIndex, ctx.activeColIndex);
}
