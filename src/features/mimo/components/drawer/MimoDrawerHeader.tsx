import React from 'react';
import { X, Trash2, ShieldCheck, FileText, SlidersHorizontal } from 'lucide-react';
import { MimoAvatar } from '../MimoAvatar';
import { MimoQuotaRing } from '../MimoQuotaRing';
import { MascotState } from '../../types/mimoTypes';
import { useMimoStore } from '../../stores/useMimoStore';

export interface MimoDrawerHeaderProps {
  title: string;
  mascotState: MascotState;
  onClearMessages: () => void;
  onClose: () => void;
}

export const MimoDrawerHeader: React.FC<MimoDrawerHeaderProps> = ({
  title,
  mascotState,
  onClearMessages,
  onClose,
}) => {
  return (
    <div className="relative z-20 px-4 py-3 mimo-header-surface flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <MimoAvatar
          size="sm"
          state={mascotState}
          className="w-8 h-8 shrink-0"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 tracking-tight shrink-0">
              Mimo
            </span>
            <span 
              className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-2 py-0.5 rounded-md border border-emerald-200/90 dark:border-emerald-800/80 flex items-center gap-1 shrink-0 shadow-2xs"
              title="Shielded &amp; Private: Document stays local in your browser"
            >
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
              <span>Private</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            <FileText className="w-3 h-3 text-neutral-400 shrink-0" />
            <p
              className="truncate max-w-[220px]"
              title={`Active Document: ${title || 'Untitled Document'}`}
            >
              {title || 'Untitled Document'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <MimoQuotaRing />

        <button
          type="button"
          onClick={() => useMimoStore.getState().openSettingsModal('general')}
          className="p-1.5 rounded-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/80 dark:hover:bg-neutral-800 transition-colors duration-150 cursor-pointer"
          title="Mimo Settings (Ctrl+Shift+G)"
          aria-label="Mimo Settings"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onClearMessages}
          className="p-1.5 rounded-sm text-neutral-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors duration-150 cursor-pointer"
          title="Clear chat history"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onClose}
          className="p-1.5 rounded-sm text-neutral-500 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/80 dark:hover:bg-neutral-800 transition-colors duration-150 cursor-pointer ml-0.5"
          title="Close (Ctrl+J)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
