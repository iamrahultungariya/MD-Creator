import {
  Annotation,
  ChangeSpec,
  EditorState,
  Text,
  TransactionSpec,
} from '@codemirror/state';
import { EditorView, KeyBinding } from '@codemirror/view';
import { syntaxTree } from '@codemirror/language';
import { isTableLine } from '../../../utils/editorTableKeymap';

export type ListKind = 'bullet' | 'ordered' | 'task';

export interface ParsedListLine {
  kind: ListKind;
  indent: string;
  marker: string;
  delimiter?: '.' | ')';
  number?: number;
  checked?: boolean;
  prefixLength: number;
  content: string;
}

const TASK_RE = /^(\s*)([-*+])\s+\[([ xX])\](?:\s+(.*)|(\s*))$/;
const ORDERED_RE = /^(\s*)(\d+)([.)])(?:\s+(.*)|(\s*))$/;
const BULLET_RE = /^(\s*)([-*+])(?:\s+(.*)|(\s*))$/;

const renumberSkipAnnotation = Annotation.define<boolean>();

/**
 * Checks whether the cursor position is inside a fenced/indented code block or table AST node.
 */
function isInsideCodeOrTable(state: EditorState, pos: number): boolean {
  const tree = syntaxTree(state);
  let node = tree.resolveInner(pos, -1);
  while (node) {
    if (
      node.name === 'FencedCode' ||
      node.name === 'CodeBlock' ||
      node.name === 'Table'
    ) {
      return true;
    }
    if (!node.parent) break;
    node = node.parent;
  }
  return false;
}

function isVimNonInsertMode(view: EditorView): boolean {
  return view.dom.querySelector('.cm-fat-cursor') !== null;
}

/**
 * Parses a single line of Markdown into its list structure, or returns null if not a list item.
 */
export function parseListLine(text: string): ParsedListLine | null {
  const taskMatch = text.match(TASK_RE);
  if (taskMatch) {
    const indent = taskMatch[1];
    const marker = taskMatch[2];
    const checked = taskMatch[3].toLowerCase() === 'x';
    const content = taskMatch[4] ?? '';
    const prefixMatch = text.match(/^(\s*[-*+]\s+\[[ xX]\]\s*)/);
    return {
      kind: 'task',
      indent,
      marker,
      checked,
      prefixLength: prefixMatch ? prefixMatch[1].length : text.length,
      content,
    };
  }

  const orderedMatch = text.match(ORDERED_RE);
  if (orderedMatch) {
    const indent = orderedMatch[1];
    const num = parseInt(orderedMatch[2], 10);
    const delimiter = orderedMatch[3] as '.' | ')';
    const content = orderedMatch[4] ?? '';
    const prefixMatch = text.match(/^(\s*\d+[.)]\s*)/);
    return {
      kind: 'ordered',
      indent,
      marker: orderedMatch[2] + delimiter,
      delimiter,
      number: num,
      prefixLength: prefixMatch ? prefixMatch[1].length : text.length,
      content,
    };
  }

  const bulletMatch = text.match(BULLET_RE);
  if (bulletMatch) {
    // Require at least one space after marker so "---" or "-" alone isn't treated as a list item
    if (!/^\s*[-*+]\s/.test(text)) return null;
    const indent = bulletMatch[1];
    const marker = bulletMatch[2];
    const content = bulletMatch[3] ?? '';
    const prefixMatch = text.match(/^(\s*[-*+]\s+)/);
    return {
      kind: 'bullet',
      indent,
      marker,
      prefixLength: prefixMatch ? prefixMatch[1].length : text.length,
      content,
    };
  }

  return null;
}

/**
 * Incrementally computes minimal ChangeSpecs to renumber contiguous ordered list blocks
 * around the given 1-based seed line numbers.
 */
