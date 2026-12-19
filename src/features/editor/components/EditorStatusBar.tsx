import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Wrench,
  ChevronUp,
  BarChart2,
} from 'lucide-react';
import { CursorPosition, ViewMode } from '../types';
import { usePreferencesStore } from '../../../stores/usePreferencesStore';
import type { LintIssue } from '../extensions/markdownLinter';

interface EditorStatusBarProps {
  viewMode: ViewMode;
  cursorPos: CursorPosition;
  lineCount: number;
  wordCount: number;
  charCount: number;
  readingTime: number;
  onOpenSwitcher?: () => void;
  vimMode?: 'NORMAL' | 'INSERT' | 'VISUAL' | 'REPLACE';
  lintIssues?: LintIssue[];
  onJumpToLine?: (lineNumber: number) => void;
  onFixLintIssue?: (issue: LintIssue) => void;
  onFixAllLintIssues?: () => void;
}

export const EditorStatusBar: React.FC<EditorStatusBarProps> = React.memo(({
  viewMode: _viewMode,
  cursorPos,
  lineCount,
  wordCount,
  charCount,
  readingTime,
  vimMode = 'NORMAL',
  lintIssues = [],
  onJumpToLine,
  onFixLintIssue,
  onFixAllLintIssues,
}) => {
  const typewriterMode = usePreferencesStore((s) => s.typewriterMode);
  const setTypewriterMode = usePreferencesStore((s) => s.setTypewriterMode);
  const focusMode = usePreferencesStore((s) => s.focusMode);
  const setFocusMode = usePreferencesStore((s) => s.setFocusMode);
  const keymapMode = usePreferencesStore((s) => s.keymapMode);
  const lintEnabled = usePreferencesStore((s) => s.lintEnabled);

  const [isStatsPopoverOpen, setIsStatsPopoverOpen] = React.useState(false);
  const [isLintPopoverOpen, setIsLintPopoverOpen] = React.useState(false);

  const statsPopoverRef = useRef<HTMLDivElement>(null);
  const lintPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isStatsPopoverOpen && !isLintPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isStatsPopoverOpen && statsPopoverRef.current && !statsPopoverRef.current.contains(target)) {
        setIsStatsPopoverOpen(false);
      }
      if (isLintPopoverOpen && lintPopoverRef.current && !lintPopoverRef.current.contains(target)) {
        setIsLintPopoverOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsStatsPopoverOpen(false);
        setIsLintPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isStatsPopoverOpen, isLintPopoverOpen]);

  return (
    <footer
      className="editor-status-bar h-8 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/90 px-4 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 select-none z-30 transition-colors duration-150 no-print font-sans"
    >
      {/* Left Actions: Typewriter & Focus */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTypewriterMode(!typewriterMode)}
          className={`px-2 py-0.5 rounded-sm text-[11px] font-medium transition-colors duration-150 cursor-pointer border ${
            typewriterMode
              ? 'bg-brand-600/12 text-brand-600 dark:text-brand-400 border-brand-600/30 font-semibold'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white border-transparent hover:border-neutral-200 dark:hover:border-neutral-800'
          }`}
          title="Typewriter Mode: Vertically centers cursor and isolates active paragraph"
        >
          Typewriter
        </button>

        <button
          type="button"
          onClick={() => setFocusMode(!focusMode)}
          className={`px-2 py-0.5 rounded-sm text-[11px] font-medium transition-colors duration-150 cursor-pointer border ${
            focusMode
              ? 'bg-brand-600/12 text-brand-600 dark:text-brand-400 border-brand-600/30 font-semibold'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white border-transparent hover:border-neutral-200 dark:hover:border-neutral-800'
          }`}
          title="Focus Mode: Keeps active writing paragraph in crisp focus while dimming surrounding content"
        >
          Focus
        </button>
      </div>

      {/* Right Controls: Linter, Compact Telemetry Popover & Vim Mode */}
      <div className="flex items-center gap-2 relative">
        {lintEnabled && (
          <div className="relative" ref={lintPopoverRef}>
            <button
              type="button"
              onClick={() => {
                setIsStatsPopoverOpen(false);
                setIsLintPopoverOpen((prev) => !prev);
              }}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-medium border transition-colors cursor-pointer ${
                lintIssues.length === 0
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/15'
                  : lintIssues.some((i) => i.severity === 'error')
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
              }`}
              title="Toggle Markdown Linter Diagnostics"
            >
              {lintIssues.length === 0 ? (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Clean</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3" />
                  <span>
                    {lintIssues.length} {lintIssues.length === 1 ? 'issue' : 'issues'}
                  </span>
                </>
              )}
            </button>

            {isLintPopoverOpen && (
              <div className="absolute bottom-full right-0 mb-2 w-80 max-h-72 flex flex-col rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-lg z-50 overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/80">
                  <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                    Markdown Linter ({lintIssues.length})
                  </span>
                  <div className="flex items-center gap-2">
                    {lintIssues.some((i) => i.quickFix) && onFixAllLintIssues && (
                      <button
                        type="button"
                        onClick={() => onFixAllLintIssues()}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-brand-600/15 text-brand-600 dark:text-brand-400 hover:bg-brand-600/25 cursor-pointer"
                      >
                        <Wrench className="w-2.5 h-2.5" />
                        Fix all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsLintPopoverOpen(false)}
                      className="text-[10px] text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {lintIssues.length === 0 ? (
                    <div className="px-3 py-4 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
                      No structural issues found.
                    </div>
                  ) : (
                    lintIssues.map((issue) => (
                      <div
                        key={issue.id}
                        className="px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 flex items-start justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToLine?.(issue.line);
                            setIsLintPopoverOpen(false);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-mono font-semibold ${
                                issue.severity === 'error'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              Ln {issue.line}
                            </span>
                            <span className="text-[11px] text-neutral-800 dark:text-neutral-200 truncate">
                              {issue.message}
                            </span>
                          </div>
                        </button>
                        {issue.quickFix && onFixLintIssue && (
                          <button
                            type="button"
                            onClick={() => onFixLintIssue(issue)}
                            className="shrink-0 px-1.5 py-0.5 rounded-sm text-[10px] font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                            title={issue.quickFix.label}
                          >
                            Fix
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact Document Stats Popover Trigger */}
        <div className="relative" ref={statsPopoverRef}>
          <button
            type="button"
            onClick={() => {
              setIsLintPopoverOpen(false);
              setIsStatsPopoverOpen((prev) => !prev);
            }}
            className={`px-2 py-0.5 rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer text-[11px] border ${
              isStatsPopoverOpen
                ? 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-900 dark:text-white border-neutral-300 dark:border-neutral-700 font-medium'
                : 'text-neutral-600 dark:text-neutral-300 border-transparent hover:border-neutral-200 dark:hover:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800/80'
            }`}
            title="Document stats & cursor position"
            aria-expanded={isStatsPopoverOpen}
          >
            <span className="font-mono tabular-nums">{wordCount} words</span>
            <ChevronUp
              className={`w-3 h-3 opacity-70 transition-transform duration-150 ${
                isStatsPopoverOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isStatsPopoverOpen && (
            <div className="absolute bottom-full right-0 mb-2 w-64 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-md shadow-xl p-3 z-50 text-xs space-y-2.5 font-sans select-none">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5 text-[11px]">
                  <BarChart2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                  <span>Document Stats</span>
                </span>
                <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  Ln {cursorPos.line}, Col {cursorPos.col}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="px-2.5 py-1.5 rounded-sm bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/60 flex items-center justify-between">
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Lines</span>
                  <span className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-white tabular-nums">{lineCount}</span>
                </div>
                <div className="px-2.5 py-1.5 rounded-sm bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/60 flex items-center justify-between">
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Words</span>
                  <span className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-white tabular-nums">{wordCount}</span>
                </div>
                <div className="px-2.5 py-1.5 rounded-sm bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/60 flex items-center justify-between">
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Chars</span>
                  <span className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-white tabular-nums">{charCount}</span>
                </div>
                <div className="px-2.5 py-1.5 rounded-sm bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700/60 flex items-center justify-between">
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Read</span>
                  <span className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-white tabular-nums">{readingTime} min</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {keymapMode === 'vim' && (
          <div
            className={`px-2 py-0.5 rounded-sm text-[10px] font-mono font-bold uppercase tracking-wider border transition-colors ${
              vimMode === 'INSERT'
                ? 'bg-brand-600/15 text-brand-600 dark:text-brand-400 border-brand-600/30'
                : vimMode === 'VISUAL'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : vimMode === 'REPLACE'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
            }`}
          >
            {vimMode}
          </div>
        )}
      </div>
    </footer>
  );
});

EditorStatusBar.displayName = 'EditorStatusBar';
