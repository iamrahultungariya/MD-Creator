import { useRef, useCallback, useState, useEffect } from 'react';
import { ViewMode } from '../types';
import { CodeMirrorEditorHandle } from '../components/CodeMirrorEditor';

interface ScrollAnchor {
  line: number;
  offsetTop: number;
}

function collectPreviewAnchors(previewEl: HTMLElement): { anchors: ScrollAnchor[]; lineOffset: number } {
  const root = previewEl.querySelector('[data-markdown-preview="true"]') as HTMLElement | null;
  const lineOffset = Number(root?.dataset.frontmatterLines || '0') || 0;
  const previewRect = previewEl.getBoundingClientRect();
  const baseScroll = previewEl.scrollTop;
  const nodes = previewEl.querySelectorAll<HTMLElement>('[data-source-line]');

  const raw: ScrollAnchor[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    const lineNum = Number(el.dataset.sourceLine);
    if (!Number.isFinite(lineNum) || lineNum <= 0) continue;
    const offsetTop = el.getBoundingClientRect().top - previewRect.top + baseScroll;
    if (raw.length === 0 || lineNum + lineOffset > raw[raw.length - 1].line) {
      raw.push({ line: lineNum + lineOffset, offsetTop });
    }
  }
  return { anchors: raw, lineOffset };
}

function mapLineToPreviewTop(sourceLine: number, previewEl: HTMLElement, totalEditorLines: number): number | null {
  const maxPreview = previewEl.scrollHeight - previewEl.clientHeight;
  if (maxPreview <= 0) return 0;

  const { anchors } = collectPreviewAnchors(previewEl);
  if (anchors.length < 2) return null;

  // Before first anchor
  if (sourceLine <= anchors[0].line) {
    const ratio = anchors[0].line > 1 ? Math.max(0, (sourceLine - 1) / (anchors[0].line - 1)) : 0;
    return Math.min(maxPreview, ratio * anchors[0].offsetTop);
  }

  // Between consecutive anchors
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (sourceLine >= a.line && sourceLine <= b.line) {
      const span = b.line - a.line;
      const t = span > 0 ? (sourceLine - a.line) / span : 0;
      const interpolated = a.offsetTop + t * (b.offsetTop - a.offsetTop);
      return Math.max(0, Math.min(maxPreview, interpolated));
    }
  }

  // After last anchor
  const last = anchors[anchors.length - 1];
  const remainingLines = Math.max(1, totalEditorLines - last.line);
  const t = Math.max(0, Math.min(1, (sourceLine - last.line) / remainingLines));
  return Math.max(0, Math.min(maxPreview, last.offsetTop + t * (maxPreview - last.offsetTop)));
}

function mapPreviewTopToLine(previewEl: HTMLElement, totalEditorLines: number): number | null {
  const maxPreview = previewEl.scrollHeight - previewEl.clientHeight;
  if (maxPreview <= 0) return 1;

  const scrollTop = previewEl.scrollTop;
  const { anchors } = collectPreviewAnchors(previewEl);
  if (anchors.length < 2) return null;

  // Before first anchor
  if (scrollTop <= anchors[0].offsetTop) {
    const t = anchors[0].offsetTop > 0 ? Math.max(0, scrollTop / anchors[0].offsetTop) : 0;
    return 1 + t * (anchors[0].line - 1);
  }

  // Between consecutive anchors
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (scrollTop >= a.offsetTop && scrollTop <= b.offsetTop) {
      const span = b.offsetTop - a.offsetTop;
      const t = span > 0 ? (scrollTop - a.offsetTop) / span : 0;
      return a.line + t * (b.line - a.line);
    }
  }

  // After last anchor
  const last = anchors[anchors.length - 1];
  const remainingPx = Math.max(1, maxPreview - last.offsetTop);
  const t = Math.max(0, Math.min(1, (scrollTop - last.offsetTop) / remainingPx));
  return last.line + t * Math.max(0, totalEditorLines - last.line);
}

