/// <reference lib="webworker" />

import {
  CompileFormatEnum,
  createTypstCompiler,
  type TypstCompiler,
} from '@myriaddreamin/typst.ts/compiler';
import {
  disableDefaultFontAssets,
  loadFonts,
  preloadFontAssets,
} from '@myriaddreamin/typst.ts/options.init';
import compilerWasmUrl from '@myriaddreamin/typst-ts-web-compiler/wasm?url';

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
  /** Skip remote default font asset fetching (useful for strict offline mode). */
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

let compilerInstance: TypstCompiler | null = null;
let compilerInitPromise: Promise<TypstCompiler> | null = null;
let loadedFontSignature = '';

function computeFontSignature(fontBuffers: Uint8Array[]): string {
  return fontBuffers.map((b) => String(b.byteLength)).join(':');
}

async function getCompiler(
  fontBuffers: Uint8Array[] = [],
  offlineOnly = false
): Promise<TypstCompiler> {
  const nextSignature = computeFontSignature(fontBuffers);

  if (compilerInstance && (nextSignature === '' || nextSignature === loadedFontSignature)) {
    return compilerInstance;
  }
  if (compilerInitPromise && nextSignature === loadedFontSignature) {
    return compilerInitPromise;
  }

  // Re-initialize only if new script fonts arrived that were not loaded on initial boot
  compilerInstance = null;
  loadedFontSignature = nextSignature;

  compilerInitPromise = (async () => {
    const compiler = createTypstCompiler();
    const beforeBuild = [
      offlineOnly
        ? disableDefaultFontAssets()
        : preloadFontAssets({ assets: ['text'] }),
      ...(fontBuffers.length > 0 ? [loadFonts(fontBuffers)] : []),
    ];

    await compiler.init({
      beforeBuild,
      getModule: () => compilerWasmUrl,
    });

    compilerInstance = compiler;
    return compiler;
  })();

  try {
    return await compilerInitPromise;
  } catch (err) {
    compilerInitPromise = null;
    loadedFontSignature = '';
    throw err;
  }
}

self.onmessage = async (event: MessageEvent<TypstWorkerCompileRequest>) => {
  const req = event.data;
  if (!req || req.type !== 'compile') return;

  const startedAt = performance.now();

  try {
    const fontViews = (req.fontBuffers ?? []).map((buf) => new Uint8Array(buf));
    const compiler = await getCompiler(fontViews, Boolean(req.offlineOnly));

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
