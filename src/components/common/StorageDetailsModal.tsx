import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Database, 
  FileText, 
  History, 
  Image as ImageIcon, 
  Trash2, 
  Download, 
  CheckCircle2, 
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { db, emptyTrash, deleteDocumentRevisions, deleteAllRevisions } from '../../db';
import { SOFT_LIMIT_MB, SOFT_LIMIT_BYTES } from './StorageLimitRing';
import { APP_VERSION } from '../../config/version';
import { isSupabaseConfigured, deleteDocumentFromSupabase } from '../../lib/supabase';
import { markTombstoneResolved } from '../../stores/useCrossDeviceConflictStore';
import { getStoragePersistenceStatus, type StoragePersistenceStatus } from '../../services/vaultProtectionService';

interface StorageDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStorageChanged?: () => void;
}

interface StorageBreakdown {
  activeCount: number;
  activeBytes: number;
  trashedCount: number;
  trashedBytes: number;
  revisionCount: number;
  revisionBytes: number;
  imageCount: number;
  imageBytes: number;
  totalBytes: number;
  browserEstimateBytes?: number;
}

export interface DocRevisionSummary {
  docId: string;
  title: string;
  count: number;
  lastDate: number;
  totalBytes: number;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(ts: number): string {
  if (!ts) return 'Never';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const StorageDetailsModal: React.FC<StorageDetailsModalProps> = ({
  isOpen,
  onClose,
  onStorageChanged
}) => {
  const [breakdown, setBreakdown] = useState<StorageBreakdown>({
    activeCount: 0,
    activeBytes: 0,
    trashedCount: 0,
    trashedBytes: 0,
    revisionCount: 0,
    revisionBytes: 0,
    imageCount: 0,
    imageBytes: 0,
    totalBytes: 0,
  });
  const [docRevisions, setDocRevisions] = useState<DocRevisionSummary[]>([]);
  const [isRevisionsExpanded, setIsRevisionsExpanded] = useState(false);
  const [isPurgingAllRevs, setIsPurgingAllRevs] = useState(false);
  const [purgingDocId, setPurgingDocId] = useState<string | null>(null);
  const [revsPurgedSuccess, setRevsPurgedSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isPurgingTrash, setIsPurgingTrash] = useState(false);
  const [trashPurgedSuccess, setTrashPurgedSuccess] = useState(false);
  const [persistence, setPersistence] = useState<StoragePersistenceStatus>({ supported: false, persisted: false });

  useEffect(() => {
    if (!isOpen) return;
    getStoragePersistenceStatus().then(setPersistence);
  }, [isOpen]);

  const fetchBreakdown = async () => {
    try {
      const allDocs = await db.documents.toArray();
      const activeDocs = allDocs.filter(d => !d.isDeleted);
      const trashedDocs = allDocs.filter(d => Boolean(d.isDeleted));
      const existingDocIdSet = new Set(allDocs.map(d => d.id));
      const activeDocIdSet = new Set(activeDocs.map(d => d.id));

      let activeBytes = 0;
      for (const doc of activeDocs) {
        let size = doc.sizeBytes;
        if (size === undefined || size === null || size <= 0) {
          try {
            const cached = await db.document_cache.get(doc.id);
            if (cached?.content) {
              size = new Blob([cached.content]).size;
              db.documents.update(doc.id, { sizeBytes: size }).catch(() => {});
            } else if (doc.snippet) {
              size = new Blob([doc.snippet]).size;
            } else {
              size = 0;
            }
          } catch {
            size = 0;
          }
        }
        activeBytes += size;
      }

      let trashedBytes = 0;
      for (const doc of trashedDocs) {
        let size = doc.sizeBytes;
        if (size === undefined || size === null || size <= 0) {
          try {
            const cached = await db.document_cache.get(doc.id);
            if (cached?.content) {
              size = new Blob([cached.content]).size;
              db.documents.update(doc.id, { sizeBytes: size }).catch(() => {});
            } else if (doc.snippet) {
              size = new Blob([doc.snippet]).size;
            } else {
              size = 0;
            }
          } catch {
            size = 0;
          }
        }
        trashedBytes += size;
      }

      const allRevisions = await db.revisions.toArray();
      const orphanedRevIds: number[] = [];
      let revisionBytes = 0;
      let activeRevisionCount = 0;
      const docMap = new Map(allDocs.map(d => [d.id, d.title]));
      const revGroupMap = new Map<string, DocRevisionSummary>();

      for (const rev of allRevisions) {
        if (!existingDocIdSet.has(rev.documentId)) {
          if (typeof rev.id === 'number') {
            orphanedRevIds.push(rev.id);
          }
          continue;
        }

        const size = (rev.storedSizeBytes && rev.storedSizeBytes > 0)
          ? rev.storedSizeBytes
          : rev.deltaData
          ? new Blob([rev.deltaData]).size
          : new Blob([rev.content || '']).size;

        if (activeDocIdSet.has(rev.documentId)) {
          revisionBytes += size;
          activeRevisionCount++;
        } else {
          trashedBytes += size;
        }

        const docId = rev.documentId;
        const existing = revGroupMap.get(docId);
        if (existing) {
          existing.count++;
          existing.totalBytes += size;
          if (rev.timestamp > existing.lastDate) {
            existing.lastDate = rev.timestamp;
          }
        } else {
          revGroupMap.set(docId, {
            docId,
            title: docMap.get(docId) || rev.title || 'Untitled Document',
            count: 1,
            lastDate: rev.timestamp,
            totalBytes: size,
          });
        }
      }

      if (orphanedRevIds.length > 0) {
        db.revisions.bulkDelete(orphanedRevIds).catch(() => {});
      }

      setDocRevisions(Array.from(revGroupMap.values()).sort((a, b) => b.totalBytes - a.totalBytes));

      const allImages = await db.images.toArray();
      let imageBytes = 0;
      let activeImageCount = 0;
      if (allImages.length > 0) {
        const allCached = await db.document_cache.toArray();
        const activeCachedContent = allCached.filter((c) => activeDocIdSet.has(c.id)).map((c) => c.content).join(' ');
        const trashedCachedContent = allCached.filter((c) => !activeDocIdSet.has(c.id)).map((c) => c.content).join(' ');

        const orphanedImageIds: string[] = [];
        for (const img of allImages) {
          const isReferencedInActive = activeCachedContent.includes(img.id);
          const isReferencedInTrash = trashedCachedContent.includes(img.id);

          if (!isReferencedInActive && !isReferencedInTrash) {
            orphanedImageIds.push(img.id);
          } else if (isReferencedInActive) {
            imageBytes += img.sizeBytes || 0;
            activeImageCount++;
          } else {
            trashedBytes += img.sizeBytes || 0;
          }
        }

        if (orphanedImageIds.length > 0) {
          db.images.bulkDelete(orphanedImageIds).catch(() => {});
        }
      }

      // Vault total usage strictly represents active notes, revisions, and images.
      // Trashed notes are partitioned into trashedBytes so deletions immediately reduce consumption.
      const vaultTotalBytes = activeBytes + revisionBytes + imageBytes;
      let browserEstimateBytes = 0;
      if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
        try {
          const est = await navigator.storage.estimate();
          browserEstimateBytes = est.usage || 0;
        } catch {}
      }

      setBreakdown({
        activeCount: activeDocs.length,
        activeBytes,
        trashedCount: trashedDocs.length,
        trashedBytes,
        revisionCount: activeRevisionCount,
        revisionBytes,
        imageCount: activeImageCount,
        imageBytes,
        totalBytes: vaultTotalBytes,
        browserEstimateBytes,
      });
    } catch (err) {
      console.error('Failed to load storage breakdown:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchBreakdown();
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const usedMb = Number((breakdown.totalBytes / (1024 * 1024)).toFixed(1));
  const percent = Math.min(100, Math.max(0.4, Number(((breakdown.totalBytes / SOFT_LIMIT_BYTES) * 100).toFixed(1))));

  // Circumference calculation for SVG ring gauge
  const radius = 34;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  const isCriticalUsage = percent > 90;

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const allDocs = await db.documents.toArray();
      const allRevisions = await db.revisions.toArray();
      const exportData = {
        app: 'WriterMD',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        documentsCount: allDocs.length,
        revisionsCount: allRevisions.length,
        documents: allDocs,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `md_writer_vault_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export vault backup:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleEmptyTrash = async () => {
    if (breakdown.trashedCount === 0) return;
    setIsPurgingTrash(true);
    try {
      const trashedDocs = await db.documents.filter(d => Boolean(d.isDeleted)).toArray();
      const ids = trashedDocs.map(d => d.id);
      await emptyTrash();
      const now = Date.now();
      for (const id of ids) {
        markTombstoneResolved(id, now);
        if (isSupabaseConfigured()) {
          deleteDocumentFromSupabase(id).catch(console.warn);
        }
      }
      setTrashPurgedSuccess(true);
      await fetchBreakdown();
      if (onStorageChanged) onStorageChanged();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('md-writer-storage-changed'));
      }
      setTimeout(() => setTrashPurgedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to purge trash:', err);
    } finally {
      setIsPurgingTrash(false);
    }
  };

  const handlePurgeDocRevisions = async (docId: string) => {
    setPurgingDocId(docId);
    try {
      await deleteDocumentRevisions(docId);
      await fetchBreakdown();
      if (onStorageChanged) onStorageChanged();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('md-writer-storage-changed'));
      }
    } catch (err) {
      console.error('Failed to purge doc revisions:', err);
    } finally {
      setPurgingDocId(null);
    }
  };

  const handlePurgeAllRevisions = async () => {
    if (breakdown.revisionCount === 0) return;
    setIsPurgingAllRevs(true);
    try {
      await deleteAllRevisions();
      setRevsPurgedSuccess(true);
      await fetchBreakdown();
      if (onStorageChanged) onStorageChanged();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('md-writer-storage-changed'));
      }
      setTimeout(() => setRevsPurgedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to purge all revisions:', err);
    } finally {
      setIsPurgingAllRevs(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs font-sans animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200/90 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="storage-modal-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center border border-neutral-200 dark:border-neutral-700 shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 id="storage-modal-title" className="text-base font-bold text-neutral-900 dark:text-white leading-tight">
                Local Storage
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Browser IndexedDB usage and document breakdown
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          
          {/* Main Ring Gauge Banner */}
          <div className="p-4 rounded-xl border border-neutral-200/90 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/40 flex items-center gap-5">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  className="text-neutral-200 dark:text-neutral-800"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className={`transition-[stroke-dashoffset] duration-700 ease-out ${
                    isCriticalUsage
                      ? 'text-rose-500'
                      : 'text-neutral-900 dark:text-neutral-100'
                  }`}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-sm font-bold text-neutral-900 dark:text-white leading-none">
                  {percent < 1 ? '<1' : Math.round(percent)}%
                </span>
                <span className="text-[9px] text-neutral-400 font-medium mt-0.5">USED</span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                  Storage Used
                </span>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                  {usedMb} MB / {SOFT_LIMIT_MB} MB
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-md h-2 overflow-hidden">
                <div
                  className={`h-full rounded-sm transition-[width] duration-500 ease-out ${
                    isCriticalUsage
                      ? 'bg-rose-500'
                      : 'bg-neutral-900 dark:bg-neutral-100'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                <span>Capacity: {SOFT_LIMIT_MB} MB</span>
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  {Math.max(0, SOFT_LIMIT_MB - Number(usedMb)).toFixed(1)} MB available
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown Items Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Active Documents */}
            <div className="p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-1">
              <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <FileText className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Active Docs</span>
                </div>
                <span className="text-[11px] font-semibold text-neutral-900 dark:text-white">
                  {breakdown.activeCount}
                </span>
              </div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white">
                {formatBytes(breakdown.activeBytes)}
              </div>
            </div>

            {/* Revisions Snapshots */}
            <div className="p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-1">
              <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <History className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Revisions</span>
                </div>
                <span className="text-[11px] font-semibold text-neutral-900 dark:text-white">
                  {breakdown.revisionCount}
                </span>
              </div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white">
                {formatBytes(breakdown.revisionBytes)}
              </div>
            </div>

            {/* Embedded Images */}
            <div className="p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-1">
              <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <ImageIcon className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Images &amp; Media</span>
                </div>
                <span className="text-[11px] font-semibold text-neutral-900 dark:text-white">
                  {breakdown.imageCount}
                </span>
              </div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white">
                {formatBytes(breakdown.imageBytes)}
              </div>
            </div>

            {/* Recycle Bin / Trash */}
            <div className="p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-1">
              <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <Trash2 className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                  <span>Trash</span>
                </div>
                <span className="text-[11px] font-semibold text-neutral-900 dark:text-white">
                  {breakdown.trashedCount}
                </span>
              </div>
              <div className="text-sm font-bold text-neutral-900 dark:text-white">
                {formatBytes(breakdown.trashedBytes)}
              </div>
            </div>
          </div>

          {/* Document Revisions Breakdown Section */}
          <div className="rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setIsRevisionsExpanded(!isRevisionsExpanded)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-100/60 dark:hover:bg-neutral-800/40 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <History className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                  Document Revisions Breakdown
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300/60 dark:border-neutral-700 shrink-0">
                  {docRevisions.length} notes
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-neutral-500 font-medium">
                  {formatBytes(breakdown.revisionBytes)}
                </span>
                {isRevisionsExpanded ? (
                  <ChevronDown className="w-4 h-4 text-neutral-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                )}
              </div>
            </button>

            {isRevisionsExpanded && (
              <div className="border-t border-neutral-200/70 dark:border-neutral-800 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-neutral-500">
                  <span>Delta history snapshots stored per note</span>
                  {breakdown.revisionCount > 0 && (
                    <button
                      type="button"
                      onClick={handlePurgeAllRevisions}
                      disabled={isPurgingAllRevs}
                      className="text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {isPurgingAllRevs ? 'Purging...' : 'Purge All Revisions'}
                    </button>
                  )}
                </div>

                {docRevisions.length === 0 ? (
                  <div className="py-4 text-center text-xs text-neutral-400">
                    No revision history snapshots found in this vault.
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {docRevisions.map((item) => (
                      <div
                        key={item.docId}
                        className="px-2.5 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-neutral-900 dark:text-white truncate">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-neutral-400 mt-0.5">
                            <span>{item.count} snapshots</span>
                            <span>•</span>
                            <span>Last: {formatDate(item.lastDate)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                            {formatBytes(item.totalBytes)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePurgeDocRevisions(item.docId)}
                            disabled={purgingDocId === item.docId}
                            title="Delete revisions for this note"
                            className="p-1 rounded text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {Boolean(breakdown.browserEstimateBytes && breakdown.browserEstimateBytes > breakdown.totalBytes) && (
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
              Total browser origin footprint: {formatBytes(breakdown.browserEstimateBytes!)}
            </div>
          )}

          {persistence.supported && (
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
              Browser persistence shield: {persistence.persisted ? 'Active (exempt from auto-eviction)' : 'Best-effort'}
            </div>
          )}

          {/* Action Row */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 font-semibold text-xs transition-colors duration-150 shadow-xs cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExporting ? 'Exporting...' : 'Export Backup (.json)'}</span>
              </button>

              {breakdown.trashedCount > 0 && (
                <button
                  type="button"
                  onClick={handleEmptyTrash}
                  disabled={isPurgingTrash}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 font-semibold text-xs transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isPurgingTrash ? 'Purging...' : `Empty Trash (${breakdown.trashedCount})`}</span>
                </button>
              )}
            </div>

            {exportSuccess && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Backup downloaded!</span>
              </span>
            )}

            {trashPurgedSuccess && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Trash emptied!</span>
              </span>
            )}

            {revsPurgedSuccess && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>All revisions purged!</span>
              </span>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-950/20 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold transition-colors cursor-pointer shadow-2xs inline-flex items-center"
          >
            Close
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};