interface UseEditorWorkspaceSyncScrollProps {
  viewMode: ViewMode;
  editorRef?: React.RefObject<CodeMirrorEditorHandle | null>;
  setReadingProgress: (progress: number) => void;
  onToggleTask: (taskIndex: number, currentChecked: boolean) => void;
  setContent?: (val: string) => void;
  queueAutoSave?: (content: string, title: string) => void;
  title: string;
}

export function useEditorWorkspaceSyncScroll({
  viewMode,
  editorRef,
  setReadingProgress,
  onToggleTask,
  setContent,
  queueAutoSave,
  title,
}: UseEditorWorkspaceSyncScrollProps) {
  const [isSyncScrollEnabled, setIsSyncScrollEnabled] = useState(true);

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const isScrollingEditorRef = useRef(false);
  const isScrollingPreviewRef = useRef(false);
  const isLiveEditingInPreviewRef = useRef(false);
  const savedPreviewScrollTopRef = useRef<number | null>(null);
  const savedEditorScrollTopRef = useRef<number | null>(null);
  const scrollEditorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollPreviewTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveEditUnlockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorRafRef = useRef<number | null>(null);
  const previewRafRef = useRef<number | null>(null);

  // Clean up any pending rAF frames and debounce timeouts on unmount
  useEffect(() => {
    return () => {
      if (scrollEditorTimeoutRef.current) clearTimeout(scrollEditorTimeoutRef.current);
      if (scrollPreviewTimeoutRef.current) clearTimeout(scrollPreviewTimeoutRef.current);
      if (liveEditUnlockTimeoutRef.current) clearTimeout(liveEditUnlockTimeoutRef.current);
      if (editorRafRef.current) cancelAnimationFrame(editorRafRef.current);
      if (previewRafRef.current) cancelAnimationFrame(previewRafRef.current);
    };
  }, []);

  // Anchor-based Synchronized Split-Pane Scrolling (Editor -> Preview)
  const handleEditorScroll = useCallback((_e: Event, scrollDOM: HTMLElement) => {
    if (!isSyncScrollEnabled || viewMode !== 'split') return;
    if (isScrollingPreviewRef.current || isLiveEditingInPreviewRef.current) return;

    isScrollingEditorRef.current = true;
    if (scrollEditorTimeoutRef.current) clearTimeout(scrollEditorTimeoutRef.current);
    scrollEditorTimeoutRef.current = setTimeout(() => {
      isScrollingEditorRef.current = false;
    }, 100);

    if (editorRafRef.current) cancelAnimationFrame(editorRafRef.current);
    editorRafRef.current = requestAnimationFrame(() => {
      const preview = previewContainerRef.current;
      if (!preview) return;

      const maxEditor = scrollDOM.scrollHeight - scrollDOM.clientHeight;
      if (maxEditor <= 0) return;

      const maxPreview = preview.scrollHeight - preview.clientHeight;
      if (maxPreview <= 0) return;

      // Snap exact top/bottom edges
      if (scrollDOM.scrollTop <= 1) {
        preview.scrollTop = 0;
        return;
      }
      if (scrollDOM.scrollTop >= maxEditor - 1) {
        preview.scrollTop = maxPreview;
        return;
      }

      const sourceLine = editorRef?.current?.getLineAtScrollTop();
      const totalLines = editorRef?.current?.getValue().split('\n').length || 1;
      const mappedTop =
        typeof sourceLine === 'number'
          ? mapLineToPreviewTop(sourceLine, preview, totalLines)
          : null;

      if (mappedTop !== null) {
        preview.scrollTop = mappedTop;
      } else {
        const ratio = scrollDOM.scrollTop / maxEditor;
        preview.scrollTop = ratio * maxPreview;
      }
    });
  }, [isSyncScrollEnabled, viewMode, editorRef]);

  // Anchor-based Synchronized Split-Pane Scrolling (Preview -> Editor) & Read Mode Progress
  const handlePreviewScroll = useCallback(() => {
    const prev = previewContainerRef.current;
    if (!prev) return;

    // In Read Mode, calculate and track reading progress percentage
    if (viewMode === 'read') {
      const maxPrev = prev.scrollHeight - prev.clientHeight;
      const progress = maxPrev > 0 ? (prev.scrollTop / maxPrev) * 100 : 0;
      setReadingProgress(progress);
      return;
    }

    // In Split Mode: sync preview -> editor with anchor interpolation
    if (viewMode === 'split' && isSyncScrollEnabled) {
      if (isScrollingEditorRef.current || isLiveEditingInPreviewRef.current) return;

      isScrollingPreviewRef.current = true;
      if (scrollPreviewTimeoutRef.current) clearTimeout(scrollPreviewTimeoutRef.current);
      scrollPreviewTimeoutRef.current = setTimeout(() => {
        isScrollingPreviewRef.current = false;
      }, 100);

      if (previewRafRef.current) cancelAnimationFrame(previewRafRef.current);
      previewRafRef.current = requestAnimationFrame(() => {
        const maxPrev = prev.scrollHeight - prev.clientHeight;
        if (maxPrev <= 0) return;

        // Snap exact top/bottom edges
        if (prev.scrollTop <= 1) {
          editorRef?.current?.scrollToRatio(0);
          return;
        }
        if (prev.scrollTop >= maxPrev - 1) {
          editorRef?.current?.scrollToRatio(1);
          return;
        }

        const totalLines = editorRef?.current?.getValue().split('\n').length || 1;
        const mappedLine = mapPreviewTopToLine(prev, totalLines);
        if (mappedLine !== null && editorRef?.current?.scrollToSourceLine) {
          editorRef.current.scrollToSourceLine(mappedLine);
        } else {
          const ratio = prev.scrollTop / maxPrev;
          editorRef?.current?.scrollToRatio(ratio);
        }
      });
    }
  }, [viewMode, isSyncScrollEnabled, setReadingProgress, editorRef]);

  const lockScrollDuringMutation = useCallback((mutate: () => void) => {
    const prevEl = previewContainerRef.current;
    const edScrollDOM = editorRef?.current?.getScrollDOM();
    if (prevEl) {
      savedPreviewScrollTopRef.current = prevEl.scrollTop;
    }
    if (edScrollDOM) {
      savedEditorScrollTopRef.current = edScrollDOM.scrollTop;
    }

    isLiveEditingInPreviewRef.current = true;
    if (liveEditUnlockTimeoutRef.current) {
      clearTimeout(liveEditUnlockTimeoutRef.current);
    }

    mutate();

    requestAnimationFrame(() => {
      if (previewContainerRef.current && savedPreviewScrollTopRef.current !== null) {
        previewContainerRef.current.scrollTop = savedPreviewScrollTopRef.current;
      }
      if (edScrollDOM && savedEditorScrollTopRef.current !== null) {
        edScrollDOM.scrollTop = savedEditorScrollTopRef.current;
      }
      liveEditUnlockTimeoutRef.current = setTimeout(() => {
        isLiveEditingInPreviewRef.current = false;
        savedPreviewScrollTopRef.current = null;
        savedEditorScrollTopRef.current = null;
      }, 180);
    });
  }, [editorRef]);

  // Wrapped task toggle preserving preview and editor scroll positions
  const handleToggleTaskWithScrollLock = useCallback((taskIndex: number, currentChecked: boolean) => {
    lockScrollDuringMutation(() => {
      onToggleTask(taskIndex, currentChecked);
    });
  }, [lockScrollDuringMutation, onToggleTask]);

  // Wrapped content update from preview (e.g. table edits) preserving preview and editor scroll positions
  const handlePreviewContentUpdate = useCallback((newContent: string) => {
    lockScrollDuringMutation(() => {
      setContent?.(newContent);
      queueAutoSave?.(newContent, title);
    });
  }, [lockScrollDuringMutation, setContent, queueAutoSave, title]);

  return {
    isSyncScrollEnabled,
    setIsSyncScrollEnabled,
    previewContainerRef,
    handleEditorScroll,
    handlePreviewScroll,
    handleToggleTaskWithScrollLock,
    handlePreviewContentUpdate,
  };
}
