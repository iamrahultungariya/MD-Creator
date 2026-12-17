import React from 'react';

interface CapabilityRow {
  capability: string;
  benefit: string;
}

const CAPABILITY_ROWS: CapabilityRow[] = [
  {
    capability: 'Local-first storage',
    benefit: 'Your notes stay available even offline',
  },
  {
    capability: 'No account required',
    benefit: 'Open and start writing instantly',
  },
  {
    capability: 'Optional AI',
    benefit: 'Help when needed, silence when not',
  },
  {
    capability: 'Rich Markdown support',
    benefit: 'Write technical and structured documents easily',
  },
  {
    capability: 'Interactive blocks',
    benefit: 'Go beyond static documents',
  },
  {
    capability: 'Clean exports',
    benefit: 'Share polished work in usable formats',
  },
];

export const WhyWriterMdSection: React.FC = () => {
  return (
    <section
      id="why-writermd"
      className="py-16 sm:py-24 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/20 font-sans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Section Header */}
        <div className="max-w-2xl">
          <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-2">
            Privacy &amp; Ownership
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Built for speed, privacy, and ownership.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            WriterMD is designed to feel fast, stay local by default, and give you control over your documents, exports, and AI usage.
          </p>
        </div>

        {/* 3 Core Ownership Pillars */}
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-neutral-950 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800">
            {/* 01 / STORAGE */}
            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 block mb-4">
                  01 / STORAGE
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white mb-3">
                  Your writing stays with you.
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-6">
                  Documents save locally in your browser with fast offline access and no forced cloud dependency.
                </p>
              </div>
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                IndexedDB · Offline-ready
              </div>
            </div>

            {/* 02 / AI */}
            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 block mb-4">
                  02 / AI
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white mb-3">
                  Use AI only when you choose.
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-6">
                  Mimo is optional. Connect your own Gemini key when needed and keep control over how AI is used.
                </p>
              </div>
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                BYOK Gemini · Optional
              </div>
            </div>

            {/* 03 / EXPORT */}
            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 block mb-4">
                  03 / EXPORT
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white mb-3">
                  Take your work anywhere.
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-6">
                  Export clean PDF, Word, and Markdown files whenever you need to share, archive, or publish.
                </p>
              </div>
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                PDF · Word DOCX · Markdown
              </div>
            </div>
          </div>
        </div>

        {/* Softened 2-Column Value Table */}
        <div className="space-y-4">
          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
            Why WriterMD feels different
          </h3>
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-neutral-950 shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-xs font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                  <th className="py-3 px-4 sm:px-6 w-2/5">WriterMD</th>
                  <th className="py-3 px-4 sm:px-6 w-3/5">Why it matters</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs sm:text-sm">
                {CAPABILITY_ROWS.map((row) => (
                  <tr
                    key={row.capability}
                    className="hover:bg-neutral-50/60 dark:hover:bg-neutral-900/30 transition-colors"
                  >
                    <td className="py-3.5 px-4 sm:px-6 font-medium text-neutral-950 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span className="text-brand-600 dark:text-brand-400 font-bold select-none">✓</span>
                        <span>{row.capability}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-neutral-600 dark:text-neutral-400">
                      {row.benefit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