export function computeOrderedListRenumberChanges(
  doc: Text,
  seedLineNumbers: number[]
): ChangeSpec[] {
  if (seedLineNumbers.length === 0 || doc.lines === 0) return [];

  // Find contiguous non-blank list regions containing any seed line
  const visitedRegions = new Set<string>();
  const changes: ChangeSpec[] = [];

  for (const rawSeed of seedLineNumbers) {
    const seed = Math.max(1, Math.min(rawSeed, doc.lines));

    // Expand upward and downward while lines are list items (or indented continuation)
    let regionStart = seed;
    while (regionStart > 1) {
      const prevText = doc.line(regionStart - 1).text;
      if (prevText.trim() === '' || (!parseListLine(prevText) && !/^\s+\S/.test(prevText))) {
        break;
      }
      regionStart--;
    }

    let regionEnd = seed;
    while (regionEnd < doc.lines) {
      const nextText = doc.line(regionEnd + 1).text;
      if (nextText.trim() === '' || (!parseListLine(nextText) && !/^\s+\S/.test(nextText))) {
        break;
      }
      regionEnd++;
    }

    const regionKey = `${regionStart}:${regionEnd}`;
    if (visitedRegions.has(regionKey)) continue;
    visitedRegions.add(regionKey);

    // Track current counter per indent level within this contiguous list region
    const counters = new Map<number, number>();

    for (let ln = regionStart; ln <= regionEnd; ln++) {
      const line = doc.line(ln);
      const parsed = parseListLine(line.text);
      if (!parsed) continue;

      const indentLen = parsed.indent.length;

      // Clear deeper indent counters when we return to a shallower level
      for (const depth of Array.from(counters.keys())) {
        if (depth > indentLen) {
          counters.delete(depth);
        }
      }

      if (parsed.kind === 'ordered') {
        const nextNum = (counters.get(indentLen) ?? 0) + 1;
        counters.set(indentLen, nextNum);

        if (parsed.number !== nextNum) {
          const numFrom = line.from + indentLen;
          const numTo = numFrom + String(parsed.number).length;
          changes.push({
            from: numFrom,
            to: numTo,
            insert: String(nextNum),
          });
        }
      } else {
        // Bullet/task item at this indent breaks an ordered list at the same indent
        counters.delete(indentLen);
      }
    }
  }

  return changes;
}

/**
 * Computes a single atomic TransactionSpec for Enter inside a Markdown list.
 * - Non-empty item: continues list (with n+1 for ordered, [ ] for task), splitting text at cursor,
 *   and renumbers subsequent contiguous ordered list items.
 * - Empty nested item: outdents one level.
 * - Empty root item: exits list and renumbers any remaining ordered list items.
 */
