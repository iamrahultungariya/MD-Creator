import React, { useEffect, useRef, useState } from 'react';
import { Database, Download, CheckCircle2, WifiOff, RefreshCw, ShieldCheck, FolderSync, Upload } from 'lucide-react';
import { usePreferencesStore } from '../../../stores/usePreferencesStore';
import { StorageLimitRing } from '../StorageLimitRing';
import { isOfflinePackReady, warmOfflinePack } from '../../../services/offlineWarmupService';
import {
  isFileSystemAccessSupported,
  getStoredDirectoryHandle,
  clearStoredDirectoryHandle,
} from '../../../services/localFolderService';
import {
  buildFullVaultBackup,
  getStoragePersistenceStatus,
  isAutoMirrorEnabled,
  linkMirrorFolder,
  mirrorAllDocumentsToVault,
  requestPersistentStorage,
  restoreFullVaultFromJson,
  setAutoMirrorEnabled,
  type StoragePersistenceStatus,
} from '../../../services/vaultProtectionService';

interface PreferencesStorageTabProps {
  docCount: number;
}

export const PreferencesStorageTab: React.FC<PreferencesStorageTabProps> = ({ docCount }) => {
  const { resetPreferences } = usePreferencesStore();
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccess, setExportSuccess] = useState<boolean>(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [offlinePackReady, setOfflinePackReady] = useState<boolean>(false);
  const [isWarmingPack, setIsWarmingPack] = useState<boolean>(false);
  const [warmupProgress, setWarmupProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [warmupError, setWarmupError] = useState<string | null>(null);
  const [persistence, setPersistence] = useState<StoragePersistenceStatus>({ supported: false, persisted: false });
  const [mirrorFolderName, setMirrorFolderName] = useState<string | null>(null);
  const [autoMirror, setAutoMirror] = useState<boolean>(() => isAutoMirrorEnabled());
  const [isSyncingMirror, setIsSyncingMirror] = useState<boolean>(false);
  const [mirrorStatusMsg, setMirrorStatusMsg] = useState<string | null>(null);
  const [restoreStatusMsg, setRestoreStatusMsg] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    isOfflinePackReady().then((ready) => {
      if (mounted) setOfflinePackReady(ready);
    });
    getStoragePersistenceStatus().then((status) => {
      if (mounted) setPersistence(status);
    });
    if (isFileSystemAccessSupported()) {
      getStoredDirectoryHandle().then((handle) => {
        if (mounted && handle) setMirrorFolderName(handle.name);
      });
    }
    return () => {
      mounted = false;
    };
  }, []);

  const handleRequestPersistence = async () => {
    const status = await requestPersistentStorage();
    setPersistence(status);
  };

  const handleLinkMirrorFolder = async () => {
    setMirrorStatusMsg(null);
    try {
      const handle = await linkMirrorFolder();
      if (!handle) return;
      setMirrorFolderName(handle.name);
      setAutoMirror(true);
      setIsSyncingMirror(true);
      const summary = await mirrorAllDocumentsToVault(handle);
      setMirrorStatusMsg(`Synced ${summary.synced} note${summary.synced !== 1 ? 's' : ''} to "${handle.name}"`);
    } catch (err) {
      setMirrorStatusMsg(err instanceof Error ? err.message : 'Failed to link folder');
    } finally {
      setIsSyncingMirror(false);
    }
  };

  const handleSyncMirrorNow = async () => {
    setIsSyncingMirror(true);
    setMirrorStatusMsg(null);
    try {
      const summary = await mirrorAllDocumentsToVault();
      setMirrorStatusMsg(`Synced ${summary.synced} note${summary.synced !== 1 ? 's' : ''}`);
    } catch {
      setMirrorStatusMsg('Sync failed — re-link folder');
    } finally {
      setIsSyncingMirror(false);
    }
  };

  const handleUnlinkMirror = async () => {
    await clearStoredDirectoryHandle();
    setAutoMirrorEnabled(false);
    setAutoMirror(false);
    setMirrorFolderName(null);
    setMirrorStatusMsg(null);
  };

  const handleToggleAutoMirror = () => {
    const next = !autoMirror;
    setAutoMirrorEnabled(next);
    setAutoMirror(next);
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreStatusMsg(null);
    try {
      const text = await file.text();
      const result = await restoreFullVaultFromJson(text);
      setRestoreStatusMsg(`Restored ${result.restoredDocs} doc${result.restoredDocs !== 1 ? 's' : ''}`);
    } catch (err) {
      setRestoreStatusMsg(err instanceof Error ? err.message : 'Invalid backup file');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadOfflinePack = async (force = false) => {
    setIsWarmingPack(true);
    setWarmupError(null);
    setWarmupProgress({ loaded: 0, total: 4 });
    const result = await warmOfflinePack({
      force,
      onProgress: (loaded, total) => setWarmupProgress({ loaded, total }),
    });
    setIsWarmingPack(false);
    if (result.status === 'ready') {
      setOfflinePackReady(true);
    } else if (result.error) {
      setWarmupError(result.error);
    }
  };

  // Handle Export Complete Vault Backup (metadata + full markdown content + images)
  const handleExportAll = async () => {
    setIsExporting(true);
    try {
      const exportData = await buildFullVaultBackup();

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `md_writer_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export backup:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* 300 MB Workspace Storage Limit Ring Card */}
      <StorageLimitRing variant="card" />

      {/* Local Storage Card */}
      <div className="p-4 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span className="font-semibold text-neutral-900 dark:text-white">
              Offline Local Storage
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
            {docCount} Document{docCount !== 1 ? 's' : ''}
          </span>
        </div>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
          Your writing is stored 100% locally and privately on this device. No tracking, no external storage leaks.
        </p>

        <div className="pt-1.5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportAll}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 font-semibold text-xs transition-colors duration-150 shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Exporting...' : 'Export Full Vault (JSON)'}</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium text-xs transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore Vault</span>
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFileChange}
            className="hidden"
          />

          {exportSuccess && (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Downloaded!</span>
            </span>
          )}

          {restoreStatusMsg && (
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              {restoreStatusMsg}
            </span>
          )}
        </div>

        {persistence.supported && (
          <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
              <ShieldCheck className={`w-3.5 h-3.5 ${persistence.persisted ? 'text-emerald-500' : 'text-amber-500'}`} />
              <span>
                Browser Persistence:{' '}
                <strong className="text-neutral-800 dark:text-neutral-200">
                  {persistence.persisted ? 'Protected (No Auto-Eviction)' : 'Best-Effort'}
                </strong>
              </span>
            </div>
            {!persistence.persisted && (
              <button
                type="button"
                onClick={handleRequestPersistence}
                className="px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer"
              >
                Enable Shield
              </button>
            )}
          </div>
        )}
      </div>

      {/* Local Disk Auto-Mirror Vault Card (Chromium File System Access API) */}
      {isFileSystemAccessSupported() && (
        <div className="p-4 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderSync className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span className="font-semibold text-neutral-900 dark:text-white">
                Local Disk Mirror Vault
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md font-mono text-[11px] ${
                mirrorFolderName
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {mirrorFolderName ? mirrorFolderName : 'Not Linked'}
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Auto-mirrors notes as real <code className="font-mono">.md</code> files to a folder on your drive so your writing survives even if browser cookies or site data are wiped.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLinkMirrorFolder}
              disabled={isSyncingMirror}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <FolderSync className={`w-3.5 h-3.5 ${isSyncingMirror ? 'animate-spin' : ''}`} />
              <span>{mirrorFolderName ? 'Change Folder' : 'Link Backup Folder'}</span>
            </button>

            {mirrorFolderName && (
              <>
                <button
                  type="button"
                  onClick={handleSyncMirrorNow}
                  disabled={isSyncingMirror}
                  className="px-2.5 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {isSyncingMirror ? 'Syncing...' : 'Sync All Now'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleAutoMirror}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                    autoMirror
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-neutral-200/80 dark:border-neutral-700 text-neutral-500'
                  }`}
                >
                  Auto-Mirror: {autoMirror ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={handleUnlinkMirror}
                  className="px-2 py-1.5 text-[11px] text-neutral-500 hover:text-rose-600 cursor-pointer"
                >
                  Unlink
                </button>
              </>
            )}

            {mirrorStatusMsg && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                {mirrorStatusMsg}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Offline Export & Diagram Pack Card */}
      <div className="p-4 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span className="font-semibold text-neutral-900 dark:text-white">
              Offline Export & Diagram Pack
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md font-mono text-[11px] ${
              offlinePackReady
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            {isWarmingPack && warmupProgress
              ? `Caching ${warmupProgress.loaded}/${warmupProgress.total}`
              : offlinePackReady
                ? 'Ready'
                : 'Not Cached'}
          </span>
        </div>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
          Caches KaTeX math, Mermaid diagrams, and PDF/DOCX exporters (~4.5 MB) locally so every feature works without internet.
        </p>

        <div className="pt-1 flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleDownloadOfflinePack(offlinePackReady)}
            disabled={isWarmingPack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isWarmingPack ? 'animate-spin' : ''}`} />
            <span>
              {isWarmingPack
                ? 'Downloading...'
                : offlinePackReady
                  ? 'Refresh Offline Pack'
                  : 'Download Offline Pack'}
            </span>
          </button>

          {warmupError && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">{warmupError}</span>
          )}
        </div>
      </div>

      {/* Reset Defaults Card */}
      <div className="p-4 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30 flex items-center justify-between text-xs">
        <div>
          <span className="font-semibold text-neutral-900 dark:text-white">Reset Editor Preferences</span>
          <p className="text-[10px] text-neutral-500">Restore typography, size, and line height to default settings</p>
        </div>
        {resetConfirm ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                resetPreferences();
                setResetConfirm(false);
              }}
              className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setResetConfirm(false)}
              className="px-2 py-1 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-white text-[11px] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="px-3 py-1.5 rounded-md border border-neutral-200/80 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-colors cursor-pointer"
          >
            Reset Defaults
          </button>
        )}
      </div>
    </div>
  );
};
