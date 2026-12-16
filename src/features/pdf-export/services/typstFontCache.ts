import Dexie, { type Table } from 'dexie';
import type { FontFamily } from '../types';

export interface CachedFontRecord {
  id: string;
  family: string;
  data: ArrayBuffer;
  updatedAt: number;
}

export interface CachedAssetRecord {
  key: string;
  mimeType: string;
  data: ArrayBuffer;
  updatedAt: number;
}

class TypstAssetDatabase extends Dexie {
  fonts!: Table<CachedFontRecord, string>;
  assets!: Table<CachedAssetRecord, string>;

  constructor() {
    super('writermd-typst-assets');
    this.version(1).stores({
      fonts: 'id, family, updatedAt',
      assets: 'key, updatedAt',
    });
  }
}

let dbInstance: TypstAssetDatabase | null = null;

function getAssetDb(): TypstAssetDatabase | null {
  if (typeof indexedDB === 'undefined') {
    return null;
  }
  if (!dbInstance) {
    dbInstance = new TypstAssetDatabase();
  }
  return dbInstance;
}

export interface FontDescriptor {
  id: string;
  family: string;
  url: string;
}

const FONT_CATALOG: Record<string, FontDescriptor> = {
  'noto-sans-gujarati': {
    id: 'noto-sans-gujarati',
    family: 'Noto Sans Gujarati',
    url: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansGujarati/NotoSansGujarati-Regular.ttf',
  },
  'noto-sans-devanagari': {
    id: 'noto-sans-devanagari',
    family: 'Noto Sans Devanagari',
    url: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf',
  },
  'inter-regular': {
    id: 'inter-regular',
    family: 'Inter',
    url: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf',
  },
  'libertinus-regular': {
    id: 'libertinus-regular',
    family: 'Libertinus Serif',
    url: 'https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/LibertinusSerif-Regular.otf',
  },
  'libertinus-bold': {
    id: 'libertinus-bold',
    family: 'Libertinus Serif',
    url: 'https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/LibertinusSerif-Bold.otf',
  },
  'libertinus-italic': {
    id: 'libertinus-italic',
    family: 'Libertinus Serif',
    url: 'https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/LibertinusSerif-Italic.otf',
  },
  'jetbrains-mono-regular': {
    id: 'jetbrains-mono-regular',
    family: 'JetBrains Mono',
    url: 'https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@v2.304/fonts/ttf/JetBrainsMono-Regular.ttf',
  },
  'jetbrains-mono-bold': {
    id: 'jetbrains-mono-bold',
    family: 'JetBrains Mono',
    url: 'https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@v2.304/fonts/ttf/JetBrainsMono-Bold.ttf',
  },
  'newcm-math': {
    id: 'newcm-math',
    family: 'New Computer Modern Math',
    url: 'https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/NewCMMath-Regular.otf',
  },
};

