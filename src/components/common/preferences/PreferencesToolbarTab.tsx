import React from 'react';
import { RotateCcw, Check, Sparkles } from 'lucide-react';
import {
  useToolbarSettingsStore,
  ALL_TOOLBAR_ACTIONS,
} from '../../../stores/useToolbarSettingsStore';
import { ACTION_ICON_MAP } from '../../../features/editor/components/FloatingFormattingDock';

export const PreferencesToolbarTab: React.FC = () => {
  const enabledActions = useToolbarSettingsStore((s) => s.enabledActions);
  const enableAction = useToolbarSettingsStore((s) => s.enableAction);
  const disableAction = useToolbarSettingsStore((s) => s.disableAction);
  const resetToolbarDefaults = useToolbarSettingsStore((s) => s.resetDefaults);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
        <div>
          <span className="text-xs font-semibold text-[var(--text)]">
            Selection Formatting Bar
          </span>
          <p className="text-[11px] text-[var(--muted)]">
            Choose which quick actions appear when you select text in the editor
          </p>
        </div>
        <button
          type="button"
          onClick={resetToolbarDefaults}
          className="text-[11px] text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {ALL_TOOLBAR_ACTIONS.map((action) => {
          const isEnabled = enabledActions.includes(action.id);
          const actionMeta = ACTION_ICON_MAP[action.id];

          return (
            <button
              key={action.id}
              type="button"
              onClick={() => {
                if (isEnabled) {
                  if (enabledActions.length > 2) disableAction(action.id);
                } else {
                  enableAction(action.id);
                }
              }}
              className={`p-2.5 rounded-lg border flex items-center justify-between text-left transition-colors duration-150 cursor-pointer ${
                isEnabled
                  ? 'border-[#8257F5] bg-[#8257F5]/8 text-[var(--text)] font-medium'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-4 h-4 flex items-center justify-center shrink-0 text-[var(--text-secondary)]">
                  {actionMeta?.icon || <Sparkles className="w-3.5 h-3.5" />}
                </span>
                <span className="text-xs truncate">{action.label}</span>
              </div>
              {isEnabled && <Check className="w-3.5 h-3.5 text-[#8257F5] shrink-0 ml-1" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
