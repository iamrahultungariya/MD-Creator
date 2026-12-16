/// <reference lib="webworker" />

import {
  CompileFormatEnum,
  createTypstCompiler,
  type TypstCompiler,
} from '@myriaddreamin/typst.ts/compiler';
import {
  disableDefaultFontAssets,
  loadFonts,
} from '@myriaddreamin/typst.ts/options.init';
import compilerWasmUrl from '@myriaddreamin/typst-ts-web-compiler/wasm?url';
import liberationSansRegularUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url';
import liberationSansBoldUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url';
import liberationSansItalicUrl from 'pdfjs-dist/standard_fonts/LiberationSans-Italic.ttf?url';
import liberationSansBoldItalicUrl from 'pdfjs-dist/standard_fonts/LiberationSans-BoldItalic.ttf?url';
import katexMainRegularUrl from 'katex/dist/fonts/KaTeX_Main-Regular.ttf?url';
import katexMainBoldUrl from 'katex/dist/fonts/KaTeX_Main-Bold.ttf?url';
import katexMainItalicUrl from 'katex/dist/fonts/KaTeX_Main-Italic.ttf?url';
import katexMainBoldItalicUrl from 'katex/dist/fonts/KaTeX_Main-BoldItalic.ttf?url';
import katexTypewriterUrl from 'katex/dist/fonts/KaTeX_Typewriter-Regular.ttf?url';

export interface TypstShadowFileTransfer {
  path: string;
  bytes: ArrayBuffer;
}

export interface TypstWorkerCompileRequest {
  type: 'compile';
  id: number;
  typstSource: string;
  /** Optional raw font buffers to register before compilation (e.g. from IndexedDB cache). */
  fontBuffers?: ArrayBuffer[];
  /** Optional virtual files (SVGs, images, emoji assets) mounted via compiler.mapShadow. */
  shadowFiles?: TypstShadowFileTransfer[];
  /** Retained for backward compatibility; local bundled fonts are always preferred. */
  offlineOnly?: boolean;
}

export interface TypstWorkerCompileSuccess {
  id: number;
  ok: true;
  pdfBytes: ArrayBuffer;
  durationMs: number;
  diagnostics: string[];
}

export interface TypstWorkerCompileError {
  id: number;
  ok: false;
  error: string;
}

export type TypstWorkerResponse =
  | TypstWorkerCompileSuccess
  | TypstWorkerCompileError;

const LOCAL_BUNDLED_FONT_URLS = [
  liberationSansRegularUrl,
  liberationSansBoldUrl,
  liberationSansItalicUrl,
  liberationSansBoldItalicUrl,
  katexMainRegularUrl,
  katexMainBoldUrl,
  katexMainItalicUrl,
  katexMainBoldItalicUrl,
  katexTypewriterUrl,
];

let compilerInstance: TypstCompiler | null = null;
let compilerInitPromise: Promise<TypstCompiler> | null = null;
const loadedExtraFontMap = new Map<string, Uint8Array>();
let loadedExtraFontKey = '';
let cachedLocalFonts: Uint8Array[] | null = null;

function resolveWorkerAssetUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl, self.location.href).href;
  } catch {
    return rawUrl;
  }
}

async function loadLocalBundledFonts(): Promise<Uint8Array[]> {
  if (cachedLocalFonts) {
    return cachedLocalFonts;
  }

  const fetched = await Promise.all(
    LOCAL_BUNDLED_FONT_URLS.map(async (rawUrl): Promise<Uint8Array | null> => {
      try {
        const res = await fetch(resolveWorkerAssetUrl(rawUrl));
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        return buf.byteLength > 0 ? new Uint8Array(buf) : null;
      } catch {
        return null;
      }
    }),
  );

  cachedLocalFonts = fetched.filter((b): b is Uint8Array => b !== null);
  return cachedLocalFonts;
}

function fingerprintFontBuffer(buf: Uint8Array): string {
  const len = buf.byteLength;
  const head = len >= 4 ? `${buf[0]},${buf[1]},${buf[2]},${buf[3]}` : '';
  const tail = len >= 8 ? `${buf[len - 2]},${buf[len - 1]}` : '';
  return `${len}:${head}:${tail}`;
}

