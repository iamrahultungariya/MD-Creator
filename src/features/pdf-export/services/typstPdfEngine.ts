import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import type { PdfConfigState } from '../types';
import {
  convertMarkdownToTypst,
  type MarkdownToTypstWarning,
} from './markdownToTypst';
import { buildTypstDocument } from './typstTemplate';
import {
  cancelPendingTypstJobs,
  compileTypstToPdf,
  disposeTypstWorker,
} from './typstPocService';
import { loadCachedFontsWithIds } from './typstFontCache';
import { resolveTypstAssets } from './typstAssetResolver';

export interface CompiledPdfBundle {
  pdfBytes: Uint8Array;
  durationMs: number;
  diagnostics: string[];
  warnings: MarkdownToTypstWarning[];
}

const MAX_COMPILED_CACHE_ENTRIES = 6;
const compiledPdfCache = new Map<string, CompiledPdfBundle>();

function hashStringFnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(16)}:${input.length}`;
}

export function buildPdfCacheKey(
  documentTitle: string,
  markdown: string,
  config: PdfConfigState,
): string {
  return JSON.stringify([
    documentTitle,
    hashStringFnv1a(markdown),
    config.preset,
    config.fontFamily,
    config.accentColor,
    config.pageSize,
    config.margins,
    config.includeCoverPage,
    config.coverSubtitle,
    config.coverAuthor,
    config.coverOrg,
    config.includeToc,
    config.includePageNumbers,
    config.watermarkText,
    config.pdfTheme,
  ]);
}

export function clearCompiledPdfCache(): void {
  compiledPdfCache.clear();
}

export async function compileMarkdownToPdf(
  documentTitle: string,
  markdown: string,
  config: PdfConfigState,
): Promise<CompiledPdfBundle> {
  const cacheKey = buildPdfCacheKey(documentTitle, markdown, config);
  const cached = compiledPdfCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order and return instant cached result
    compiledPdfCache.delete(cacheKey);
    compiledPdfCache.set(cacheKey, cached);
    return {
      ...cached,
      durationMs: 0,
    };
  }

  const converted = convertMarkdownToTypst(markdown, {
    pdfTheme: config.pdfTheme,
    accentColor: config.accentColor,
  });

  const [loadedFonts, resolvedAssets] = await Promise.all([
    loadCachedFontsWithIds(`${documentTitle}\n${markdown}`, config.fontFamily),
    resolveTypstAssets(
      converted.typstBody,
      converted.diagrams,
      converted.images,
      config.pdfTheme,
    ),
  ]);

  const typstSource = buildTypstDocument(documentTitle, resolvedAssets.typstBody, config);
  const compiled = await compileTypstToPdf(typstSource, {
    fontBuffers: loadedFonts.map((f) => f.bytes),
    fontIds: loadedFonts.map((f) => f.id),
    shadowFiles: resolvedAssets.shadowFiles,
  });

  const bundle: CompiledPdfBundle = {
    pdfBytes: compiled.pdfBytes,
    durationMs: compiled.durationMs,
    diagnostics: compiled.diagnostics,
    warnings: [...converted.warnings, ...resolvedAssets.warnings],
  };

  compiledPdfCache.set(cacheKey, bundle);
  if (compiledPdfCache.size > MAX_COMPILED_CACHE_ENTRIES) {
    const oldestKey = compiledPdfCache.keys().next().value;
    if (oldestKey !== undefined) {
      compiledPdfCache.delete(oldestKey);
    }
  }

  return bundle;
}

export function sanitizePdfFilename(documentTitle: string): string {
  const safeBase = documentTitle
    .trim()
    .replace(/[^a-zA-Z0-9._\-\s]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80);

  return `${safeBase || 'WriterMD_Document'}.pdf`;
}

export function downloadCompiledPdfBytes(pdfBytes: Uint8Array, documentTitle: string): void {
  // Slice into an ArrayBuffer-backed Uint8Array so BlobPart satisfies strict TS 5.7+
  const normalizedBytes = pdfBytes.slice();
  const blob = new Blob([normalizedBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = sanitizePdfFilename(documentTitle);
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export interface TypstPdfPreviewState {
  pdfBytes: Uint8Array | null;
  isCompiling: boolean;
  error: string | null;
  warnings: MarkdownToTypstWarning[];
  durationMs: number | null;
  recompileNow: () => void;
}

const CONTROL_DEBOUNCE_MS = 60;
const TEXT_INPUT_DEBOUNCE_MS = 350;

/**
 * Debounced, latest-job-wins Typst WASM compilation hook.
 * Preview and Direct Download consume the exact same compiled Uint8Array bytes.
 */
export function useTypstPdfPreview(
  isOpen: boolean,
  documentTitle: string,
  markdown: string,
  config: PdfConfigState,
): TypstPdfPreviewState {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<MarkdownToTypstWarning[]>([]);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [manualTrigger, setManualTrigger] = useState<number>(0);

  const latestJobIdRef = useRef<number>(0);
  const isFirstCompileRef = useRef<boolean>(true);
  const prevTextInputsRef = useRef<string>('');

  const recompileNow = useCallback(() => {
    setManualTrigger((prev) => prev + 1);
  }, []);

  // Cancel in-flight jobs if modal unmounts while a compile is pending
  useEffect(() => {
    return () => {
      latestJobIdRef.current += 1;
      cancelPendingTypstJobs();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      isFirstCompileRef.current = true;
      disposeTypstWorker();
      return;
    }

    const textSignature = `${documentTitle}\n${config.coverSubtitle}\n${config.coverAuthor}\n${config.coverOrg}\n${config.watermarkText}`;
    const isTextEdit =
      !isFirstCompileRef.current && textSignature !== prevTextInputsRef.current;
    prevTextInputsRef.current = textSignature;

    const jobId = ++latestJobIdRef.current;
    const delay = isFirstCompileRef.current
      ? 40
      : isTextEdit
      ? TEXT_INPUT_DEBOUNCE_MS
      : CONTROL_DEBOUNCE_MS;
    isFirstCompileRef.current = false;

    setIsCompiling(true);
    setError(null);

    const timer = window.setTimeout(() => {
      void compileMarkdownToPdf(documentTitle, markdown, config)
        .then((result) => {
          if (jobId !== latestJobIdRef.current) return;
          startTransition(() => {
            setPdfBytes(result.pdfBytes);
            setWarnings(result.warnings);
            setDurationMs(result.durationMs);
            setIsCompiling(false);
          });
        })
        .catch((err: unknown) => {
          if (jobId !== latestJobIdRef.current) return;
          const message = err instanceof Error ? err.message : 'Typst compilation failed';
          setError(message);
          setIsCompiling(false);
        });
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    isOpen,
    documentTitle,
    markdown,
    config.preset,
    config.fontFamily,
    config.accentColor,
    config.pageSize,
    config.margins,
    config.includeCoverPage,
    config.coverSubtitle,
    config.coverAuthor,
    config.coverOrg,
    config.includeToc,
    config.includePageNumbers,
    config.watermarkText,
    config.pdfTheme,
    manualTrigger,
  ]);

  return {
    pdfBytes,
    isCompiling,
    error,
    warnings,
    durationMs,
    recompileNow,
  };
}
