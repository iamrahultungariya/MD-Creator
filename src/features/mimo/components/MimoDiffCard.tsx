import React, { useState, useEffect, useMemo } from 'react';
import { Check, X, GitPullRequest, ArrowRight, Copy, CheckCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { MimoDiffHunk } from '../types/mimoTypes';
import { computeLineDiff } from '../services/diffService';
import { copyToClipboard } from '../../../utils/clipboard';

const INITIAL_VISIBLE_LINES = 3;
const LOAD_MORE_STEP = 25;

interface MimoDiffCardProps {
  hunk: MimoDiffHunk;
  onApply: () => void;
  onDiscard: () => void;
  onRestore?: () => void;
}

export const MimoDiffCard: React.FC<MimoDiffCardProps> = ({ hunk, onApply, onDiscard, onRestore }) => {
  const [copied, setCopied] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_LINES);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_LINES);
  }, [hunk.id]);

  const { lines, additions, deletions } = useMemo(
    () => computeLineDiff(hunk.originalLines, hunk.proposedLines),
    [hunk.originalLines, hunk.proposedLines]
  );

  const visibleLines = lines.slice(0, visibleCount);
  const remainingCount = Math.max(0, lines.length - visibleCount);

  const handleCopyProposed = async () => {
    const ok = await copyToClipboard(hunk.proposedLines);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="w-full my-3 rounded-md mimo-card-surface overflow-hidden text-xs font-sans">
      {/* Premium Minimal Header */}
      <div className="px-3.5 py-2.5 bg-sky-50/55 dark:bg-slate-900/60 border-b border-sky-200/55 dark:border-sky-300/15 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 shrink-0">
            <GitPullRequest className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs truncate">
            Proposed Modification
          </span>
          <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0">
            <span className="px-1.5 py-0.2 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-200/60 dark:border-emerald-800/60">
              +{additions}
            </span>
            <span className="px-1.5 py-0.2 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-semibold border border-rose-200/60 dark:border-rose-800/60">
              -{deletions}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Copy Proposed Code Action */}
          <button
            type="button"
            onClick={handleCopyProposed}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Copy proposed text"
            aria-label="Copy proposed text"
          >
            {copied ? (
              <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {/* State Badge */}
          {hunk.isApplied ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              <Check className="w-2.5 h-2.5 stroke-[3]" />
              Applied
            </span>
          ) : hunk.isDiscarded ? (
            <span className="text-[10px] font-medium text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
              Discarded
            </span>
          ) : (
            <span className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-700">
              Review Needed
            </span>
          )}
        </div>
      </div>

      {/* Description / Explanation */}
      {hunk.explanation && (
        <div className="px-3.5 py-1.5 bg-neutral-50/30 dark:bg-neutral-900/30 text-[11px] text-neutral-500 dark:text-neutral-400 border-b border-neutral-100 dark:border-neutral-800/80">
          {hunk.explanation}
        </div>
      )}

      {/* Windowed / Virtualized Line-Numbered Diff Gutter */}
      <div className="font-mono text-[11px] leading-relaxed max-h-64 overflow-y-auto overscroll-contain bg-white/60 dark:bg-slate-950/85 text-slate-800 dark:text-slate-200 select-text divide-y divide-sky-100/60 dark:divide-slate-900/60">
        {visibleLines.map((l, idx) => {
          if (l.type === 'added') {
            return (
              <div
                key={idx}
                className="py-1 px-3 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border-l-2 border-emerald-500 flex items-start gap-2"
              >
                <div className="flex items-center gap-1.5 w-10 shrink-0 text-[10px] font-mono text-emerald-600/70 dark:text-emerald-400/70 select-none text-right justify-end">
                  <span>{l.proposedLineNum ?? ''}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">+</span>
                </div>
                <span className="break-all whitespace-pre-wrap flex-1">{l.text || ' '}</span>
              </div>
            );
          }
          if (l.type === 'removed') {
            return (
              <div
                key={idx}
                className="py-1 px-3 bg-rose-500/10 text-rose-900 dark:text-rose-300 border-l-2 border-rose-500 flex items-start gap-2"
              >
                <div className="flex items-center gap-1.5 w-10 shrink-0 text-[10px] font-mono text-rose-600/70 dark:text-rose-400/70 select-none text-right justify-end">
                  <span>{l.originalLineNum ?? ''}</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">-</span>
                </div>
                <span className="break-all whitespace-pre-wrap line-through opacity-80 flex-1">
                  {l.text || ' '}
                </span>
              </div>
            );
          }
          return (
            <div
              key={idx}
              className="py-1 px-3 text-neutral-600 dark:text-neutral-400 border-l-2 border-transparent flex items-start gap-2 hover:bg-neutral-100/40 dark:hover:bg-neutral-900/40 transition-colors"
            >
              <div className="flex items-center gap-1.5 w-10 shrink-0 text-[10px] font-mono text-neutral-400/60 dark:text-neutral-600 select-none text-right justify-end">
                <span>{l.originalLineNum ?? l.proposedLineNum ?? ''}</span>
                <span className="opacity-0"> </span>
              </div>
              <span className="break-all whitespace-pre-wrap flex-1">{l.text || ' '}</span>
            </div>
          );
        })}

        {(remainingCount > 0 || visibleCount > INITIAL_VISIBLE_LINES) && (
          <div className="px-3 py-1.5 bg-neutral-50/90 dark:bg-slate-900/90 flex items-center justify-between gap-2 text-[11px] font-sans">
            {remainingCount > 0 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                  className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline font-medium cursor-pointer"
                >
                  <ChevronDown className="w-3 h-3" />
                  <span>
                    Load more ({Math.min(LOAD_MORE_STEP, remainingCount)} of {remainingCount} remaining)
                  </span>
                </button>
                {remainingCount > LOAD_MORE_STEP && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(lines.length)}
                    className="text-[10px] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 underline cursor-pointer"
                  >
                    Show all ({lines.length})
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[10px] text-neutral-400 font-mono">
                Showing all {lines.length} lines
              </span>
            )}
            {visibleCount > INITIAL_VISIBLE_LINES && (
              <button
                type="button"
                onClick={() => setVisibleCount(INITIAL_VISIBLE_LINES)}
                className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer ml-auto"
              >
                <ChevronUp className="w-3 h-3" />
                <span>Collapse</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Action Footer — stays visible after Discard so user can Restore or Apply */}
      {!hunk.isApplied && !hunk.isDiscarded && (
        <div className="px-3.5 py-2 bg-neutral-50/70 dark:bg-neutral-900/50 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDiscard}
            className="px-2.5 py-1.5 rounded-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-300 dark:hover:border-rose-800 text-neutral-600 dark:text-neutral-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            <span>Discard</span>
          </button>
          <button
            type="button"
            onClick={onApply}
            className="px-3 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold cursor-pointer transition-colors duration-150 flex items-center gap-1.5 shadow-2xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply Changes</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {hunk.isDiscarded && !hunk.isApplied && (
        <div className="px-3.5 py-2 bg-neutral-50/70 dark:bg-neutral-900/50 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Changes discarded — original kept.
          </span>
          <div className="flex items-center gap-1.5">
            {onRestore && (
              <button
                type="button"
                onClick={onRestore}
                className="px-2.5 py-1 rounded-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-[11px] font-medium cursor-pointer transition-colors"
              >
                Restore
              </button>
            )}
            <button
              type="button"
              onClick={onApply}
              className="px-2.5 py-1 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold cursor-pointer transition-colors flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              <span>Apply</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
