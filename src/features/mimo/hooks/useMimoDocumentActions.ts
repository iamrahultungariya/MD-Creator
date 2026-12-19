import { useCallback, useRef } from 'react';
import { useMimoStore } from '../stores/useMimoStore';
import { MimoToolCall } from '../types/mimoTypes';
import { recordSuggestionFeedback } from '../services/mimoScoreboardService';

export interface UseMimoDocumentActionsProps {
  content: string;
  setContent: (val: string) => void;
  executeSave: (val: string, title: string) => Promise<void> | void;
  title: string;
  onToast: (msg: string) => void;
  onInsertSnippet?: (snippet: string) => void;
}

export function useMimoDocumentActions({
  content,
  setContent,
  executeSave,
  title,
  onToast,
  onInsertSnippet,
}: UseMimoDocumentActionsProps) {
  const applyDiffById = useMimoStore((s) => s.applyDiffById);
  const discardDiffById = useMimoStore((s) => s.discardDiffById);
  const restoreDiffById = useMimoStore((s) => s.restoreDiffById);
  const updateLastMessage = useMimoStore((s) => s.updateLastMessage);
  const setMascotState = useMimoStore((s) => s.setMascotState);

  const previousContentBeforeToolRef = useRef<string | null>(null);

  const handleApplyDiff = useCallback(
    (hunkId?: string) => {
      const res = applyDiffById(hunkId, content);
      if (res.success) {
        setContent(res.nextContent);
        executeSave(res.nextContent, title);
        onToast('Applied Mimo changes to document.');
        recordSuggestionFeedback('grammar_polish', 'edit_accepted').catch(() => {});
      } else {
        onToast('Could not locate matching lines to auto-apply. Try copying the proposed text.');
      }
    },
    [applyDiffById, content, setContent, executeSave, title, onToast]
  );

  const handleDiscardDiff = useCallback(
    (hunkId?: string) => {
      discardDiffById(hunkId);
      onToast('Discarded proposed changes.');
      recordSuggestionFeedback('grammar_polish', 'edit_rejected').catch(() => {});
    },
    [discardDiffById, onToast]
  );

  const handleRestoreDiff = useCallback(
    (hunkId?: string) => {
      restoreDiffById(hunkId);
    },
    [restoreDiffById]
  );

  const handleInsertSnippet = useCallback(
    (snippet: string) => {
      if (onInsertSnippet) {
        onInsertSnippet(snippet);
      } else {
        const next = content.trim() ? `${content.trim()}\n\n${snippet}\n` : `${snippet}\n`;
        setContent(next);
        executeSave(next, title);
        onToast('✨ Inserted snippet into document!');
      }
    },
    [onInsertSnippet, content, setContent, executeSave, title, onToast]
  );

  const handleApplyToolCall = useCallback(
    (toolCall: MimoToolCall) => {
      const { name, arguments: args } = toolCall;
      previousContentBeforeToolRef.current = content;

      if (name === 'insert_at_bottom') {
        const textToInsert = args.content || '';
        const separator = content.endsWith('\n\n') ? '' : content.endsWith('\n') ? '\n' : '\n\n';
        const next = content + separator + textToInsert;
        setContent(next);
        executeSave(next, title);
        onToast('✨ Added content to document bottom!');
      } else if (name === 'insert_at_top') {
        const textToInsert = args.content || '';
        const separator = textToInsert.endsWith('\n\n') ? '' : textToInsert.endsWith('\n') ? '\n' : '\n\n';
        const next = textToInsert + separator + content;
        setContent(next);
        executeSave(next, title);
        onToast('✨ Added content to document top!');
      } else if (name === 'insert_at_cursor' || name === 'generate_table') {
        const textToInsert = args.content || '';
        if (onInsertSnippet) {
          onInsertSnippet(textToInsert);
        } else {
          handleInsertSnippet(textToInsert);
        }
        onToast('✨ Inserted into document!');
      } else if (name === 'insert_katex_formula') {
        const formula = args.displayMode ? `$$\n${args.latex || ''}\n$$` : `$${args.latex || ''}$`;
        if (onInsertSnippet) {
          onInsertSnippet(formula);
        } else {
          handleInsertSnippet(formula);
        }
        onToast('✨ Inserted KaTeX formula!');
      } else if (name === 'set_document_title') {
        if (args.title) {
          executeSave(content, args.title);
          onToast(`✨ Renamed document to "${args.title}"`);
        }
      }

      updateLastMessage((m) => {
        if (m.toolCall && m.toolCall.id === toolCall.id) {
          return { ...m, toolCall: { ...m.toolCall, isApplied: true, isDiscarded: false } };
        }
        return m;
      });
      setMascotState('happy');
      recordSuggestionFeedback(name, 'operation_completed', args.description).catch(() => {});
    },
    [content, setContent, executeSave, title, onToast, onInsertSnippet, handleInsertSnippet, updateLastMessage, setMascotState]
  );

  const handleDiscardToolCall = useCallback(
    (toolCallId: string) => {
      updateLastMessage((m) => {
        if (m.toolCall && m.toolCall.id === toolCallId) {
          return { ...m, toolCall: { ...m.toolCall, isDiscarded: true } };
        }
        return m;
      });
      onToast('Action discarded.');
      recordSuggestionFeedback('tool_call', 'suggestion_dismissed').catch(() => {});
    },
    [updateLastMessage, onToast]
  );

  const handleUndoToolCall = useCallback(
    (toolCall: MimoToolCall) => {
      if (previousContentBeforeToolRef.current !== null) {
        setContent(previousContentBeforeToolRef.current);
        executeSave(previousContentBeforeToolRef.current, title);
        onToast('↺ Undid applied Mimo action.');
        recordSuggestionFeedback(toolCall.name, 'edit_undone', toolCall.arguments?.description).catch(() => {});
        updateLastMessage((m) => {
          if (m.toolCall && m.toolCall.id === toolCall.id) {
            return { ...m, toolCall: { ...m.toolCall, isApplied: false } };
          }
          return m;
        });
      }
    },
    [setContent, executeSave, title, onToast, updateLastMessage]
  );

  return {
    handleApplyDiff,
    handleDiscardDiff,
    handleRestoreDiff,
    handleInsertSnippet,
    handleApplyToolCall,
    handleDiscardToolCall,
    handleUndoToolCall,
  };
}