function mergeExtraFonts(incoming: Uint8Array[]): boolean {
  let addedNew = false;
  for (const buf of incoming) {
    const key = fingerprintFontBuffer(buf);
    if (!loadedExtraFontMap.has(key)) {
      loadedExtraFontMap.set(key, buf);
      addedNew = true;
    }
  }
  return addedNew;
}

async function initCompilerWithFonts(allFonts: Uint8Array[]): Promise<TypstCompiler> {
  const compiler = createTypstCompiler();
  await compiler.init({
    beforeBuild: [
      disableDefaultFontAssets(),
      ...(allFonts.length > 0 ? [loadFonts(allFonts)] : []),
    ],
    getModule: () => resolveWorkerAssetUrl(compilerWasmUrl),
  });
  return compiler;
}

async function getCompiler(fontBuffers: Uint8Array[] = []): Promise<TypstCompiler> {
  const hasNewFonts = mergeExtraFonts(fontBuffers);
  const nextKey = Array.from(loadedExtraFontMap.keys()).sort().join('|');

  if (compilerInstance && !hasNewFonts && nextKey === loadedExtraFontKey) {
    return compilerInstance;
  }
  if (compilerInitPromise && !hasNewFonts && nextKey === loadedExtraFontKey) {
    return compilerInitPromise;
  }

  // Re-initialize only when genuinely unseen fonts arrive (existing fonts stay accumulated)
  compilerInstance = null;
  loadedExtraFontKey = nextKey;

  compilerInitPromise = (async () => {
    const localFonts = await loadLocalBundledFonts();
    const extraFonts = Array.from(loadedExtraFontMap.values());
    const compiler = await initCompilerWithFonts([...localFonts, ...extraFonts]);
    compilerInstance = compiler;
    return compiler;
  })();

  try {
    return await compilerInitPromise;
  } catch (err) {
    compilerInitPromise = null;
    loadedExtraFontKey = '';
    throw err;
  }
}

self.onmessage = async (event: MessageEvent<TypstWorkerCompileRequest>) => {
  const req = event.data;
  if (!req || req.type !== 'compile') return;

  const startedAt = performance.now();

  try {
    const fontViews = (req.fontBuffers ?? []).map((buf) => new Uint8Array(buf));
    const compiler = await getCompiler(fontViews);

    await compiler.reset();
    compiler.resetShadow();

    if (req.shadowFiles && req.shadowFiles.length > 0) {
      for (const file of req.shadowFiles) {
        compiler.mapShadow(file.path, new Uint8Array(file.bytes));
      }
    }

    compiler.addSource('/main.typ', req.typstSource);

    const compiled = await compiler.compile({
      mainFilePath: '/main.typ',
      format: CompileFormatEnum.pdf,
      diagnostics: 'unix',
    });

    const diagnostics = (compiled.diagnostics ?? []).map((d) => String(d));

    if (!compiled.result || compiled.result.byteLength === 0) {
      const errMsg =
        diagnostics.length > 0
          ? diagnostics.join('\n')
          : 'Typst compiler produced an empty PDF buffer.';
      const res: TypstWorkerCompileError = {
        id: req.id,
        ok: false,
        error: errMsg,
      };
      self.postMessage(res);
      return;
    }

    // Copy into a dedicated transferable ArrayBuffer so WASM linear memory is never detached
    const pdfCopy = new Uint8Array(compiled.result.byteLength);
    pdfCopy.set(compiled.result);
    const transferableBuffer = pdfCopy.buffer;

    const res: TypstWorkerCompileSuccess = {
      id: req.id,
      ok: true,
      pdfBytes: transferableBuffer,
      durationMs: Math.round(performance.now() - startedAt),
      diagnostics,
    };

    self.postMessage(res, [transferableBuffer]);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown Typst worker failure';
    const res: TypstWorkerCompileError = {
      id: req.id,
      ok: false,
      error: message,
    };
    self.postMessage(res);
  }
};
