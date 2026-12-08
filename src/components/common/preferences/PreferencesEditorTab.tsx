import React from 'react';
import { Check } from 'lucide-react';
import {
  usePreferencesStore,
  EditorFontFamily,
  EditorLineHeight,
} from '../../../stores/usePreferencesStore';
import { ToggleSwitch } from './ToggleSwitch';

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
  const tabSize = usePreferencesStore((s) => s.tabSize);
  const setTabSize = usePreferencesStore((s) => s.setTabSize);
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
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">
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
                className={`p-2.5 rounded-lg border text-left transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-[#8257F5] bg-[#8257F5]/8 text-[var(--text)] ring-1 ring-[#8257F5]/25'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs tracking-tight text-[var(--text)]">
                    {f.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#8257F5]" />}
                </div>
                <span className="text-[11px] text-[var(--muted)] mt-0.5 block truncate">
                  {f.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Flat Scannable Typography & Behavior Rows */}
      <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-xs">
        {/* Font Size */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Font Size</span>
            <p className="text-[11px] text-[var(--muted)] font-mono">{fontSize}px</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)]">
            {FONT_SIZE_OPTIONS.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`px-2 py-1 rounded-md text-xs font-mono transition-colors duration-150 cursor-pointer ${
                  fontSize === sz
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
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
            <span className="font-medium text-[var(--text)]">Line Spacing</span>
            <p className="text-[11px] text-[var(--muted)]">Vertical reading cadence</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)]">
            {LINE_HEIGHT_OPTIONS.map((lh) => (
              <button
                key={lh.id}
                type="button"
                onClick={() => setLineHeight(lh.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  lineHeight === lh.id
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {lh.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Width */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Tab Indentation</span>
            <p className="text-[11px] text-[var(--muted)]">Spaces per tab key</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)]">
            {([2, 4] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setTabSize(sz)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors duration-150 cursor-pointer ${
                  tabSize === sz
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold shadow-2xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {sz} spaces
              </button>
            ))}
          </div>
        </div>

        {/* Keymap Mode */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Editor Keybindings</span>
            <p className="text-[11px] text-[var(--muted)]">Standard shortcuts or modal Vim</p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setKeymapMode('default')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                keymapMode === 'default'
                  ? 'bg-[var(--surface)] text-[var(--text)] font-semibold shadow-2xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => setKeymapMode('vim')}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors duration-150 cursor-pointer ${
                keymapMode === 'vim'
                  ? 'bg-[var(--surface)] text-[#8257F5] font-semibold shadow-2xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Vim
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Word Wrap</span>
            <p className="text-[11px] text-[var(--muted)]">Wrap long lines to fit the editor pane</p>
          </div>
          <ToggleSwitch checked={wordWrap} onChange={setWordWrap} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Gutter Line Numbers</span>
            <p className="text-[11px] text-[var(--muted)]">Display line numbers on the left margin</p>
          </div>
          <ToggleSwitch checked={lineNumbers} onChange={setLineNumbers} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Auto-Close Brackets &amp; Quotes</span>
            <p className="text-[11px] text-[var(--muted)]">Pair (), [], {}, &quot;&quot;, and `` automatically</p>
          </div>
          <ToggleSwitch checked={autoCloseBrackets} onChange={setAutoCloseBrackets} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Typewriter Centering</span>
            <p className="text-[11px] text-[var(--muted)]">Keep the active line centered vertically</p>
          </div>
          <ToggleSwitch checked={typewriterMode} onChange={setTypewriterMode} />
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div>
            <span className="font-medium text-[var(--text)]">Paragraph Focus Mode</span>
            <p className="text-[11px] text-[var(--muted)]">Dim surrounding text to isolate the current paragraph</p>
          </div>
          <ToggleSwitch checked={focusMode} onChange={setFocusMode} />
        </div>
      </div>

      {/* 3. Live Specimen */}
      <div className="p-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-xs">
        <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[var(--border-subtle)] text-[10px] text-[var(--muted)] font-mono">
          <span>PREVIEW // {fontFamily}</span>
          <span>{fontSize}px · {lineHeight}</span>
        </div>
        <div
          style={{
            fontFamily: `"${fontFamily}", ui-monospace, monospace`,
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight === 'compact' ? '1.4' : lineHeight === 'relaxed' ? '1.8' : '1.6',
          }}
          className="text-[var(--text)] select-none"
        >
          <span className="text-[#8257F5] font-semibold"># Focus &amp; Simplicity</span>
          <p className="text-[var(--text-secondary)] mt-1">
            A distraction-free writing environment built for clarity and speed.
          </p>
        </div>
      </div>
    </div>
  );
};
