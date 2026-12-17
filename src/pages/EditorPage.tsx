import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { ViewMode, CursorPosition } from '../features/editor/types';
import type { LintIssue } from '../features/editor/extensions/markdownLinter';
import { useEditorModals } from '../features/editor/hooks/useEditorModals';
import { useEditorDocument } from '../features/editor/hooks/useEditorDocument';
import { useFocusSprint } from '../features/editor/hooks/useFocusSprint';
import { useSlashCommands } from '../features/editor/hooks/useSlashCommands';
import { EditorHeader } from '../features/editor/components/EditorHeader';
import { ReaderHeader } from '../features/editor/components/ReaderHeader';
import { EditorWorkspace } from '../features/editor/components/EditorWorkspace';
import { EditorStatusBar } from '../features/editor/components/EditorStatusBar';
import { EditorModalsContainer } from '../features/editor/components/EditorModalsContainer';
import { HeadingItem } from '../components/editor/DocumentDrawer';
import { useMarkdownWorker } from '../hooks/useMarkdownWorker';
import { CodeMirrorEditorHandle } from '../features/editor/components/CodeMirrorEditor';
import { writeLocalFile } from '../services/localFolderService';
import { isCurrentUserAdmin } from '../utils/adminAuth';
import { CloudSyncNudgeToast } from '../features/editor/components/CloudSyncNudgeToast';
import { LinkManagerModal } from '../components/editor/LinkManagerModal';
import { useFeedbackPrompt } from '../hooks/useFeedbackPrompt';
import { FeedbackPromptToast } from '../components/feedback/FeedbackPromptToast';
import { FeedbackPromptModal } from '../components/feedback/FeedbackPromptModal';
import { EditorConflictBanner } from '../features/editor/components/EditorConflictBanner';
import { telemetryService } from '../services/telemetryService';
import { useAuthStore, isUserPro } from '../stores/useAuthStore';
import { useCheckoutModalStore } from '../stores/useCheckoutModalStore';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import {
  MimoEditorDiffBanner,
  useMimoStore,
  MimoFloatingMascot,
  MimoInlineCommandBar,
} from '../features/mimo';
import { FEATURE_FLAGS } from '../config/features';

const MimoDrawer = React.lazy(() =>
  import('../features/mimo').then((m) => ({ default: m.MimoDrawer }))
);

