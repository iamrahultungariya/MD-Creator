import { EditorState, TransactionSpec } from '@codemirror/state';
import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';

export interface BlockRange {
  from: number;
  to: number;
  kind: 'section' | 'block' | 'line';
}

function getHeadingLevel(lineText: string): number {
  const m = lineText.match(/^\s{0,3}(#{1,6})(?:\s|$)/);
  return m ? m[1].length : 0;
}

/**
 * Locates the Markdown heading section (heading + all nested content until the next
 * heading of equal or higher level) if the cursor is on a heading, or the top-level
 * AST block (paragraph, list, code block, blockquote, table) otherwise.
 */
export function locateBlockAtCursor(state: EditorState, pos?: number): BlockRange {
  const head = pos ?? state.selection.main.head;
  const currentLine = state.doc.lineAt(head);
  const headingLevel = getHeadingLevel(currentLine.text);

  if (headingLevel > 0) {
    let endLineNum = currentLine.number;
    for (let ln = currentLine.number + 1; ln <= state.doc.lines; ln++) {
      const nextLine = state.doc.line(ln);
      const nextLvl = getHeadingLevel(nextLine.text);
      if (nextLvl > 0 && nextLvl <= headingLevel) {
        break;
      }
      endLineNum = ln;
    }
    // Trim trailing blank lines from section end
    while (endLineNum > currentLine.number && state.doc.line(endLineNum).text.trim() === '') {
      endLineNum--;
    }
    return {
      from: currentLine.from,
      to: state.doc.line(endLineNum).to,
      kind: 'section',
    };
  }

  const tree = ensureSyntaxTree(state, state.doc.length, 250) ?? syntaxTree(state);
  let found: { from: number; to: number } | null = null;

  tree.iterate({
    enter(node) {
      if (node.name === 'Document') return true;
      if (node.from <= head && head <= node.to) {
        // Top-level block directly under Document
        if (node.node.parent?.name === 'Document') {
          found = { from: node.from, to: node.to };
          return false;
        }
      }
    },
  });

  if (found !== null) {
    const f: { from: number; to: number } = found;
    const startLine = state.doc.lineAt(f.from);
    const endLine = state.doc.lineAt(Math.max(f.from, f.to));
    return { from: startLine.from, to: endLine.to, kind: 'block' };
  }

  return { from: currentLine.from, to: currentLine.to, kind: 'line' };
}

function getSiblingBlocks(state: EditorState): BlockRange[] {
  const blocks: BlockRange[] = [];
  let lineNum = 1;

  while (lineNum <= state.doc.lines) {
    const line = state.doc.line(lineNum);
    if (line.text.trim() === '') {
      lineNum++;
      continue;
    }
    const blk = locateBlockAtCursor(state, line.from);
    blocks.push(blk);
    const endLine = state.doc.lineAt(blk.to).number;
    lineNum = Math.max(lineNum + 1, endLine + 1);
  }

  return blocks;
}

/**
 * Moves the active block or heading section up or down past its adjacent sibling.
 */
export function moveBlockOrSectionCommand(
  state: EditorState,
  direction: 'up' | 'down'
): TransactionSpec | null {
  const active = locateBlockAtCursor(state);
  const siblings = getSiblingBlocks(state);

  // If moving a heading section, group siblings into sections of <= level
  let idx = siblings.findIndex((b) => b.from <= active.from && active.to <= b.to);
  if (idx === -1) {
    // Active may be a heading section spanning multiple sibling blocks
    const firstIdx = siblings.findIndex((b) => b.from === active.from);
    if (firstIdx === -1) return null;
    if (direction === 'up') {
      if (firstIdx === 0) return null;
      const prev = siblings[firstIdx - 1];
      const prevText = state.sliceDoc(prev.from, prev.to);
      const activeText = state.sliceDoc(active.from, active.to);
      const gap = state.sliceDoc(prev.to, active.from) || '\n\n';
      const replacement = `${activeText}${gap}${prevText}`;
      const cursorOffset = Math.max(0, state.selection.main.head - active.from);
      return {
        changes: { from: prev.from, to: active.to, insert: replacement },
        selection: { anchor: prev.from + Math.min(cursorOffset, activeText.length) },
        scrollIntoView: true,
      };
    } else {
      const afterIdx = siblings.findIndex((b) => b.from > active.to);
      if (afterIdx === -1) return null;
      const next = siblings[afterIdx];
      const activeText = state.sliceDoc(active.from, active.to);
      const nextText = state.sliceDoc(next.from, next.to);
      const gap = state.sliceDoc(active.to, next.from) || '\n\n';
      const replacement = `${nextText}${gap}${activeText}`;
      const cursorOffset = Math.max(0, state.selection.main.head - active.from);
      const newStart = active.from + nextText.length + gap.length;
      return {
        changes: { from: active.from, to: next.to, insert: replacement },
        selection: { anchor: newStart + Math.min(cursorOffset, activeText.length) },
        scrollIntoView: true,
      };
    }
  }

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= siblings.length) return null;

  const first = direction === 'up' ? siblings[targetIdx] : siblings[idx];
  const second = direction === 'up' ? siblings[idx] : siblings[targetIdx];
  const firstText = state.sliceDoc(first.from, first.to);
  const secondText = state.sliceDoc(second.from, second.to);
  const gap = state.sliceDoc(first.to, second.from) || '\n\n';
  const replacement = `${secondText}${gap}${firstText}`;

  const activeBlock = siblings[idx];
  const cursorOffset = Math.max(0, state.selection.main.head - activeBlock.from);
  const newActiveStart =
    direction === 'up'
      ? first.from
      : first.from + secondText.length + gap.length;

  return {
    changes: { from: first.from, to: second.to, insert: replacement },
    selection: {
      anchor: newActiveStart + Math.min(cursorOffset, state.sliceDoc(activeBlock.from, activeBlock.to).length),
    },
    scrollIntoView: true,
  };
}

/**
 * Duplicates the current block (or selected lines) directly below.
 */
export function duplicateBlockCommand(state: EditorState): TransactionSpec | null {
  const { from, to } = state.selection.main;
  const target =
    from !== to
      ? { from: state.doc.lineAt(from).from, to: state.doc.lineAt(to).to }
      : locateBlockAtCursor(state);

  const text = state.sliceDoc(target.from, target.to);
  if (!text.trim()) return null;

  const insert = `\n\n${text}`;
  return {
    changes: { from: target.to, to: target.to, insert },
    selection: { anchor: target.to + 2, head: target.to + 2 + text.length },
    scrollIntoView: true,
  };
}

/**
 * Deletes the current block (including any trailing blank line) atomically.
 */
export function deleteBlockCommand(state: EditorState): TransactionSpec | null {
  const target = locateBlockAtCursor(state);
  let delFrom = target.from;
  let delTo = target.to;

  // Consume trailing newlines up to next block
  while (delTo < state.doc.length && state.sliceDoc(delTo, delTo + 1) === '\n') {
    delTo++;
    if (delTo < state.doc.length && state.sliceDoc(delTo, delTo + 1) === '\n') {
      delTo++;
      break;
    }
  }
  if (delTo === state.doc.length && delFrom > 0) {
    while (delFrom > 0 && state.sliceDoc(delFrom - 1, delFrom) === '\n') {
      delFrom--;
    }
  }

  return {
    changes: { from: delFrom, to: delTo, insert: '' },
    selection: { anchor: Math.min(delFrom, state.doc.length - (delTo - delFrom)) },
    scrollIntoView: true,
  };
}

/**
 * Selects the entire active block or heading section.
 */
export function selectBlockCommand(state: EditorState): TransactionSpec | null {
  const target = locateBlockAtCursor(state);
  return {
    selection: { anchor: target.from, head: target.to },
    scrollIntoView: true,
  };
}

/**
 * Merges the current paragraph with the next paragraph separated by blank lines.
 */
export function mergeParagraphsCommand(state: EditorState): TransactionSpec | null {
  const head = state.selection.main.head;
  const currentLine = state.doc.lineAt(head);
  if (currentLine.text.trim() === '') return null;

  // Find end of current paragraph
  let endLine = currentLine.number;
  while (endLine < state.doc.lines && state.doc.line(endLine + 1).text.trim() !== '') {
    endLine++;
  }
  // Find start of next non-empty line
  let nextStart = endLine + 1;
  while (nextStart <= state.doc.lines && state.doc.line(nextStart).text.trim() === '') {
    nextStart++;
  }
  if (nextStart > state.doc.lines) return null;

  const gapFrom = state.doc.line(endLine).to;
  const gapTo = state.doc.line(nextStart).from;
  return {
    changes: { from: gapFrom, to: gapTo, insert: ' ' },
    selection: { anchor: gapFrom + 1 },
    scrollIntoView: true,
  };
}

/**
 * Splits the current paragraph at the cursor with a blank line.
 */
export function splitParagraphCommand(state: EditorState): TransactionSpec | null {
  const { from, to } = state.selection.main;
  const before = state.sliceDoc(Math.max(0, from - 2), from);
  const after = state.sliceDoc(to, Math.min(state.doc.length, to + 2));
  const insert = (before.endsWith('\n') ? '' : '\n\n') + (after.startsWith('\n') ? '' : '');
  const textToInsert = insert || '\n\n';
  return {
    changes: { from, to, insert: textToInsert },
    selection: { anchor: from + textToInsert.length },
    scrollIntoView: true,
  };
}

/**
 * Promotes (H3 -> H2) or demotes (H2 -> H3) an ATX heading on the current line.
 */
export function promoteOrDemoteHeadingCommand(
  state: EditorState,
  direction: 'promote' | 'demote'
): TransactionSpec | null {
  const line = state.doc.lineAt(state.selection.main.head);
  const match = line.text.match(/^(\s*)(#{1,6})(\s+)(.*)$/);

  if (!match) {
    if (direction === 'promote') {
      return {
        changes: { from: line.from, to: line.from, insert: '## ' },
        selection: { anchor: state.selection.main.head + 3 },
      };
    }
    return null;
  }

  const level = match[2].length;
  const nextLevel =
    direction === 'promote' ? Math.max(1, level - 1) : Math.min(6, level + 1);
  if (nextLevel === level) return null;

  const hashFrom = line.from + match[1].length;
  const hashTo = hashFrom + level;
  const delta = nextLevel - level;

  return {
    changes: { from: hashFrom, to: hashTo, insert: '#'.repeat(nextLevel) },
    selection: { anchor: Math.max(line.from, state.selection.main.head + delta) },
  };
}
