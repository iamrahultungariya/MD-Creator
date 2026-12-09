import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  StopCircle,
  Brain,
  Zap,
  SlidersHorizontal,
  Pin,
  ChevronUp,
  Check,
} from 'lucide-react';
import { ThinkingLevel, MimoModelChoice } from '../../types/mimoTypes';
import { useMimoStore } from '../../stores/useMimoStore';
import { MimoSettingsPopover } from './MimoSettingsPopover';
import { MimoDocPinSelector } from './MimoDocPinSelector';
import { db } from '../../../../db';
import { getActiveChatFollowUpSuggestions } from '../../services/mimoScoreboardService';

const MIMO_SLASH_COMMANDS = [
  {
    cmd: '/summarize',
    label: 'Summarize Note',
    prompt: 'Extract key takeaways and action items in clean, high-impact bullet points.',
    desc: 'Summarize core insights',
  },
  {
    cmd: '/polish',
    label: 'Polish Flow & Tone',
    prompt: 'Review and improve phrasing, clarity, and tone with a clean diff.',
    desc: 'Grammar and readability',
  },
  {
    cmd: '/table',
    label: 'Synthesize Table',
    prompt: 'Convert key parameters, metrics, or comparisons into a clean Markdown table.',
    desc: 'Generate markdown table',
  },
  {
    cmd: '/hinglish',
    label: 'Explain in Hinglish',
    prompt: 'Explain the core arguments and details in natural, tech-savvy Hinglish.',
    desc: 'Conversational explanation',
  },
  {
    cmd: '/clarity',
    label: 'Chaos to Clarity',
    prompt: 'Transform raw, unorganized thoughts into a clear, structured document.',
    desc: 'Structure raw notes',
  },
  {
    cmd: '/insights',
    label: 'Scan Vault Insights',
    prompt: 'Check for contradictions and unlinked connections across notes in my vault.',
    desc: 'Cross-note links & checks',
  },
];

export interface MimoInputDockProps {
  docId?: string;
  docContent?: string;
  inputPrompt: string;
  setInputPrompt: (val: string) => void;
  activeSelection: string;
  setActiveSelection: (val: string) => void;
  isGenerating: boolean;
  isAiExcluded?: boolean;
  selectedModel: string;
  setSelectedModel: (model: MimoModelChoice) => void;
  thinkingLevel: ThinkingLevel;
  setThinkingLevel: (level: 'AUTO' | 'LOW' | 'MEDIUM' | 'HIGH') => void;
  onSend: (customPrompt?: string) => void;
  onStop: () => void;
  onFocusTextarea?: () => void;
}

const EMPTY_PINNED_ARRAY: string[] = [];

