import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface StudioWorkspaceDemoProps {
  onOpenEditor?: () => void;
}

const SPEC_TASKS = [
  { id: 'task1', label: 'Schema migration v2.3', defaultChecked: true },
  { id: 'task2', label: 'Offline write-ahead log', defaultChecked: true },
  { id: 'task3', label: 'WebWorker diff engine', defaultChecked: false },
  { id: 'task4', label: 'KaTeX pre-compilation', defaultChecked: false },
] as const;

const TABLE_ROWS = [
  { component: 'Local Store', protocol: 'IndexedDB', latency: '< 12ms' },
  { component: 'Sync Bus', protocol: 'CRDT Vector', latency: '0-conf' },
  { component: 'Cache', protocol: 'In-Memory LRU', latency: '< 1ms' },
] as const;

export const StudioWorkspaceDemo: React.FC<StudioWorkspaceDemoProps> = ({ onOpenEditor }) => {
  const navigate = useNavigate();
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('preview');
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SPEC_TASKS.map((t) => [t.id, t.defaultChecked]))
  );

  const toggleTask = (id: string) => {
    setCheckedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLaunch = () => {
    if (onOpenEditor) {
      onOpenEditor();
    } else {
      navigate('/editor');
    }
  };

  const rawMarkdownLines: string[] = [
    '# Distributed Storage Spec v2.3',
    '',
    '| Component   | Protocol       | Latency |',
    '| :---------- | :------------- | :------ |',
    '| Local Store | IndexedDB      | < 12ms  |',
    '| Sync Bus    | CRDT Vector    | 0-conf  |',
    '| Cache       | In-Memory LRU  | < 1ms   |',
    '',
    ...SPEC_TASKS.map((task) => `- [${checkedTasks[task.id] ? 'x' : ' '}] ${task.label}`),
  ];

  return (
    <section id="features" className="py-10 sm:py-16 max-w-6xl mx-auto px-4 sm:px-6">
      {/* Section Header */}
      <div className="mb-8 max-w-2xl">
        <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-2">
          Live Workspace
        </div>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
          A clean writing space with instant preview.
        </h2>
        <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
          Draft in plain Markdown, preview as you write, and keep everything saved locally in your browser. Add tables, tasks, math, diagrams, and more without breaking focus.
        </p>
      </div>

      {/* Console Frame with Global rounded-md Token */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-neutral-950 shadow-xs">
        {/* Frame Header Bar */}
        <div className="h-11 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/80 px-4 flex items-center justify-between gap-3">
          {/* Left: macOS Traffic Light Controls + Document Name */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 select-none" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
            </div>
            <span className="font-mono text-xs text-neutral-600 dark:text-neutral-400 font-medium truncate">
              storage_spec.md <span className="text-neutral-400 dark:text-neutral-600 text-[11px]">(Saved locally)</span>
            </span>
          </div>

          {/* Right: Mobile View Toggle + Open Editor */}
          <div className="flex items-center gap-2">
            <div className="sm:hidden flex items-center border border-neutral-200 dark:border-neutral-800 rounded-sm bg-white dark:bg-neutral-950 text-[11px] font-medium p-0.5">
              <button
                onClick={() => setMobileView('editor')}
                className={`px-2 py-0.5 rounded-md ${
                  mobileView === 'editor'
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-500'
                }`}
              >
                Code
              </button>
              <button
                onClick={() => setMobileView('preview')}
                className={`px-2 py-0.5 rounded-md ${
                  mobileView === 'preview'
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-500'
                }`}
              >
                Preview
              </button>
            </div>

            <button
              onClick={handleLaunch}
              className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Live Workspace</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Dual-Pane Workspace Console */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800 min-h-[380px]">
          {/* Left Pane: Plain Text Markdown */}
          <div
            className={`p-4 font-mono text-xs bg-neutral-50/50 dark:bg-neutral-950 select-text overflow-x-auto ${
              mobileView === 'preview' ? 'hidden md:block' : 'block'
            }`}
          >
            <div className="text-[11px] uppercase tracking-wider text-neutral-400 dark:text-neutral-600 font-semibold mb-3 flex items-center justify-between">
              <span>Plain Text Input (Markdown)</span>
              <span>UTF-8</span>
            </div>
            <div className="space-y-1">
              {rawMarkdownLines.map((line, idx) => (
                <div key={idx} className="flex gap-3 leading-relaxed">
                  <span className="w-6 text-right text-neutral-400 dark:text-neutral-600 select-none text-[11px] tabular-nums">
                    {idx + 1}
                  </span>
                  <span
                    className={
                      line.startsWith('#')
                        ? 'text-neutral-950 dark:text-white font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }
                  >
                    {line || '\u00A0'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Pane: Rendered Preview */}
          <div
            className={`p-5 bg-white dark:bg-neutral-900/40 overflow-y-auto ${
              mobileView === 'editor' ? 'hidden md:block' : 'block'
            }`}
          >
            <div className="text-[11px] uppercase tracking-wider text-neutral-400 dark:text-neutral-600 font-semibold mb-3 flex items-center justify-between">
              <span>Rendered Preview</span>
            </div>

            <div className="space-y-4 text-xs text-neutral-800 dark:text-neutral-200">
              <h3 className="text-base font-semibold text-neutral-950 dark:text-white tracking-tight">
                Distributed Storage Spec v2.3
              </h3>
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium border-b border-neutral-200 dark:border-neutral-800">
                      <th className="py-2 px-3">Component</th>
                      <th className="py-2 px-3">Protocol</th>
                      <th className="py-2 px-3 tabular-nums">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {TABLE_ROWS.map((row) => (
                      <tr key={row.component}>
                        <td className="py-2 px-3 font-medium text-neutral-900 dark:text-neutral-100">
                          {row.component}
                        </td>
                        <td className="py-2 px-3 text-neutral-500 dark:text-neutral-400">
                          {row.protocol}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                          {row.latency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2 pt-2">
                {SPEC_TASKS.map((task) => {
                  const isChecked = Boolean(checkedTasks[task.id]);
                  return (
                    <label key={task.id} className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleTask(task.id)}
                        className="rounded border-neutral-300 dark:border-neutral-700 text-brand-600 focus:ring-brand-500"
                      />
                      <span className={isChecked ? 'line-through text-neutral-400 dark:text-neutral-500' : ''}>
                        {task.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Console Bottom Status Bar */}
        <div className="h-8 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 px-4 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-3">
            <span>UTF-8</span>
            <span>•</span>
            <span>Markdown</span>
            <span>•</span>
            <span className="tabular-nums">412 words</span>
          </div>
          <div className="hidden sm:block text-[11px] text-neutral-400 dark:text-neutral-500">
            Press <kbd className="px-1.5 py-0.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 font-mono text-[10px]">/</kbd> for Slash Commands
          </div>
        </div>
      </div>

      {/* Feature strip below screenshot */}
      <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400 font-mono">
        <span>Local autosave</span>
        <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">·</span>
        <span>Split preview</span>
        <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">·</span>
        <span>Slash commands</span>
        <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">·</span>
        <span>KaTeX + Mermaid</span>
        <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">·</span>
        <span>Export-ready formatting</span>
      </div>
    </section>
  );
};
