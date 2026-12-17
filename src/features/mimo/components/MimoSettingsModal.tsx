import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Check,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Lock,
  Unlock,
  Download,
} from 'lucide-react';
import { useMimoStore } from '../stores/useMimoStore';
import { useStyleDnaStore } from '../stores/useStyleDnaStore';
import {
  MimoSettingsTab,
  MimoModelChoice,
  ThinkingLevel,
  MimoContextBudgetMode,
} from '../types/mimoTypes';
import { StyleTone, StyleFormatting, StyleVoice } from '../types/styleDnaTypes';
import {
  validateGeminiApiKey,
  fetchLiveGeminiHealthAndQuota,
} from '../services/mimoGeminiService';
import {
  loadIntelligenceSettings,
  saveIntelligenceSettings,
  exportIntelligenceProfile,
  resetAllIntelligenceData,
  IntelligenceSettings,
} from '../services/intelligenceStorageService';
import {
  loadLearnedPreferences,
  togglePreferenceLock,
  deleteLearnedPreference,
  LearnedPreference,
} from '../services/preferenceMemoryService';

const TABS: { id: MimoSettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'byok', label: 'Gemini Key' },
  { id: 'style', label: 'Style DNA' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'usage', label: 'Usage' },
];

const MODEL_OPTIONS: { id: MimoModelChoice; label: string; desc: string }[] = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', desc: 'Fast pair-writing & quick edits' },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.6 Flash', desc: 'Balanced multi-turn & high accuracy' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', desc: 'Deep reasoning & complex analysis' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', desc: 'Advanced reasoning, review & cross-doc' },
];

const THINKING_OPTIONS_BY_MODEL: Record<string, { id: ThinkingLevel; label: string }[]> = {
  'gemini-4-hydrogen': [
    { id: 'LOW', label: 'Low' },
    { id: 'MEDIUM', label: 'Medium' },
    { id: 'HIGH', label: 'High' },
    { id: 'XHIGH', label: 'XHigh' },
  ],
  'gemini-3.5-flash-lite': [],
  default: [
    { id: 'AUTO', label: 'Auto' },
    { id: 'LOW', label: 'Low' },
    { id: 'MEDIUM', label: 'Medium' },
    { id: 'HIGH', label: 'High' },
  ],
};

const CONTEXT_MODES: { id: MimoContextBudgetMode; label: string; budget: string; desc: string }[] = [
  { id: 'selection', label: 'Selection', budget: '4K', desc: 'Selected text only' },
  { id: 'section', label: 'Section', budget: '8K', desc: 'Active heading & block' },
  { id: 'smart', label: 'Smart', budget: '16–32K', desc: 'Relevant sections (Default)' },
  { id: 'full', label: 'Full Doc', budget: '64–128K', desc: 'Whole document context' },
];

const formatCompactNumber = (n?: number): string => {
  if (typeof n !== 'number' || Number.isNaN(n)) return 'Unknown';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};