export const EditorPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const editorRef = useRef<CodeMirrorEditorHandle>(null);

  // View mode, mobile tab and feedback toasts
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [cursorPos, setCursorPos] = useState<CursorPosition>({ line: 1, col: 1 });
  const [vimMode, setVimMode] = useState<'NORMAL' | 'INSERT' | 'VISUAL' | 'REPLACE'>('NORMAL');
  const [lintIssues, setLintIssues] = useState<LintIssue[]>([]);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [findMode, setFindMode] = useState<'find' | 'replace'>('find');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLinkManagerOpen, setIsLinkManagerOpen] = useState(false);

  useEffect(() => {
    const handleOpenLinkManager = () => setIsLinkManagerOpen(true);
    window.addEventListener('md-writer-open-link-manager', handleOpenLinkManager);
    return () => window.removeEventListener('md-writer-open-link-manager', handleOpenLinkManager);
  }, []);

  // Mimo Inline Command Bar (Cmd/Ctrl + J)
  const [isInlineMimoOpen, setIsInlineMimoOpen] = useState(false);
  const [inlineCaretCoords, setInlineCaretCoords] = useState<{
    left: number;
    top: number;
    bottom: number;
  } | null>(null);
  const [inlineSelection, setInlineSelection] = useState('');

  useEffect(() => {
    isCurrentUserAdmin().then(setIsAdmin);
  }, []);

  const showToast = useCallback((msg: string, durationMs = 2500) => {
    setCopyToast(msg);
    setTimeout(() => setCopyToast(null), durationMs);
  }, []);

  // Modal visibility states
  const modals = useEditorModals();

  // Document persistence and sync hook
  const doc = useEditorDocument({
    routeDocId: id,
    onToast: showToast,
    editorRef,
  });

  // Discovery feedback prompt hook (30s dwell timer + at least 1 document)
  const hasDocument = Boolean(doc.docId || (doc.content && doc.content.trim().length > 0));
  const feedbackPrompt = useFeedbackPrompt({
    hasDocument,
    dwellMs: 30000,
  });

  // Focus sprint timer hook
  const sprint = useFocusSprint({
    content: doc.content,
    onSprintComplete: (wordsWritten, elapsedMin, wpm) => {
      showToast(`🎉 Focus Sprint Completed! ${wordsWritten} words in ${elapsedMin}m (${wpm} WPM)`, 4500);
    },
  });

  // Real-time cursor telemetry received directly from CodeMirror
  const handleCursorChange = useCallback((pos: { line: number; col: number }) => {
    setCursorPos({ line: pos.line, col: pos.col });
  }, []);

  // User profile and pro gating
  const user = useAuthStore((s) => s.user);

  const handleOpenPdfStudio = useCallback(() => {
    if (!isUserPro(user)) {
      showToast('🔒 Lifetime License required for PDF Export Studio.');
      useCheckoutModalStore.getState().openCheckout('lifetime');
      return;
    }
    modals.setIsPdfStudioOpen(true);
  }, [user, showToast, modals]);

  const handleOpenRevisions = useCallback(() => {
    if (!isUserPro(user)) {
      showToast('🔒 Lifetime License required for Version Snapshots & History.');
      useCheckoutModalStore.getState().openCheckout('lifetime');
      return;
    }
    modals.setIsRevisionsOpen(true);
  }, [user, showToast, modals]);

  const handleExportDocx = useCallback(async () => {
    if (!isUserPro(user)) {
      showToast('🔒 Lifetime License required for Microsoft Word (.docx) export.');
      useCheckoutModalStore.getState().openCheckout('lifetime');
      return;
    }
    try {
      showToast('Exporting to Word (.docx)...', 2000);
      telemetryService.trackFeatureUsed('docx_export');
      const { exportToDocx } = await import('../features/docx-export/services/docxExportService');
      const result = await exportToDocx(doc.title || 'Untitled', doc.content);
      if (result?.warnings?.length) {
        showToast(`Exported .docx with ${result.warnings.length} LaTeX warning(s): ${result.warnings.slice(0, 3).join(', ')}`, 5000);
      } else {
        showToast('Word document (.docx) exported successfully!');
      }
    } catch (err) {
      console.error('Failed to export docx', err);
      showToast('Export failed. Please try again.');
    }
  }, [user, doc.title, doc.content, showToast]);

  const handleCopyHtml = useCallback(async () => {
    try {
      const [{ renderToStaticMarkup }, { default: ReactMarkdown }, { default: remarkGfm }, { default: remarkMath }, { default: rehypeKatex }, { default: DOMPurify }] =
        await Promise.all([
          import('react-dom/server'),
          import('react-markdown'),
          import('remark-gfm'),
          import('remark-math'),
          import('rehype-katex'),
          import('dompurify'),
        ]);
      const rawHtml = renderToStaticMarkup(
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
          {doc.content || ''}
        </ReactMarkdown>
      );
      const cleanHtml = DOMPurify.sanitize(rawHtml);
      await navigator.clipboard.writeText(cleanHtml);
      showToast('Copied formatted HTML to clipboard!');
    } catch (err) {
      console.error('Failed to copy HTML', err);
      showToast('Failed to copy HTML to clipboard.');
    }
  }, [doc.content, showToast]);

  // Slash commands palette and shortcut injection hook
  const slash = useSlashCommands({
    content: doc.content,
    setContent: doc.setContent,
    executeSave: doc.executeSave,
    title: doc.title,
    editorRef,
    onOpenTableBuilder: () => modals.setIsTableBuilderOpen(true),
    onOpenTemplates: () => modals.setIsTemplatesOpen(true),
    onOpenMathStudio: () => modals.setIsMathStudioOpen(true),
    onOpenImageModal: () => modals.setIsImageModalOpen(true),
    onExportMd: doc.handleExportMd,
    onExportDocx: handleExportDocx,
    onCopyHtml: handleCopyHtml,
    onOpenPdfStudio: handleOpenPdfStudio,
    onOpenFind: () => {
      setFindMode('find');
      setIsFindOpen(true);
    },
    onOpenReplace: () => {
      setFindMode('replace');
      setIsFindOpen(true);
    },
  });

  // Track presentation deck mode
  useEffect(() => {
    if (viewMode === 'present') {
      telemetryService.trackFeatureUsed('presentation_deck');
    }
  }, [viewMode]);

  // Cleanly close Mimo drawer when navigating away from editor
  useEffect(() => {
    return () => {
      useMimoStore.getState().setIsOpen(false);
    };
  }, []);

  // Listen for editor commands dispatched from Command Palette
  useEffect(() => {
    const handler = (e: Event) => {
      const cmd = (e as CustomEvent<{ command?: import('../features/editor/types/editorComponentTypes').EditorCommandId }>).detail?.command;
      if (cmd && editorRef.current) {
        editorRef.current.runEditorCommand(cmd);
      }
    };
    window.addEventListener('md-writer-editor-command', handler);
    return () => window.removeEventListener('md-writer-editor-command', handler);
  }, []);

  // Insert formula snippet from KaTeX Studio at cursor
  const handleInsertFormulaAtCursor = useCallback(
    (latexSnippet: string) => {
      if (editorRef.current) {
        editorRef.current.replaceSelection('\n\n' + latexSnippet + '\n\n');
        const next = editorRef.current.getValue();
        doc.setContent(next);
        doc.executeSave(next, doc.title);
        showToast('✨ Inserted KaTeX formula');
        return;
      }
      const next = doc.content + '\n\n' + latexSnippet + '\n';
      doc.setContent(next);
      doc.executeSave(next, doc.title);
      showToast('✨ Inserted KaTeX formula');
    },
    [doc, showToast]
  );

  // Insert image markdown snippet from Image Embed Studio at cursor
  const handleInsertImageAtCursor = useCallback(
    (imageSnippet: string) => {
      if (editorRef.current) {
        editorRef.current.replaceSelection('\n\n' + imageSnippet.trim() + '\n\n');
        const next = editorRef.current.getValue();
        doc.setContent(next);
        doc.executeSave(next, doc.title);
        showToast('🖼️ Embedded image');
        return;
      }
      const next = doc.content + '\n\n' + imageSnippet.trim() + '\n';
      doc.setContent(next);
      doc.executeSave(next, doc.title);
      showToast('🖼️ Embedded image');
    },
    [doc, showToast]
  );

  const handleInsertSnippet = useCallback(
    (snippet: string) => {
      if (!snippet) return;
      if (editorRef.current) {
        editorRef.current.replaceSelection('\n\n' + snippet + '\n\n');
        showToast('✨ Inserted snippet into editor');
      } else {
        const next = doc.content ? `${doc.content}\n\n${snippet}\n` : snippet;
        doc.setContent(next);
        doc.executeSave(next, doc.title);
        showToast('✨ Inserted snippet into editor');
      }
    },
    [doc, showToast]
  );

  // Memoized selection getter for Mimo Companion (prevents render loops)
  const handleGetSelectedText = useCallback(() => editorRef.current?.getSelection() || '', []);

  // Active local disk file handle (Local Folder / Vault mode)
  const activeLocalFileHandleRef = useRef<FileSystemFileHandle | null>(null);
  const lastSavedLocalContentRef = useRef<string>('');

  const handleSelectLocalFile = useCallback(
    async (fileHandle: FileSystemFileHandle, fileName: string, content: string) => {
      activeLocalFileHandleRef.current = fileHandle;
      lastSavedLocalContentRef.current = content;
      doc.setTitle(fileName);
      doc.setContent(content);
      if (editorRef.current) {
        editorRef.current.setValue(content);
      }
      await doc.executeSave(content, fileName);
      showToast(`📂 Opened "${fileName}" from local vault`);
    },
    [doc, showToast]
  );

  // Auto-sync back to local disk file when content updates in vault mode
  useEffect(() => {
    if (!activeLocalFileHandleRef.current) return;
    if (doc.content === lastSavedLocalContentRef.current) return;

    const timer = setTimeout(async () => {
      if (activeLocalFileHandleRef.current) {
        const ok = await writeLocalFile(activeLocalFileHandleRef.current, doc.content);
        if (ok) {
          lastSavedLocalContentRef.current = doc.content;
        }
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [doc.content]);

  // Jump to heading from Document Outline with smooth transfer & glow highlight
  const handleSelectHeading = useCallback(
    (heading: HeadingItem) => {
      if (editorRef.current) {
        editorRef.current.scrollToLine(heading.lineIndex);
        editorRef.current.focus();
      }

      // Preview pane alignment: Smooth scroll & visual glow
      const slug = heading.text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-');
      const targetHeadingEl = 
        document.querySelector(`[data-markdown-preview="true"] #${slug}`) ||
        document.querySelector(`[data-heading-text="${heading.text}"]`);
      
      if (targetHeadingEl) {
        targetHeadingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetHeadingEl.classList.remove('heading-flash-highlight');
        void (targetHeadingEl as HTMLElement).offsetWidth; // trigger reflow
        targetHeadingEl.classList.add('heading-flash-highlight');
      }
    },
    []
  );

  // Global Keyboard Shortcuts (Ctrl+O, Ctrl+E, Ctrl+S, Ctrl+F, Ctrl+Shift+L, Esc)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        modals.setIsSwitcherOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        modals.setIsExportModalOpen((prev) => !prev);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (modals.isPdfStudioOpen) {
          import('../features/pdf-export/services/pdfPrintService').then((m) => m.executePdfPrint());
        } else {
          handleOpenPdfStudio();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (usePreferencesStore.getState().formatOnSave && editorRef.current) {
          editorRef.current.runEditorCommand('format-document');
        }
        const currentVal = editorRef.current ? editorRef.current.getValue() : doc.content;
        doc.executeSave(currentVal, doc.title);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindMode('find');
        setIsFindOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setFindMode('replace');
        setIsFindOpen(true);
      }

      // Ctrl+Shift+L -> Toggle Mimo Settings Modal
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        e.stopPropagation();
        const mimoStore = useMimoStore.getState();
        if (mimoStore.isSettingsModalOpen) {
          mimoStore.closeSettingsModal();
        } else {
          mimoStore.openSettingsModal('general');
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (e.shiftKey) {
          // Ctrl+Shift+J toggles full Mimo Drawer
          useMimoStore.getState().setIsOpen(!useMimoStore.getState().isOpen);
          setIsInlineMimoOpen(false);
        } else {
          // Ctrl+J toggles Cursor/Notion-style Inline Command Bar right at caret!
          const coords = editorRef.current?.getCaretCoords() || null;
          const sel = editorRef.current?.getSelection() || '';
          setInlineCaretCoords(coords);
          setInlineSelection(sel);
          setIsInlineMimoOpen((prev) => !prev);
        }
      }
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') ||
        (e.altKey && e.key.toLowerCase() === 'm')
      ) {
        e.preventDefault();
        setViewMode((prev) => {
          if (prev === 'split') return 'write';
          if (prev === 'write') return 'read';
          if (prev === 'read') return 'present';
          return 'split';
        });
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown, { capture: true });
    };
  }, [doc, slash.isSlashMenuOpen, modals, setViewMode]);

  // Telemetry computations offloaded to background Web Worker (Bug 1: 5500 LOC crash fix)
  const workerStats = useMarkdownWorker(doc.content);
  const stats = useMemo(() => {
    return {
      lines: workerStats.lines,
      words: workerStats.words,
      chars: workerStats.chars,
      reading: workerStats.reading,
    };
  }, [workerStats]);

  // Track active writer telemetry when words are composed
  useEffect(() => {
    if (stats.words > 0) {
      telemetryService.trackActiveWriter(stats.words);
    }
  }, [stats.words]);

  return (
    <div
      className="h-[100dvh] min-h-[100dvh] flex flex-col bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors overflow-hidden"
    >
      {/* Toast Notification */}
      {copyToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 px-4 py-2 rounded-md text-xs font-semibold shadow-xl flex items-center gap-1.5 animate-in fade-in slide-in-from-top-2 duration-150 no-print">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>{copyToast}</span>
        </div>
      )}

      {/* Top Header: Dedicated ReaderHeader in Read Mode, EditorHeader otherwise */}
      {viewMode === 'read' ? (
        <ReaderHeader
          title={doc.title}
          wordCount={stats.words}
          readingTime={stats.reading}
          headingsCount={workerStats.headings.length}
          onOpenOutline={() => modals.setIsOutlineOpen(true)}
          onOpenPdfStudio={handleOpenPdfStudio}
          onCopyMarkdown={doc.handleCopyMarkdown}
          setViewMode={setViewMode}
        />
      ) : (
        <EditorHeader
          viewMode={viewMode}
          setViewMode={setViewMode}
          title={doc.title}
          setTitle={doc.setTitle}
          content={doc.content}
          isSaved={doc.isSaved}
          isSaving={doc.isSaving}
          isOffline={doc.isOffline}
          executeSave={doc.executeSave}
          docMetadata={doc.docMetadata}
          onOpenSwitcher={() => modals.setIsSwitcherOpen(true)}
          onOpenDrawer={() => modals.setIsDrawerOpen(true)}
          onOpenPdfStudio={handleOpenPdfStudio}
          onOpenExportModal={() => modals.setIsExportModalOpen(true)}
          isAdmin={isAdmin}
          onOpenTableBuilder={() => modals.setIsTableBuilderOpen(true)}
          onOpenImageModal={() => modals.setIsImageModalOpen(true)}
          onOpenOutline={() => modals.setIsOutlineOpen(true)}
          onOpenTemplates={() => modals.setIsTemplatesOpen(true)}
          onOpenRevisions={handleOpenRevisions}
          onOpenSprintPopover={() => modals.setIsSprintPopoverOpen((prev) => !prev)}
          onExportMd={doc.handleExportMd}
          onExportDocx={handleExportDocx}
          onCopyMarkdown={doc.handleCopyMarkdown}
          onClearContent={doc.handleClearContent}
          onDeleteCurrentDoc={doc.handleDeleteCurrentDoc}
          isToolsMenuOpen={modals.isToolsMenuOpen}
          setIsToolsMenuOpen={modals.setIsToolsMenuOpen}
          isExportMenuOpen={modals.isExportMenuOpen}
          setIsExportMenuOpen={modals.setIsExportMenuOpen}
          onOpenPublish={() => modals.setIsPublishModalOpen(true)}
          onOpenLocalFolder={() => modals.setIsLocalFolderOpen(true)}
          onOpenAuth={() => navigate('/auth')}
          mobileTab={mobileTab}
          onSelectMobileTab={setMobileTab}
        />
      )}

      {/* Mimo In-Editor Diff Review Banner */}
      {FEATURE_FLAGS.mimo && (
        <MimoEditorDiffBanner
          content={doc.content}
          setContent={doc.setContent}
          executeSave={doc.executeSave}
          title={doc.title}
          onToast={showToast}
        />
      )}

      {/* Realtime Cross-Device Conflict Banner */}
      <EditorConflictBanner
        conflict={doc.remoteConflict}
        onKeepMine={doc.resolveConflictKeepMine}
        onUseRemote={doc.resolveConflictUseRemote}
        onDismiss={doc.dismissRemoteConflict}
      />

      {/* Main Workspace (Split View, Textarea, Markdown Preview, FX) */}
      <EditorWorkspace
        viewMode={viewMode}
        setViewMode={setViewMode}
        mobileTab={mobileTab}
        onSelectMobileTab={setMobileTab}
        content={doc.content}
        lineCount={stats.lines}
        onKeyDown={slash.handleSlashKeyDown}
        onCursorEvent={handleCursorChange}
        onSlashTrigger={slash.handleSlashTrigger}
        isSlashMenuOpen={slash.isSlashMenuOpen}
        setIsSlashMenuOpen={slash.setIsSlashMenuOpen}
        slashSelectedIndex={slash.slashSelectedIndex}
        slashQuery={slash.slashQuery}
        onInsertSnippet={slash.handleInsertSnippet}
        onToggleTask={doc.handleToggleTask}
        onOpenOutline={() => modals.setIsOutlineOpen(true)}
        onOpenTableBuilder={() => modals.setIsTableBuilderOpen(true)}
        onOpenTemplates={() => modals.setIsTemplatesOpen(true)}
        onOpenPdfStudio={handleOpenPdfStudio}
        onOpenImageModal={() => modals.setIsImageModalOpen(true)}
        onExportMd={doc.handleExportMd}
        onCopyMarkdown={doc.handleCopyMarkdown}
        onOpenRevisions={handleOpenRevisions}
        onClearContent={doc.handleClearContent}
        isFindOpen={isFindOpen}
        setIsFindOpen={setIsFindOpen}
        findMode={findMode}
        title={doc.title}
        setTitle={doc.setTitle}
        setContent={doc.setContent}
        executeSave={doc.executeSave}
        queueAutoSave={doc.queueAutoSave}
        isSaved={doc.isSaved}
        isSaving={doc.isSaving}
        isOffline={doc.isOffline}
        wordCount={stats.words}
        readingTime={stats.reading}
        isSprintActive={sprint.isSprintActive}
        wordsWrittenInSprint={sprint.wordsWritten}
        onOpenSprintPopover={() => modals.setIsSprintPopoverOpen((prev) => !prev)}
        editorRef={editorRef}
        onToast={showToast}
        onVimModeChange={setVimMode}
        onLintIssuesChange={setLintIssues}
      />

      {/* Telemetry Status Bar - Hidden in Read mode and on mobile (< md) to maximize reading area */}
      {viewMode !== 'read' && (
        <div className="hidden md:block">
          <EditorStatusBar
            viewMode={viewMode}
            cursorPos={cursorPos}
            vimMode={vimMode}
            lineCount={stats.lines}
            wordCount={stats.words}
            charCount={stats.chars}
            readingTime={stats.reading}
            isSprintActive={sprint.isSprintActive}
            sprintDuration={sprint.sprintDuration}
            sprintSecondsRemaining={sprint.sprintSecondsRemaining}
            sprintStartWordCount={sprint.sprintStartWordCount}
            wordsWritten={sprint.wordsWritten}
            wpm={sprint.wpm}
            progressPercent={sprint.progressPercent}
            sprintMode={sprint.sprintMode}
            targetWords={sprint.targetWords}
            soundEnabled={sprint.soundEnabled}
            onToggleSound={() => sprint.setSoundEnabled(!sprint.soundEnabled)}
            formatSprintTime={sprint.formatSprintTime}
            isSprintPopoverOpen={modals.isSprintPopoverOpen}
            setIsSprintPopoverOpen={modals.setIsSprintPopoverOpen}
            onStartSprint={(mins, mode, goal) => {
              sprint.handleStartSprint(mins, mode, goal);
              modals.setIsSprintPopoverOpen(false);
            }}
            onPauseSprint={sprint.handlePauseSprint}
            onResetSprint={sprint.handleResetSprint}
            lintIssues={lintIssues}
            onJumpToLine={(lineNum) => {
              editorRef.current?.scrollToLine(lineNum - 1);
              editorRef.current?.focus();
            }}
            onFixLintIssue={(issue) => editorRef.current?.applyLintQuickFix(issue)}
            onFixAllLintIssues={() => editorRef.current?.runEditorCommand('lint-fix-all')}
          />
        </div>
      )}

      {/* Link & Reference Manager Modal */}
      <LinkManagerModal
        isOpen={isLinkManagerOpen}
        onClose={() => setIsLinkManagerOpen(false)}
        content={doc.content}
        onApplyContent={(nextContent) => {
          editorRef.current?.setValue(nextContent, true);
          doc.setContent(nextContent);
          doc.executeSave(nextContent, doc.title);
        }}
        onJumpToLine={(lineNum) => {
          editorRef.current?.scrollToLine(lineNum - 1);
          editorRef.current?.focus();
        }}
      />

      {/* Lazily Mounted Heavy Modals & Drawers */}
      <EditorModalsContainer
        docId={doc.docId}
        title={doc.title}
        content={doc.content}
        docMetadata={doc.docMetadata}
        lineCount={stats.lines}
        wordCount={stats.words}
        charCount={stats.chars}
        isDrawerOpen={modals.isDrawerOpen}
        onCloseDrawer={() => modals.setIsDrawerOpen(false)}
        onUpdateTags={doc.handleUpdateTags}
        onToggleAiExclusion={doc.handleToggleAiExclusion}
        onDeleteCurrentDoc={doc.handleDeleteCurrentDoc}
        onClearContent={doc.handleClearContent}
        isSwitcherOpen={modals.isSwitcherOpen}
        onCloseSwitcher={() => modals.setIsSwitcherOpen(false)}
        isPdfStudioOpen={modals.isPdfStudioOpen}
        onClosePdfStudio={() => modals.setIsPdfStudioOpen(false)}
        isExportModalOpen={modals.isExportModalOpen}
        onCloseExportModal={() => modals.setIsExportModalOpen(false)}
        onOpenPdfStudioFromExport={handleOpenPdfStudio}
        onExportMd={doc.handleExportMd}
        onExportDocx={handleExportDocx}
        onCopyMarkdown={doc.handleCopyMarkdown}
        onCopyHtml={handleCopyHtml}
        isTableBuilderOpen={modals.isTableBuilderOpen}
        onCloseTableBuilder={() => modals.setIsTableBuilderOpen(false)}
        onInsertTable={doc.handleInsertTableFromModal}
        isOutlineOpen={modals.isOutlineOpen}
        onCloseOutline={() => modals.setIsOutlineOpen(false)}
        onSelectHeading={handleSelectHeading}
        isTemplatesOpen={modals.isTemplatesOpen}
        onCloseTemplates={() => modals.setIsTemplatesOpen(false)}
        onSelectTemplate={doc.handleSelectTemplate}
        isRevisionsOpen={modals.isRevisionsOpen}
        onCloseRevisions={() => modals.setIsRevisionsOpen(false)}
        onRestoreRevision={doc.handleRestoreRevision}
        isMathStudioOpen={modals.isMathStudioOpen}
        onCloseMathStudio={() => modals.setIsMathStudioOpen(false)}
        onInsertFormula={handleInsertFormulaAtCursor}
        isImageModalOpen={modals.isImageModalOpen}
        onCloseImageModal={() => modals.setIsImageModalOpen(false)}
        onInsertImage={handleInsertImageAtCursor}
        isPublishModalOpen={modals.isPublishModalOpen}
        onClosePublishModal={() => modals.setIsPublishModalOpen(false)}
        isLocalFolderOpen={modals.isLocalFolderOpen}
        onCloseLocalFolder={() => modals.setIsLocalFolderOpen(false)}
        onOpenLocalFolder={() => modals.setIsLocalFolderOpen(true)}
        onSelectLocalFile={handleSelectLocalFile}
      />

      {/* Gentle Floating Safety Prompt (120+ words) */}
      <CloudSyncNudgeToast
        wordCount={stats.words}
        onOpenAuth={() => navigate('/auth')}
      />

      {/* Discovery Feedback Prompt Toast (Bottom-Left) & Success Banner */}
      <FeedbackPromptToast
        isVisible={feedbackPrompt.isToastVisible}
        isSuccess={feedbackPrompt.isSuccessBannerVisible}
        onOpenFeedback={feedbackPrompt.openModal}
        onDismiss={feedbackPrompt.dismissToast}
        onDismissSuccess={feedbackPrompt.dismissSuccessBanner}
      />

      {/* Discovery Feedback Survey Modal */}
      <FeedbackPromptModal
        isOpen={feedbackPrompt.isModalOpen}
        onClose={feedbackPrompt.closeModal}
        onSuccess={feedbackPrompt.markSubmitted}
      />

      {/* Mimo AI Markdown Companion Drawer (Lazy-loaded) */}
      {FEATURE_FLAGS.mimo && (
        <React.Suspense fallback={null}>
          <MimoDrawer
            docId={doc.docId}
            title={doc.title}
            content={doc.content}
            setContent={doc.setContent}
            executeSave={doc.executeSave}
            onToast={showToast}
            isAiExcluded={doc.docMetadata?.isAiExcluded}
            cursorLine={cursorPos.line}
            getSelectedText={handleGetSelectedText}
            onInsertSnippet={handleInsertSnippet}
          />
          <MimoFloatingMascot />

          {/* Mimo Inline Floating Command Bar (Cmd/Ctrl + J) */}
          <MimoInlineCommandBar
            isOpen={isInlineMimoOpen}
            onClose={() => setIsInlineMimoOpen(false)}
            caretCoords={inlineCaretCoords}
            initialSelection={inlineSelection}
            docId={doc.docId}
            docTitle={doc.title}
            fullContent={doc.content}
            cursorLine={cursorPos.line}
            onAccept={(insertedMarkdown) => {
              if (editorRef.current) {
                editorRef.current.replaceSelection(insertedMarkdown);
                editorRef.current.focus();
                doc.executeSave(editorRef.current.getValue(), doc.title);
                showToast('✨ Mimo inserted content at cursor');
              }
            }}
            onOpenDrawer={() => {
              setIsInlineMimoOpen(false);
              useMimoStore.getState().setIsOpen(true);
            }}
          />
        </React.Suspense>
      )}
    </div>
  );
};
