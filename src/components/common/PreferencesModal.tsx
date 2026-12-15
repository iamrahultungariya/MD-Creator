import React, { useEffect, useState } from 'react';
import { X, Type, Sliders, HardDrive } from 'lucide-react';
import { usePreferencesStore, PreferencesTab } from '../../stores/usePreferencesStore';
import { db } from '../../db';
import { ModalPortal } from './ModalPortal';
import { PreferencesEditorTab } from './preferences/PreferencesEditorTab';
import { PreferencesToolbarTab } from './preferences/PreferencesToolbarTab';
import { PreferencesStorageTab } from './preferences/PreferencesStorageTab';

const TAB_LIST: { id: PreferencesTab; label: string; icon: React.ElementType }[] = [
  { id: 'editor', label: 'Editor', icon: Type },
  { id: 'toolbar', label: 'Toolbar', icon: Sliders },
  { id: 'storage', label: 'Storage', icon: HardDrive },
];

export const PreferencesModal: React.FC = () => {
  const isOpen = usePreferencesStore((s) => s.isOpen);
  const closePreferences = usePreferencesStore((s) => s.closePreferences);
  const rawActiveTab = usePreferencesStore((s) => s.activeTab);
  const setActiveTab = usePreferencesStore((s) => s.setActiveTab);
  const [docCount, setDocCount] = useState<number>(0);

  const activeTab: PreferencesTab =
    rawActiveTab === 'editor' || rawActiveTab === 'toolbar' || rawActiveTab === 'storage'
      ? rawActiveTab
      : 'editor';

  // Defer document count query until after modal paints
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const loadCount = () => {
      db.documents
        .count()
        .then((count) => {
          if (!cancelled) setDocCount(count);
        })
        .catch(() => {});
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(loadCount, { timeout: 250 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(idleId);
      };
    }

    const timer = setTimeout(loadCount, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen]);

  return (
    <ModalPortal isOpen={isOpen} onClose={closePreferences}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 animate-in fade-in duration-150"
        onClick={(e) => {
          if (e.target === e.currentTarget) closePreferences();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preferences-modal-title"
          className="w-full max-w-xl bg-[var(--surface)] border border-[var(--border)] rounded-md shadow-xl overflow-hidden flex flex-col max-h-[85vh] text-[var(--text)] font-sans"
        >
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface)] shrink-0">
            <div className="flex items-center gap-2.5">
              <h2
                id="preferences-modal-title"
                className="font-semibold text-sm tracking-tight text-[var(--text)]"
              >
                Preferences
              </h2>
              <kbd className="px-1.5 py-0.5 rounded-sm text-[10px] font-mono bg-[var(--elevated)] text-[var(--muted)] border border-[var(--border)]">
                Ctrl+,
              </kbd>
            </div>

            <button
              type="button"
              onClick={closePreferences}
              className="p-1.5 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer"
              aria-label="Close preferences"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Tab Segmented Navigation */}
          <div className="px-5 py-2.5 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-sm bg-[var(--elevated)] border border-[var(--border)] text-xs">
              {TAB_LIST.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-1.5 px-3 rounded-sm flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border-strong)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)] border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        isActive ? 'text-brand-600 dark:text-brand-400' : 'text-[var(--muted)]'
                      }`}
                    />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 bg-[var(--surface)]">
            {activeTab === 'editor' && <PreferencesEditorTab />}
            {activeTab === 'toolbar' && <PreferencesToolbarTab />}
            {activeTab === 'storage' && <PreferencesStorageTab docCount={docCount} />}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-[var(--border)] flex items-center justify-between bg-[var(--surface)] shrink-0 text-xs">
            <span className="text-[11px] text-[var(--muted)]">
              Changes apply instantly.
            </span>
            <button
              type="button"
              onClick={closePreferences}
              className="px-4 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
