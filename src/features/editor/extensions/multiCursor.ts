import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import {
  moveLineUp,
  moveLineDown,
  selectLine,
  deleteLine,
} from '@codemirror/commands';
import {
  selectNextOccurrence,
  selectSelectionMatches,
} from '@codemirror/search';
import { moveBlockOrSectionCommand } from './blockManipulation';

function isVimNonInsertMode(view: EditorView): boolean {
  return view.dom.querySelector('.cm-fat-cursor') !== null;
}

/**
 * Multi-cursor and line-manipulation keybindings and click-to-add-cursor extension.
 * Respects Vim mode by yielding when Vim is in NORMAL / VISUAL / REPLACE mode.
 */
export function createMultiCursorExtensions() {
  return [
    EditorState.allowMultipleSelections.of(true),
    EditorView.clickAddsSelectionRange.of((event) => event.altKey),
    keymap.of([
      {
        key: 'Mod-d',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return selectNextOccurrence(view);
        },
      },
      {
        key: 'Mod-Shift-l',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return selectSelectionMatches(view);
        },
      },
      {
        key: 'Mod-l',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return selectLine(view);
        },
      },
      {
        key: 'Mod-Shift-k',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return deleteLine(view);
        },
      },
      {
        key: 'Alt-ArrowUp',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return moveLineUp(view);
        },
      },
      {
        key: 'Alt-ArrowDown',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          return moveLineDown(view);
        },
      },
      {
        key: 'Alt-Shift-ArrowUp',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          const spec = moveBlockOrSectionCommand(view.state, 'up');
          if (!spec) return false;
          view.dispatch(spec);
          return true;
        },
      },
      {
        key: 'Alt-Shift-ArrowDown',
        run: (view) => {
          if (isVimNonInsertMode(view)) return false;
          const spec = moveBlockOrSectionCommand(view.state, 'down');
          if (!spec) return false;
          view.dispatch(spec);
          return true;
        },
      },
    ]),
  ];
}