export function computeSmartListEnterTransaction(
  state: EditorState
): TransactionSpec | null {
  const sel = state.selection.main;
  if (!sel.empty) return null;

  const head = sel.head;
  const line = state.doc.lineAt(head);
  if (isTableLine(line.text) || isInsideCodeOrTable(state, head)) {
    return null;
  }

  const parsed = parseListLine(line.text);
  if (!parsed) return null;

  const offsetInLine = head - line.from;
  // If cursor is before the list marker (e.g. at column 0 before "- "), let default Enter work
  if (offsetInLine < parsed.indent.length + 1) {
    return null;
  }

  const isEmptyItem = parsed.content.trim() === '';

  // Case 1: Empty list item -> outdent if nested, or exit list if root
  if (isEmptyItem) {
    if (parsed.indent.length >= 2) {
      const removeCount = parsed.kind === 'ordered' && parsed.indent.length >= 3 ? 3 : 2;
      const newIndent = parsed.indent.slice(removeCount);
      let newPrefix = '';
      if (parsed.kind === 'task') {
        newPrefix = `${newIndent}${parsed.marker} [ ] `;
      } else if (parsed.kind === 'ordered') {
        newPrefix = `${newIndent}${parsed.number ?? 1}${parsed.delimiter ?? '.'} `;
      } else {
        newPrefix = `${newIndent}${parsed.marker} `;
      }

      const nextDoc = state.doc.replace(
        line.from,
        line.to,
        Text.of([newPrefix])
      );
      const renumberChanges = computeOrderedListRenumberChanges(nextDoc, [line.number]);

      const allChanges: ChangeSpec[] = [
        { from: line.from, to: line.to, insert: newPrefix },
      ];
      // Map renumber changes back? Easier: compute on nextDoc and use sequential or single doc replacement?
      // Since line.from..line.to changed length, if we compute renumber on nextDoc we can apply sequentially
      // or adjust offsets. Let's adjust offsets cleanly:
      const delta = newPrefix.length - (line.to - line.from);
      for (const ch of renumberChanges as { from: number; to: number; insert: string }[]) {
        if (ch.from >= line.from && ch.to <= line.from + newPrefix.length) {
          // Change is on the current line itself: update newPrefix directly!
          const localFrom = ch.from - line.from;
          const localTo = ch.to - line.from;
          newPrefix = newPrefix.slice(0, localFrom) + ch.insert + newPrefix.slice(localTo);
          allChanges[0] = { from: line.from, to: line.to, insert: newPrefix };
        } else {
          allChanges.push({
            from: ch.from > line.from + newPrefix.length ? ch.from - delta : ch.from,
            to: ch.to > line.from + newPrefix.length ? ch.to - delta : ch.to,
            insert: ch.insert,
          });
        }
      }

      return {
        changes: allChanges,
        selection: { anchor: line.from + newPrefix.length },
      };
    }

    // Empty root item: exit list by clearing the line
    return {
      changes: { from: line.from, to: line.to, insert: '' },
      selection: { anchor: line.from },
    };
  }

  // Case 2: Non-empty item -> insert new item below (splitting text at cursor if in middle)
  const effectiveOffset = Math.max(offsetInLine, parsed.prefixLength);
  const splitPos = line.from + effectiveOffset;
  const trailingText = state.doc.sliceString(splitPos, line.to);

  let nextPrefix = '';
  if (parsed.kind === 'task') {
    nextPrefix = `${parsed.indent}${parsed.marker} [ ] `;
  } else if (parsed.kind === 'ordered') {
    const nextNum = (parsed.number ?? 1) + 1;
    nextPrefix = `${parsed.indent}${nextNum}${parsed.delimiter ?? '.'} `;
  } else {
    nextPrefix = `${parsed.indent}${parsed.marker} `;
  }

  const insertStr = `\n${nextPrefix}${trailingText}`;
  const changes: ChangeSpec[] = [{ from: splitPos, to: line.to, insert: insertStr }];

  // Renumber any following contiguous ordered list items after the newly inserted line
  if (parsed.kind === 'ordered') {
    const nextDoc = state.doc.replace(splitPos, line.to, Text.of(['', `${nextPrefix}${trailingText}`]));
    const renumberChanges = computeOrderedListRenumberChanges(nextDoc, [line.number + 1]);
    const insertedDelta = insertStr.length - (line.to - splitPos);
    for (const ch of renumberChanges as { from: number; to: number; insert: string }[]) {
      // Only apply changes to lines strictly below the newly inserted line
      if (ch.from > splitPos + insertStr.length) {
        changes.push({
          from: ch.from - insertedDelta,
          to: ch.to - insertedDelta,
          insert: ch.insert,
        });
      }
    }
  }

  return {
    changes,
    selection: { anchor: splitPos + 1 + nextPrefix.length },
  };
}

/**
 * Computes an atomic TransactionSpec to convert the current line or selected lines
 * between bullet, ordered, and task lists (or toggle back to plain text if already targetKind).
 */
