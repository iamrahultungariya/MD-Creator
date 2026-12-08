import { db, type DocumentMetadata, type CachedContent, type StoredImage } from '../db';
import { APP_VERSION } from '../config/version';
import {
  getStoredDirectoryHandle,
  isFileSystemAccessSupported,
  pickLocalFolder,
  writeLocalFile,
} from './localFolderService';

export const AUTO_MIRROR_STORAGE_KEY = 'md_writer_auto_mirror';

export interface StoragePersistenceStatus {
  supported: boolean;
  persisted: boolean;
}

export interface VaultBackupPayload {
  app: 'MD Writer';
  schemaVersion: 2;
  version: string;
  exportedAt: string;
  documentsCount: number;
  documents: DocumentMetadata[];
  contents: CachedContent[];
  images: StoredImage[];
}

export interface VaultRestoreResult {
  restoredDocs: number;
  restoredImages: number;
}

export interface VaultMirrorSummary {
  synced: number;
  failed: number;
  folderName?: string;
}

const mirrorTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Checks whether browser StorageManager persistence is supported and currently granted.
 */
export async function getStoragePersistenceStatus(): Promise<StoragePersistenceStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persisted();
    return { supported: true, persisted };
  } catch {
    return { supported: false, persisted: false };
  }
}

/**
 * Requests persistent storage so the browser does not auto-evict IndexedDB under disk pressure.
 */
export async function requestPersistentStorage(): Promise<StoragePersistenceStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return { supported: false, persisted: false };
  }
  try {
    const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (already) {
      return { supported: true, persisted: true };
    }
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: granted };
  } catch {
    return { supported: true, persisted: false };
  }
}

/**
 * Produces a collision-safe, OS-friendly markdown filename from a document title and ID.
 */
export function buildMirrorFilename(title: string, id: string): string {
  const cleanTitle = (title || 'Untitled Document')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);

  const safeTitle = cleanTitle || 'Untitled Document';
  const shortId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(-6) || 'doc';
  return `${safeTitle}--${shortId}.md`;
}

export function isAutoMirrorEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(AUTO_MIRROR_STORAGE_KEY) === 'true';
}

export function setAutoMirrorEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTO_MIRROR_STORAGE_KEY, enabled ? 'true' : 'false');
}

/**
 * Links a local folder via File System Access API and enables auto-mirroring.
 */
export async function linkMirrorFolder(): Promise<FileSystemDirectoryHandle | null> {
  const handle = await pickLocalFolder();
  if (handle) {
    setAutoMirrorEnabled(true);
  }
  return handle;
}

/**
 * Checks if a linked folder handle exists and currently has readwrite permission without prompting.
 */
export async function getActiveMirrorFolder(): Promise<FileSystemDirectoryHandle | null> {
  if (!isFileSystemAccessSupported()) return null;
  const handle = await getStoredDirectoryHandle();
  if (!handle) return null;

  try {
    if ('queryPermission' in handle) {
      const perm = await (handle as unknown as { queryPermission: (opts: { mode: string }) => Promise<string> }).queryPermission({
        mode: 'readwrite',
      });
      if (perm !== 'granted') return null;
    }
    return handle;
  } catch {
    return null;
  }
}

/**
 * Writes a single document's markdown content into the linked local backup folder.
 */
export async function mirrorDocumentToDisk(id: string, title: string, content: string): Promise<boolean> {
  if (!isAutoMirrorEnabled()) return false;
  const dirHandle = await getActiveMirrorFolder();
  if (!dirHandle) return false;

  try {
    const filename = buildMirrorFilename(title, id);
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    return await writeLocalFile(fileHandle, content);
  } catch (err) {
    console.warn('[VaultMirror] Failed to mirror document to disk:', err);
    return false;
  }
}

/**
 * Debounced background mirror triggered on document saves so typing never blocks IndexedDB.
 */
export function scheduleMirrorDocument(id: string, title: string, content: string, delayMs = 1200): void {
  if (typeof window === 'undefined' || !isAutoMirrorEnabled() || !isFileSystemAccessSupported()) {
    return;
  }

  const existing = mirrorTimers.get(id);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    mirrorTimers.delete(id);
    void mirrorDocumentToDisk(id, title, content);
  }, delayMs);

  mirrorTimers.set(id, timer);
}

/**
 * Mirrors all active (non-deleted) documents to the linked local folder.
 */
export async function mirrorAllDocumentsToVault(
  dirHandleOverride?: FileSystemDirectoryHandle
): Promise<VaultMirrorSummary> {
  const dirHandle = dirHandleOverride ?? (await getStoredDirectoryHandle());
  if (!dirHandle) {
    return { synced: 0, failed: 0 };
  }

  // Request permission if user explicitly triggered full sync
  if ('requestPermission' in dirHandle) {
    const perm = await (dirHandle as unknown as { requestPermission: (opts: { mode: string }) => Promise<string> }).requestPermission({
      mode: 'readwrite',
    });
    if (perm !== 'granted') {
      return { synced: 0, failed: 0, folderName: dirHandle.name };
    }
  }

  const docs = (await db.documents.toArray()).filter((d) => !d.isDeleted);
  let synced = 0;
  let failed = 0;

  for (const doc of docs) {
    try {
      const cached = await db.document_cache.get(doc.id);
      const content = cached?.content ?? '';
      const filename = buildMirrorFilename(doc.title, doc.id);
      const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
      const ok = await writeLocalFile(fileHandle, content);
      if (ok) synced += 1;
      else failed += 1;
    } catch {
      failed += 1;
    }
  }

  return { synced, failed, folderName: dirHandle.name };
}

/**
 * Builds a complete portable JSON backup including metadata, full markdown content, and embedded images.
 */
export async function buildFullVaultBackup(): Promise<VaultBackupPayload> {
  const [documents, contents, images] = await Promise.all([
    db.documents.toArray(),
    db.document_cache.toArray(),
    db.images.toArray(),
  ]);

  return {
    app: 'MD Writer',
    schemaVersion: 2,
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    documentsCount: documents.length,
    documents,
    contents,
    images,
  };
}

/**
 * Validates and restores a portable MD Writer JSON vault backup into IndexedDB.
 */
export async function restoreFullVaultFromJson(rawJson: string): Promise<VaultRestoreResult> {
  const parsed = JSON.parse(rawJson) as Partial<VaultBackupPayload>;

  if (!parsed || parsed.app !== 'MD Writer' || !Array.isArray(parsed.documents)) {
    throw new Error('Invalid MD Writer vault backup file.');
  }

  const docs = parsed.documents.filter((d): d is DocumentMetadata => Boolean(d && typeof d.id === 'string'));
  const contents = Array.isArray(parsed.contents)
    ? parsed.contents.filter((c): c is CachedContent => Boolean(c && typeof c.id === 'string' && typeof c.content === 'string'))
    : [];
  const images = Array.isArray(parsed.images)
    ? parsed.images.filter((img): img is StoredImage => Boolean(img && typeof img.id === 'string' && typeof img.dataUrl === 'string'))
    : [];

  await db.transaction('rw', db.documents, db.document_cache, db.images, async () => {
    if (docs.length > 0) await db.documents.bulkPut(docs);
    if (contents.length > 0) await db.document_cache.bulkPut(contents);
    if (images.length > 0) await db.images.bulkPut(images);
  });

  return {
    restoredDocs: docs.length,
    restoredImages: images.length,
  };
}
