import type {
  TypstShadowFileTransfer,
  TypstWorkerCompileRequest,
  TypstWorkerResponse,
} from '../workers/typstCompiler.worker';

export interface TypstCompileResult {
  pdfBytes: Uint8Array;
  durationMs: number;
  diagnostics: string[];
}

export interface TypstShadowFileInput {
  path: string;
  bytes: Uint8Array;
}

export interface TypstCompileOptions {
  /** Optional raw font buffers to register during initial WASM boot. */
  fontBuffers?: Uint8Array[];
  /** Optional stable font IDs paired with fontBuffers to skip redundant postMessage clones. */
  fontIds?: string[];
  /** Virtual files (SVGs, images, emoji assets) to mount in Typst's VFS. */
  shadowFiles?: TypstShadowFileInput[];
  /** Disable remote default font fetching. */
  offlineOnly?: boolean;
  /** Timeout in milliseconds before rejecting (default: 15000). */
  timeoutMs?: number;
}

interface PendingJob {
  resolve: (result: TypstCompileResult) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingJobs = new Map<number, PendingJob>();

function getOrCreateWorker(): Worker {
  if (workerInstance) {
    return workerInstance;
  }

  const worker = new Worker(
    new URL('../workers/typstCompiler.worker.ts', import.meta.url),
    { type: 'module' }
  );

  worker.onmessage = (event: MessageEvent<TypstWorkerResponse>) => {
    const msg = event.data;
    const job = pendingJobs.get(msg.id);
    if (!job) return;

    clearTimeout(job.timer);
    pendingJobs.delete(msg.id);

    if (msg.ok) {
      job.resolve({
        pdfBytes: new Uint8Array(msg.pdfBytes),
        durationMs: msg.durationMs,
        diagnostics: msg.diagnostics,
      });
    } else {
      job.reject(new Error(msg.error));
    }
  };

  worker.onerror = (event: ErrorEvent) => {
    const err = new Error(
      event.message || 'Typst compiler Web Worker encountered a fatal error.'
    );
    for (const [id, job] of pendingJobs.entries()) {
      clearTimeout(job.timer);
      job.reject(err);
      pendingJobs.delete(id);
    }
    disposeTypstWorker();
  };

  workerInstance = worker;
  return worker;
}

const MAX_COMPILES_BEFORE_RECYCLE = 40;
let compileCountSinceSpawn = 0;
const sentFontKeysToWorker = new Set<string>();

/**
 * Compiles Typst markup into a real vector PDF byte array inside a lazy-loaded Web Worker.
 * Automatically recycles the idle worker periodically to cap WASM linear memory growth.
 */
export function compileTypstToPdf(
  typstSource: string,
  options: TypstCompileOptions = {}
): Promise<TypstCompileResult> {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const worker = getOrCreateWorker();
  const id = nextRequestId++;

  const transferableBuffers: ArrayBuffer[] = [];
  const transferableFonts: ArrayBuffer[] = [];
  if (options.fontBuffers) {
    options.fontBuffers.forEach((view, idx) => {
      const fontKey = options.fontIds?.[idx] ?? `len:${view.byteLength}`;
      if (sentFontKeysToWorker.has(fontKey)) return;
      sentFontKeysToWorker.add(fontKey);
      const copy = new Uint8Array(view.byteLength);
      copy.set(view);
      transferableFonts.push(copy.buffer);
      transferableBuffers.push(copy.buffer);
    });
  }

  const shadowFiles: TypstShadowFileTransfer[] = [];
  if (options.shadowFiles) {
    for (const file of options.shadowFiles) {
      const copy = new Uint8Array(file.bytes.byteLength);
      copy.set(file.bytes);
      shadowFiles.push({ path: file.path, bytes: copy.buffer });
      transferableBuffers.push(copy.buffer);
    }
  }

  return new Promise<TypstCompileResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingJobs.delete(id);
      // Reset wedged worker on timeout so subsequent compiles start clean
      if (pendingJobs.size === 0) {
        disposeTypstWorker();
      }
      reject(new Error(`Typst compilation timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    pendingJobs.set(id, {
      resolve: (res) => {
        compileCountSinceSpawn += 1;
        resolve(res);
        if (compileCountSinceSpawn >= MAX_COMPILES_BEFORE_RECYCLE && pendingJobs.size === 0) {
          disposeTypstWorker();
        }
      },
      reject: (err) => {
        compileCountSinceSpawn += 1;
        reject(err);
        if (compileCountSinceSpawn >= MAX_COMPILES_BEFORE_RECYCLE && pendingJobs.size === 0) {
          disposeTypstWorker();
        }
      },
      timer,
    });

    const payload: TypstWorkerCompileRequest = {
      type: 'compile',
      id,
      typstSource,
      fontBuffers: transferableFonts.length > 0 ? transferableFonts : undefined,
      shadowFiles: shadowFiles.length > 0 ? shadowFiles : undefined,
      offlineOnly: options.offlineOnly,
    };

    worker.postMessage(payload, transferableBuffers);
  });
}

/**
 * Rejects/clears any pending compile promises on the main thread when a modal closes
 * or a newer compile supersedes queued work.
 */
export function cancelPendingTypstJobs(): void {
  for (const [id, job] of pendingJobs.entries()) {
    clearTimeout(job.timer);
    job.reject(new Error('Typst compile superseded or cancelled.'));
    pendingJobs.delete(id);
  }
}

/**
 * Terminates the Typst Web Worker and releases WASM memory.
 */
export function disposeTypstWorker(): void {
  compileCountSinceSpawn = 0;
  sentFontKeysToWorker.clear();
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  for (const [id, job] of pendingJobs.entries()) {
    clearTimeout(job.timer);
    job.reject(new Error('Typst worker was disposed before job completed.'));
    pendingJobs.delete(id);
  }
}
