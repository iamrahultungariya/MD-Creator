import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_LINT_RULES,
  LintRuleId,
  LintRulesConfig,
} from '../features/editor/extensions/markdownLinter';

export type EditorFontFamily = 'Geist Mono' | 'JetBrains Mono' | 'Consolas' | 'monospace';
export type EditorLineHeight = 'compact' | 'normal' | 'relaxed';
export type EditorKeymapMode = 'default' | 'vim';
export type PreferencesTab = 'editor' | 'toolbar' | 'storage';

interface PreferencesState {
  // Typography
  fontFamily: EditorFontFamily;
  fontSize: number; // 13, 14, 15, 16, 18
  lineHeight: EditorLineHeight;

  // Behaviors
  wordWrap: boolean;
  showIndentGuides: boolean;
  formatOnSave: boolean;
  lintEnabled: boolean;
  lintRules: LintRulesConfig;
  lineNumbers: boolean;
  autoCloseBrackets: boolean;

  // Writing & Focus Experiences
  typewriterMode: boolean;
  focusMode: boolean;
  keymapMode: EditorKeymapMode;

  // Modal State
  isOpen: boolean;
  activeTab: PreferencesTab;

  // Actions
  setFontFamily: (font: EditorFontFamily) => void;
  setFontSize: (size: number) => void;
  setLineHeight: (height: EditorLineHeight) => void;
  setWordWrap: (wrap: boolean) => void;
  setShowIndentGuides: (show: boolean) => void;
  setFormatOnSave: (enabled: boolean) => void;
  setLintEnabled: (enabled: boolean) => void;
  setLintRule: (ruleId: LintRuleId, enabled: boolean) => void;
  setLineNumbers: (show: boolean) => void;
  setAutoCloseBrackets: (enable: boolean) => void;
  setTypewriterMode: (enabled: boolean) => void;
  setFocusMode: (enabled: boolean) => void;
  setKeymapMode: (mode: EditorKeymapMode) => void;
  setActiveTab: (tab: PreferencesTab) => void;
  openPreferences: (tab?: PreferencesTab) => void;
  closePreferences: () => void;
  togglePreferences: () => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES = {
  fontFamily: 'Geist Mono' as EditorFontFamily,
  fontSize: 15,
  lineHeight: 'normal' as EditorLineHeight,
  wordWrap: true,
  showIndentGuides: true,
  formatOnSave: false,
  lintEnabled: true,
  lintRules: { ...DEFAULT_LINT_RULES },
  lineNumbers: true,
  autoCloseBrackets: true,
  typewriterMode: false,
  focusMode: false,
  keymapMode: 'default' as EditorKeymapMode,
  activeTab: 'editor' as PreferencesTab,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      isOpen: false,

      setFontFamily: (fontFamily) => set({ fontFamily }),
      setFontSize: (fontSize) => set({ fontSize }),
      setLineHeight: (lineHeight) => set({ lineHeight }),
      setWordWrap: (wordWrap) => set({ wordWrap }),
      setShowIndentGuides: (showIndentGuides) => set({ showIndentGuides }),
      setFormatOnSave: (formatOnSave) => set({ formatOnSave }),
      setLintEnabled: (lintEnabled) => set({ lintEnabled }),
      setLintRule: (ruleId, enabled) =>
        set((state) => ({
          lintRules: {
            ...DEFAULT_LINT_RULES,
            ...state.lintRules,
            [ruleId]: enabled,
          },
        })),
      setLineNumbers: (lineNumbers) => set({ lineNumbers }),
      setAutoCloseBrackets: (autoCloseBrackets) => set({ autoCloseBrackets }),
      setTypewriterMode: (typewriterMode) => set({ typewriterMode }),
      setFocusMode: (focusMode) => set({ focusMode }),
      setKeymapMode: (keymapMode) => set({ keymapMode }),
      setActiveTab: (activeTab) => set({ activeTab }),

      openPreferences: (tab) =>
        set((state) => {
          const candidate = tab || state.activeTab;
          const nextTab: PreferencesTab =
            candidate === 'editor' || candidate === 'toolbar' || candidate === 'storage'
              ? candidate
              : 'editor';
          return {
            isOpen: true,
            activeTab: nextTab,
          };
        }),
      closePreferences: () => set({ isOpen: false }),
      togglePreferences: () => set((state) => ({ isOpen: !state.isOpen })),

      resetPreferences: () => set({ ...DEFAULT_PREFERENCES }),
    }),
    {
      name: 'md-writer-preferences',
      partialize: (state) => ({
        fontFamily: state.fontFamily,
        fontSize: state.fontSize,
        lineHeight: state.lineHeight,
        wordWrap: state.wordWrap,
        showIndentGuides: state.showIndentGuides,
        formatOnSave: state.formatOnSave,
        lineNumbers: state.lineNumbers,
        autoCloseBrackets: state.autoCloseBrackets,
        typewriterMode: state.typewriterMode,
        focusMode: state.focusMode,
        keymapMode: state.keymapMode,
      }),
    }
  )
);
