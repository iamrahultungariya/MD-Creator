import React from 'react';
import { Check } from 'lucide-react';
import {
  usePreferencesStore,
  EditorFontFamily,
  EditorLineHeight,
} from '../../../stores/usePreferencesStore';
import { ToggleSwitch } from './ToggleSwitch';
import {
  LINT_RULE_META,
  LintRuleId,
} from '../../../features/editor/extensions/markdownLinter';

const FONT_OPTIONS: { id: EditorFontFamily; label: string; desc: string }[] = [
  { id: 'Geist Mono', label: 'Geist Mono', desc: 'Modern geometric monospace' },
  { id: 'JetBrains Mono', label: 'JetBrains Mono', desc: 'High-legibility code font' },
  { id: 'Consolas', label: 'Consolas', desc: 'Classic programming font' },
  { id: 'monospace', label: 'System Mono', desc: 'Native OS monospace stack' },
];

const FONT_SIZE_OPTIONS = [13, 14, 15, 16, 18];

const LINE_HEIGHT_OPTIONS: { id: EditorLineHeight; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Relaxed' },
];

export const PreferencesEditorTab: React.FC = () => {
  const fontFamily = usePreferencesStore((s) => s.fontFamily);
  const setFontFamily = usePreferencesStore((s) => s.setFontFamily);
  const fontSize = usePreferencesStore((s) => s.fontSize);
  const setFontSize = usePreferencesStore((s) => s.setFontSize);
  const lineHeight = usePreferencesStore((s) => s.lineHeight);
  const setLineHeight = usePreferencesStore((s) => s.setLineHeight);
  const wordWrap = usePreferencesStore((s) => s.wordWrap);
  const setWordWrap = usePreferencesStore((s) => s.setWordWrap);
  const showIndentGuides = usePreferencesStore((s) => s.showIndentGuides);
  const setShowIndentGuides = usePreferencesStore((s) => s.setShowIndentGuides);
  const formatOnSave = usePreferencesStore((s) => s.formatOnSave);
  const setFormatOnSave = usePreferencesStore((s) => s.setFormatOnSave);
  const lintEnabled = usePreferencesStore((s) => s.lintEnabled);
  const setLintEnabled = usePreferencesStore((s) => s.setLintEnabled);
  const lintRules = usePreferencesStore((s) => s.lintRules);
  const setLintRule = usePreferencesStore((s) => s.setLintRule);
  const lineNumbers = usePreferencesStore((s) => s.lineNumbers);
  const setLineNumbers = usePreferencesStore((s) => s.setLineNumbers);
  const autoCloseBrackets = usePreferencesStore((s) => s.autoCloseBrackets);
  const setAutoCloseBrackets = usePreferencesStore((s) => s.setAutoCloseBrackets);
  const typewriterMode = usePreferencesStore((s) => s.typewriterMode);
  const setTypewriterMode = usePreferencesStore((s) => s.setTypewriterMode);
  const focusMode = usePreferencesStore((s) => s.focusMode);
  const setFocusMode = usePreferencesStore((s) => s.setFocusMode);
  const keymapMode = usePreferencesStore((s) => s.keymapMode);
  const setKeymapMode = usePreferencesStore((s) => s.setKeymapMode);

  return (
    <div className="space-y-5">
      {/* 1. Monospace Font Grid */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
          Editor Monospace Font
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FONT_OPTIONS.map((f) => {
            const isSelected = fontFamily === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontFamily(f.id)}
                className={`p-2.5 rounded-sm border text-left transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-100/80 dark:bg-neutral-800/70 text-neutral-900 dark:text-neutral-100 ring-1 ring-neutral-900/15 dark:ring-white/15'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-500 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs tracking-tight text-neutral-900 dark:text-neutral-100">
                    {f.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-neutral-900 dark:text-white" />}
                </div>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 block truncate">
                  {f.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Flat Scannable Typography & Behavior Rows */}
      <div className="divide-y divide-neutral-200/70 dark:divide-neutral-800/80 border-t border-b border-neutral-200/70 dark:border-neutral-800/80 text-xs">
        {/* Font Size */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Font Size</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">{fontSize}px</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-sm bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            {FONT_SIZE_OPTIONS.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`px-2 py-1 rounded-md text-xs font-mono transition-colors duration-150 cursor-pointer ${
                  fontSize === sz
                    ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-2xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Line Spacing */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Line Spacing</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Vertical reading cadence</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-sm bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            {LINE_HEIGHT_OPTIONS.map((lh) => (
              <button
                key={lh.id}
                type="button"
                onClick={() => setLineHeight(lh.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  lineHeight === lh.id
                    ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-2xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {lh.label}
              </button>
            ))}
          </div>
        </div>

        {/* Keymap Mode */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Editor Keybindings</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Standard shortcuts or modal Vim</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-sm bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setKeymapMode('default')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                keymapMode === 'default'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-2xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => setKeymapMode('vim')}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors duration-150 cursor-pointer ${
                keymapMode === 'vim'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-semibold shadow-2xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Vim
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Word Wrap</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Wrap long lines to fit the editor pane</p>
          </div>
          <ToggleSwitch checked={wordWrap} onChange={setWordWrap} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Indentation Guides</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Show vertical guides for nested lists and quotes</p>
          </div>
          <ToggleSwitch checked={showIndentGuides} onChange={setShowIndentGuides} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Format on Save</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Normalize headings, lists, and tables on Ctrl+S</p>
          </div>
          <ToggleSwitch checked={formatOnSave} onChange={setFormatOnSave} />
        </div>

        <div className="py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="font-medium text-neutral-900 dark:text-neutral-100">Real-time Markdown Linter</span>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Highlight structural issues with one-click quick fixes</p>
            </div>
            <ToggleSwitch checked={lintEnabled} onChange={setLintEnabled} />
          </div>
          {lintEnabled && (
            <div className="pl-3 ml-1 border-l border-neutral-200 dark:border-neutral-800 space-y-2 pt-1">
              {(Object.keys(LINT_RULE_META) as LintRuleId[]).map((ruleId) => {
                const meta = LINT_RULE_META[ruleId];
                const checked = lintRules?.[ruleId] !== false;
                return (
                  <div key={ruleId} className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[12px] font-medium text-neutral-700 dark:text-neutral-300">{meta.label}</span>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400">{meta.description}</p>
                    </div>
                    <ToggleSwitch
                      checked={checked}
                      onChange={(next) => setLintRule(ruleId, next)}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Gutter Line Numbers</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Display line numbers on the left margin</p>
          </div>
          <ToggleSwitch checked={lineNumbers} onChange={setLineNumbers} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Auto-Close Brackets &amp; Quotes</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Pair (), [], {}, &quot;&quot;, and `` automatically</p>
          </div>
          <ToggleSwitch checked={autoCloseBrackets} onChange={setAutoCloseBrackets} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Typewriter Centering</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Keep the active line centered vertically</p>
          </div>
          <ToggleSwitch checked={typewriterMode} onChange={setTypewriterMode} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">Paragraph Focus Mode</span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Dim surrounding text to isolate the current paragraph</p>
          </div>
          <ToggleSwitch checked={focusMode} onChange={setFocusMode} />
        </div>
      </div>

      {/* 3. Live Specimen */}
      <div className="p-3.5 rounded-sm bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
        <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-neutral-200/70 dark:border-neutral-800 text-[10px] text-neutral-500 dark:text-neutral-400 font-mono">
          <span>PREVIEW // {fontFamily}</span>
          <span>{fontSize}px · {lineHeight}</span>
        </div>
        <div
          style={{
            fontFamily: `"${fontFamily}", ui-monospace, monospace`,
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight === 'compact' ? '1.4' : lineHeight === 'relaxed' ? '1.8' : '1.6',
          }}
          className="text-neutral-900 dark:text-neutral-100 select-none"
        >
          <span className="text-neutral-900 dark:text-white font-semibold"># Focus &amp; Simplicity</span>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            A distraction-free writing environment built for clarity and speed.
          </p>
        </div>
      </div>
    </div>
  );
};