const maskKey = (key: string): string => {
  if (!key) return '';
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••••••${key.slice(-4)}`;
};

export const MimoSettingsModal: React.FC = () => {
  const isOpen = useMimoStore((s) => s.isSettingsModalOpen);
  if (!isOpen) return null;
  return <MimoSettingsModalInner />;
};

const MimoSettingsModalInner: React.FC = () => {
  const activeTab = useMimoStore((s) => s.settingsModalTab);
  const setActiveTab = useMimoStore((s) => s.setSettingsModalTab);
  const closeModal = useMimoStore((s) => s.closeSettingsModal);

  // Mimo preferences
  const selectedModel = useMimoStore((s) => s.selectedModel);
  const setSelectedModel = useMimoStore((s) => s.setSelectedModel);
  const thinkingLevel = useMimoStore((s) => s.thinkingLevel);
  const setThinkingLevel = useMimoStore((s) => s.setThinkingLevel);
  const showThinking = useMimoStore((s) => s.showThinking);
  const setShowThinking = useMimoStore((s) => s.setShowThinking);
  const autoRouteCommands = useMimoStore((s) => s.autoRouteCommands);
  const setAutoRouteCommands = useMimoStore((s) => s.setAutoRouteCommands);
  const allowModelFallback = useMimoStore((s) => s.allowModelFallback);
  const setAllowModelFallback = useMimoStore((s) => s.setAllowModelFallback);
  const contextBudgetMode = useMimoStore((s) => s.contextBudgetMode);
  const setContextBudgetMode = useMimoStore((s) => s.setContextBudgetMode);

  // Quota & BYOK
  const quota = useMimoStore((s) => s.quota);
  const setUserApiKey = useMimoStore((s) => s.setUserApiKey);

  const envApiKey = (
    (import.meta.env?.VITE_GEMINI_API_KEY as string) ||
    (import.meta.env?.GEMINI_API_KEY as string) ||
    ''
  ).trim();
  const storeApiKey = quota.userApiKey?.trim() || '';
  const activeApiKey =
    storeApiKey || (envApiKey && !envApiKey.includes('your_gemini') ? envApiKey : '');
  const isByokActive = Boolean(activeApiKey);

  // BYOK local state
  const [keyInput, setKeyInput] = useState('');
  const [showKeyText, setShowKeyText] = useState(false);
  const [isEditingKey, setIsEditingKey] = useState(!storeApiKey);
  const [isValidatingKey, setIsValidatingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keySavedToast, setKeySavedToast] = useState(false);

  // Usage ping state (manual only)
  const [isPinging, setIsPinging] = useState(false);
  const [pingError, setPingError] = useState<string | null>(null);
  const [pingMessage, setPingMessage] = useState<string | null>(null);

  // Style DNA
  const tone = useStyleDnaStore((s) => s.tone);
  const setTone = useStyleDnaStore((s) => s.setTone);
  const formatting = useStyleDnaStore((s) => s.formatting);
  const setFormatting = useStyleDnaStore((s) => s.setFormatting);
  const voiceBias = useStyleDnaStore((s) => s.voiceBias);
  const setVoiceBias = useStyleDnaStore((s) => s.setVoiceBias);
  const customPromptInstruction = useStyleDnaStore((s) => s.customPromptInstruction || '');
  const setCustomPromptInstruction = useStyleDnaStore((s) => s.setCustomPromptInstruction);
  const resetToDefaults = useStyleDnaStore((s) => s.resetToDefaults);

  // Intelligence 2.0 controls
  const [intelSettings, setIntelSettings] = useState<IntelligenceSettings>(() =>
    loadIntelligenceSettings()
  );
  const [learnedPrefs, setLearnedPrefs] = useState<LearnedPreference[]>(() =>
    loadLearnedPreferences()
  );
  const [intelResetToast, setIntelResetToast] = useState(false);

  const updateIntelSetting = (partial: Partial<IntelligenceSettings>) => {
    const next = saveIntelligenceSettings(partial);
    setIntelSettings(next);
  };

  const refreshLearnedPrefs = () => {
    setLearnedPrefs(loadLearnedPreferences());
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const handleSaveKey = async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setKeyError('Enter a valid Gemini API key (AIza... or AQ...).');
      return;
    }
    setIsValidatingKey(true);
    setKeyError(null);
    const res = await validateGeminiApiKey(trimmed);
    setIsValidatingKey(false);

    if (res.valid) {
      setUserApiKey(trimmed);
      setKeyInput('');
      setIsEditingKey(false);
      setKeySavedToast(true);
      setTimeout(() => setKeySavedToast(false), 2500);
    } else {
      setKeyError(res.error || 'Could not verify API key with Google AI Studio.');
    }
  };

  const handleRemoveKey = () => {
    setUserApiKey('');
    setKeyInput('');
    setIsEditingKey(true);
    setKeyError(null);
  };

  const handleManualPing = async () => {
    setIsPinging(true);
    setPingError(null);
    setPingMessage(null);
    try {
      const res = await fetchLiveGeminiHealthAndQuota(activeApiKey, true);
      if (res.valid) {
        setPingMessage(`Connected · ${res.latencyMs}ms`);
        setTimeout(() => setPingMessage(null), 3500);
      } else {
        setPingError(res.error || 'Connection check failed');
      }
    } catch (err: any) {
      setPingError(err?.message || 'Failed to reach Gemini API');
    } finally {
      setIsPinging(false);
    }
  };

  // Telemetry metrics
  const requestsToday = quota.requestsToday ?? 0;
  const failedToday = quota.failedRequestsToday ?? 0;
  const totalTokensToday = quota.totalTokensToday ?? 0;
  const promptTokensToday = quota.promptTokensToday ?? 0;
  const candidatesTokensToday = quota.candidatesTokensToday ?? 0;
  const thinkingTokensToday = quota.thinkingTokensToday;
  const cachedTokensToday = quota.cachedTokensToday;
  const avgLatencyMs =
    requestsToday > 0 && quota.totalLatencyMsToday && quota.totalLatencyMsToday > 0
      ? Math.round(quota.totalLatencyMsToday / requestsToday)
      : quota.liveLatencyMs || quota.lastRequestLatencyMs || 0;
  const successRate =
    requestsToday > 0
      ? `${Math.max(0, Math.round(((requestsToday - failedToday) / requestsToday) * 1000) / 10)}%`
      : 'Unknown';
  const liveStatus = quota.liveApiStatus || (isByokActive ? 'HEALTHY' : 'UNCONFIGURED');
  const modelUsageToday = quota.modelUsageToday || {};

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 font-sans"
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-label="Mimo Settings"
    >
      <div
        className="w-full max-w-2xl bg-[var(--surface)] border border-[var(--border-strong)] rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--elevated)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-[var(--text)] tracking-tight">
              Mimo Settings
            </h2>
            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-2 py-0.5 rounded-sm">
              Local-first
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[var(--muted)] bg-[var(--surface)] border border-[var(--border)] rounded-sm">
              Ctrl+Shift+L
            </kbd>
            <button
              type="button"
              onClick={closeModal}
              className="p-1.5 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--subtle)] transition-colors cursor-pointer"
              title="Close (Esc)"
              aria-label="Close settings"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="px-5 pt-2.5 border-b border-[var(--border)] bg-[var(--surface)] flex items-center gap-1 shrink-0">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 -mb-px ${
                  isActive
                    ? 'border-brand-600 text-[var(--text)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'byok' && isByokActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* TAB 1: GENERAL */}
          {activeTab === 'general' && (
            <div className="space-y-5">
              {/* Default Model & Thinking */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Active Model
                  </label>
                  <div className="space-y-1.5">
                    {MODEL_OPTIONS.map((m) => {
                      const active = selectedModel === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedModel(m.id)}
                          className={`w-full text-left px-3 py-2 rounded-sm border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            active
                              ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-[var(--text)]'
                              : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-xs text-[var(--text)]">{m.label}</div>
                            <div className="text-[10.5px] text-[var(--muted)] truncate">{m.desc}</div>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  {(THINKING_OPTIONS_BY_MODEL[selectedModel] || THINKING_OPTIONS_BY_MODEL.default).length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                        Default Thinking Effort
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {(THINKING_OPTIONS_BY_MODEL[selectedModel] || THINKING_OPTIONS_BY_MODEL.default).map((opt) => {
                          const active = thinkingLevel === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setThinkingLevel(opt.id)}
                              className={`py-1.5 px-2 rounded-sm border text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-brand-600 bg-brand-600 text-white'
                                  : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Context Budget Mode
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CONTEXT_MODES.map((cm) => {
                        const active = contextBudgetMode === cm.id;
                        return (
                          <button
                            key={cm.id}
                            type="button"
                            onClick={() => setContextBudgetMode(cm.id)}
                            className={`text-left px-2.5 py-1.5 rounded-sm border transition-colors cursor-pointer ${
                              active
                                ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-[var(--text)]'
                                : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-[11px] text-[var(--text)]">{cm.label}</span>
                              <span className="text-[10px] font-mono text-[var(--muted)] tabular-nums">{cm.budget}</span>
                            </div>
                            <div className="text-[10px] text-[var(--muted)] truncate">{cm.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Behavior Toggles */}
              <div className="border border-[var(--border)] rounded-sm divide-y divide-[var(--border)] bg-[var(--elevated)]">
                <ToggleRow
                  label="Show Thinking Summaries"
                  description="Display Mimo's reasoning timeline steps while generating responses."
                  checked={showThinking}
                  onChange={setShowThinking}
                />
                <ToggleRow
                  label="Auto-Route Slash Commands"
                  description="Route /summarize and /translate to lightweight models automatically."
                  checked={autoRouteCommands}
                  onChange={setAutoRouteCommands}
                />
                <ToggleRow
                  label="Opt-in Model Fallback"
                  description="Fall back to a secondary Flash model only when your selected model hits quota."
                  checked={allowModelFallback}
                  onChange={setAllowModelFallback}
                />
              </div>

              {/* Privacy Boundary Notice */}
              <div className="px-3.5 py-2.5 rounded-sm border border-[var(--border)] bg-[var(--subtle)] text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <span className="font-semibold text-[var(--text)]">Privacy boundary:</span>{' '}
                Documents marked private and <code className="font-mono text-[10px]">&lt;privateDetail&gt;</code> blocks are stripped locally and never sent to Gemini.
              </div>
            </div>
          )}

          {/* TAB 2: GEMINI KEY (BYOK) */}
          {activeTab === 'byok' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-semibold text-xs text-[var(--text)]">
                    Bring Your Own Key (BYOK)
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    Connect a free or paid Google AI Studio key (<code className="font-mono">AIza...</code> or <code className="font-mono">AQ...</code>). Your key is encrypted with Web Crypto AES-GCM in local browser storage and never sent to WriterMD servers.
                  </p>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline pt-0.5"
                  >
                    <span>Get a Gemini API key at aistudio.google.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[10.5px] font-medium ${
                    isByokActive
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isByokActive ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
                  {isByokActive ? 'Connected' : 'Not configured'}
                </span>
              </div>

              {storeApiKey && !isEditingKey ? (
                <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[10.5px] font-medium text-[var(--muted)]">Saved Key</div>
                    <div className="font-mono text-xs text-[var(--text)] truncate">
                      {showKeyText ? storeApiKey : maskKey(storeApiKey)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowKeyText((v) => !v)}
                      className="p-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                      title={showKeyText ? 'Hide key' : 'Reveal key'}
                    >
                      {showKeyText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyInput('');
                        setIsEditingKey(true);
                        setKeyError(null);
                      }}
                      className="px-2.5 py-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[11px] font-medium text-[var(--text)] hover:bg-[var(--subtle)] cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveKey}
                      className="p-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Remove saved key"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                    Gemini API Key
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type={showKeyText ? 'text' : 'password'}
                      value={keyInput}
                      onChange={(e) => {
                        setKeyInput(e.target.value);
                        if (keyError) setKeyError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveKey();
                        }
                      }}
                      placeholder="AIzaSy... or AQ..."
                      className="flex-1 px-3 py-2 rounded-sm border border-[var(--border-strong)] bg-[var(--elevated)] font-mono text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-brand-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeyText((v) => !v)}
                      className="p-2 rounded-sm border border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                      title={showKeyText ? 'Hide key' : 'Show key'}
                    >
                      {showKeyText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {keyError && (
                    <div className="p-2.5 rounded-sm border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-[11px] text-rose-700 dark:text-rose-300 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{keyError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {storeApiKey && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingKey(false);
                          setKeyError(null);
                        }}
                        className="px-3 py-1.5 rounded-sm border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--elevated)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveKey}
                      disabled={isValidatingKey || !keyInput.trim()}
                      className="px-3.5 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isValidatingKey ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Verifying...</span>
                        </>
                      ) : (
                        <span>Verify & Save Key</span>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {keySavedToast && (
                <div className="p-2.5 rounded-sm border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>Gemini API key verified and stored encrypted locally.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STYLE DNA */}
          {activeTab === 'style' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Writing Tone
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'crisp-technical', label: 'Technical' },
                        { id: 'conversational', label: 'Conversational' },
                        { id: 'academic', label: 'Academic' },
                        { id: 'executive', label: 'Executive' },
                        { id: 'concise', label: 'Concise' },
                      ] as { id: StyleTone; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTone(opt.id)}
                        className={`py-1.5 px-2.5 rounded-sm border text-[11px] font-medium text-left cursor-pointer transition-colors ${
                          tone === opt.id
                            ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-[var(--text)]'
                            : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Structure & Formatting
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'balanced', label: 'Balanced' },
                          { id: 'bullet-heavy', label: 'Bullets' },
                          { id: 'prose-focused', label: 'Prose' },
                        ] as { id: StyleFormatting; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFormatting(opt.id)}
                          className={`py-1.5 px-2 rounded-sm border text-[11px] font-medium cursor-pointer transition-colors ${
                            formatting === opt.id
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Voice Bias
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'active-strict', label: 'Active Voice' },
                          { id: 'neutral', label: 'Neutral' },
                        ] as { id: StyleVoice; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVoiceBias(opt.id)}
                          className={`py-1.5 px-2 rounded-sm border text-[11px] font-medium cursor-pointer transition-colors ${
                            voiceBias === opt.id
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Custom Writing Instruction
                </label>
                <textarea
                  rows={2}
                  value={customPromptInstruction}
                  onChange={(e) => setCustomPromptInstruction(e.target.value)}
                  placeholder="e.g., Prefer concise headings, avoid marketing buzzwords, keep code blocks minimal..."
                  className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--elevated)] text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-brand-600 resize-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetToDefaults}
                  className="text-[11px] text-[var(--muted)] hover:text-[var(--text)] underline underline-offset-2 cursor-pointer"
                >
                  Reset Style DNA to defaults
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: MIMO INTELLIGENCE 2.0 */}
          {activeTab === 'intelligence' && (
            <div className="space-y-4">
              <div className="border border-[var(--border)] rounded-sm divide-y divide-[var(--border)] bg-[var(--elevated)]">
                <ToggleRow
                  label="Learn from my interactions"
                  description="Store behavioral patterns, workflow sequences, and style preferences locally."
                  checked={intelSettings.learnFromInteractions}
                  onChange={(v) => updateIntelSetting({ learnFromInteractions: v })}
                />
                <ToggleRow
                  label="Proactive suggestions"
                  description="Recommend contextual next actions based on document structure and history."
                  checked={intelSettings.proactiveSuggestions}
                  onChange={(v) => updateIntelSetting({ proactiveSuggestions: v })}
                />
                <ToggleRow
                  label="Document awareness"
                  description="Adapt suggestions and profiles to the active document category."
                  checked={intelSettings.documentAwareness}
                  onChange={(v) => updateIntelSetting({ documentAwareness: v })}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Learned Preferences
                  </label>
                  <span className="text-[10.5px] font-mono text-[var(--muted)] tabular-nums">
                    {learnedPrefs.length} stored locally
                  </span>
                </div>

                {learnedPrefs.length === 0 ? (
                  <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] text-[11px] text-[var(--muted)]">
                    No learned preferences recorded yet. Mimo learns preferences locally as you chat and edit.
                  </div>
                ) : (
                  <div className="border border-[var(--border)] rounded-sm divide-y divide-[var(--border)] bg-[var(--elevated)]">
                    {learnedPrefs.map((pref) => (
                      <div
                        key={`${pref.scope}:${pref.scopeId || 'default'}:${pref.key}`}
                        className="px-3.5 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-xs text-[var(--text)]">
                              {pref.key}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-sm bg-[var(--subtle)] border border-[var(--border)] text-[10px] font-mono text-[var(--text)]">
                              {String(pref.value)}
                            </span>
                            <span className="text-[10px] font-mono text-[var(--muted)] tabular-nums">
                              {Math.round(pref.confidence * 100)}%
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--muted)]">
                            {pref.source} · {pref.scope}
                            {pref.locked ? ' · Locked' : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              togglePreferenceLock(pref.key, pref.scope, pref.scopeId);
                              refreshLearnedPrefs();
                            }}
                            className="p-1.5 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--subtle)] transition-colors cursor-pointer"
                            title={pref.locked ? 'Unlock preference' : 'Lock preference'}
                            aria-label={pref.locked ? 'Unlock preference' : 'Lock preference'}
                          >
                            {pref.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteLearnedPreference(pref.key, pref.scope, pref.scopeId);
                              refreshLearnedPrefs();
                            }}
                            className="p-1.5 rounded-sm text-[var(--muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Delete preference"
                            aria-label="Delete preference"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Personalization stored locally (30-day event retention · 5MB cap).
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const profile = exportIntelligenceProfile();
                      const blob = new Blob([JSON.stringify(profile, null, 2)], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'mimo-intelligence-profile.json';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Export Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllIntelligenceData();
                      refreshLearnedPrefs();
                      setIntelResetToast(true);
                      setTimeout(() => setIntelResetToast(false), 2500);
                    }}
                    className="px-2.5 py-1.5 rounded-sm border border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{intelResetToast ? 'Cleared' : 'Clear Learned Data'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: USAGE & TELEMETRY */}
          {activeTab === 'usage' && (
            <div className="space-y-4 tabular-nums">
              {/* Connection Bar */}
              <div className="px-3.5 py-2.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      liveStatus === 'THROTTLED'
                        ? 'bg-amber-500'
                        : liveStatus === 'UNCONFIGURED'
                        ? 'bg-neutral-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-medium text-xs text-[var(--text)]">
                    {isByokActive ? 'Personal BYOK Key' : 'Shared Project Demo Tier'}
                  </span>
                  <span className="text-[10.5px] text-[var(--muted)]">
                    · {liveStatus === 'THROTTLED' ? 'Rate limited' : liveStatus === 'UNCONFIGURED' ? 'No personal key' : 'Ready'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {pingMessage && (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      {pingMessage}
                    </span>
                  )}
                  {pingError && (
                    <span className="text-[11px] text-rose-600 dark:text-rose-400 truncate max-w-[180px]">
                      {pingError}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleManualPing}
                    disabled={isPinging}
                    className="px-2.5 py-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[11px] font-medium text-[var(--text)] hover:bg-[var(--subtle)] disabled:opacity-50 cursor-pointer"
                  >
                    {isPinging ? 'Checking...' : 'Test Connection'}
                  </button>
                </div>
              </div>

              {/* 4-Card KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <KpiCard
                  label="Requests Today"
                  value={String(requestsToday)}
                  sub={`/ ${isByokActive ? '1,500' : '45'}`}
                />
                <KpiCard
                  label="Total Tokens"
                  value={formatCompactNumber(totalTokensToday)}
                  sub="today"
                />
                <KpiCard
                  label="Avg Latency"
                  value={avgLatencyMs > 0 ? `${avgLatencyMs}ms` : 'Unknown'}
                  sub={avgLatencyMs > 0 ? 'response' : 'no samples'}
                />
                <KpiCard
                  label="Success Rate"
                  value={successRate}
                  sub={requestsToday > 0 ? `${requestsToday - failedToday} ok` : 'no requests'}
                />
              </div>

              {/* Token Distribution */}
              <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Token Distribution
                  </span>
                  <span className="text-[10.5px] text-[var(--muted)]">
                    Local session estimate
                  </span>
                </div>

                <div className="w-full h-1.5 bg-[var(--subtle)] rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-neutral-900 dark:bg-neutral-100"
                    style={{
                      width: `${totalTokensToday > 0 ? (promptTokensToday / totalTokensToday) * 100 : 50}%`,
                    }}
                    title="Input tokens"
                  />
                  <div
                    className="h-full bg-neutral-400 dark:bg-neutral-500"
                    style={{
                      width: `${totalTokensToday > 0 ? (candidatesTokensToday / totalTokensToday) * 100 : 50}%`,
                    }}
                    title="Output tokens"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div>
                    <div className="text-[var(--muted)]">Input</div>
                    <div className="font-semibold text-[var(--text)]">{formatCompactNumber(promptTokensToday)}</div>
                  </div>
                  <div>
                    <div className="text-[var(--muted)]">Output</div>
                    <div className="font-semibold text-[var(--text)]">{formatCompactNumber(candidatesTokensToday)}</div>
                  </div>
                  <div>
                    <div className="text-[var(--muted)]">Thinking</div>
                    <div className="font-semibold text-[var(--text)]">{formatCompactNumber(thinkingTokensToday)}</div>
                  </div>
                  <div>
                    <div className="text-[var(--muted)]">Cached</div>
                    <div className="font-semibold text-[var(--text)]">{formatCompactNumber(cachedTokensToday)}</div>
                  </div>
                </div>
              </div>

              {/* Model Fleet Today */}
              <div className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Model Fleet Today
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {MODEL_OPTIONS.map((model) => {
                    const isSelected = selectedModel === model.id;
                    const reqs = modelUsageToday[model.id]?.requests || 0;
                    const toks = modelUsageToday[model.id]?.tokens || 0;
                    return (
                      <div key={model.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-xs text-[var(--text)] truncate">
                              {model.label}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-[var(--muted)]">
                            {reqs} req · {formatCompactNumber(toks)} tok
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedModel(model.id)}
                          disabled={isSelected}
                          className={`px-2.5 py-1 rounded-sm border text-[11px] font-medium transition-colors ${
                            isSelected
                              ? 'border-transparent text-[var(--muted)] cursor-default'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--subtle)] cursor-pointer'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Use'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

const KpiCard: React.FC<{ label: string; value: string; sub: string }> = ({ label, value, sub }) => (
  <div className="p-3 rounded-sm border border-[var(--border)] bg-[var(--elevated)] space-y-1">
    <div className="text-[10.5px] font-medium text-[var(--muted)]">{label}</div>
    <div className="text-base font-semibold tracking-tight text-[var(--text)]">
      {value}
      <span className="text-[10.5px] font-normal text-[var(--muted)] ml-1">{sub}</span>
    </div>
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
    <div className="min-w-0">
      <div className="font-medium text-xs text-[var(--text)]">{label}</div>
      <div className="text-[10.5px] text-[var(--muted)]">{description}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
        checked
          ? 'bg-brand-600 border-brand-600'
          : 'bg-[var(--subtle)] border-[var(--border-strong)]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform mt-0.5 ${
          checked ? 'translate-x-4 ml-0.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);