export function computeConvertListTransaction(
  state: EditorState,
  targetKind: ListKind
): TransactionSpec | null {
  const sel = state.selection.main;
  const startLine = state.doc.lineAt(sel.from);
  const endLine = state.doc.lineAt(sel.to);

  const lineInfos: {
    line: ReturnType<Text['line']>;
    parsed: ParsedListLine | null;
    indent: string;
    content: string;
  }[] = [];

  for (let ln = startLine.number; ln <= endLine.number; ln++) {
    const line = state.doc.line(ln);
    if (startLine.number !== endLine.number && line.text.trim() === '') {
      continue;
    }
    const parsed = parseListLine(line.text);
    const leadingSpaces = line.text.match(/^(\s*)/)?.[1] ?? '';
    lineInfos.push({
      line,
      parsed,
      indent: parsed ? parsed.indent : leadingSpaces,
      content: parsed ? parsed.content : line.text.slice(leadingSpaces.length),
    });
  }

  if (lineInfos.length === 0) return null;

  const allAlreadyTarget = lineInfos.every(
    (info) => info.parsed?.kind === targetKind
  );

  let orderedCounter = 1;
  const changes: ChangeSpec[] = [];
  let cursorTarget = sel.head;

  for (let i = 0; i < lineInfos.length; i++) {
    const { line, indent, content } = lineInfos[i];
    let replacement: string;

    if (allAlreadyTarget) {
      // Toggle off to plain text
      replacement = `${indent}${content}`;
    } else if (targetKind === 'bullet') {
      replacement = `${indent}- ${content}`;
    } else if (targetKind === 'task') {
      replacement = `${indent}- [ ] ${content}`;
    } else {
      replacement = `${indent}${orderedCounter}. ${content}`;
      orderedCounter++;
    }

    changes.push({ from: line.from, to: line.to, insert: replacement });
    if (i === lineInfos.length - 1 && sel.empty) {
      cursorTarget = line.from + replacement.length;
    }
  }

  return {
    changes,
    selection: sel.empty ? { anchor: cursorTarget } : undefined,
    annotations: renumberSkipAnnotation.of(true),
  };
}

/**
 * Transaction filter that automatically renumbers contiguous ordered lists
 * whenever a user deletes lines/items (Backspace, Delete, Cut, Vim dd).
 * Runs incrementally on changed ranges and folds into the same atomic undo step.
 */
export const orderedListAutoRenumberFilter = EditorState.transactionFilter.of(
  (tr) => {
    if (!tr.docChanged) return tr;
    if (tr.isUserEvent('undo') || tr.isUserEvent('redo')) return tr;
    if (tr.annotation(renumberSkipAnnotation)) return tr;
    if (!tr.isUserEvent('delete')) return tr;

    const seedLines = new Set<number>();
    tr.changes.iterChangedRanges((_fromA, _toA, fromB, toB) => {
      const startLn = tr.newDoc.lineAt(Math.min(fromB, tr.newDoc.length)).number;
      const endLn = tr.newDoc.lineAt(Math.min(toB, tr.newDoc.length)).number;
      for (let ln = Math.max(1, startLn - 1); ln <= Math.min(tr.newDoc.lines, endLn + 1); ln++) {
        if (parseListLine(tr.newDoc.line(ln).text)?.kind === 'ordered') {
          seedLines.add(ln);
        }
      }
    });

    if (seedLines.size === 0) return tr;

    const renumberChanges = computeOrderedListRenumberChanges(
      tr.newDoc,
      Array.from(seedLines)
    );
    if (renumberChanges.length === 0) return tr;

    return [
      tr,
      {
        changes: renumberChanges,
        sequential: true,
        annotations: renumberSkipAnnotation.of(true),
      },
    ];
  }
);

/**
 * CodeMirror 6 keybindings for Smart Markdown Lists (Enter continuation & exit).
 */
export function createSmartListKeymap(): KeyBinding[] {
  return [
    {
      key: 'Enter',
      run: (view: EditorView) => {
        if (isVimNonInsertMode(view)) return false;
        const spec = computeSmartListEnterTransaction(view.state);
        if (!spec) return false;
        view.dispatch(spec);
        return true;
      },
    },
  ];
}

/**
 * Helper to renumber ordered lists around the current selection after Tab/Shift-Tab indentation.
 */
export function renumberOrderedListsAtSelection(view: EditorView): void {
  const sel = view.state.selection.main;
  const startLn = view.state.doc.lineAt(sel.from).number;
  const endLn = view.state.doc.lineAt(sel.to).number;
  const seeds: number[] = [];
  for (let ln = Math.max(1, startLn - 1); ln <= Math.min(view.state.doc.lines, endLn + 1); ln++) {
    seeds.push(ln);
  }
  const changes = computeOrderedListRenumberChanges(view.state.doc, seeds);
  if (changes.length > 0) {
    view.dispatch({
      changes,
      annotations: renumberSkipAnnotation.of(true),
    });
  }
}
