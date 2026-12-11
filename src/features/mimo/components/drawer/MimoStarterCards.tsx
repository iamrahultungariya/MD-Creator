import React, { useState, useEffect } from 'react';
import { Snowflake } from 'lucide-react';
import { MimoAvatar } from '../MimoAvatar';
import { MascotState } from '../../types/mimoTypes';
import { getDocumentContextSuggestions } from '../../services/mimoScoreboardService';
import { MimoCornerFrostAccents } from './MimoWinterOverlay';

export interface MimoStarterCardsProps {
  title: string;
  docContent?: string;
  mascotState: MascotState;
  isGenerating: boolean;
  isAiExcluded?: boolean;
  onSendPrompt: (prompt: string) => void;
}

export const MimoStarterCards: React.FC<MimoStarterCardsProps> = ({
  title,
  docContent = '',
  mascotState,
  isGenerating,
  isAiExcluded = false,
  onSendPrompt,
}) => {
  const [suggestions, setSuggestions] = useState<Array<{ id: string; label: string; prompt: string }>>([]);
  const disabled = isGenerating || isAiExcluded;

  useEffect(() => {
    let cancelled = false;
    getDocumentContextSuggestions(title, docContent).then((suggs) => {
      if (!cancelled) setSuggestions(suggs);
    });
    return () => {
      cancelled = true;
    };
  }, [title, docContent]);

  return (
    <div className="py-6 px-2 flex flex-col items-center text-center space-y-5 select-none">
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute w-32 h-32 rounded-full bg-sky-300/25 dark:bg-sky-400/15 blur-2xl pointer-events-none"
        />
        <MimoAvatar size="hero" state={mascotState} />
      </div>

      <div className="space-y-1 max-w-sm">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 tracking-tight">
          How can Mimo assist?
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Connected to{' '}
          <span className="font-medium text-neutral-700 dark:text-neutral-300">
            {title || 'Untitled Document'}
          </span>
        </p>
      </div>

      {/* Row-Wise Dynamic Suggestions (Exactly 3 based on doc content & scoreboard) */}
      <div className="w-full space-y-2 text-left pt-1">
        <div className="px-1 text-[11px] font-medium text-sky-700/80 dark:text-sky-300/75 uppercase tracking-wider flex items-center gap-1.5">
          <Snowflake className="w-3 h-3 text-sky-500 dark:text-sky-300" />
          <span>Suggested Actions</span>
        </div>

        {suggestions.map((sugg) => (
          <button
            key={sugg.id}
            type="button"
            disabled={disabled}
            onClick={() => onSendPrompt(sugg.prompt)}
            className="relative overflow-hidden w-full px-3.5 py-2.5 rounded-xl mimo-frost-card hover:border-sky-400 dark:hover:border-sky-300/60 hover:shadow-[0_4px_16px_-2px_rgba(56,189,248,0.28)] text-left flex items-center justify-between transition-all cursor-pointer disabled:opacity-40 active:translate-y-[1px] group"
          >
            <MimoCornerFrostAccents />
            <div className="relative z-10 flex items-center gap-2 min-w-0">
              <Snowflake className="w-3 h-3 text-sky-400/80 dark:text-sky-300/70 shrink-0 group-hover:rotate-45 transition-transform duration-300" />
              <span className="text-xs font-semibold text-slate-800 dark:text-sky-50 group-hover:text-slate-950 dark:group-hover:text-white truncate">
                {sugg.label}
              </span>
            </div>
            <span className="relative z-10 text-[10px] font-mono text-sky-700/70 dark:text-sky-200/70 group-hover:text-sky-900 dark:group-hover:text-white px-1.5 py-0.5 rounded-md bg-sky-100/70 dark:bg-sky-900/40 border border-sky-200/60 dark:border-sky-300/20 shrink-0 ml-2">
              Run ↵
            </span>
          </button>
        ))}

        {/* Quick Slash Commands Tip Bar */}
        <div className="pt-2 flex items-center justify-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-neutral-400 font-mono">Commands:</span>
          {['/compact', '/clean-md', '/action-items', '/trim', '/review'].map((cmd) => (
            <span
              key={cmd}
              className="px-2 py-0.5 rounded-md mimo-frost-pill text-[10px] font-mono text-slate-600 dark:text-sky-200 font-medium"
            >
              {cmd}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
