import React, { useEffect, useRef, useImperativeHandle, useCallback } from 'react';
import { 
  EditorView, 
  lineNumbers, 
  highlightActiveLineGutter, 
  highlightActiveLine, 
  keymap, 
  placeholder as cmPlaceholder, 
  drawSelection, 
  ViewUpdate 
} from '@codemirror/view';
import { EditorState, Compartment, Prec } from '@codemirror/state';
import { markdown, markdownKeymap } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { closeBrackets } from '@codemirror/autocomplete';
import { useThemeStore } from '../../../stores/useThemeStore';
import { usePreferencesStore } from '../../../stores/usePreferencesStore';
import { getThemeExtensions } from '../utils/codeMirrorThemes';
import { createTableKeybindings } from '../../../utils/editorTableKeymap';
import {
  createSmartIndentKeymap,
  createIndentGuidesExtension,
  computeSmartIndentTransaction,
  computeSmartOutdentTransaction,
} from '../extensions/smartIndent';
import {
  createSmartListKeymap,
  orderedListAutoRenumberFilter,
  computeOrderedListRenumberChanges,
  computeConvertListTransaction,
} from '../extensions/smartLists';
import {
  insertTableRowCommand,
  deleteTableRowCommand,
  insertTableColumnCommand,
  deleteTableColumnCommand,
  moveTableRowCommand,
  moveTableColumnCommand,
  setTableAlignmentCommand,
} from '../extensions/tableEditor';
import { computeFormatMarkdownTransaction } from '../services/markdownFormatter';
import {
  createSmartPasteKeymap,
  executeClipboardPasteMode,
} from '../extensions/smartPaste';
import {
  createMarkdownLinterExtension,
  computeFixAllLintTransaction,
  LintIssue,
} from '../extensions/markdownLinter';
import {
  moveBlockOrSectionCommand,
  duplicateBlockCommand,
  deleteBlockCommand,
  selectBlockCommand,
  mergeParagraphsCommand,
  splitParagraphCommand,
  promoteOrDemoteHeadingCommand,
} from '../extensions/blockManipulation';
import { createMultiCursorExtensions } from '../extensions/multiCursor';
import { 
  createFocusDimmingExtension, 
  getEditorTypographyTheme, 
  highlightViewPlugin 
} from '../utils/editorExtensions';
import { createEditorDomEventHandlers } from '../utils/editorDomHandlers';
import { CodeMirrorEditorHandle, CodeMirrorEditorProps, EditorCommandId } from '../types/editorComponentTypes';
import { syncChartFieldsForTypeInSource } from '../../live-blocks/charts/chartParser';
import type { ChartType } from '../../live-blocks/types';

export type { CodeMirrorEditorHandle, CodeMirrorEditorProps };

