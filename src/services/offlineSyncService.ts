import { db } from '../db';
import {
  deleteDocumentFromSupabase,
  isSupabaseConfigured,
  syncDocumentToSupabase,
} from '../lib/supabase';

export interface SyncDrainResult {
  synced: number;
  failed: number;
}

let isDraining = false;

/**
 * Queues a document operation for background cloud sync when offline.
 * Primary-keyed by docId in Dexie so repeated offline edits coalesce into one entry.
 */
export async function enqueueSyncOperation(docId: string, op: 'upsert' | 'delete'): Promise<void> {
  try {
    await db.sync_queue.put({
      docId,
      op,
      updatedAt: Date.now(),
      attempts: 0,
    });
  } catch (err) {
    console.warn('[OfflineSync] Failed to enqueue sync operation:', err);
  }
}

/**
 * Returns the number of pending offline sync operations waiting to be pushed.
 */
export async function getPendingSyncCount(): Promise<number> {
  try {
    return await db.sync_queue.count();
  } catch {
    return 0;
  }
}

/**
 * Drains queued offline mutations to Supabase once online.
 * Deduplicates concurrent runs.
 */
export async function drainSyncQueue(): Promise<SyncDrainResult> {
  if (
    isDraining ||
    typeof navigator === 'undefined' ||
    !navigator.onLine ||
    !isSupabaseConfigured()
  ) {
    return { synced: 0, failed: 0 };
  }

  isDraining = true;
  let synced = 0;
  let failed = 0;

  try {
    const pending = await db.sync_queue.orderBy('updatedAt').toArray();
    for (const entry of pending) {
      if (!navigator.onLine) break;

      try {
        if (entry.op === 'delete') {
          const ok = await deleteDocumentFromSupabase(entry.docId);
          if (ok) {
            await db.sync_queue.delete(entry.docId);
            synced += 1;
          } else {
            await db.sync_queue.update(entry.docId, { attempts: entry.attempts + 1 });
            failed += 1;
          }
        } else {
          const doc = await db.documents.get(entry.docId);
          if (!doc || doc.isLocalOnly || doc.isDeleted) {
            await db.sync_queue.delete(entry.docId);
            continue;
          }
          const cached = await db.document_cache.get(entry.docId);
          const ok = await syncDocumentToSupabase(doc, cached?.content ?? '');
          if (ok) {
            await db.documents.update(entry.docId, { cloudSynced: true });
            await db.sync_queue.delete(entry.docId);
            synced += 1;
          } else {
            await db.sync_queue.update(entry.docId, { attempts: entry.attempts + 1 });
            failed += 1;
          }
        }
      } catch {
        await db.sync_queue.update(entry.docId, { attempts: entry.attempts + 1 }).catch(() => {});
        failed += 1;
      }
    }
  } finally {
    isDraining = false;
  }

  return { synced, failed };
}
