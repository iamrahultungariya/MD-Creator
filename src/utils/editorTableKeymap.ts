import { EditorView, KeyBinding } from '@codemirror/view';
import { computeTableTabTransaction } from '../features/editor/extensions/tableEditor';

/**
 * Checks if a given line text represents a Markdown table row or separator.
 */
export function isTableLine(text: string): boolean {
  return /^\s*\|.*\|\s*$/.test(text);
}

/**
 * Counts the number of columns in a markdown table row line.
 */
export function countColumns(lineText: string): number {
  let clean = lineText.trim();
  if (clean.startsWith('|')) clean = clean.slice(1);
  if (clean.endsWith('|')) clean = clean.slice(0, -1);
  return clean.split('|').length;
}

function isVimNonInsertMode(view: EditorView): boolean {
  return view.dom.querySelector('.cm-fat-cursor') !== null;
}

/**
 * Creates CodeMirror keybindings for smart Markdown table navigation (Tab, Shift-Tab, Enter)
 * with automatic column width alignment.
 */
export function createTableKeybindings(): KeyBinding[] {
  return [
    {
      key: 'Tab',
      run: (view: EditorView) => {
        if (isVimNonInsertMode(view)) return false;
        const spec = computeTableTabTransaction(view.state, 'next');
        if (!spec) return false;
        view.dispatch(spec);
        return true;
      },
    },
    {
      key: 'Shift-Tab',
      run: (view: EditorView) => {
        if (isVimNonInsertMode(view)) return false;
        const spec = computeTableTabTransaction(view.state, 'prev');
        if (!spec) return false;
        view.dispatch(spec);
        return true;
      },
    },
    {
      key: 'Enter',
      run: (view: EditorView) => {
        const state = view.state;
        const head = state.selection.main.head;
        const line = state.doc.lineAt(head);

        if (!isTableLine(line.text)) return false;

        // Check if the current line is an empty table row (|   |   |)
        let clean = line.text.trim();
        if (clean.startsWith('|')) clean = clean.slice(1);
        if (clean.endsWith('|')) clean = clean.slice(0, -1);
        const cells = clean.split('|').map((c) => c.trim());
        const isEmptyRow = cells.every((c) => c === '');

        if (isEmptyRow) {
          // Replace empty row with an empty line (exits table cleanly)
          view.dispatch({
            changes: { from: line.from, to: line.to, insert: '' },
            selection: { anchor: line.from },
          });
          return true;
        }

        // Insert a new row below current row
        const colCount = cells.length;
        const newRowText = '\n| ' + Array(colCount).fill(' ').join(' | ') + ' |';
        const insertPos = line.to;

        view.dispatch({
          changes: { from: insertPos, insert: newRowText },
          selection: { anchor: insertPos + 3 },
        });
        return true;
      },
    },
  ];
}
