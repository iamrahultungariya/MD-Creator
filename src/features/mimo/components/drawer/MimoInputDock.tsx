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

const SNOW_PARTICLES = [
  { kind: 'orb', left: '5%', size: 4, duration: '6.8s', delay: '-1.1s', swayA: '5px', swayB: '-4px', drift: '3px', opacity: 0.35, blur: true },
  { kind: 'crystal', left: '13%', size: 11, duration: '5.2s', delay: '-2.6s', swayA: '-6px', swayB: '7px', drift: '-3px', opacity: 0.62, blur: false },
  { kind: 'orb', left: '23%', size: 3, duration: '7.4s', delay: '-4.2s', swayA: '4px', swayB: '-5px', drift: '2px', opacity: 0.28, blur: true },
  { kind: 'orb', left: '34%', size: 5, duration: '5.9s', delay: '-0.7s', swayA: '-5px', swayB: '6px', drift: '-4px', opacity: 0.45, blur: false },
  { kind: 'crystal', left: '47%', size: 9, duration: '6.1s', delay: '-3.4s', swayA: '7px', swayB: '-5px', drift: '5px', opacity: 0.52, blur: false },
  { kind: 'orb', left: '59%', size: 3.5, duration: '7.1s', delay: '-1.9s', swayA: '-4px', swayB: '4px', drift: '-2px', opacity: 0.3, blur: true },
  { kind: 'orb', left: '70%', size: 4.5, duration: '5.5s', delay: '-4.8s', swayA: '6px', swayB: '-6px', drift: '4px', opacity: 0.48, blur: false },
  { kind: 'crystal', left: '82%', size: 10, duration: '5.7s', delay: '-1.4s', swayA: '-7px', swayB: '5px', drift: '-4px', opacity: 0.58, blur: false },
  { kind: 'orb', left: '93%', size: 3.5, duration: '6.6s', delay: '-3.1s', swayA: '5px', swayB: '-4px', drift: '3px', opacity: 0.34, blur: true },
] as const;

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
      <div className="relative flex items-end gap-2 bg-neutral-50 dark:bg-neutral-900 border border-sky-200/80 dark:border-sky-800/50 rounded-xl p-2.5 shadow-[inset_0_2px_10px_rgba(186,230,253,0.22)] dark:shadow-[inset_0_2px_12px_rgba(125,211,252,0.10)] focus-within:border-sky-400 dark:focus-within:border-sky-600 transition-colors">
        {/* Volumetric Snow-Cap Draping Across Full Top Edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 20"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -top-[9px] left-0 right-0 h-5 w-full z-10 drop-shadow-[0_2px_3px_rgba(14,116,144,0.16)] dark:drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
        >
          <defs>
            <linearGradient id="mimo-snow-drift-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#f0f9ff" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          {/* Main volumetric snowdrift wrapping corners */}
          <path
            d="M0,15 C1,7 6,4 16,5 C30,6 42,2 62,4 C84,6 98,1 124,4 C150,7 172,2 200,4 C228,6 254,1 282,4 C308,7 330,2 356,4 C374,6 392,3 398,10 C399,12 400,14 400,16 C392,11 380,13 366,11 C348,9 332,14 312,11 C292,8 272,13 248,10 C226,8 206,13 182,11 C158,9 138,14 114,11 C90,8 70,13 46,11 C28,9 14,12 0,15 Z"
            fill="url(#mimo-snow-drift-grad)"
          />
          {/* Crisp top specular snow rim */}
          <path
            d="M4,11 C10,5 24,5 40,5 C66,5 86,2 114,4 C146,6 172,2 200,4 C230,6 258,2 288,4 C318,6 344,3 372,5 C386,6 393,6 397,10"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.9"
          />
        </svg>

        {/* Crisp Non-Stretched Glassy Icicle Clusters (Left & Right) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 42 18"
          width="42"
          height="18"
          className="pointer-events-none absolute top-[1px] left-3 z-10 drop-shadow-[0_1px_2px_rgba(56,189,248,0.22)]"
        >
          <defs>
            <linearGradient id="mimo-icicle-grad-l" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#bae6fd" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            d="M2,0 Q5,12 6,15 Q7,12 9.5,0 Z M13,0 Q14.5,7 15.5,9 Q16.5,7 18,0 Z M25,0 Q27,10 28.5,12.5 Q30,10 32,0 Z"
            fill="url(#mimo-icicle-grad-l)"
          />
          <path
            d="M5,1.5 L5.8,12 M27.5,1.5 L28.2,10"
            stroke="#ffffff"
            strokeWidth="0.75"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 38 16"
          width="38"
          height="16"
          className="pointer-events-none absolute top-[1px] right-4 z-10 drop-shadow-[0_1px_2px_rgba(56,189,248,0.22)]"
        >
          <defs>
            <linearGradient id="mimo-icicle-grad-r" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#bae6fd" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            d="M4,0 Q6,8 7,10.5 Q8,8 10,0 Z M19,0 Q21.5,11 23,14.5 Q24.5,11 27,0 Z M30,0 Q31,6 32,7.5 Q33,6 34,0 Z"
            fill="url(#mimo-icicle-grad-r)"
          />
          <path
            d="M22,1.5 L22.8,12"
            stroke="#ffffff"
            strokeWidth="0.75"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>

        {/* 2-Layer Parallax Falling Snow (Soft Bokeh Orbs + 6-Branch Crystal Flakes) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl z-0"
        >
          {SNOW_PARTICLES.map((p, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              width={p.size}
              height={p.size}
              style={
                {
                  left: p.left,
                  top: '-12px',
                  filter: p.blur ? 'blur(0.6px)' : undefined,
                  '--snow-duration': p.duration,
                  '--snow-delay': p.delay,
                  '--snow-sway-a': p.swayA,
                  '--snow-sway-b': p.swayB,
                  '--snow-drift': p.drift,
                  '--snow-opacity': p.opacity,
                } as React.CSSProperties
              }
              className="mimo-snowflake absolute text-sky-400/80 dark:text-sky-100/80"
            >
              {p.kind === 'orb' ? (
                <circle cx="12" cy="12" r="8" fill="currentColor" />
              ) : (
                <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
                  <line x1="12" y1="2" x2="12" y2="22" />
                  <line x1="3.34" y1="7" x2="20.66" y2="17" />
                  <line x1="20.66" y1="7" x2="3.34" y2="17" />
                  <polyline points="9.5,4.5 12,7 14.5,4.5" />
                  <polyline points="9.5,19.5 12,17 14.5,19.5" />
                  <polyline points="4.8,10.5 7.5,9.5 6.8,6.8" />
                  <polyline points="17.2,17.2 16.5,14.5 19.2,13.5" />
                  <polyline points="17.2,6.8 16.5,9.5 19.2,10.5" />
                  <polyline points="4.8,13.5 7.5,14.5 6.8,17.2" />
                </g>
              )}
            </svg>
          ))}
        </div>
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