export const CodeMirrorEditor: React.FC<CodeMirrorEditorProps> = ({
  value,
  onChange,
  onCursorChange,
  onSlashTrigger,
  onScroll,
  showLineNumbers = false,
  placeholder = 'Start writing your document...',
  className = '',
  autoFocus = true,
  onPasteImage,
  onDropImage,
  onKeyDown,
  onToast,
  onVimModeChange,
  onLintIssuesChange,
  editorRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const isDark = useThemeStore((s) => s.isDark);
  const fontFamily = usePreferencesStore((s) => s.fontFamily);
  const fontSize = usePreferencesStore((s) => s.fontSize);
  const lineHeight = usePreferencesStore((s) => s.lineHeight);
  const wordWrap = usePreferencesStore((s) => s.wordWrap);
  const showIndentGuides = usePreferencesStore((s) => s.showIndentGuides);
  const lintEnabled = usePreferencesStore((s) => s.lintEnabled);
  const lintRules = usePreferencesStore((s) => s.lintRules);
  const prefLineNumbers = usePreferencesStore((s) => s.lineNumbers);
  const autoCloseBrackets = usePreferencesStore((s) => s.autoCloseBrackets);
  const typewriterMode = usePreferencesStore((s) => s.typewriterMode);
  const focusMode = usePreferencesStore((s) => s.focusMode);
  const keymapMode = usePreferencesStore((s) => s.keymapMode);

  const onVimModeChangeRef = useRef(onVimModeChange);
  onVimModeChangeRef.current = onVimModeChange;
  const typewriterModeRef = useRef(typewriterMode);
  typewriterModeRef.current = typewriterMode;
  const focusModeRef = useRef(focusMode);
  focusModeRef.current = focusMode;

  // Compartments for dynamic reconfiguration without destroying state
  const lineNumbersCompartment = useRef(new Compartment());
  const themeCompartment = useRef(new Compartment());
  const typographyCompartment = useRef(new Compartment());
  const wrapCompartment = useRef(new Compartment());
  const indentGuidesCompartment = useRef(new Compartment());
  const closeBracketsCompartment = useRef(new Compartment());
  const vimCompartment = useRef(new Compartment());
  const focusDimmingCompartment = useRef(new Compartment());

  // Avoid recreating editor or full doc re-parsing on typing
  const lastInternalDocRef = useRef<string>(value);
  const isExternalDispatchRef = useRef<boolean>(false);

  // Keep latest callbacks in refs to avoid recreating editor on prop changes
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onCursorChangeRef = useRef(onCursorChange);
  onCursorChangeRef.current = onCursorChange;
  const onSlashTriggerRef = useRef(onSlashTrigger);
  onSlashTriggerRef.current = onSlashTrigger;
  const onScrollRef = useRef(onScroll);
  onScrollRef.current = onScroll;
  const onPasteImageRef = useRef(onPasteImage);
  onPasteImageRef.current = onPasteImage;
  const onDropImageRef = useRef(onDropImage);
  onDropImageRef.current = onDropImage;
  const onKeyDownRef = useRef(onKeyDown);
  onKeyDownRef.current = onKeyDown;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;
  const onLintIssuesChangeRef = useRef(onLintIssuesChange);
  onLintIssuesChangeRef.current = onLintIssuesChange;
  const lintEnabledRef = useRef(lintEnabled);
  lintEnabledRef.current = lintEnabled;
  const lintRulesRef = useRef(lintRules);
  lintRulesRef.current = lintRules;
  const lintCompartment = useRef(new Compartment());

  // Buffer & debounce keystrokes so React state is not updated on every single keypress
  const changeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingChangeRef = useRef(false);
  const isChartSyncDispatchRef = useRef(false);

  const flushChange = useCallback(() => {
    if (changeTimerRef.current) {
      clearTimeout(changeTimerRef.current);
      changeTimerRef.current = null;
    }
    if (pendingChangeRef.current && viewRef.current) {
      pendingChangeRef.current = false;
      const newDoc = viewRef.current.state.doc.toString();
      lastInternalDocRef.current = newDoc;
      onChangeRef.current?.(newDoc);
    }
  }, []);

  // Expose imperative handle for external integrations
  useImperativeHandle(
    editorRef,
    () => ({
      focus: () => {
        viewRef.current?.focus();
      },
      getValue: () => {
        flushChange();
        return viewRef.current?.state.doc.toString() || '';
      },
      flush: () => {
        flushChange();
      },
      runEditorCommand: (command: EditorCommandId) => {
        if (!viewRef.current) return;
        const view = viewRef.current;
        if (command === 'paste-plain') {
          void executeClipboardPasteMode(view, 'plain');
          return;
        }
        if (command === 'paste-raw') {
          void executeClipboardPasteMode(view, 'raw');
          return;
        }
        if (command === 'paste-as-code') {
          void executeClipboardPasteMode(view, 'code');
          return;
        }
        const state = view.state;
        const commandSpecMap: Record<
          Exclude<EditorCommandId, 'paste-plain' | 'paste-raw' | 'paste-as-code'>,
          () => ReturnType<typeof computeConvertListTransaction>
        > = {
          'indent-line': () => computeSmartIndentTransaction(state),
          'outdent-line': () => computeSmartOutdentTransaction(state),
          'convert-list-bullet': () => computeConvertListTransaction(state, 'bullet'),
          'convert-list-ordered': () => computeConvertListTransaction(state, 'ordered'),
          'convert-list-task': () => computeConvertListTransaction(state, 'task'),
          'format-document': () => computeFormatMarkdownTransaction(state),
          'lint-fix-all': () => computeFixAllLintTransaction(state, lintRulesRef.current),
          'block-move-up': () => moveBlockOrSectionCommand(state, 'up'),
          'block-move-down': () => moveBlockOrSectionCommand(state, 'down'),
          'block-duplicate': () => duplicateBlockCommand(state),
          'block-delete': () => deleteBlockCommand(state),
          'block-select': () => selectBlockCommand(state),
          'paragraph-merge': () => mergeParagraphsCommand(state),
          'paragraph-split': () => splitParagraphCommand(state),
          'heading-promote': () => promoteOrDemoteHeadingCommand(state, 'promote'),
          'heading-demote': () => promoteOrDemoteHeadingCommand(state, 'demote'),
          'table-insert-row-above': () => insertTableRowCommand(state, 'above'),
          'table-insert-row-below': () => insertTableRowCommand(state, 'below'),
          'table-delete-row': () => deleteTableRowCommand(state),
          'table-insert-col-left': () => insertTableColumnCommand(state, 'left'),
          'table-insert-col-right': () => insertTableColumnCommand(state, 'right'),
          'table-delete-col': () => deleteTableColumnCommand(state),
          'table-move-row-up': () => moveTableRowCommand(state, 'up'),
          'table-move-row-down': () => moveTableRowCommand(state, 'down'),
          'table-move-col-left': () => moveTableColumnCommand(state, 'left'),
          'table-move-col-right': () => moveTableColumnCommand(state, 'right'),
          'table-align-left': () => setTableAlignmentCommand(state, 'left'),
          'table-align-center': () => setTableAlignmentCommand(state, 'center'),
          'table-align-right': () => setTableAlignmentCommand(state, 'right'),
        };
        const spec = commandSpecMap[command]?.();
        if (spec) {
          view.dispatch(spec);
          view.focus();
          if (command === 'format-document') {
            onToastRef.current?.('Formatted Markdown');
          } else if (command === 'lint-fix-all') {
            onToastRef.current?.('Applied Markdown lint fixes');
          }
        }
      },
      applyLintQuickFix: (issue: LintIssue) => {
        if (!viewRef.current || !issue.quickFix) return;
        const spec = issue.quickFix.apply(viewRef.current.state);
        if (spec) {
          viewRef.current.dispatch(spec);
          viewRef.current.focus();
        }
      },
      setValue: (val: string, preserveViewport = false) => {
        if (!viewRef.current) return;
        const current = viewRef.current.state.doc.toString();
        if (current !== val) {
          isExternalDispatchRef.current = true;
          lastInternalDocRef.current = val;
          const prevSelection = viewRef.current.state.selection.main;
          const scrollDOM = viewRef.current.scrollDOM;
          const prevScrollTop = scrollDOM ? scrollDOM.scrollTop : 0;
          const safeAnchor = Math.min(prevSelection.anchor, val.length);
          const safeHead = Math.min(prevSelection.head, val.length);

          viewRef.current.dispatch({
            changes: { from: 0, to: current.length, insert: val },
            ...(preserveViewport ? { selection: { anchor: safeAnchor, head: safeHead } } : {}),
          });

          if (preserveViewport && scrollDOM) {
            requestAnimationFrame(() => {
              scrollDOM.scrollTop = prevScrollTop;
            });
          }
        }
      },
      getSelection: () => {
        if (!viewRef.current) return '';
        const { from, to } = viewRef.current.state.selection.main;
        return viewRef.current.state.doc.sliceString(from, to);
      },
      replaceSelection: (text: string) => {
        if (!viewRef.current) return;
        const main = viewRef.current.state.selection.main;
        viewRef.current.dispatch({
          changes: { from: main.from, to: main.to, insert: text },
          selection: { anchor: main.from + text.length },
        });
        viewRef.current.focus();
      },
      setCursor: (offset: number) => {
        if (!viewRef.current) return;
        const safeOffset = Math.max(0, Math.min(offset, viewRef.current.state.doc.length));
        viewRef.current.dispatch({
          selection: { anchor: safeOffset },
          scrollIntoView: true,
        });
      },
      setSelectionRange: (from: number, to: number) => {
        if (!viewRef.current) return;
        const docLen = viewRef.current.state.doc.length;
        const safeFrom = Math.max(0, Math.min(from, docLen));
        const safeTo = Math.max(safeFrom, Math.min(to, docLen));
        viewRef.current.dispatch({
          selection: { anchor: safeFrom, head: safeTo },
          scrollIntoView: true,
        });
      },
      scrollToLine: (lineIndex: number) => {
        if (!viewRef.current) return;
        const doc = viewRef.current.state.doc;
        const line = doc.line(Math.max(1, Math.min(lineIndex + 1, doc.lines)));
        viewRef.current.dispatch({
          selection: { anchor: line.from },
          scrollIntoView: true,
        });
      },
      getDOMNode: () => containerRef.current,
      getSelectionStart: () => viewRef.current?.state.selection.main.from || 0,
      getSelectionEnd: () => viewRef.current?.state.selection.main.to || 0,
      getScrollDOM: () => viewRef.current?.scrollDOM || null,
      scrollToRatio: (ratio: number) => {
        if (!viewRef.current) return;
        const scrollDOM = viewRef.current.scrollDOM;
        const maxScroll = scrollDOM.scrollHeight - scrollDOM.clientHeight;
        if (maxScroll > 0) {
          scrollDOM.scrollTop = Math.max(0, Math.min(ratio * maxScroll, maxScroll));
        }
      },
      getScrollRatio: () => {
        if (!viewRef.current) return 0;
        const scrollDOM = viewRef.current.scrollDOM;
        const maxScroll = scrollDOM.scrollHeight - scrollDOM.clientHeight;
        return maxScroll > 0 ? scrollDOM.scrollTop / maxScroll : 0;
      },
      getLineAtScrollTop: () => {
        const view = viewRef.current;
        if (!view) return 1;
        const scrollTop = view.scrollDOM.scrollTop;
        const block = view.lineBlockAtHeight(scrollTop);
        const line = view.state.doc.lineAt(block.from);
        const fraction = block.height > 0 ? Math.max(0, Math.min(1, (scrollTop - block.top) / block.height)) : 0;
        return line.number + fraction;
      },
      scrollToSourceLine: (sourceLine: number) => {
        const view = viewRef.current;
        if (!view) return;
        const doc = view.state.doc;
        const maxScroll = view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight;
        if (maxScroll <= 0) return;

        const baseLine = Math.max(1, Math.min(Math.floor(sourceLine), doc.lines));
        const frac = Math.max(0, Math.min(1, sourceLine - Math.floor(sourceLine)));
        const lineObj = doc.line(baseLine);
        const block = view.lineBlockAt(lineObj.from);
        const targetTop = block.top + frac * block.height;
        view.scrollDOM.scrollTop = Math.max(0, Math.min(targetTop, maxScroll));
      },
      getCaretCoords: () => {
        if (!viewRef.current) return null;
        try {
          const sel = viewRef.current.state.selection.main;
          if (!sel.empty) {
            const startCoords = viewRef.current.coordsAtPos(sel.from) || viewRef.current.coordsAtPos(sel.from, 1);
            const endCoords = viewRef.current.coordsAtPos(sel.to) || viewRef.current.coordsAtPos(sel.to, -1);
            if (startCoords) {
              const left =
                endCoords && Math.abs(startCoords.top - endCoords.top) < 10
                  ? (startCoords.left + endCoords.left) / 2
                  : startCoords.left;
              return {
                left,
                top: startCoords.top,
                bottom: endCoords ? Math.max(startCoords.bottom, endCoords.bottom) : startCoords.bottom,
              };
            }
          }
          const head = sel.head;
          const coords = viewRef.current.coordsAtPos(head) || viewRef.current.coordsAtPos(head, -1);
          return coords ? { left: coords.left, top: coords.top, bottom: coords.bottom } : null;
        } catch {
          return null;
        }
      },
    }),
    []
  );

  // Initialize CodeMirror instance
  useEffect(() => {
    if (!containerRef.current) return;

    // Event listener extension
    const domEventHandlers = createEditorDomEventHandlers({
      onKeyDownRef,
      onPasteImageRef,
      onDropImageRef,
      onToastRef,
      viewRef,
      flushChange,
    });

    // Update listener extension: debounced content update & cursor telemetry
    const updateListener = EditorView.updateListener.of((update: ViewUpdate) => {
      if (update.docChanged) {
        // Guard: External programmatic update (e.g. document loaded from DB) should never mark doc as unsaved
        if (isExternalDispatchRef.current) {
          isExternalDispatchRef.current = false;
          if (changeTimerRef.current) {
            clearTimeout(changeTimerRef.current);
            changeTimerRef.current = null;
          }
          pendingChangeRef.current = false;
          return;
        }
        if (isChartSyncDispatchRef.current) {
          isChartSyncDispatchRef.current = false;
        } else {
          const head = update.state.selection.main.head;
          const activeLine = update.state.doc.lineAt(head);
          const doc = update.state.doc;

          // Check if cursor is inside a ```chart fenced code block
          let openLineNum = -1;
          for (let ln = activeLine.number - 1; ln >= 1; ln -= 1) {
            const t = doc.line(ln).text.trim();
            if (/^```chart\s*$/i.test(t)) {
              openLineNum = ln;
              break;
            }
            if (/^```/.test(t)) break;
          }

          if (openLineNum !== -1) {
            let closeLineNum = -1;
            for (let ln = activeLine.number + 1; ln <= doc.lines; ln += 1) {
              if (/^```\s*$/.test(doc.line(ln).text.trim())) {
                closeLineNum = ln;
                break;
              }
            }

            if (closeLineNum !== -1 && closeLineNum > openLineNum + 1) {
              const blockStart = doc.line(openLineNum + 1).from;
              const blockEnd = doc.line(closeLineNum - 1).to;
              const blockRaw = doc.sliceString(blockStart, blockEnd);
              const typeLineMatch = blockRaw.match(/^\s*type:\s*(line|area|bar|hbar|pie|donut|radar|scatter)\s*$/im);

              if (typeLineMatch) {
                const nextType = typeLineMatch[1].toLowerCase() as ChartType;
                const isEditingTypeLine = /^type:\s*(line|area|bar|hbar|pie|donut|radar|scatter)\s*$/i.test(
                  activeLine.text.trim()
                );
                const isMultiColorDataEdit =
                  (nextType === 'pie' || nextType === 'donut' || nextType === 'radar') &&
                  !/^\s*colors?\s*:/i.test(activeLine.text.trim());

                if (isEditingTypeLine || isMultiColorDataEdit) {
                  const nextBlockRaw = syncChartFieldsForTypeInSource(blockRaw, nextType);
                  if (nextBlockRaw !== blockRaw) {
                    const lengthDelta = nextBlockRaw.length - blockRaw.length;
                    const nextCursorPos = isEditingTypeLine
                      ? blockStart + Math.min(head - activeLine.from, `type: ${nextType}`.length)
                      : Math.max(blockStart, Math.min(blockStart + nextBlockRaw.length, head + lengthDelta));

                    queueMicrotask(() => {
                      const view = viewRef.current;
                      if (!view) return;
                      if (view.state.doc.sliceString(blockStart, blockEnd) !== blockRaw) return;
                      isChartSyncDispatchRef.current = true;
                      view.dispatch({
                        changes: { from: blockStart, to: blockEnd, insert: nextBlockRaw },
                        selection: { anchor: nextCursorPos },
                      });
                    });
                  }
                }
              }
            }
          }
        }

        pendingChangeRef.current = true;
        if (changeTimerRef.current) {
          clearTimeout(changeTimerRef.current);
        }
        changeTimerRef.current = setTimeout(() => {
          changeTimerRef.current = null;
          if (viewRef.current && pendingChangeRef.current) {
            pendingChangeRef.current = false;
            const newDoc = viewRef.current.state.doc.toString();
            if (newDoc !== lastInternalDocRef.current) {
              lastInternalDocRef.current = newDoc;
              onChangeRef.current?.(newDoc);
            }
          }
        }, 60);

        // Check slash trigger (zero stringification overhead: only inspects current line)
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        const textBefore = line.text.slice(0, head - line.from);
        const slashMatch = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9_-]*)$/);
        if (slashMatch) {
          onSlashTriggerRef.current?.(slashMatch[1], head);
        } else {
          onSlashTriggerRef.current?.('', -1);
        }
      } else if (update.selectionSet) {
        // When selection moves without doc change (e.g. click away or arrow away from /), dismiss slash menu
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        const textBefore = line.text.slice(0, head - line.from);
        const slashMatch = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9_-]*)$/);
        if (slashMatch) {
          onSlashTriggerRef.current?.(slashMatch[1], head);
        } else {
          onSlashTriggerRef.current?.('', -1);
        }
      }

      if (update.selectionSet || update.docChanged) {
        const head = update.state.selection.main.head;
        const line = update.state.doc.lineAt(head);
        const col = head - line.from + 1;
        onCursorChangeRef.current?.({ line: line.number, col, offset: head });

        // Typewriter Mode: smoothly center the active line in viewport
        if (typewriterModeRef.current) {
          requestAnimationFrame(() => {
            if (viewRef.current) {
              viewRef.current.dispatch({
                effects: EditorView.scrollIntoView(head, { y: 'center' }),
              });
            }
          });
        }
      }
    });

    // Slash commands keyboard interception with highest priority so arrows and enter navigate the palette
    const slashKeymap = Prec.highest(
      keymap.of([
        {
          key: 'ArrowDown',
          run: () => {
            if (onKeyDownRef.current) {
              const fakeEvt = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
              if (onKeyDownRef.current(fakeEvt) === true) return true;
            }
            return false;
          },
        },
        {
          key: 'ArrowUp',
          run: () => {
            if (onKeyDownRef.current) {
              const fakeEvt = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
              if (onKeyDownRef.current(fakeEvt) === true) return true;
            }
            return false;
          },
        },
        {
          key: 'Enter',
          run: () => {
            if (onKeyDownRef.current) {
              const fakeEvt = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
              if (onKeyDownRef.current(fakeEvt) === true) return true;
            }
            return false;
          },
        },
        {
          key: 'Tab',
          run: () => {
            if (onKeyDownRef.current) {
              const fakeEvt = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
              if (onKeyDownRef.current(fakeEvt) === true) return true;
            }
            return false;
          },
        },
        {
          key: 'Escape',
          run: () => {
            if (onKeyDownRef.current) {
              const fakeEvt = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
              if (onKeyDownRef.current(fakeEvt) === true) return true;
            }
            return false;
          },
        },
      ])
    );

    const state = EditorState.create({
      doc: value,
      extensions: [
        slashKeymap,
        Prec.high(
          keymap.of([
            {
              key: 'Mod-b',
              run: (view) => {
                const { from, to } = view.state.selection.main;
                if (from === to) {
                  view.dispatch({
                    changes: { from, to, insert: '****' },
                    selection: { anchor: from + 2 },
                  });
                } else {
                  const selected = view.state.sliceDoc(from, to);
                  const isBold = selected.startsWith('**') && selected.endsWith('**') && selected.length >= 4;
                  const replacement = isBold ? selected.slice(2, -2) : `**${selected}**`;
                  view.dispatch({
                    changes: { from, to, insert: replacement },
                    selection: { anchor: from, head: from + replacement.length },
                  });
                }
                return true;
              },
            },
            {
              key: 'Mod-i',
              run: (view) => {
                const { from, to } = view.state.selection.main;
                if (from === to) {
                  view.dispatch({
                    changes: { from, to, insert: '**' },
                    selection: { anchor: from + 1 },
                  });
                } else {
                  const selected = view.state.sliceDoc(from, to);
                  const isItalic = selected.startsWith('*') && selected.endsWith('*') && selected.length >= 2;
                  const replacement = isItalic ? selected.slice(1, -1) : `*${selected}*`;
                  view.dispatch({
                    changes: { from, to, insert: replacement },
                    selection: { anchor: from, head: from + replacement.length },
                  });
                }
                return true;
              },
            },
            {
              key: 'Alt-Shift-f',
              run: (view) => {
                const spec = computeFormatMarkdownTransaction(view.state);
                if (spec) {
                  view.dispatch(spec);
                  onToastRef.current?.('Formatted Markdown');
                }
                return true;
              },
            },
          ])
        ),
        Prec.high(keymap.of(createTableKeybindings())),
        createSmartPasteKeymap(),
        vimCompartment.current.of([]),
        keymap.of([
          ...createSmartIndentKeymap((nextState) => {
            const sel = nextState.selection.main;
            const startLn = nextState.doc.lineAt(sel.from).number;
            const endLn = nextState.doc.lineAt(sel.to).number;
            const seeds: number[] = [];
            for (let ln = Math.max(1, startLn - 1); ln <= Math.min(nextState.doc.lines, endLn + 1); ln++) {
              seeds.push(ln);
            }
            return computeOrderedListRenumberChanges(nextState.doc, seeds);
          }),
          ...createSmartListKeymap(),
        ]),
        orderedListAutoRenumberFilter,
        createMultiCursorExtensions(),
        focusDimmingCompartment.current.of(createFocusDimmingExtension(focusMode || typewriterMode)),
        history(),
        bracketMatching(),
        closeBracketsCompartment.current.of(autoCloseBrackets ? [closeBrackets()] : []),
        EditorState.tabSize.of(2),
        indentGuidesCompartment.current.of(createIndentGuidesExtension(showIndentGuides)),
        lintCompartment.current.of(
          createMarkdownLinterExtension({
            enabledRef: lintEnabledRef,
            rulesRef: lintRulesRef,
            onIssuesChangeRef: onLintIssuesChangeRef,
          })
        ),
        EditorView.baseTheme({
          '.cm-lint-warning': {
            textDecoration: 'underline wavy rgba(245, 158, 11, 0.75)',
            textUnderlineOffset: '3px',
          },
          '.cm-lint-error': {
            textDecoration: 'underline wavy rgba(239, 68, 68, 0.85)',
            textUnderlineOffset: '3px',
          },
        }),
        indentOnInput(),
        drawSelection(),
        EditorView.contentAttributes.of({ autocorrect: 'on', spellcheck: 'true' }),
        keymap.of([...markdownKeymap, ...defaultKeymap, ...historyKeymap]),
        markdown({ codeLanguages: languages }),
        highlightViewPlugin,
        wrapCompartment.current.of(wordWrap ? [EditorView.lineWrapping] : []),
        domEventHandlers,
        updateListener,
        cmPlaceholder(placeholder),
        lineNumbersCompartment.current.of((showLineNumbers || prefLineNumbers) ? [lineNumbers(), highlightActiveLineGutter()] : []),
        typographyCompartment.current.of(getEditorTypographyTheme(fontFamily, fontSize, lineHeight)),
        themeCompartment.current.of(getThemeExtensions(isDark)),
        highlightActiveLine(),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    viewRef.current = view;

    if (typewriterMode && view.dom) {
      view.dom.classList.add('cm-typewriter-mode');
    }

    // Attach scroll listener to scrollDOM for high-performance sync scrolling
    const scrollDOM = view.scrollDOM;
    const handleScroll = (e: Event) => {
      onScrollRef.current?.(e, scrollDOM);
    };
    scrollDOM.addEventListener('scroll', handleScroll, { passive: true });

    if (autoFocus) {
      view.focus();
    }

    return () => {
      if (changeTimerRef.current) {
        clearTimeout(changeTimerRef.current);
        changeTimerRef.current = null;
      }
      scrollDOM.removeEventListener('scroll', handleScroll);
      view.destroy();
      viewRef.current = null;
    };
  }, []); // Mount once

  // Sync external value changes into CodeMirror with minimal diff so small updates (like checkboxes) don't jump or flicker
  useEffect(() => {
    if (!viewRef.current) return;
    // Fast path: if user has pending unsaved typing or if value matches last known doc, do NOTHING
    if (changeTimerRef.current !== null || pendingChangeRef.current) return;
    if (value === lastInternalDocRef.current) return;

    lastInternalDocRef.current = value;
    const view = viewRef.current;
    const currentDoc = view.state.doc.toString();
    if (value !== currentDoc) {
      isExternalDispatchRef.current = true;
      const scrollDOM = view.scrollDOM;
      const prevScrollTop = scrollDOM.scrollTop;
      const prevScrollLeft = scrollDOM.scrollLeft;

      // Compute minimal changed range (prefix / suffix match) to avoid replacing entire document
      let prefixLen = 0;
      const minLen = Math.min(currentDoc.length, value.length);
      while (prefixLen < minLen && currentDoc.charCodeAt(prefixLen) === value.charCodeAt(prefixLen)) {
        prefixLen++;
      }

      let oldEnd = currentDoc.length;
      let newEnd = value.length;
      while (
        oldEnd > prefixLen &&
        newEnd > prefixLen &&
        currentDoc.charCodeAt(oldEnd - 1) === value.charCodeAt(newEnd - 1)
      ) {
        oldEnd--;
        newEnd--;
      }

      const curSelection = view.state.selection.main;
      const clampedAnchor = Math.min(curSelection.anchor, value.length);
      const clampedHead = Math.min(curSelection.head, value.length);

      view.dispatch({
        changes: { from: prefixLen, to: oldEnd, insert: value.slice(prefixLen, newEnd) },
        selection:
          oldEnd === currentDoc.length && newEnd === value.length
            ? { anchor: clampedAnchor, head: clampedHead }
            : undefined,
        scrollIntoView: false,
      });

      // Keep exact scroll position pinned without flickering
      if (scrollDOM.scrollTop !== prevScrollTop) scrollDOM.scrollTop = prevScrollTop;
      if (scrollDOM.scrollLeft !== prevScrollLeft) scrollDOM.scrollLeft = prevScrollLeft;
    }
  }, [value]);

  // Sync dark/light theme dynamically
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: themeCompartment.current.reconfigure(getThemeExtensions(isDark)),
    });
  }, [isDark]);

  // Dynamically reconfigure typography (font family, size, line height)
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: typographyCompartment.current.reconfigure(
        getEditorTypographyTheme(fontFamily, fontSize, lineHeight)
      ),
    });
  }, [fontFamily, fontSize, lineHeight]);

  // Dynamically toggle word wrap
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: wrapCompartment.current.reconfigure(
        wordWrap ? [EditorView.lineWrapping] : []
      ),
    });
  }, [wordWrap]);

  // Dynamically toggle indentation guides
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: indentGuidesCompartment.current.reconfigure(
        createIndentGuidesExtension(showIndentGuides)
      ),
    });
  }, [showIndentGuides]);

  // Dynamically re-run linter when lintEnabled or lintRules change
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: lintCompartment.current.reconfigure(
        createMarkdownLinterExtension({
          enabledRef: lintEnabledRef,
          rulesRef: lintRulesRef,
          onIssuesChangeRef: onLintIssuesChangeRef,
        })
      ),
    });
  }, [lintEnabled, lintRules]);

  // Dynamically toggle auto close brackets
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: closeBracketsCompartment.current.reconfigure(
        autoCloseBrackets ? [closeBrackets()] : []
      ),
    });
  }, [autoCloseBrackets]);

  // Toggle line numbers dynamically
  useEffect(() => {
    if (!viewRef.current) return;
    const isEnabled = showLineNumbers || prefLineNumbers;
    viewRef.current.dispatch({
      effects: lineNumbersCompartment.current.reconfigure(
        isEnabled ? [lineNumbers(), highlightActiveLineGutter()] : []
      ),
    });
  }, [showLineNumbers, prefLineNumbers]);

  // Dynamically toggle Vim mode (on-demand code splitting)
  useEffect(() => {
    if (!viewRef.current) return;

    let isCancelled = false;
    let attachedCm: any = null;
    let modeHandler: ((data: { mode: string }) => void) | null = null;

    if (keymapMode === 'vim') {
      import('@replit/codemirror-vim')
        .then(({ vim, getCM }) => {
          if (isCancelled || !viewRef.current) return;

          viewRef.current.dispatch({
            effects: vimCompartment.current.reconfigure([vim()]),
          });

          const cm = getCM(viewRef.current);
          if (cm) {
            attachedCm = cm;
            modeHandler = (data: { mode: string }) => {
              const m = data.mode?.toUpperCase();
              if (m === 'NORMAL' || m === 'INSERT' || m === 'VISUAL' || m === 'REPLACE') {
                onVimModeChangeRef.current?.(m as any);
              }
            };
            cm.on('vim-mode-change', modeHandler);
            onVimModeChangeRef.current?.('NORMAL');
          }
        })
        .catch((err) => {
          console.warn('Failed to load Vim mode extension:', err);
        });
    } else {
      viewRef.current.dispatch({
        effects: vimCompartment.current.reconfigure([]),
      });
      onVimModeChangeRef.current?.(undefined as any);
    }

    return () => {
      isCancelled = true;
      if (attachedCm && modeHandler) {
        try {
          attachedCm.off('vim-mode-change', modeHandler);
        } catch {}
      }
    };
  }, [keymapMode]);

  // Dynamically toggle typewriter mode and focus paragraph dimming
  useEffect(() => {
    if (!viewRef.current) return;
    const isFocusActive = focusMode || typewriterMode;
    viewRef.current.dispatch({
      effects: focusDimmingCompartment.current.reconfigure(
        createFocusDimmingExtension(isFocusActive)
      ),
    });
    viewRef.current.dom.classList.toggle('cm-typewriter-mode', typewriterMode);

    if (typewriterMode) {
      const head = viewRef.current.state.selection.main.head;
      viewRef.current.dispatch({
        effects: EditorView.scrollIntoView(head, { y: 'center' }),
      });
    }
  }, [focusMode, typewriterMode]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full overflow-hidden select-text transition-colors ${className}`}
    />
  );
};
