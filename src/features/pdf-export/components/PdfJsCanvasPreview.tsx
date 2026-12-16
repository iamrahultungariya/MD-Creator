import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileText, Loader2, RefreshCw } from 'lucide-react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import type { MarkdownToTypstWarning } from '../services/markdownToTypst';

let cachedPdfJsLib: typeof import('pdfjs-dist') | null = null;
let pdfJsLoadPromise: Promise<typeof import('pdfjs-dist')> | null = null;

async function getPdfJsLib(): Promise<typeof import('pdfjs-dist')> {
  if (cachedPdfJsLib) return cachedPdfJsLib;
  if (!pdfJsLoadPromise) {
    pdfJsLoadPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjsLib, workerModule]) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
      cachedPdfJsLib = pdfjsLib;
      return pdfjsLib;
    });
  }
  return pdfJsLoadPromise;
}

interface PdfJsCanvasPreviewProps {
  pdfBytes: Uint8Array | null;
  zoomLevel: number;
  isCompiling: boolean;
  error: string | null;
  warnings: MarkdownToTypstWarning[];
  durationMs: number | null;
  onRetry: () => void;
}

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({ pdfDoc, pageNumber, scale }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(pageNumber <= 3);
  const [boxSize, setBoxSize] = useState<{ width: number; height: number }>(() => ({
    width: Math.floor(595 * scale),
    height: Math.floor(842 * scale),
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '900px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isNearViewport) {
      // Release off-screen canvas bitmap memory during 100+ page scrolling
      const canvas = canvasRef.current;
      if (canvas && (canvas.width > 0 || canvas.height > 0)) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    let cancelled = false;
    let activeRenderTask: RenderTask | null = null;

    const renderPage = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled) return;

      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const cssViewport = page.getViewport({ scale });
      const renderViewport = page.getViewport({ scale: scale * dpr });

      const cssWidth = Math.floor(cssViewport.width);
      const cssHeight = Math.floor(cssViewport.height);
      setBoxSize({ width: cssWidth, height: cssHeight });

      canvas.width = Math.floor(renderViewport.width);
      canvas.height = Math.floor(renderViewport.height);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      activeRenderTask = page.render({
        canvas,
        canvasContext: ctx,
        viewport: renderViewport,
      });

      await activeRenderTask.promise;
    };

    void renderPage().catch((err: unknown) => {
      // Ignore expected cancellation when zoom or document updates mid-render
      if (err instanceof Error && err.name === 'RenderingCancelledException') {
        return;
      }
      if (!cancelled) {
        console.error(`[PdfJsCanvasPreview] Page ${pageNumber} render failed:`, err);
      }
    });

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        activeRenderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, scale, isNearViewport]);

  return (
    <div ref={containerRef} className="relative flex flex-col items-center">
      <div
        style={{ width: boxSize.width, height: boxSize.height }}
        className="rounded-xs shadow-lg ring-1 ring-black/10 dark:ring-white/10 bg-white overflow-hidden"
      >
        <canvas ref={canvasRef} className="block" />
      </div>
      <span className="mt-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 select-none">
        Page {pageNumber}
      </span>
    </div>
  );
};

export const PdfJsCanvasPreview: React.FC<PdfJsCanvasPreviewProps> = ({
  pdfBytes,
  zoomLevel,
  isCompiling,
  error,
  warnings,
  durationMs,
  onRetry,
}) => {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showWarnings, setShowWarnings] = useState<boolean>(false);

  useEffect(() => {
    if (!pdfBytes || pdfBytes.byteLength === 0) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }

    let cancelled = false;
    let activeLoadingTask: PDFDocumentLoadingTask | null = null;

    const loadDocument = async () => {
      setRenderError(null);
      const pdfjsLib = await getPdfJsLib();
      if (cancelled) return;

      // Pass a fresh copy so PDF.js worker transfer never detaches cached download bytes
      const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice() });
      activeLoadingTask = loadingTask;
      const doc = await loadingTask.promise;

      if (cancelled) {
        await loadingTask.destroy();
        return;
      }

      setPdfDoc(doc);
      setNumPages(doc.numPages);
    };

    void loadDocument().catch((err: unknown) => {
      if (cancelled) return;
      const msg = err instanceof Error ? err.message : 'Failed to parse compiled PDF';
      setRenderError(msg);
    });

    return () => {
      cancelled = true;
      if (activeLoadingTask) {
        void activeLoadingTask.destroy();
      }
    };
  }, [pdfBytes]);

  // Debounce zoom re-rasterization slightly so rapid + / - clicks don't thrash 2x DPR canvases
  const [renderZoom, setRenderZoom] = useState<number>(zoomLevel);
  useEffect(() => {
    const timer = window.setTimeout(() => setRenderZoom(zoomLevel), 70);
    return () => window.clearTimeout(timer);
  }, [zoomLevel]);

  // Base scale 1.15 gives crisp desktop reading at 100% zoom
  const scale = Math.max(0.3, (renderZoom / 100) * 1.15);
  const activeError = error || renderError;

  return (
    <div className="relative flex-1 flex flex-col h-full min-h-0 bg-neutral-200/75 dark:bg-neutral-950 overflow-hidden">
      {/* Live Engine Status Bar */}
      <div className="px-4 py-2 bg-neutral-100/90 dark:bg-neutral-900/90 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300">
          <FileText className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
          <span className="font-medium">
            {numPages > 0 ? `${numPages} ${numPages === 1 ? 'page' : 'pages'}` : 'Preparing PDF...'}
          </span>
          {durationMs !== null && !isCompiling && (
            <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
              • Compiled in {durationMs}ms
            </span>
          )}
          {isCompiling && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-[11px] font-medium">
              <Loader2 className="w-3 h-3 animate-spin" />
              Compiling Typst...
            </span>
          )}
        </div>

        {warnings.length > 0 && (
          <button
            type="button"
            onClick={() => setShowWarnings((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-medium hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span>
              {warnings.length} {warnings.length === 1 ? 'note' : 'notes'}
            </span>
          </button>
        )}
      </div>

      {/* Optional Conversion Notes Drawer */}
      {showWarnings && warnings.length > 0 && (
        <div className="px-4 py-2.5 bg-amber-50/95 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-1 max-h-32 overflow-y-auto shrink-0">
          {warnings.map((w, idx) => (
            <div key={`${w.type}-${idx}`} className="flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Scrollable PDF Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center gap-6">
        {activeError ? (
          <div className="my-auto max-w-md w-full rounded-md border border-red-200 dark:border-red-900/60 bg-white dark:bg-neutral-900 p-5 text-center shadow-sm">
            <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">
              PDF Compilation Error
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-4 break-words">
              {activeError}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Compile
            </button>
          </div>
        ) : !pdfDoc ? (
          <div className="my-auto flex flex-col items-center gap-3 text-neutral-500 dark:text-neutral-400">
            <Loader2 className="w-7 h-7 animate-spin text-brand-600 dark:text-brand-400" />
            <p className="text-xs font-medium">Initializing Typst WASM &amp; compiling PDF...</p>
          </div>
        ) : (
          Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
            <PdfPageCanvas
              key={pageNum}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              scale={scale}
            />
          ))
        )}
      </div>
    </div>
  );
};
