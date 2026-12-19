import type { LintIssue } from '../extensions/markdownLinter';

export type EditorCommandId =
  | 'indent-line'
  | 'outdent-line'
  | 'convert-list-bullet'
  | 'convert-list-ordered'
  | 'convert-list-task'
  | 'format-document'
  | 'paste-plain'
  | 'paste-raw'
  | 'paste-as-code'
  | 'lint-fix-all'
  | 'block-move-up'
  | 'block-move-down'
  | 'block-duplicate'
  | 'block-delete'
  | 'block-select'
  | 'paragraph-merge'
  | 'paragraph-split'
  | 'heading-promote'
  | 'heading-demote'
  | 'table-insert-row-above'
  | 'table-insert-row-below'
  | 'table-delete-row'
  | 'table-insert-col-left'
  | 'table-insert-col-right'
  | 'table-delete-col'
  | 'table-move-row-up'
  | 'table-move-row-down'
  | 'table-move-col-left'
  | 'table-move-col-right'
  | 'table-align-left'
  | 'table-align-center'
  | 'table-align-right';

export interface CodeMirrorEditorHandle {
  focus: () => void;
  getValue: () => string;
  setValue: (val: string, preserveViewport?: boolean) => void;
  getSelection: () => string;
  replaceSelection: (text: string) => void;
  setCursor: (offset: number) => void;
  setSelectionRange: (from: number, to: number) => void;
  scrollToLine: (lineIndex: number) => void;
  getDOMNode: () => HTMLElement | null;
  getSelectionStart: () => number;
  getSelectionEnd: () => number;
  getScrollDOM: () => HTMLElement | null;
  scrollToRatio: (ratio: number) => void;
  getScrollRatio: () => number;
  getLineAtScrollTop: () => number;
  scrollToSourceLine: (line: number) => void;
  getCaretCoords: () => { left: number; top: number; bottom: number } | null;
  flush: () => void;
  runEditorCommand: (command: EditorCommandId) => void;
  applyLintQuickFix: (issue: LintIssue) => void;
}

export interface CodeMirrorEditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (pos: { line: number; col: number; offset: number }) => void;
  onSlashTrigger?: (query: string, pos: number) => void;
  onScroll?: (event: Event, scrollDOM: HTMLElement) => void;
  showLineNumbers?: boolean;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  onPasteImage?: (file: File) => void;
  onDropImage?: (file: File) => void;
  onKeyDown?: (e: KeyboardEvent) => boolean | void;
  onToast?: (message: string) => void;
  onVimModeChange?: (mode: 'NORMAL' | 'INSERT' | 'VISUAL' | 'REPLACE') => void;
  onLintIssuesChange?: (issues: LintIssue[]) => void;
  editorRef?: React.RefObject<CodeMirrorEditorHandle | null>;
}
