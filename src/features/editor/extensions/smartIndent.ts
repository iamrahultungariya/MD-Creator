import {
  ChangeSpec,
  EditorState,
  RangeSetBuilder,
  TransactionSpec,
} from '@codemirror/state';
import {
  Decoration,
  DecorationSet,
  EditorView,
  KeyBinding,
  ViewPlugin,
  ViewUpdate,
} from '@codemirror/view';
import { syntaxTree } from '@codemirror/language';
import { isTableLine } from '../../../utils/editorTableKeymap';

const LIST_LINE_RE = /^(\s*)([-*+]|\d+[.)])(\s+)(.*)$/;
const TASK_LINE_RE = /^(\s*)([-*+])(\s+\[[ xX]\])(\s+)(.*)$/;
const ORDERED_LINE_RE = /^(\s*)(\d+)([.)])(\s+)(.*)$/;
const BLOCKQUOTE_LINE_RE = /^(\s*>+)(\s?)(.*)$/;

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

/**
 * Checks whether Vim mode is active and NOT in insert mode (i.e. Normal/Visual/Replace).
 */
function isVimNonInsertMode(view: EditorView): boolean {
  return view.dom.querySelector('.cm-fat-cursor') !== null;
}

/**
 * Determines the CommonMark-compliant indent step for a list item based on its preceding sibling.
 * Ordered list parents require marker.length + 1 spaces (e.g. 3 for "1. "); bullets use 2 spaces.
 */
function getListIndentStep(state: EditorState, lineNumber: number): number {
  for (let n = lineNumber - 1; n >= 1; n--) {
    const prevText = state.doc.line(n).text;
    if (!prevText.trim()) continue;
    const orderedMatch = prevText.match(ORDERED_LINE_RE);
    if (orderedMatch) {
      return orderedMatch[2].length + orderedMatch[3].length + 1;
    }
    return 2;
  }
  return 2;
}

/**
 * Checks if a line is a Markdown list item (bullet, ordered, or task).
 */
export function isListLine(text: string): boolean {
  return (
    TASK_LINE_RE.test(text) ||
    LIST_LINE_RE.test(text) ||
    /^\s*([-*+]|\d+[.)])\s*$/.test(text)
  );
}

/**
 * Checks if a line is a Markdown blockquote.
 */
export function isBlockquoteLine(text: string): boolean {
  return BLOCKQUOTE_LINE_RE.test(text);
}

/**
 * Computes a single atomic TransactionSpec for smart Markdown indentation (Tab).
 * Returns null if the cursor is on a table line (yielding to table navigation).
 */
