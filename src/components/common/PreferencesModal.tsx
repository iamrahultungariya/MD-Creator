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
          className="w-full max-w-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-neutral-900 dark:text-neutral-100 font-sans animate-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-white dark:bg-neutral-950 shrink-0">
            <div className="flex items-center gap-2.5">
              <h2
                id="preferences-modal-title"
                className="font-semibold text-sm tracking-tight text-neutral-900 dark:text-neutral-100"
              >
                Preferences
              </h2>
              <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800">
                Ctrl+,
              </kbd>
            </div>

            <button
              type="button"
              onClick={closePreferences}
              className="p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              aria-label="Close preferences"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Tab Segmented Navigation */}
          <div className="px-5 py-2.5 border-b border-neutral-200/70 dark:border-neutral-800/80 bg-white dark:bg-neutral-950 shrink-0">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
              {TAB_LIST.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs font-semibold border border-neutral-200 dark:border-neutral-700'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        isActive ? 'text-neutral-900 dark:text-white' : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 bg-white dark:bg-neutral-950">
            {activeTab === 'editor' && <PreferencesEditorTab />}
            {activeTab === 'toolbar' && <PreferencesToolbarTab />}
            {activeTab === 'storage' && <PreferencesStorageTab docCount={docCount} />}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-white dark:bg-neutral-950 shrink-0 text-xs">
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Changes apply instantly.
            </span>
            <button
              type="button"
              onClick={closePreferences}
              className="px-4 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 font-semibold text-xs active:translate-y-[1px] transition-colors cursor-pointer shadow-xs"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
