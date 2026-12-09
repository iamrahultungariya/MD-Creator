import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { FileUp, Sparkles, FileText, X, Loader2 } from 'lucide-react';
import { saveDocument } from '../../db';
import {
  isSupportedImportFile,
  prepareSimpleImportedDocument,
  txtToMarkdownWithAI,
} from '../../utils/txtToMarkdown';

interface PendingImportFile {
  fileName: string;
  rawText: string;
  sizeBytes: number;
}

export const GlobalFileImportHandler: React.FC = () => {
  const navigate = useNavigate();
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [pendingFile, setPendingFile] = useState<PendingImportFile | null>(null);
  const [isProcessing, setIsProcessing] = useState<'ai' | 'simple' | null>(null);
  const dragDepthRef = useRef(0);

  const openFileForChoice = useCallback(async (file: File) => {
    if (!isSupportedImportFile(file)) return;
    try {
      const rawText = await file.text();
      setPendingFile({
        fileName: file.name,
        rawText,
        sizeBytes: file.size,
      });
    } catch (err) {
      console.warn('[GlobalFileImportHandler] Failed to read file:', err);
    }
  }, []);

  useEffect(() => {
    const isFileDrag = (e: DragEvent): boolean => {
      const dt = e.dataTransfer;
      if (!dt) return false;
      if (!dt.types || !Array.from(dt.types).includes('Files')) return false;
      // Ignore pure image drags so editor image drop keeps working seamlessly
      if (dt.items && dt.items.length > 0) {
        const items = Array.from(dt.items);
        const allImages = items.every(
          (item) => item.kind === 'file' && item.type.startsWith('image/')
        );
        if (allImages) return false;
      }
      return true;
    };

    const handleDragEnter = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingOver(true);
    };

    const handleDragOver = (e: DragEvent) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingOver(false);
      }
    };

    const handleDrop = async (e: DragEvent) => {
      dragDepthRef.current = 0;
      setIsDraggingOver(false);

      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      const supported = Array.from(files).find((f) => isSupportedImportFile(f));
      if (!supported) return;

      e.preventDefault();
      e.stopPropagation();
      await openFileForChoice(supported);
    };

    const handleCustomOpen = (e: Event) => {
      const detail = (e as CustomEvent<PendingImportFile>).detail;
      if (detail?.rawText !== undefined && detail?.fileName) {
        setPendingFile(detail);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);
    window.addEventListener('writermd-open-import-modal', handleCustomOpen);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
      window.removeEventListener('writermd-open-import-modal', handleCustomOpen);
    };
  }, [openFileForChoice]);

  const handleImportChoice = async (mode: 'ai' | 'simple') => {
    if (!pendingFile || isProcessing) return;
    setIsProcessing(mode);

    try {
      let title = '';
      let content = '';

      if (mode === 'ai') {
        const res = await txtToMarkdownWithAI(pendingFile.rawText, pendingFile.fileName);
        title = res.title;
        content = res.content;
      } else {
        const res = prepareSimpleImportedDocument(pendingFile.rawText, pendingFile.fileName);
        title = res.title;
        content = res.content;
      }

      const docId = `doc_${Date.now()}_import`;
      await saveDocument(docId, title, content, ['Imported']);
      setPendingFile(null);
      navigate(`/editor/${docId}`);
    } catch (err) {
      console.error('[GlobalFileImportHandler] Import failed:', err);
    } finally {
      setIsProcessing(null);
    }
  };

  return (
    <>
      {isDraggingOver &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-neutral-950/45 backdrop-blur-xs pointer-events-none p-6 font-sans">
            <div className="px-7 py-6 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-dashed border-brand-500 shadow-2xl flex items-center gap-3.5 text-neutral-900 dark:text-white">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">Drop .md or .txt file to import</div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  Choose AI Auto-Style or Simple Text Import in the next step
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {pendingFile &&
        createPortal(
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs font-sans animate-in fade-in duration-150">
            <div
              className="fixed inset-0"
              onClick={() => !isProcessing && setPendingFile(null)}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
              <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                <div className="min-w-0 pr-3">
                  <h2 className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                    Import {pendingFile.fileName}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Choose how you want to bring this file into WriterMD
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(isProcessing)}
                  onClick={() => setPendingFile(null)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Close import dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <button
                  type="button"
                  disabled={Boolean(isProcessing)}
                  onClick={() => handleImportChoice('ai')}
                  className="w-full p-3.5 rounded-xl border border-brand-200 dark:border-brand-500/30 bg-brand-50/50 dark:bg-brand-500/10 hover:bg-brand-50 dark:hover:bg-brand-500/15 text-left transition-colors cursor-pointer disabled:opacity-60 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    {isProcessing === 'ai' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-neutral-950 dark:text-white flex items-center gap-2">
                      <span>AI Auto-Style to Markdown</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300">
                        Smart
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Automatically structures headings, lists, tables, and code blocks while keeping your original text.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={Boolean(isProcessing)}
                  onClick={() => handleImportChoice('simple')}
                  className="w-full p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 hover:bg-neutral-100/80 dark:hover:bg-neutral-800 text-left transition-colors cursor-pointer disabled:opacity-60 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 flex items-center justify-center shrink-0 mt-0.5">
                    {isProcessing === 'simple' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-neutral-950 dark:text-white">
                      Simple Text Import
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Imports the file content as-is without any AI processing or automatic formatting.
                    </p>
                  </div>
                </button>
              </div>

              <div className="px-5 py-3 bg-neutral-50/80 dark:bg-neutral-950/60 border-t border-neutral-100 dark:border-neutral-800">
                <p className="text-[11px] font-light text-neutral-400 dark:text-neutral-500 leading-relaxed text-center">
                  AI is used for the Auto-Style transformation. Your data may be shared with the AI provider — use at your own risk.
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
