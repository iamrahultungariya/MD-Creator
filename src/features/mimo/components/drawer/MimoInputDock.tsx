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
  {
    cmd: '/review',
    label: 'Deep Document Review',
    prompt: 'Perform a deep review of this document: identify contradictions, unsupported claims, missing decisions, and unclear explanations with actionable findings.',
    desc: 'Hydrogen deep audit',
  },
  {
    cmd: '/analyze',
    label: 'Analyze Architecture & Logic',
    prompt: 'Analyze the structure, technical assumptions, trade-offs, and edge cases in this document.',
    desc: 'Balanced Hydrogen analysis',
  },
  {
    cmd: '/deep',
    label: 'Extra-High Reasoning',
    prompt: 'Run extra-high multi-step reasoning on this document to resolve complex contradictions, dependencies, and hard problems.',
    desc: 'Hydrogen XHigh reasoning',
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
  setThinkingLevel: (level: ThinkingLevel) => void;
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
    <div className="relative z-20 p-3 border-t border-[var(--border)] bg-[var(--surface)] shrink-0 space-y-2">
      {/* Active Text Selection Indicator */}
      {activeSelection && (
        <div className="flex items-center justify-between px-2.5 py-1.5 mimo-card-surface rounded-sm text-[11px] text-neutral-700 dark:text-neutral-200">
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
              className={`h-7 px-2.5 rounded-sm border text-[11px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                isModelMenuOpen
                  ? 'mimo-active-pill text-neutral-950 dark:text-white'
                  : 'mimo-pill-surface text-neutral-700 dark:text-neutral-200'
              }`}
              title="Select Gemini Engine"
            >
              {selectedModel === 'gemini-4-hydrogen' || selectedModel === 'gemini-3.8-flash' ? (
                <Brain className="w-3 h-3 text-indigo-500" />
              ) : (
                <Zap className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>
                {selectedModel === 'gemini-4-hydrogen'
                  ? '4 Hydrogen'
                  : selectedModel === 'gemini-3.8-flash'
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
                className="absolute bottom-full left-0 mb-1.5 w-56 rounded-md mimo-popover-surface p-1.5 z-50 text-xs select-none overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative z-10 px-2 py-1 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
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
                  {
                    id: 'gemini-4-hydrogen',
                    label: '4 Hydrogen',
                    desc: 'Advanced Reasoning & Analysis',
                    icon: Brain,
                    iconColor: 'text-brand-600 dark:text-brand-400',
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
                      className={`relative z-10 w-full px-2 py-1.5 rounded-sm flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'mimo-active-pill font-semibold text-neutral-950 dark:text-white'
                          : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white'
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
          {selectedModel === 'gemini-4-hydrogen' ||
          selectedModel === 'gemini-3.8-flash' ||
          selectedModel === 'gemini-3.5-flash' ? (
            <div className="relative" ref={thinkingMenuRef}>
              <button
                type="button"
                onClick={() => {
                  touchMimoActivity();
                  setIsThinkingMenuOpen(!isThinkingMenuOpen);
                }}
                className={`h-7 px-2.5 rounded-sm border text-[11px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                  isThinkingMenuOpen
                    ? 'mimo-active-pill text-neutral-950 dark:text-white'
                    : 'mimo-pill-surface text-neutral-700 dark:text-neutral-200'
                }`}
                title="Reasoning depth budget"
              >
                <span>
                  Thinking:{' '}
                  {thinkingLevel === 'XHIGH'
                    ? 'XHigh'
                    : thinkingLevel === 'MEDIUM'
                    ? 'Med'
                    : thinkingLevel.charAt(0) + thinkingLevel.slice(1).toLowerCase()}
                </span>
                <ChevronUp className={`w-3 h-3 text-neutral-500 transition-transform ${isThinkingMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isThinkingMenuOpen && (
                <div
                  className="absolute bottom-full left-0 mb-1.5 w-48 rounded-md mimo-popover-surface p-1.5 z-50 text-xs select-none overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="relative z-10 px-2 py-1 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    Reasoning Depth
                  </div>
                  {(selectedModel === 'gemini-4-hydrogen'
                    ? [
                        { id: 'LOW', label: 'Low', desc: 'Quick explanations' },
                        { id: 'MEDIUM', label: 'Medium (Default)', desc: 'Balanced analysis' },
                        { id: 'HIGH', label: 'High', desc: 'Complex architecture' },
                        { id: 'XHIGH', label: 'Extra High', desc: 'Difficult multi-step' },
                      ]
                    : [
                        { id: 'AUTO', label: 'Auto', desc: 'Adaptive budget' },
                        { id: 'LOW', label: 'Low', desc: 'Fast (~1-2s)' },
                        { id: 'MEDIUM', label: 'Medium', desc: 'Balanced (~3-5s)' },
                        { id: 'HIGH', label: 'High', desc: 'Deep reflection' },
                      ]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setThinkingLevel(item.id as any);
                        setIsThinkingMenuOpen(false);
                        touchMimoActivity();
                      }}
                      className={`relative z-10 w-full px-2 py-1.5 rounded-sm flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        thinkingLevel === item.id
                          ? 'mimo-active-pill font-semibold text-neutral-950 dark:text-white'
                          : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white'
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
            className={`h-7 px-2.5 rounded-sm border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors duration-150 ${
              pinnedDocIds.length > 0
                ? 'border-emerald-500/50 bg-emerald-50/75 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                : 'mimo-pill-surface text-neutral-700 dark:text-neutral-200'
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

          {/* Settings Modal Anchor */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                touchMimoActivity();
                useMimoStore.getState().openSettingsModal('general');
              }}
              className={`h-7 px-2.5 rounded-sm border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150 ${
                showThinking
                  ? 'mimo-active-pill text-neutral-950 dark:text-white'
                  : 'mimo-pill-surface text-neutral-700 dark:text-neutral-200'
              }`}
              title="Mimo Settings (Ctrl+Shift+G)"
              aria-label="Generation settings"
            >
              <SlidersHorizontal className="w-3 h-3 text-neutral-500 dark:text-neutral-400" />
              <span>Settings</span>
              {(showThinking || userApiKey) && (
                <span className={`w-1.5 h-1.5 rounded-full ${userApiKey ? 'bg-emerald-500' : 'bg-blue-500 dark:bg-blue-400'}`} />
              )}
            </button>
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
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 text-[10px] text-emerald-800 dark:text-emerald-200 font-medium"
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
              className="text-[11px] px-2.5 py-1 rounded-md mimo-pill-surface text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer text-left truncate max-w-[210px]"
              title={sug.prompt}
            >
              {sug.label}
            </button>
          ))}
        </div>
      )}

      {/* Text Area & Action */}
      <div className="relative flex items-end gap-2 bg-white/70 dark:bg-slate-900/75 border border-sky-200/60 dark:border-sky-300/20 rounded-md p-2.5 focus-within:border-sky-400 dark:focus-within:border-sky-300/50 transition-colors backdrop-blur-sm">
        
        {/* Floating Slash Quick Actions Popover (Text-only, Zero Icons) */}
        {isSlashActive && !isAiExcluded && (
          <div
            className="absolute bottom-full left-0 right-0 mb-2 rounded-md mimo-popover-surface p-1.5 z-30 select-none overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
                        <div className="relative z-10 flex items-center justify-between px-2.5 py-1.5 border-b border-[var(--border)] mb-1">
              <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider">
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
                      className={`relative z-10 w-full px-2.5 py-1.5 rounded-sm flex items-center justify-between text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'mimo-active-pill font-semibold text-neutral-950 dark:text-white'
                          : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white'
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
            className="relative z-10 shrink-0 p-2 rounded-sm bg-neutral-800 hover:bg-neutral-700 text-rose-400 cursor-pointer transition-colors"
            title="Stop generation"
          >
            <StopCircle className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => onSend()}
            disabled={!inputPrompt.trim() || isAiExcluded}
            className="relative z-10 shrink-0 p-2 rounded-sm bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white disabled:opacity-30 cursor-pointer transition-colors"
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