const GUJARATI_REGEX = /[\u0A80-\u0AFF]/;
const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
const MATH_HINT_REGEX = /\$|\\\(|\\\[/;

/**
 * Determines which lazy-loaded fonts are needed for the document's scripts and typography preset.
 */
export function detectRequiredFontIds(
  text: string,
  fontFamily: FontFamily,
): string[] {
  const ids = new Set<string>();

  if (fontFamily === 'sans') {
    ids.add('inter-regular');
  } else if (fontFamily === 'mono') {
    ids.add('jetbrains-mono-regular');
  }

  if (GUJARATI_REGEX.test(text)) {
    ids.add('noto-sans-gujarati');
  }
  if (DEVANAGARI_REGEX.test(text)) {
    ids.add('noto-sans-devanagari');
  }

  return Array.from(ids);
}

/**
 * Expands the core font IDs into full runtime weights (serif weights, mono bold,
 * and OpenType MATH font when mathematical expressions are present).
 */
export function resolveRuntimeFontIds(
  text: string,
  fontFamily: FontFamily,
): string[] {
  const ids = new Set<string>(detectRequiredFontIds(text, fontFamily));

  if (fontFamily === 'serif') {
    ids.add('libertinus-regular');
    ids.add('libertinus-bold');
    ids.add('libertinus-italic');
  } else if (fontFamily === 'mono') {
    ids.add('jetbrains-mono-bold');
  }

  // Always include JetBrains Mono if document contains code fences/inline code
  if (text.includes('`')) {
    ids.add('jetbrains-mono-regular');
  }

  // Load OpenType MATH table font only when document contains math delimiters
  if (MATH_HINT_REGEX.test(text)) {
    ids.add('newcm-math');
  }

  return Array.from(ids);
}

const memoryFontCache = new Map<string, Uint8Array>();
const failedFontIds = new Set<string>();

async function fetchFontBinary(descriptor: FontDescriptor): Promise<Uint8Array | null> {
  if (memoryFontCache.has(descriptor.id)) {
    return memoryFontCache.get(descriptor.id) ?? null;
  }
  if (failedFontIds.has(descriptor.id)) {
    return null;
  }

  const db = getAssetDb();
  if (db) {
    try {
      const cached = await db.fonts.get(descriptor.id);
      if (cached && cached.data.byteLength > 0) {
        const view = new Uint8Array(cached.data);
        memoryFontCache.set(descriptor.id, view);
        return view;
      }
    } catch {
      // IndexedDB unavailable in private/restricted contexts; continue to network fallback
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const response = await fetch(descriptor.url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      failedFontIds.add(descriptor.id);
      return null;
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      failedFontIds.add(descriptor.id);
      return null;
    }

    const view = new Uint8Array(buffer);
    memoryFontCache.set(descriptor.id, view);

    if (db) {
      void db.fonts
        .put({
          id: descriptor.id,
          family: descriptor.family,
          data: buffer,
          updatedAt: Date.now(),
        })
        .catch(() => undefined);
    }

    return view;
  } catch {
    failedFontIds.add(descriptor.id);
    return null;
  }
}

export interface LoadedFontPayload {
  id: string;
  bytes: Uint8Array;
}

/**
 * Loads required multilingual & preset fonts from IndexedDB (or fetches & caches them).
 * Never throws; missing fonts fall back cleanly to Typst's bundled local font assets.
 */
export async function loadCachedFontsWithIds(
  text: string,
  fontFamily: FontFamily,
): Promise<LoadedFontPayload[]> {
  const requiredIds = resolveRuntimeFontIds(text, fontFamily);
  if (requiredIds.length === 0) return [];

  const results = await Promise.all(
    requiredIds.map(async (id): Promise<LoadedFontPayload | null> => {
      const descriptor = FONT_CATALOG[id];
      if (!descriptor) return null;
      const bytes = await fetchFontBinary(descriptor);
      return bytes ? { id, bytes } : null;
    }),
  );

  return results.filter((item): item is LoadedFontPayload => item !== null);
}

/**
 * Loads required multilingual & preset fonts from IndexedDB (or fetches & caches them).
 * Never throws; missing fonts fall back cleanly to Typst's bundled local font assets.
 */
export async function loadCachedFontsForDocument(
  text: string,
  fontFamily: FontFamily,
): Promise<Uint8Array[]> {
  const loaded = await loadCachedFontsWithIds(text, fontFamily);
  return loaded.map((entry) => entry.bytes);
}

/**
 * Reads or caches a generic binary asset (e.g. Twemoji SVG or remote image) in IndexedDB.
 */
export async function getOrFetchCachedAsset(
  key: string,
  url: string,
  mimeType: string,
): Promise<Uint8Array | null> {
  const db = getAssetDb();
  if (db) {
    try {
      const existing = await db.assets.get(key);
      if (existing && existing.data.byteLength > 0) {
        return new Uint8Array(existing.data);
      }
    } catch {
      // Ignore IndexedDB read errors
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) return null;

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) return null;

    if (db) {
      void db.assets
        .put({
          key,
          mimeType,
          data: buffer,
          updatedAt: Date.now(),
        })
        .catch(() => undefined);
    }

    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}