export const MimoInputDock: React.FC<MimoInputDockProps> = ({
  docId,
  docContent,
  inputPrompt,
  setInputPrompt,
  activeSelection,
  setActiveSelection,
  isGenerating,
  isAiExcluded = false,
  selectedModel,
  setSelectedModel,
  thinkingLevel,
  setThinkingLevel,
  onSend,
  onStop,
  onFocusTextarea,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isThinkingMenuOpen, setIsThinkingMenuOpen] = useState(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [pinnedDocsMeta, setPinnedDocsMeta] = useState<Array<{ id: string; title: string }>>([]);
  const [followUps, setFollowUps] = useState<Array<{ id: string; label: string; prompt: string }>>([]);
  const [slashSelectedIndex, setSlashSelectedIndex] = useState(0);
  const thinkingMenuRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);

  const messages = useMimoStore((s) => s.messages);

  const isSlashActive = inputPrompt.startsWith('/');
  const slashQuery = isSlashActive ? inputPrompt.slice(1).toLowerCase().trim() : '';
  const filteredSlashCommands = MIMO_SLASH_COMMANDS.filter(
    (c) =>
      c.cmd.toLowerCase().includes(slashQuery) ||
      c.label.toLowerCase().includes(slashQuery) ||
      c.desc.toLowerCase().includes(slashQuery)
  );

  useEffect(() => {
    setSlashSelectedIndex(0);
  }, [inputPrompt]);

  useEffect(() => {
    if (!messages || messages.length === 0) {
      setFollowUps([]);
      return;
    }
    let cancelled = false;
    getActiveChatFollowUpSuggestions(messages, docContent || '').then((suggs) => {
      if (!cancelled) setFollowUps(suggs);
    });
    return () => {
      cancelled = true;
    };
  }, [messages, docContent]);

  // Close menus on outside click
  useEffect(() => {
    if (!isThinkingMenuOpen && !isModelMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (thinkingMenuRef.current && !thinkingMenuRef.current.contains(target)) {
        setIsThinkingMenuOpen(false);
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(target)) {
        setIsModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isThinkingMenuOpen, isModelMenuOpen]);

  const showThinking = useMimoStore((s) => s.showThinking);
  const userApiKey = useMimoStore((s) => s.quota.userApiKey);
  const touchMimoActivity = useMimoStore((s) => s.touchMimoActivity);

  const pinnedDocIds = useMimoStore((s) =>
    docId && s.pinnedDocIdsByDoc ? s.pinnedDocIdsByDoc[docId] || EMPTY_PINNED_ARRAY : EMPTY_PINNED_ARRAY
  );
  const unpinDocument = useMimoStore((s) => s.unpinDocument);

  // Load human-readable metadata for active pinned docs
  useEffect(() => {
    if (!pinnedDocIds || pinnedDocIds.length === 0) {
      setPinnedDocsMeta((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let cancelled = false;
    db.documents
      .where('id')
      .anyOf(pinnedDocIds)
      .toArray()
      .then((docs) => {
        if (!cancelled) {
          setPinnedDocsMeta(
            docs.map((d) => ({ id: d.id, title: d.title || 'Untitled Document' }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pinnedDocIds]);
  return (
    <div className="p-3 border-t border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-950 shrink-0 space-y-2">
      {/* Active Text Selection Indicator */}
      {activeSelection && (
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-lg text-[11px] text-neutral-700 dark:text-neutral-300">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-medium text-neutral-500 dark:text-neutral-400">Context:</span>
            <span className="truncate italic">
              "{activeSelection.slice(0, 36).replace(/\n/g, ' ')}..."
            </span>
            <span className="text-[10px] text-neutral-400 font-mono">
              ({activeSelection.split('\n').length}L)
            </span>
          </div>
          <button
            onClick={() => setActiveSelection('')}
            className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded p-0.5 cursor-pointer ml-2 transition-colors"
            title="Clear selection context"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Controls Bar: Model & Thinking */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex items-center flex-wrap gap-1.5">
          {/* Model Up-Arrow Popover Selector (Matching Thinking Selector) */}
          <div className="relative" ref={modelMenuRef}>
            <button
              type="button"
              onClick={() => {
                touchMimoActivity();
                setIsModelMenuOpen(!isModelMenuOpen);
              }}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                isModelMenuOpen
                  ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-2xs'
                  : 'border-neutral-200/80 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
              }`}
              title="Select Gemini Engine"
            >
              {selectedModel === 'gemini-3.8-flash' ? (
                <Brain className="w-3 h-3 text-indigo-500" />
              ) : (
                <Zap className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>
                {selectedModel === 'gemini-3.8-flash'
                  ? '3.8 Flash'
                  : selectedModel === 'gemini-3.5-flash'
                  ? '3.6 Flash'
                  : '3.5 Lite'}
              </span>
              <ChevronUp
                className={`w-3 h-3 text-neutral-500 transition-transform ${
                  isModelMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isModelMenuOpen && (
              <div
                className="absolute bottom-full left-0 mb-1.5 w-52 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl p-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 select-none"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2 py-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                  Gemini Engine
                </div>
                {[
                  {
                    id: 'gemini-3.5-flash-lite',
                    label: '3.5 Flash-Lite',
                    desc: 'Fast Pair-Writing',
                    icon: Zap,
                    iconColor: 'text-emerald-500',
                  },
                  {
                    id: 'gemini-3.5-flash',
                    label: '3.6 Flash',
                    desc: 'Balanced Multi-Turn • High Accuracy',
                    icon: Zap,
                    iconColor: 'text-neutral-500 dark:text-neutral-400',
                  },
                  {
                    id: 'gemini-3.8-flash',
                    label: '3.8 Flash',
                    desc: 'Deep Reasoning & Heavy Tasks',
                    icon: Brain,
                    iconColor: 'text-indigo-500',
                  },
                ].map((item) => {
                  const ItemIcon = item.icon;
                  const isSelected = selectedModel === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedModel(item.id as any);
                        setIsModelMenuOpen(false);
                        touchMimoActivity();
                      }}
                      className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold text-neutral-900 dark:text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <ItemIcon className={`w-3.5 h-3.5 shrink-0 ${item.iconColor}`} />
                        <div className="flex flex-col">
                          <span>{item.label}</span>
                          <span className="text-[10px] text-neutral-400 font-normal">{item.desc}</span>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-neutral-900 dark:text-white shrink-0 ml-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Thinking Level Up-Arrow Popover Selector */}
          {selectedModel === 'gemini-3.8-flash' || selectedModel === 'gemini-3.5-flash' ? (
            <div className="relative" ref={thinkingMenuRef}>
              <button
                type="button"
                onClick={() => {
                  touchMimoActivity();
                  setIsThinkingMenuOpen(!isThinkingMenuOpen);
                }}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                  isThinkingMenuOpen
                    ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-2xs'
                    : 'border-neutral-200/80 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                }`}
                title="Reasoning depth budget"
              >
                <span>Thinking: {thinkingLevel === 'MEDIUM' ? 'Med' : thinkingLevel.charAt(0) + thinkingLevel.slice(1).toLowerCase()}</span>
                <ChevronUp className={`w-3 h-3 text-neutral-500 transition-transform ${isThinkingMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isThinkingMenuOpen && (
                <div
                  className="absolute bottom-full left-0 mb-1.5 w-44 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl p-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 select-none"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-2 py-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                    Reasoning Depth
                  </div>
                  {[
                    { id: 'AUTO', label: 'Auto', desc: 'Adaptive budget' },
                    { id: 'LOW', label: 'Low', desc: 'Fast (~1-2s)' },
                    { id: 'MEDIUM', label: 'Medium', desc: 'Balanced (~3-5s)' },
                    { id: 'HIGH', label: 'High', desc: 'Deep reflection' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setThinkingLevel(item.id as any);
                        setIsThinkingMenuOpen(false);
                        touchMimoActivity();
                      }}
                      className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        thinkingLevel === item.id
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold text-neutral-900 dark:text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>{item.label}</span>
                        <span className="text-[10px] text-neutral-400 font-normal">{item.desc}</span>
                      </div>
                      {thinkingLevel === item.id && (
                        <Check className="w-3.5 h-3.5 text-neutral-900 dark:text-white" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-mono px-1">
              High-throughput
            </span>
          )}
        </div>

        {/* Generation Settings & Vault Doc Pinning */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          {/* Pinned Docs (@doc) Anchor */}
          <button
            type="button"
            onClick={() => {
              touchMimoActivity();
              setIsPinModalOpen(true);
            }}
            className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors duration-150 ${
              pinnedDocIds.length > 0
                ? 'border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
            }`}
            title="Pin reference notes from vault (@doc context)"
          >
            <Pin className="w-3 h-3 rotate-45 text-emerald-600 dark:text-emerald-400" />
            <span>@doc</span>
            {pinnedDocIds.length > 0 && (
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">
                {pinnedDocIds.length}
              </span>
            )}
          </button>

          {/* Settings Popover Anchor */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                touchMimoActivity();
                setIsSettingsOpen(!isSettingsOpen);
              }}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150 ${
                isSettingsOpen || showThinking
                  ? 'border-neutral-400 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-2xs'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
              }`}
              title="Mimo Generation Settings (Thinking & Model Preferences)"
              aria-label="Generation settings"
            >
              <SlidersHorizontal className="w-3 h-3 text-neutral-500 dark:text-neutral-400" />
              <span>Settings</span>
              {(showThinking || userApiKey) && (
                <span className={`w-1.5 h-1.5 rounded-full ${userApiKey ? 'bg-emerald-500' : 'bg-blue-500 dark:bg-blue-400'}`} />
              )}
            </button>

            <MimoSettingsPopover
              isOpen={isSettingsOpen}
              onClose={() => setIsSettingsOpen(false)}
            />
          </div>
        </div>
      </div>

      {/* Active Pinned Vault Reference Chips */}
      {pinnedDocsMeta.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap px-1 py-0.5">
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
            <Pin className="w-2.5 h-2.5 rotate-45" />
            Vault Ref:
          </span>
          {pinnedDocsMeta.map((doc) => (
            <span
              key={doc.id}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-[10px] text-emerald-800 dark:text-emerald-200 font-medium"
            >
              <span className="truncate max-w-[120px]">{doc.title}</span>
              <button
                type="button"
                onClick={() => unpinDocument(doc.id)}
                className="text-emerald-600 hover:text-emerald-950 dark:hover:text-white cursor-pointer"
                title={`Unpin "${doc.title}"`}
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
          {pinnedDocsMeta.length < 3 && (
            <button
              type="button"
              onClick={() => setIsPinModalOpen(true)}
              className="text-[10px] text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer font-medium"
            >
              + Add Ref
            </button>
          )}
        </div>
      )}

      {/* 2 Contextual Follow-Up Suggestions (Active Chat) */}
      {messages.length > 0 && followUps.length > 0 && !isGenerating && !isAiExcluded && (
        <div className="flex items-center gap-1.5 flex-wrap px-0.5 pb-0.5">
          {followUps.slice(0, 2).map((sug) => (
            <button
              key={sug.id}
              type="button"
              onClick={() => onSend(sug.prompt)}
              className="text-[11px] px-2.5 py-1 rounded-md border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer text-left truncate max-w-[210px]"
              title={sug.prompt}
            >
              {sug.label}
            </button>
          ))}
        </div>
      )}

      {/* Text Area & Action */}
      <div className="relative flex items-end gap-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-2.5 focus-within:border-neutral-400 dark:focus-within:border-neutral-600 transition-colors">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 560 116"
          preserveAspectRatio="none"
          role="presentation"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[2px] -top-[6px] -bottom-[2px] w-[calc(100%+4px)] h-[calc(100%+8px)] z-10"
        >
          <title>Frosted Winter Input Overlay</title>
          <desc>Realistic frosted glass border, corner ice ferns, sculpted 3D snow cap, translucent icicles, and depth-of-field snowfall.</desc>

          <defs>
            <clipPath id="clip-input-interior">
              <rect x="2" y="6" width="556" height="108" rx="14" ry="14" />
            </clipPath>

            <linearGradient id="grad-ice-border" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6F4FF" stopOpacity="0.85" />
              <stop offset="30%" stopColor="#93C5FD" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#BAE6FD" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.8" />
            </linearGradient>

            <linearGradient id="grad-frost-top" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#CBE7FF" stopOpacity="0.34" />
              <stop offset="40%" stopColor="#93C5FD" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="grad-frost-bottom" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.28" />
              <stop offset="45%" stopColor="#7DD3FC" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="grad-frost-left" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.36" />
              <stop offset="50%" stopColor="#93C5FD" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="grad-frost-right" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.36" />
              <stop offset="50%" stopColor="#93C5FD" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </linearGradient>

            <radialGradient id="grad-corner-bloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#93C5FD" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="grad-snow-cap" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="45%" stopColor="#E6F2FC" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#B0CEE8" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#739AC0" stopOpacity="0.88" />
            </linearGradient>

            <linearGradient id="grad-snow-ao" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#09131F" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#09131F" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="grad-icicle-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F0F9FF" stopOpacity="0.92" />
              <stop offset="35%" stopColor="#BAE6FD" stopOpacity="0.72" />
              <stop offset="75%" stopColor="#7DD3FC" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.22" />
            </linearGradient>

            <linearGradient id="grad-icicle-spec" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#E0F2FE" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
            </linearGradient>

            <radialGradient id="grad-bokeh" cx="45%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#DBEAFE" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </radialGradient>

            <g id="part-crystal-flake" stroke="#E2F1FF" strokeLinecap="round" fill="none">
              <line x1="0" y1="-5" x2="0" y2="5" strokeWidth="0.75" />
              <line x1="-4.33" y1="-2.5" x2="4.33" y2="2.5" strokeWidth="0.75" />
              <line x1="-4.33" y1="2.5" x2="4.33" y2="-2.5" strokeWidth="0.75" />
              <path d="M-1.3,-3.6 L0,-2.4 L1.3,-3.6 M-1.3,3.6 L0,2.4 L1.3,3.6" strokeWidth="0.55" />
              <path d="M-3.5,-0.8 L-2.1,-1.2 L-2.4,-2.6 M3.5,0.8 L2.1,1.2 L2.4,2.6" strokeWidth="0.55" />
              <path d="M3.5,-0.8 L2.1,-1.2 L2.4,-2.6 M-3.5,0.8 L-2.1,1.2 L-2.4,2.6" strokeWidth="0.55" />
              <circle cx="0" cy="0" r="0.8" fill="#FFFFFF" stroke="none" />
            </g>

            <g id="part-frost-fern" stroke="#CBE7FF" strokeLinecap="round" fill="none">
              <path d="M0,0 Q14,-10 34,-26 M8,-6 L10,-16 M14,-10 L24,-10 M20,-15 L21,-24 M25,-19 L34,-18" strokeWidth="0.75" opacity="0.5" />
              <path d="M0,0 Q20,-4 46,-10 M12,-3 L18,-9 M22,-5 L30,-1 M32,-7 L38,-12" strokeWidth="0.65" opacity="0.4" />
              <path d="M0,0 Q6,-18 14,-38 M4,-12 L11,-17 M7,-20 L2,-26 M10,-28 L16,-31" strokeWidth="0.65" opacity="0.38" />
            </g>

            <style>{`
              .snow-fall {
                animation: frost-fall var(--d, 7s) cubic-bezier(0.37, 0.08, 0.63, 0.92) var(--delay, 0s) infinite;
                will-change: transform, opacity;
              }
              .snow-sway {
                animation: frost-sway var(--sd, 3.6s) cubic-bezier(0.45, 0, 0.55, 1) var(--sdelay, 0s) infinite;
                transform-box: fill-box;
                transform-origin: center;
                will-change: transform;
              }
              .snow-sway-rev {
                animation: frost-sway-rev var(--sd, 4.1s) cubic-bezier(0.45, 0, 0.55, 1) var(--sdelay, 0s) infinite;
                transform-box: fill-box;
                transform-origin: center;
                will-change: transform;
              }
              @keyframes frost-fall {
                0% { transform: translateY(-8px); opacity: 0; }
                12% { opacity: 1; }
                85% { opacity: 1; }
                100% { transform: translateY(118px); opacity: 0; }
              }
              @keyframes frost-sway {
                0%, 100% { transform: translateX(-6px) rotate(-20deg); }
                50% { transform: translateX(6px) rotate(20deg); }
              }
              @keyframes frost-sway-rev {
                0%, 100% { transform: translateX(7px) rotate(25deg); }
                50% { transform: translateX(-7px) rotate(-25deg); }
              }
              @media (prefers-reduced-motion: reduce) {
                .snow-fall, .snow-sway, .snow-sway-rev {
                  animation: none;
                  opacity: 0.45;
                  transform: translateY(48px);
                }
              }
            `}</style>
          </defs>

          <g id="layer-frost-vignette" clipPath="url(#clip-input-interior)">
            <rect x="2" y="6" width="556" height="28" fill="url(#grad-frost-top)" />
            <rect x="2" y="88" width="556" height="26" fill="url(#grad-frost-bottom)" />
            <rect x="2" y="6" width="46" height="108" fill="url(#grad-frost-left)" />
            <rect x="512" y="6" width="46" height="108" fill="url(#grad-frost-right)" />

            <ellipse cx="14" cy="104" rx="48" ry="34" fill="url(#grad-corner-bloom)" />
            <ellipse cx="546" cy="104" rx="52" ry="36" fill="url(#grad-corner-bloom)" />
            <ellipse cx="18" cy="16" rx="42" ry="26" fill="url(#grad-corner-bloom)" opacity="0.7" />
            <ellipse cx="542" cy="16" rx="46" ry="28" fill="url(#grad-corner-bloom)" opacity="0.75" />

            <g id="layer-corner-ferns">
              <use href="#part-frost-fern" transform="translate(4, 112) scale(1.1)" />
              <use href="#part-frost-fern" transform="translate(556, 112) scale(-1.15, 1.1)" />
              <use href="#part-frost-fern" transform="translate(6, 12) scale(0.8, -0.75)" opacity="0.65" />
              <use href="#part-frost-fern" transform="translate(554, 12) scale(-0.85, -0.75)" opacity="0.65" />
            </g>

            <g id="layer-snow-far">
              <g transform="translate(36, 0)"><g className="snow-fall" style={{ '--d': '9.4s', '--delay': '-2.1s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '4.6s' } as React.CSSProperties}><circle r="4.8" fill="url(#grad-bokeh)" /></g></g></g>
              <g transform="translate(118, 0)"><g className="snow-fall" style={{ '--d': '10.2s', '--delay': '-6.4s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '5.1s' } as React.CSSProperties}><circle r="5.4" fill="url(#grad-bokeh)" /></g></g></g>
              <g transform="translate(212, 0)"><g className="snow-fall" style={{ '--d': '8.9s', '--delay': '-1.3s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '4.4s' } as React.CSSProperties}><circle r="4.2" fill="url(#grad-bokeh)" /></g></g></g>
              <g transform="translate(310, 0)"><g className="snow-fall" style={{ '--d': '9.8s', '--delay': '-5.2s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '4.9s' } as React.CSSProperties}><circle r="5.0" fill="url(#grad-bokeh)" /></g></g></g>
              <g transform="translate(418, 0)"><g className="snow-fall" style={{ '--d': '9.1s', '--delay': '-7.8s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '4.5s' } as React.CSSProperties}><circle r="4.6" fill="url(#grad-bokeh)" /></g></g></g>
              <g transform="translate(508, 0)"><g className="snow-fall" style={{ '--d': '10.5s', '--delay': '-3.6s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '5.0s' } as React.CSSProperties}><circle r="5.2" fill="url(#grad-bokeh)" /></g></g></g>
            </g>

            <g id="layer-snow-mid" fill="#E0F2FE" opacity="0.72">
              <g transform="translate(24, 0)"><g className="snow-fall" style={{ '--d': '6.8s', '--delay': '-1.1s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.4s' } as React.CSSProperties}><circle r="1.2" /></g></g></g>
              <g transform="translate(76, 0)"><g className="snow-fall" style={{ '--d': '7.4s', '--delay': '-4.3s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '3.8s' } as React.CSSProperties}><circle r="1.6" /></g></g></g>
              <g transform="translate(148, 0)"><g className="snow-fall" style={{ '--d': '6.3s', '--delay': '-2.7s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.2s' } as React.CSSProperties}><circle r="1.1" /></g></g></g>
              <g transform="translate(194, 0)"><g className="snow-fall" style={{ '--d': '7.1s', '--delay': '-5.8s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '3.6s' } as React.CSSProperties}><circle r="1.4" /></g></g></g>
              <g transform="translate(268, 0)"><g className="snow-fall" style={{ '--d': '6.5s', '--delay': '-0.9s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.3s' } as React.CSSProperties}><circle r="1.5" /></g></g></g>
              <g transform="translate(342, 0)"><g className="snow-fall" style={{ '--d': '7.6s', '--delay': '-3.9s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '3.9s' } as React.CSSProperties}><circle r="1.2" /></g></g></g>
              <g transform="translate(396, 0)"><g className="snow-fall" style={{ '--d': '6.9s', '--delay': '-6.1s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.5s' } as React.CSSProperties}><circle r="1.6" /></g></g></g>
              <g transform="translate(462, 0)"><g className="snow-fall" style={{ '--d': '7.2s', '--delay': '-2.2s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '3.7s' } as React.CSSProperties}><circle r="1.3" /></g></g></g>
              <g transform="translate(534, 0)"><g className="snow-fall" style={{ '--d': '6.6s', '--delay': '-4.8s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.1s' } as React.CSSProperties}><circle r="1.4" /></g></g></g>
            </g>

            <g id="layer-snow-near" opacity="0.82">
              <g transform="translate(88, 0)"><g className="snow-fall" style={{ '--d': '5.4s', '--delay': '-1.7s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '3.0s' } as React.CSSProperties}><use href="#part-crystal-flake" transform="scale(0.8)" /></g></g></g>
              <g transform="translate(278, 0)"><g className="snow-fall" style={{ '--d': '5.9s', '--delay': '-3.8s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.3s' } as React.CSSProperties}><use href="#part-crystal-flake" transform="scale(0.95)" /></g></g></g>
              <g transform="translate(376, 0)"><g className="snow-fall" style={{ '--d': '5.2s', '--delay': '-0.6s' } as React.CSSProperties}><g className="snow-sway" style={{ '--sd': '2.9s' } as React.CSSProperties}><use href="#part-crystal-flake" transform="scale(1.05)" /></g></g></g>
              <g transform="translate(486, 0)"><g className="snow-fall" style={{ '--d': '5.7s', '--delay': '-2.9s' } as React.CSSProperties}><g className="snow-sway-rev" style={{ '--sd': '3.2s' } as React.CSSProperties}><use href="#part-crystal-flake" transform="scale(0.75)" /></g></g></g>
            </g>
          </g>

          <rect id="layer-ice-border" x="2" y="6" width="556" height="108" rx="14" ry="14" fill="none" stroke="url(#grad-ice-border)" strokeWidth="1.35" />

          <path id="layer-snow-ao" d="M8,13 C42,18 78,15 118,12 C180,10 265,10 355,10 C425,10 475,14 514,15 C532,16 544,15 552,13 L552,20 C520,22 465,18 400,15 C310,14 215,15 125,18 C70,21 30,22 8,18 Z" fill="url(#grad-snow-ao)" />

          <g id="layer-icicles">
            <g id="part-icicle-l1">
              <path d="M18,12 C19.5,20 21,29 22.8,33 C24.2,28 25.5,20 26.8,12 Z" fill="url(#grad-icicle-body)" />
              <path d="M20.2,12.5 L22.6,31.2" stroke="url(#grad-icicle-spec)" strokeWidth="1" strokeLinecap="round" />
              <path d="M25.2,12.5 L23,31.5" stroke="#5E85A8" strokeWidth="0.65" opacity="0.5" strokeLinecap="round" />
            </g>
            <g id="part-icicle-l2">
              <path d="M29,12 C29.8,17 30.6,21 31.4,24 C32.3,20.5 33,16.5 33.8,12 Z" fill="url(#grad-icicle-body)" opacity="0.88" />
              <path d="M30.5,12.5 L31.4,22.5" stroke="url(#grad-icicle-spec)" strokeWidth="0.75" strokeLinecap="round" />
            </g>
            <g id="part-icicle-l3">
              <path d="M35.5,12 C37.2,22 39.2,34 41.2,41 C43.2,33.5 45,22 46.8,12 Z" fill="url(#grad-icicle-body)" />
              <path d="M38.4,12.5 L41,38.8" stroke="url(#grad-icicle-spec)" strokeWidth="1.25" strokeLinecap="round" />
              <path d="M44.4,12.5 L41.5,39.2" stroke="#557B9E" strokeWidth="0.7" opacity="0.55" strokeLinecap="round" />
            </g>
            <g id="part-icicle-l4">
              <path d="M49.5,12 C50.5,18 51.6,23.5 52.6,26.5 C53.8,23 54.8,18 55.8,12 Z" fill="url(#grad-icicle-body)" opacity="0.85" />
              <path d="M51.2,12.5 L52.5,24.8" stroke="url(#grad-icicle-spec)" strokeWidth="0.8" strokeLinecap="round" />
            </g>
            <g id="part-icicle-mid">
              <path d="M126,10 C126.8,14.5 127.6,18.5 128.4,21 C129.2,18.2 130,14.5 130.8,10 Z" fill="url(#grad-icicle-body)" opacity="0.78" />
              <path d="M127.6,10.5 L128.4,19.5" stroke="url(#grad-icicle-spec)" strokeWidth="0.7" strokeLinecap="round" />
            </g>

            <g id="part-icicle-r1">
              <path d="M498,11 C499.2,17.5 500.5,24 501.8,27.5 C503.1,23.8 504.2,17.5 505.4,11 Z" fill="url(#grad-icicle-body)" opacity="0.9" />
              <path d="M500.2,11.5 L501.7,25.8" stroke="url(#grad-icicle-spec)" strokeWidth="0.9" strokeLinecap="round" />
            </g>
            <g id="part-icicle-r2">
              <path d="M514,11.5 C515.6,21 517.4,32 519.2,37.5 C521.1,31.5 522.8,21 524.4,11.5 Z" fill="url(#grad-icicle-body)" />
              <path d="M516.8,12 L519.1,35.5" stroke="url(#grad-icicle-spec)" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M522.2,12 L519.5,35.8" stroke="#557B9E" strokeWidth="0.7" opacity="0.52" strokeLinecap="round" />
            </g>
            <g id="part-icicle-r3">
              <path d="M528,11.5 C528.9,16.5 529.8,20.5 530.7,23 C531.6,20.2 532.4,16.5 533.2,11.5 Z" fill="url(#grad-icicle-body)" opacity="0.85" />
              <path d="M529.6,12 L530.7,21.5" stroke="url(#grad-icicle-spec)" strokeWidth="0.75" strokeLinecap="round" />
            </g>
          </g>

          <g id="layer-snow-cap">
            <path d="M2,17 C2,10 8,5 18,4 C30,3 38,0.8 52,1.5 C66,2.2 76,5 92,4.5 C106,4 118,5.8 134,5.4 C150,5 166,6.4 188,6.3 C235,6.1 325,6.4 388,5.8 C412,5.6 426,3.5 446,3.8 C464,4 476,5.5 492,4.2 C508,2.8 522,0.8 538,2.2 C549,3.2 558,8.5 558,17 C556,14.5 551,12.2 544,12.4 C535,12.8 526,14.8 515,13.6 C504,12.4 494,13.4 482,11.8 C466,9.8 446,11.2 424,9.6 C380,8.4 310,8.8 240,8.5 C186,8.3 148,9.8 118,11.2 C96,12.2 82,10.6 66,12.4 C52,14 38,14.2 24,13.2 C13,12.4 6,14.2 2,17 Z" fill="url(#grad-snow-cap)" />
            <path d="M12,6.5 C26,4.2 38,2 52,2.5 C65,3 76,5.4 92,5 C108,4.6 122,6.2 142,6 M424,4.8 C442,3.8 462,4.6 482,4.8 C502,4.5 520,1.8 538,3.2 C545,3.8 551,6.2 554,9.5" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.88" />
            <g fill="#FFFFFF" opacity="0.75">
              <circle cx="34" cy="4.2" r="0.9" />
              <circle cx="56" cy="3.4" r="0.7" />
              <circle cx="78" cy="6.2" r="0.8" />
              <circle cx="448" cy="4.8" r="0.8" />
              <circle cx="516" cy="3.6" r="0.9" />
              <circle cx="536" cy="4.8" r="0.7" />
            </g>
          </g>
        </svg>
        {/* Floating Slash Quick Actions Popover (Text-only, Zero Icons) */}
        {isSlashActive && !isAiExcluded && (
          <div
            className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl p-1 z-30 select-none animate-in fade-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-neutral-100 dark:border-neutral-800/80 mb-1">
              <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                Quick Slash Actions
              </span>
              <span className="text-[9px] font-mono text-neutral-400">
                ESC to dismiss
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-0.5">
              {filteredSlashCommands.length === 0 ? (
                <div className="py-3 text-center text-xs text-neutral-400">
                  No commands matching "{inputPrompt}"
                </div>
              ) : (
                filteredSlashCommands.map((cmd, idx) => {
                  const isSelected = idx === (slashSelectedIndex % filteredSlashCommands.length);
                  return (
                    <button
                      key={cmd.cmd}
                      type="button"
                      onClick={() => {
                        setInputPrompt('');
                        onSend(cmd.prompt);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold text-neutral-900 dark:text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
                            {cmd.cmd}
                          </span>
                          <span className="text-xs truncate font-medium">{cmd.label}</span>
                        </div>
                        <span className="text-[10px] text-neutral-400 font-normal truncate mt-0.5">
                          {cmd.desc}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                        ↵
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
        <textarea
          value={inputPrompt}
          onChange={(e) => {
            touchMimoActivity();
            setInputPrompt(e.target.value);
          }}
          onFocus={() => {
            touchMimoActivity();
            onFocusTextarea?.();
          }}
          disabled={isAiExcluded}
          onKeyDown={(e) => {
            if (isSlashActive && filteredSlashCommands.length > 0) {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSlashSelectedIndex((prev) => (prev + 1) % filteredSlashCommands.length);
                return;
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSlashSelectedIndex((prev) => (prev - 1 + filteredSlashCommands.length) % filteredSlashCommands.length);
                return;
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                setInputPrompt('');
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const selected = filteredSlashCommands[slashSelectedIndex % filteredSlashCommands.length];
                if (selected) {
                  setInputPrompt('');
                  onSend(selected.prompt);
                }
                return;
              }
            }

            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder={
            isAiExcluded
              ? 'This document is shielded from AI scanning'
              : activeSelection
              ? 'Ask about selected text or request an edit...'
              : 'Ask Mimo or type in Hinglish... (Enter to send)'
          }
          rows={2}
          className="relative z-10 w-full bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none resize-none leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed"
        />

        {isGenerating ? (
          <button
            onClick={onStop}
            className="relative z-10 shrink-0 p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-rose-400 cursor-pointer transition-colors"
            title="Stop generation"
          >
            <StopCircle className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => onSend()}
            disabled={!inputPrompt.trim() || isAiExcluded}
            className="relative z-10 shrink-0 p-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white disabled:opacity-30 cursor-pointer transition-colors"
            title="Send prompt"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Pinned Reference Notes Selector Modal */}
      <MimoDocPinSelector
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        currentDocId={docId || ''}
      />
    </div>
  );
};
