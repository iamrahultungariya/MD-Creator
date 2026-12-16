import { APP_VERSION } from '../config/version';

export type OfflineWarmupStatus = 'idle' | 'warming' | 'ready' | 'offline' | 'error';

export interface OfflineWarmupResult {
  status: OfflineWarmupStatus;
  loadedCount: number;
  totalCount: number;
  error?: string;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
}

const CACHE_PREFIX = `heavy-dynamic-chunks-v${APP_VERSION}`;
const WARMED_VERSION_KEY = 'md_writer_offline_pack_version';

const OFFLINE_MODULES: Array<{ name: string; loader: () => Promise<unknown> }> = [
  { name: 'katex', loader: () => import('katex') },
  { name: 'docx', loader: () => import('docx') },
  { name: 'pdfjs-dist', loader: () => import('pdfjs-dist') },
  { name: 'mermaid', loader: () => import('mermaid') },
];

let inFlightPromise: Promise<OfflineWarmupResult> | null = null;
let idleScheduled = false;

/**
 * Returns true when the browser is online and not on a constrained/metered data-saver connection.
 */
export function canWarmInBackground(nav: Pick<Navigator, 'onLine'> & { connection?: NetworkInformationLike } = navigator): boolean {
  if (!nav.onLine) return false;
  const conn = nav.connection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return false;
  return true;
}

/**
 * Checks CacheStorage (and version marker) to verify whether the heavy offline chunks are cached.
 */
export async function isOfflinePackReady(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const markedReady = localStorage.getItem(WARMED_VERSION_KEY) === APP_VERSION;
  if (!('caches' in window)) {
    return markedReady;
  }

  try {
    const keys = await caches.keys();
    const matchingKey = keys.find((k) => k === CACHE_PREFIX || k.startsWith(CACHE_PREFIX));
    if (!matchingKey) return false;

    const cache = await caches.open(matchingKey);
    const cachedRequests = await cache.keys();
    // At least the 4 heavy vendor chunks should be cached when warmed
    return cachedRequests.length >= OFFLINE_MODULES.length || markedReady;
  } catch {
    return markedReady;
  }
}

/**
 * Dynamically imports heavy export and diagram chunks so Workbox caches them for offline use.
 * Deduplicates concurrent calls.
 */
export async function warmOfflinePack(options?: {
  force?: boolean;
  onProgress?: (loaded: number, total: number) => void;
}): Promise<OfflineWarmupResult> {
  if (typeof window === 'undefined') {
    return { status: 'idle', loadedCount: 0, totalCount: OFFLINE_MODULES.length };
  }

  if (!navigator.onLine) {
    return {
      status: 'offline',
      loadedCount: 0,
      totalCount: OFFLINE_MODULES.length,
      error: 'Connect to the internet to download offline export & diagram modules.',
    };
  }

  if (!options?.force && (await isOfflinePackReady())) {
    options?.onProgress?.(OFFLINE_MODULES.length, OFFLINE_MODULES.length);
    return {
      status: 'ready',
      loadedCount: OFFLINE_MODULES.length,
      totalCount: OFFLINE_MODULES.length,
    };
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async (): Promise<OfflineWarmupResult> => {
    let loadedCount = 0;
    const totalCount = OFFLINE_MODULES.length;

    try {
      for (const mod of OFFLINE_MODULES) {
        await mod.loader();
        loadedCount += 1;
        options?.onProgress?.(loadedCount, totalCount);
      }

      localStorage.setItem(WARMED_VERSION_KEY, APP_VERSION);
      return { status: 'ready', loadedCount, totalCount };
    } catch (err) {
      return {
        status: 'error',
        loadedCount,
        totalCount,
        error: err instanceof Error ? err.message : 'Failed to cache offline modules.',
      };
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

/**
 * Schedules background warmup after initial render & idle time, respecting Data Saver & 2G connections.
 */
export function scheduleIdleWarmup(delayMs = 4500): void {
  if (typeof window === 'undefined' || idleScheduled) return;
  idleScheduled = true;

  const runWhenIdle = () => {
    const startWarmup = () => {
      if (!canWarmInBackground()) return;
      void warmOfflinePack();
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(startWarmup, { timeout: 5000 });
    } else {
      setTimeout(startWarmup, 500);
    }
  };

  setTimeout(runWhenIdle, delayMs);
}
