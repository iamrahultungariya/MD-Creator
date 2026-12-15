import React from 'react';
import { 
  Timer, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX,
  AlertTriangle,
  CheckCircle2,
  Wrench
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
  isSprintActive: boolean;
  sprintDuration: number;
  sprintSecondsRemaining: number;
  sprintStartWordCount: number;
  wordsWritten?: number;
  wpm?: number;
  progressPercent?: number;
  sprintMode?: 'time' | 'words';
  targetWords?: number;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  formatSprintTime: (seconds: number) => string;
  isSprintPopoverOpen: boolean;
  setIsSprintPopoverOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  onStartSprint: (minutes?: number, mode?: 'time' | 'words', wordGoal?: number) => void;
  onPauseSprint: () => void;
  onResetSprint: () => void;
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
  readingTime: _readingTime,
  isSprintActive,
  sprintDuration,
  sprintSecondsRemaining,
  sprintStartWordCount: _sprintStartWordCount,
  wordsWritten = 0,
  wpm = 0,
  progressPercent = 0,
  sprintMode = 'time',
  targetWords = 250,
  soundEnabled = true,
  onToggleSound,
  formatSprintTime,
  isSprintPopoverOpen,
  setIsSprintPopoverOpen,
  onStartSprint,
  onPauseSprint,
  onResetSprint,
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

  const [selectedSprintMode, setSelectedSprintMode] = React.useState<'time' | 'words'>(sprintMode);
  const [selectedMins, setSelectedMins] = React.useState<number>(sprintDuration || 25);
  const [selectedGoal, setSelectedGoal] = React.useState<number>(targetWords || 250);
  const [isLintPopoverOpen, setIsLintPopoverOpen] = React.useState(false);

  return (
    <footer
      className="editor-status-bar h-8 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/90 px-4 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 select-none z-30 transition-colors duration-150 no-print font-sans"
    >
      {/* Left Actions: Typewriter, Focus & Sprint Companion */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTypewriterMode(!typewriterMode)}
          className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors duration-150 cursor-pointer border ${
            typewriterMode
              ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30 font-bold'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white border-transparent hover:border-neutral-200 dark:hover:border-neutral-800'
          }`}
          title="Typewriter Mode: Vertically centers cursor and isolates active paragraph"
        >
          Typewriter
        </button>

        <button
          type="button"
          onClick={() => setFocusMode(!focusMode)}
          className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors duration-150 cursor-pointer border ${
            focusMode
              ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30 font-bold'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white border-transparent hover:border-neutral-200 dark:hover:border-neutral-800'
          }`}
          title="Focus Mode: Keeps active writing paragraph in crisp focus while dimming surrounding content"
        >
          Focus
        </button>

        {/* Focus Sprint Timer Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsSprintPopoverOpen((prev) => !prev)}
            className={`px-2.5 py-0.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer text-[10px] font-semibold ${
              isSprintActive
                ? 'bg-amber-500 text-white shadow-xs'
                : 'hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
            }`}
            title="Writing Sprint: Live WPM, word targets & focus intervals"
          >
            <Timer className="w-3 h-3" />
            <span>
              {formatSprintTime(sprintSecondsRemaining)}
              {isSprintActive && (
                <>
                  <span className="ml-1 opacity-90 font-bold">
                    (+{wordsWritten}w)
                  </span>
                  {wpm > 0 && (
                    <span className="ml-1 opacity-90 hidden sm:inline">
                      • ⚡ {wpm} wpm
                    </span>
                  )}
                </>
              )}
            </span>
          </button>

          {/* Sprint Flow Popover (Aligned to bottom-left) */}
          {isSprintPopoverOpen && (
            <div className="absolute bottom-9 left-0 w-64 bg-white dark:bg-[#141415] border border-neutral-200/90 dark:border-neutral-800/90 rounded-md shadow-2xl p-3.5 z-50 text-xs space-y-3 font-sans animate-in fade-in zoom-in-95 duration-100 select-none">
              {/* Popover Header */}
              <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
                <span className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5 text-xs font-sans">
                  <Timer className="w-3.5 h-3.5 text-amber-500" />
                  <span>Writing Sprint &amp; Flow</span>
                </span>
                <button
                  onClick={() => setIsSprintPopoverOpen(false)}
                  className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer p-0.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Live Sprint Stats if Active */}
              {isSprintActive && (
                <div className="p-2.5 rounded-sm bg-amber-500/10 border border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-sans">
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      ⚡ Velocity: {wpm} WPM
                    </span>
                    <span className="font-sans font-medium text-neutral-600 dark:text-neutral-300">
                      {wordsWritten} words written
                    </span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-1.5 rounded-md overflow-hidden">
                    <div 
                      className="bg-amber-500 h-full transition-[width] duration-300 rounded-sm" 
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Mode Selection Segmented Control */}
              {!isSprintActive && (
                <div className="space-y-2">
                  <div className="flex rounded-md bg-neutral-100 dark:bg-neutral-800 p-0.5 text-[10px] font-semibold font-sans">
                    <button
                      type="button"
                      onClick={() => setSelectedSprintMode('time')}
                      className={`flex-1 py-1 rounded-sm transition-colors duration-150 cursor-pointer ${
                        selectedSprintMode === 'time'
                          ? 'bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs font-bold'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      Time Target
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSprintMode('words')}
                      className={`flex-1 py-1 rounded-sm transition-colors duration-150 cursor-pointer ${
                        selectedSprintMode === 'words'
                          ? 'bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white shadow-xs font-bold'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      Word Goal
                    </button>
                  </div>

                  {/* Preset Options based on active mode */}
                  {selectedSprintMode === 'time' ? (
                    <div className="flex items-center gap-1.5 text-[10px] font-sans">
                      {[15, 25, 45].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setSelectedMins(mins)}
                          className={`flex-1 py-1.5 rounded-md border text-center font-medium transition-colors duration-150 cursor-pointer ${
                            selectedMins === mins
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold'
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[10px] font-sans">
                      {[250, 500, 1000].map((goal) => (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => setSelectedGoal(goal)}
                          className={`flex-1 py-1.5 rounded-md border text-center font-medium transition-colors duration-150 cursor-pointer ${
                            selectedGoal === goal
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold'
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {goal}w
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1 font-sans">
                {!isSprintActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      onStartSprint(selectedMins, selectedSprintMode, selectedGoal);
                    }}
                    className="flex-1 py-2 rounded-sm bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer text-xs shadow-sm transition-colors duration-150"
                  >
                    <Play className="w-3 h-3 fill-white" />
                    <span>Start {selectedSprintMode === 'time' ? `${selectedMins}m Sprint` : `${selectedGoal}w Goal`}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onPauseSprint}
                    className="flex-1 py-2 rounded-sm bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 active:scale-95 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer text-xs shadow-sm transition-colors duration-150"
                  >
                    <Pause className="w-3 h-3 fill-current" />
                    <span>Pause</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onResetSprint}
                  className="p-2 rounded-sm border border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer transition-colors"
                  title="Reset Sprint"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {onToggleSound && (
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className={`p-2 rounded-sm border transition-colors cursor-pointer ${
                      soundEnabled
                        ? 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20'
                        : 'border-neutral-200 dark:border-neutral-800 text-neutral-400'
                    }`}
                    title={soundEnabled ? 'Chime Sounds: On' : 'Chime Sounds: Muted'}
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Stats: Cursor, Document Telemetry, Linter & Vim Mode */}
      <div className="flex items-center gap-3 relative">
        {lintEnabled && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLintPopoverOpen((prev) => !prev)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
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
                        onClick={() => {
                          onFixAllLintIssues();
                        }}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-500/15 text-brand-600 dark:text-brand-400 hover:bg-brand-500/25 cursor-pointer"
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
                            className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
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
        <span className="font-mono">
          Ln {cursorPos.line}, Col {cursorPos.col}
        </span>
        <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">|</span>
        <span>{lineCount} lines</span>
        <span>{wordCount} words</span>
        <span>{charCount} chars</span>

        {keymapMode === 'vim' && (
          <div
            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border transition-colors ${
              vimMode === 'INSERT'
                ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30'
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
