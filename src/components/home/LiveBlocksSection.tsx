import React, { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '../common/Button';

interface LiveBlocksSectionProps {
  onExploreLiveBlocks?: () => void;
}

const CHART_BARS = [
  { label: 'Q1', value: 42 },
  { label: 'Q2', value: 68 },
  { label: 'Q3', value: 58 },
  { label: 'Q4', value: 92 },
];

const TABLE_ITEMS = [
  { name: 'Notes Vault', status: 'Local', size: 128 },
  { name: 'Research Log', status: 'Local', size: 340 },
  { name: 'Draft Spec', status: 'Synced', size: 215 },
];

export const LiveBlocksSection: React.FC<LiveBlocksSectionProps> = ({ onExploreLiveBlocks }) => {
  const [hoveredBar, setHoveredBar] = useState<number | null>(3);
  const [calcHours, setCalcHours] = useState<number>(12);
  const [calcRate, setCalcRate] = useState<number>(65);
  const [tableQuery, setTableQuery] = useState<string>('');
  const [activeLayoutTab, setActiveLayoutTab] = useState<'tabs' | 'diagram'>('tabs');

  const filteredRows = TABLE_ITEMS.filter((row) =>
    row.name.toLowerCase().includes(tableQuery.trim().toLowerCase())
  );
  const totalSize = filteredRows.reduce((sum, r) => sum + r.size, 0);

  return (
    <section
      id="live-blocks"
      className="py-16 sm:py-24 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/20 font-sans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="font-mono text-xs text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-2">
              Live Blocks
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
              Markdown that doesn&apos;t just render. It responds.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Create charts, calculators, interactive tables, and structured layouts directly inside your document. WriterMD turns Markdown from static text into a more useful working document.
            </p>
          </div>

          {onExploreLiveBlocks && (
            <div className="shrink-0">
              <Button
                variant="brand"
                size="md"
                onClick={onExploreLiveBlocks}
              >
                <span>Explore Live Blocks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* 4 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 01 — Interactive Charts */}
          <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                01 — Interactive Charts
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Interactive Charts
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Line, area, bar, pie, radar, scatter, and more — with hover tooltips and custom colors.
              </p>
            </div>

            {/* Mini Chart Proof */}
            <div className="rounded-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4">
              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 mb-3">
                <span>```chart:bar</span>
                <span className="text-brand-600 dark:text-brand-400 tabular-nums">
                  {hoveredBar !== null ? `${CHART_BARS[hoveredBar].label}: ${CHART_BARS[hoveredBar].value}%` : 'Hover bars'}
                </span>
              </div>
              <div className="h-24 flex items-end gap-3 pt-2">
                {CHART_BARS.map((bar, idx) => {
                  const isActive = hoveredBar === idx;
                  return (
                    <button
                      key={bar.label}
                      type="button"
                      onMouseEnter={() => setHoveredBar(idx)}
                      onFocus={() => setHoveredBar(idx)}
                      className="flex-1 flex flex-col items-center gap-1.5 cursor-pointer group focus:outline-none"
                    >
                      <div className="w-full h-16 flex items-end">
                        <div
                          style={{ height: `${bar.value}%` }}
                          className={`w-full rounded-t-xs transition-colors ${
                            isActive
                              ? 'bg-brand-600 dark:bg-brand-500'
                              : 'bg-neutral-300 dark:bg-neutral-700 group-hover:bg-brand-400'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                        {bar.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 02 — Live Calculators */}
          <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                02 — Live Calculators
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Live Calculators
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Build lightweight calculators with sliders, toggles, dropdowns, and custom output formats.
              </p>
            </div>

            {/* Mini Calculator Proof */}
            <div className="rounded-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                <span>```calculator</span>
                <span className="text-neutral-900 dark:text-white font-semibold tabular-nums">
                  Total: ${(calcHours * calcRate).toLocaleString()}
                </span>
              </div>
              <div className="space-y-2.5">
                <label className="block">
                  <div className="flex justify-between text-[11px] text-neutral-600 dark:text-neutral-400 mb-1">
                    <span>Hours</span>
                    <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100">{calcHours}h</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={40}
                    value={calcHours}
                    onChange={(e) => setCalcHours(Number(e.target.value))}
                    aria-label="Calculator hours"
                    className="w-full accent-brand-600 cursor-pointer h-1.5"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-[11px] text-neutral-600 dark:text-neutral-400 mb-1">
                    <span>Rate</span>
                    <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100">${calcRate}/hr</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={150}
                    step={5}
                    value={calcRate}
                    onChange={(e) => setCalcRate(Number(e.target.value))}
                    aria-label="Calculator hourly rate"
                    className="w-full accent-brand-600 cursor-pointer h-1.5"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 03 — Interactive Data Tables */}
          <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                03 — Interactive Data Tables
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Interactive Data Tables
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Search, sort, paginate, total columns, and explore Markdown tables without leaving the document.
              </p>
            </div>

            {/* Mini Data Table Proof */}
            <div className="rounded-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-3 space-y-2.5">
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                <Search className="w-3 h-3 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  value={tableQuery}
                  onChange={(e) => setTableQuery(e.target.value)}
                  placeholder="Filter rows..."
                  aria-label="Filter demo table rows"
                  className="w-full bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              <div className="overflow-hidden rounded-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                <table className="w-full text-left border-collapse text-[11px]">
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {filteredRows.map((row) => (
                      <tr key={row.name}>
                        <td className="py-1.5 px-2.5 font-medium text-neutral-900 dark:text-neutral-100">{row.name}</td>
                        <td className="py-1.5 px-2.5 font-mono text-neutral-500 dark:text-neutral-400">{row.status}</td>
                        <td className="py-1.5 px-2.5 font-mono tabular-nums text-right text-neutral-700 dark:text-neutral-300">{row.size} KB</td>
                      </tr>
                    ))}
                    <tr className="bg-neutral-50 dark:bg-neutral-900/60 font-mono text-neutral-600 dark:text-neutral-300">
                      <td className="py-1.5 px-2.5 font-semibold" colSpan={2}>Total</td>
                      <td className="py-1.5 px-2.5 text-right font-semibold tabular-nums">{totalSize} KB</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 04 — Smart Layouts & Diagrams */}
          <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                04 — Smart Layouts &amp; Diagrams
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Smart Layouts &amp; Diagrams
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Use columns, tabs, cards, details, progress bars, and zoomable Mermaid diagrams to structure information clearly.
              </p>
            </div>

            {/* Mini Layout & Diagram Proof */}
            <div className="rounded-sm border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex rounded-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setActiveLayoutTab('tabs')}
                    className={`px-2.5 py-1 rounded-xs font-medium cursor-pointer transition-colors ${
                      activeLayoutTab === 'tabs'
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    Progress &amp; Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLayoutTab('diagram')}
                    className={`px-2.5 py-1 rounded-xs font-medium cursor-pointer transition-colors ${
                      activeLayoutTab === 'diagram'
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    Mermaid Flow
                  </button>
                </div>
                <span className="font-mono text-[10px] text-neutral-400">:::tabs</span>
              </div>

              {activeLayoutTab === 'tabs' ? (
                <div className="space-y-2.5 pt-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">Draft Completion</span>
                    <span className="font-mono tabular-nums text-brand-600 dark:text-brand-400">78%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                    <div className="h-full w-[78%] rounded-full bg-brand-600 dark:bg-brand-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-2.5 py-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                      Column A · Spec
                    </div>
                    <div className="rounded-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-2.5 py-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                      Column B · Notes
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 py-3 px-2 rounded-xs border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 font-mono text-[11px]">
                  <span className="px-2 py-1 rounded-xs border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200">
                    Markdown
                  </span>
                  <span className="text-neutral-400">→</span>
                  <span className="px-2 py-1 rounded-xs border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                    Live Block
                  </span>
                  <span className="text-neutral-400">→</span>
                  <span className="px-2 py-1 rounded-xs border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200">
                    Export
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
