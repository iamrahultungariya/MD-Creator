import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Search, 
  ChevronUp, 
  ChevronDown, 
  X, 
  ChevronRight 
} from 'lucide-react';

import { CodeMirrorEditorHandle } from './CodeMirrorEditor';
import {
  FindScope,
  FindMatch,
  findMatches,
  computeReplacementPreview,
  applyReplaceAll,
} from '../services/findReplaceEngine';

interface FindReplaceBarProps {
  isOpen: boolean;
  onClose: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  editorRef?: React.RefObject<CodeMirrorEditorHandle | null>;
  content: string;
  setContent: (val: string) => void;
  executeSave: (content: string, title: string) => void;
  title: string;
  initialMode?: 'find' | 'replace';
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
  isOpen,
  onClose,
  textareaRef,
  editorRef,
  content,
  setContent,
  executeSave,
  title,
  initialMode = 'find',
}) => {
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [isReplaceOpen, setIsReplaceOpen] = useState(initialMode === 'replace');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [multiline, setMultiline] = useState(false);
  const [searchInSelection, setSearchInSelection] = useState(false);
  const [selectionRange, setSelectionRange] = useState<{ from: number; to: number } | null>(null);
  const [scope, setScope] = useState<FindScope>('all');
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  const findInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Sync replace mode with initialMode prop & capture selection when opening
  useEffect(() => {
    if (isOpen) {
      if (initialMode === 'replace') {
        setIsReplaceOpen(true);
      }
      if (editorRef?.current) {
        const from = editorRef.current.getSelectionStart();
        const to = editorRef.current.getSelectionEnd();
        setSelectionRange(to > from ? { from, to } : null);
      }
      setTimeout(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }, 50);
    }
  }, [isOpen, initialMode, editorRef]);

  const activeFindOptions = useMemo(
    () => ({
      query: findQuery,
      caseSensitive,
      wholeWord,
      useRegex,
      multiline,
      scope,
      selectionRange: searchInSelection ? selectionRange : null,
    }),
    [findQuery, caseSensitive, wholeWord, useRegex, multiline, scope, searchInSelection, selectionRange]
  );

  // Compute all match positions using AST-aware engine
  const { matches, error: regexError } = useMemo<{ matches: FindMatch[]; error: string | null }>(
    () => findMatches(content, activeFindOptions),
    [content, activeFindOptions]
  );

  const replacementPreview = useMemo(() => {
    if (!isReplaceOpen || matches.length === 0) return null;
    const target = matches[currentMatchIndex] ?? matches[0];
    if (!target) return null;
    return computeReplacementPreview(target, replaceQuery, activeFindOptions);
  }, [isReplaceOpen, matches, currentMatchIndex, replaceQuery, activeFindOptions]);

  // Clamp current match index when matches change
  useEffect(() => {
    if (matches.length === 0) {
      setCurrentMatchIndex(0);
    } else if (currentMatchIndex >= matches.length) {
      setCurrentMatchIndex(0);
    }
  }, [matches, currentMatchIndex]);

  // Select and scroll to active match
  const highlightMatch = useCallback(
    (index: number) => {
      if (matches.length === 0) return;
      const target = matches[index];
      if (!target) return;

      if (editorRef?.current) {
        editorRef.current.focus();
        editorRef.current.setSelectionRange(target.start, target.end);
        return;
      }

      if (!textareaRef?.current) return;
      const ta = textareaRef.current;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(target.start, target.end);

      // Scroll cursor into view
      const textBefore = content.substring(0, target.start);
      const lineNumber = textBefore.split('\n').length;
      const lineHeight = 24;
      const targetScroll = Math.max(0, (lineNumber - 1) * lineHeight - ta.clientHeight / 2);
      ta.scrollTop = targetScroll;
    },
    [matches, editorRef, textareaRef, content]
  );

  const handleNext = useCallback(() => {
    if (matches.length === 0) return;
    const next = (currentMatchIndex + 1) % matches.length;
    setCurrentMatchIndex(next);
    highlightMatch(next);
  }, [matches, currentMatchIndex, highlightMatch]);

  const handlePrev = useCallback(() => {
    if (matches.length === 0) return;
    const prev = (currentMatchIndex - 1 + matches.length) % matches.length;
    setCurrentMatchIndex(prev);
    highlightMatch(prev);
  }, [matches, currentMatchIndex, highlightMatch]);

  const handleReplaceCurrent = useCallback(() => {
    if (matches.length === 0) return;
    const target = matches[currentMatchIndex];
    if (!target) return;

    if (editorRef?.current) {
      const replacement = computeReplacementPreview(target, replaceQuery, activeFindOptions);
      editorRef.current.setSelectionRange(target.start, target.end);
      editorRef.current.replaceSelection(replacement);
      const nextContent = editorRef.current.getValue();
      setContent(nextContent);
      executeSave(nextContent, title);
      return;
    }

    if (!textareaRef?.current) return;
    const before = content.substring(0, target.start);
    const after = content.substring(target.end);
    const nextContent = before + replaceQuery + after;

    setContent(nextContent);
    executeSave(nextContent, title);

    setTimeout(() => {
      if (textareaRef?.current) {
        textareaRef.current.focus({ preventScroll: true });
        const newCaret = target.start + replaceQuery.length;
        textareaRef.current.setSelectionRange(newCaret, newCaret);
      }
    }, 20);
  }, [matches, currentMatchIndex, editorRef, content, replaceQuery, activeFindOptions, setContent, executeSave, title, textareaRef]);

  const handleReplaceAll = useCallback(() => {
    if (matches.length === 0) return;

    const nextContent = applyReplaceAll(content, matches, replaceQuery, activeFindOptions);

    if (editorRef?.current) {
      editorRef.current.setValue(nextContent, true);
    }
    setContent(nextContent);
    executeSave(nextContent, title);
    setCurrentMatchIndex(0);
  }, [matches, replaceQuery, content, activeFindOptions, editorRef, setContent, executeSave, title]);

  // Keydown shortcuts inside find input
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        handlePrev();
      } else {
        handleNext();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      if (editorRef?.current) {
        editorRef.current.focus();
      } else {
        textareaRef?.current?.focus();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-2 right-4 z-40 bg-white/95 dark:bg-[#1f1f26]/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700/80 shadow-2xl rounded-md p-2.5 w-[330px] sm:w-[380px] text-xs animate-in fade-in slide-in-from-top-2 duration-150 select-none">
      {/* Row 1: Find Input & Controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setIsReplaceOpen((prev) => !prev)}
          className={`p-1 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-transform ${
            isReplaceOpen ? 'rotate-90 text-neutral-900 dark:text-white' : ''
          }`}
          title="Toggle Replace"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <div className="relative flex-1">
          <input
            ref={findInputRef}
            type="text"
            value={findQuery}
            onChange={(e) => {
              setFindQuery(e.target.value);
              setCurrentMatchIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Find (Ctrl+F)..."
            className="w-full pl-7 pr-16 py-1.5 rounded-md border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-50 dark:bg-neutral-900/80 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-neutral-100 text-xs font-sans"
          />
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />

          {/* Match Counter Badge */}
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400 dark:text-neutral-500 font-medium">
            {findQuery ? (matches.length > 0 ? `${currentMatchIndex + 1}/${matches.length}` : '0 results') : ''}
          </span>
        </div>

        {/* Options: Case Sensitive, Whole Word & Regex */}
        <button
          onClick={() => setCaseSensitive((prev) => !prev)}
          className={`px-1.5 py-1 rounded-sm border font-bold text-[10px] shadow-2xs transition-colors cursor-pointer ${
            caseSensitive
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent'
              : 'border-neutral-200/70 dark:border-neutral-700/70 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title="Match Case"
        >
          Aa
        </button>

        <button
          onClick={() => setWholeWord((prev) => !prev)}
          className={`px-1.5 py-1 rounded-sm border font-bold text-[10px] shadow-2xs transition-colors cursor-pointer ${
            wholeWord
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent'
              : 'border-neutral-200/70 dark:border-neutral-700/70 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title="Match Whole Word"
        >
          \b
        </button>

        <button
          onClick={() => setUseRegex((prev) => !prev)}
          className={`px-1.5 py-1 rounded-sm border font-bold text-[10px] shadow-2xs transition-colors cursor-pointer ${
            useRegex
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent'
              : 'border-neutral-200/70 dark:border-neutral-700/70 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title="Use Regular Expression (.*)"
        >
          .*
        </button>

        {/* Navigation Buttons */}
        <button
          onClick={handlePrev}
          disabled={matches.length === 0}
          className="p-1.5 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Previous Match (Shift+Enter)"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleNext}
          disabled={matches.length === 0}
          className="p-1.5 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Next Match (Enter)"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => {
            onClose();
            if (editorRef?.current) {
              editorRef.current.focus();
            } else {
              textareaRef?.current?.focus();
            }
          }}
          className="p-1.5 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
          title="Close (Esc)"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 1.5: Scope Filter, Selection & Multiline */}
      <div className="mt-1.5 flex items-center justify-between gap-1.5 text-[10px]">
        <div className="flex items-center gap-1">
          <span className="text-neutral-400">Scope:</span>
          <select
            value={scope}
            onChange={(e) => {
              setScope(e.target.value as FindScope);
              setCurrentMatchIndex(0);
            }}
            className="px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 text-[10px] focus:outline-none"
            aria-label="Search Scope"
          >
            <option value="all">All</option>
            <option value="headings">Headings</option>
            <option value="links">Links</option>
            <option value="code">Code Blocks</option>
            <option value="prose">Prose Only</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMultiline((prev) => !prev)}
            className={`px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
              multiline
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent'
                : 'border-neutral-200/70 dark:border-neutral-700/70 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title="Multiline Mode (^/$ match line boundaries)"
          >
            Multiline
          </button>

          <button
            type="button"
            disabled={!selectionRange}
            onClick={() => setSearchInSelection((prev) => !prev)}
            className={`px-1.5 py-0.5 rounded border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              searchInSelection && selectionRange
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent'
                : 'border-neutral-200/70 dark:border-neutral-700/70 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title="Search within active selection"
          >
            In Selection
          </button>
        </div>
      </div>

      {regexError && (
        <div className="mt-1 px-2 py-1 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-mono truncate">
          {regexError}
        </div>
      )}

      {/* Row 2: Replace Input & Buttons (Collapsible) */}
      {isReplaceOpen && (
        <div className="mt-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-1.5 animate-in fade-in duration-100">
          <div className="relative flex-1 pl-5">
            <input
              ref={replaceInputRef}
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleReplaceCurrent();
                } else if (e.key === 'Escape') {
                  onClose();
                  if (editorRef?.current) {
                    editorRef.current.focus();
                  } else {
                    textareaRef?.current?.focus();
                  }
                }
              }}
              placeholder="Replace (Ctrl+H)..."
              className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/80 text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-neutral-100 text-xs font-mono"
            />
          </div>

          <button
            onClick={handleReplaceCurrent}
            disabled={matches.length === 0}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed font-medium text-[11px] transition-colors"
            title="Replace current match"
          >
            Replace
          </button>

          <button
            onClick={handleReplaceAll}
            disabled={matches.length === 0}
            className="px-2.5 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold text-[11px] hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Replace all occurrences"
          >
            All
          </button>
        </div>
      )}
      {isReplaceOpen && replacementPreview !== null && matches.length > 0 && (
        <div className="mt-1.5 pl-5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
          Preview: <span className="text-neutral-900 dark:text-neutral-100">{replacementPreview || '(empty)'}</span>
        </div>
      )}
    </div>
  );
};