export function computeSmartIndentTransaction(
  state: EditorState
): TransactionSpec | null {
  const sel = state.selection.main;
  const startLine = state.doc.lineAt(sel.from);
  const endLine = state.doc.lineAt(sel.to);

  // Yield to table keymap when on a table line
  if (isTableLine(startLine.text) || isTableLine(endLine.text)) {
    return null;
  }

  const isMultiLine = startLine.number !== endLine.number;

  // Single cursor on plain prose (not list, not blockquote): insert 2 spaces at cursor
  if (!isMultiLine && sel.empty) {
    const lineText = startLine.text;
    const inCode = isInsideCodeOrTable(state, sel.head);
    if (!inCode && isListLine(lineText)) {
      const step = getListIndentStep(state, startLine.number);
      const spaces = ' '.repeat(step);
      return {
        changes: { from: startLine.from, to: startLine.from, insert: spaces },
        selection: { anchor: sel.head + step },
      };
    }
    if (!inCode && isBlockquoteLine(lineText)) {
      const match = lineText.match(BLOCKQUOTE_LINE_RE);
      if (match) {
        const insertPos = startLine.from + match[1].length;
        const insertText = match[2] ? ' >' : ' > ';
        return {
          changes: { from: insertPos, to: insertPos, insert: insertText },
          selection: { anchor: sel.head + insertText.length },
        };
      }
    }
    return {
      changes: { from: sel.from, to: sel.to, insert: '  ' },
      selection: { anchor: sel.from + 2 },
    };
  }

  // Multi-line selection (or non-empty single-line selection): indent all spanned lines atomically
  const changes: { from: number; to: number; insert: string }[] = [];
  let firstLineDelta = 0;
  let totalDelta = 0;

  for (let lineNum = startLine.number; lineNum <= endLine.number; lineNum++) {
    const line = state.doc.line(lineNum);
    // Preserve completely blank lines in multi-line selections
    if (isMultiLine && line.text.trim() === '') {
      continue;
    }

    const inCode = isInsideCodeOrTable(state, line.from);
    let insertPos = line.from;
    let insertStr = '  ';

    if (!inCode && isListLine(line.text)) {
      const step = getListIndentStep(state, lineNum);
      insertStr = ' '.repeat(step);
    } else if (!inCode && isBlockquoteLine(line.text)) {
      const match = line.text.match(BLOCKQUOTE_LINE_RE);
      if (match) {
        insertPos = line.from + match[1].length;
        insertStr = match[2] ? ' >' : ' > ';
      }
    }

    changes.push({ from: insertPos, to: insertPos, insert: insertStr });
    if (lineNum === startLine.number) {
      firstLineDelta = insertStr.length;
    }
    totalDelta += insertStr.length;
  }

  if (changes.length === 0) {
    return {
      changes: { from: sel.from, to: sel.to, insert: '  ' },
      selection: { anchor: sel.from + 2 },
    };
  }

  const newFrom = sel.from + firstLineDelta;
  const newTo = sel.to + totalDelta;

  return {
    changes,
    selection: {
      anchor: sel.anchor <= sel.head ? newFrom : newTo,
      head: sel.anchor <= sel.head ? newTo : newFrom,
    },
  };
}

/**
 * Computes a single atomic TransactionSpec for smart Markdown outdentation (Shift+Tab).
 * Returns null if the cursor is on a table line (yielding to table navigation).
 */
export function computeSmartOutdentTransaction(
  state: EditorState
): TransactionSpec | null {
  const sel = state.selection.main;
  const startLine = state.doc.lineAt(sel.from);
  const endLine = state.doc.lineAt(sel.to);

  // Yield to table keymap when on a table line
  if (isTableLine(startLine.text) || isTableLine(endLine.text)) {
    return null;
  }

  const changes: { from: number; to: number; insert: string }[] = [];
  let firstLineRemoved = 0;
  let totalRemoved = 0;

  for (let lineNum = startLine.number; lineNum <= endLine.number; lineNum++) {
    const line = state.doc.line(lineNum);
    const text = line.text;
    if (!text) continue;

    const inCode = isInsideCodeOrTable(state, line.from);
    let removeFrom = line.from;
    let removeCount = 0;

    if (!inCode && isBlockquoteLine(text) && !/^\s+/.test(text)) {
      // Remove one blockquote level: "> > foo" -> "> foo", ">> foo" -> "> foo", "> foo" -> "foo"
      const adjacentMatch = text.match(/^(\s*>)(?=>)/);
      if (adjacentMatch) {
        removeFrom = line.from;
        removeCount = adjacentMatch[1].length;
      } else {
        const singleMatch = text.match(/^(\s*>\s?)(.*)$/);
        if (singleMatch) {
          removeFrom = line.from;
          removeCount = singleMatch[1].length;
        }
      }
    } else {
      // Remove leading spaces (up to 3 for ordered list items with >=3 spaces, else up to 2; or 1 tab)
      if (text.startsWith('\t')) {
        removeCount = 1;
      } else {
        const leadingSpaces = text.match(/^ +/)?.[0].length ?? 0;
        const maxRemove =
          !inCode && ORDERED_LINE_RE.test(text) && leadingSpaces >= 3 ? 3 : 2;
        removeCount = Math.min(leadingSpaces, maxRemove);
      }
    }

    if (removeCount > 0) {
      changes.push({
        from: removeFrom,
        to: removeFrom + removeCount,
        insert: '',
      });
      if (lineNum === startLine.number) {
        firstLineRemoved = removeCount;
      }
      totalRemoved += removeCount;
    }
  }

  if (changes.length === 0) {
    return null;
  }

  const newFrom = Math.max(startLine.from, sel.from - firstLineRemoved);
  const newTo = Math.max(newFrom, sel.to - totalRemoved);

  return {
    changes,
    selection: sel.empty
      ? { anchor: newFrom }
      : {
          anchor: sel.anchor <= sel.head ? newFrom : newTo,
          head: sel.anchor <= sel.head ? newTo : newFrom,
        },
  };
}

/**
 * CodeMirror 6 keybindings for Smart Markdown Indentation (Tab / Shift-Tab).
 */
export function createSmartIndentKeymap(
  getRenumberChanges?: (nextState: EditorState) => ChangeSpec[]
): KeyBinding[] {
  const dispatchWithRenumber = (view: EditorView, spec: TransactionSpec) => {
    if (getRenumberChanges) {
      const nextState = view.state.update(spec).state;
      const renumberChanges = getRenumberChanges(nextState);
      if (renumberChanges.length > 0) {
        view.dispatch(spec, { changes: renumberChanges, sequential: true });
        return;
      }
    }
    view.dispatch(spec);
  };

  return [
    {
      key: 'Tab',
      run: (view: EditorView) => {
        if (isVimNonInsertMode(view)) return false;
        const spec = computeSmartIndentTransaction(view.state);
        if (!spec) return false;
        dispatchWithRenumber(view, spec);
        return true;
      },
    },
    {
      key: 'Shift-Tab',
      run: (view: EditorView) => {
        if (isVimNonInsertMode(view)) return false;
        const spec = computeSmartOutdentTransaction(view.state);
        if (!spec) return false;
        dispatchWithRenumber(view, spec);
        return true;
      },
    },
  ];
}

/**
 * Incremental ViewPlugin rendering subtle vertical indentation guides for nested lists and blockquotes.
 * Only inspects visible ranges in the viewport.
 */
export function createIndentGuidesExtension(enabled: boolean) {
  if (!enabled) return [];

  const guideTheme = EditorView.baseTheme({
    '.cm-indent-guide-line': {
      backgroundRepeat: 'no-repeat',
    },
    '&light .cm-indent-guide-line': {
      '--cm-indent-guide': 'rgba(115, 115, 115, 0.18)',
    },
    '&dark .cm-indent-guide-line': {
      '--cm-indent-guide': 'rgba(212, 212, 212, 0.14)',
    },
  });

  const guidePlugin = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        const doc = view.state.doc;

        for (const { from, to } of view.visibleRanges) {
          let pos = from;
          while (pos <= to && pos <= doc.length) {
            const line = doc.lineAt(pos);
            const leadingMatch = line.text.match(/^( +)/);
            if (leadingMatch) {
              const spaces = leadingMatch[1].length;
              const levels = Math.floor(spaces / 2);
              if (levels > 0) {
                const gradients: string[] = [];
                for (let i = 0; i < levels; i++) {
                  const offsetCh = i * 2;
                  gradients.push(
                    `linear-gradient(to right, transparent calc(2px + ${offsetCh}ch), var(--cm-indent-guide, rgba(128,128,128,0.18)) calc(2px + ${offsetCh}ch), var(--cm-indent-guide, rgba(128,128,128,0.18)) calc(2px + ${offsetCh}ch + 1px), transparent calc(2px + ${offsetCh}ch + 1px))`
                  );
                }
                builder.add(
                  line.from,
                  line.from,
                  Decoration.line({
                    class: 'cm-indent-guide-line',
                    attributes: {
                      style: `background-image: ${gradients.join(', ')}`,
                    },
                  })
                );
              }
            }
            if (line.to >= doc.length) break;
            pos = line.to + 1;
          }
        }

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );

  return [guideTheme, guidePlugin];
}
