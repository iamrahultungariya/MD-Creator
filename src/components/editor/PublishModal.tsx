import React, { useState, useEffect } from 'react';
import { 
  Eye, 
  Edit3, 
  Copy, 
  Check, 
  ExternalLink, 
  Lock, 
  X, 
  ShieldAlert, 
  CloudOff, 
  Trash2,
  Loader2
} from 'lucide-react';
import { 
  publishDocument, 
  unpublishDocument, 
  getDocumentPublishStatus, 
  generateSlug, 
  PublishedRecord 
} from '../../services/publishService';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useAuthStore } from '../../stores/useAuthStore';
import { QuickAuthModal } from '../auth/QuickAuthModal';
import { ModalPortal } from '../common/ModalPortal';
import { telemetryService } from '../../services/telemetryService';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  docId: string;
  title: string;
  content: string;
}

export const PublishModal: React.FC<PublishModalProps> = ({
  isOpen,
  onClose,
  docId,
  title,
  content,
}) => {
  const [publishedRecord, setPublishedRecord] = useState<PublishedRecord | null>(null);
  const [customSlug, setCustomSlug] = useState('');
  const [enablePassword, setEnablePassword] = useState(false);
  const [permissionMode, setPermissionMode] = useState<'view' | 'edit'>('view');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const { user } = useAuthStore();
  const hasCloud = isSupabaseConfigured();

  // Load publication status on mount/open
  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    setErrorMsg(null);

    getDocumentPublishStatus(docId)
      .then((record) => {
        if (record && record.is_public) {
          setPublishedRecord(record);
          setCustomSlug(record.slug);
          setEnablePassword(Boolean(record.is_password_protected));
          setPermissionMode((record.permission_mode as 'view' | 'edit') || 'view');
        } else {
          setPublishedRecord(null);
          setCustomSlug('');
        }
      })
      .catch((err) => {
        console.warn('Failed to load publish status:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isOpen, docId, title]);

  if (!isOpen) return null;

  const publicUrl = customSlug
    ? `${window.location.origin}/p/${customSlug}`
    : `${window.location.origin}/p/...`;

  const handleCopyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handlePublish = async () => {
    if (!user?.id) {
      setIsAuthOpen(true);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const targetSlug = customSlug.trim() || generateSlug(title);
    if (!customSlug.trim()) {
      setCustomSlug(targetSlug);
    }

    const res = await publishDocument(docId, title, content, {
      slug: targetSlug,
      password: enablePassword ? password : '',
      permissionMode,
    });

    setIsSubmitting(false);

    if (res.success) {
      telemetryService.trackFeatureUsed('web_publish');
      setPublishedRecord({
        id: '',
        document_id: docId,
        user_id: '',
        slug: res.slug,
        is_public: true,
        permission_mode: permissionMode,
        is_password_protected: enablePassword,
        view_count: publishedRecord?.view_count || 0,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } else {
      setErrorMsg(res.error || 'Failed to publish document');
    }
  };

  const handleUnpublish = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);

    const success = await unpublishDocument(docId);
    setIsSubmitting(false);

    if (success) {
      setPublishedRecord(null);
    } else {
      setErrorMsg('Failed to unpublish document.');
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs select-none font-sans">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 text-neutral-800 dark:text-neutral-200 font-sans">
          {/* Minimal Header */}
          <div className="px-6 py-4.5 border-b border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white">
                Publish to Web
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Share a clean, fast read-only page with anyone
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6 space-y-4 text-xs font-sans">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-neutral-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
                <span>Checking publication status...</span>
              </div>
            ) : !hasCloud ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 flex items-start gap-3">
                <CloudOff className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-xs">Cloud Sync Required</div>
                  <p className="text-[11px] leading-relaxed opacity-90">
                    Publishing documents to a web link requires cloud connectivity.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Live Status Pill */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-700/60">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        publishedRecord?.is_public ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'
                      }`}
                    />
                    <span className="font-semibold text-neutral-900 dark:text-white">
                      {publishedRecord?.is_public ? 'Live on the Web' : 'Draft (Private)'}
                    </span>
                  </div>
                  {publishedRecord?.is_public && (
                    <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                      {publishedRecord.view_count || 0} views
                    </span>
                  )}
                </div>

                {/* Public Link Copy Bar */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-mono">
                    Shareable Link
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700/80 text-neutral-700 dark:text-neutral-300 font-mono text-xs truncate select-all">
                      {publicUrl}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3.5 py-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs hover:opacity-90 active:scale-95 transition-all shrink-0 text-xs"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Custom URL Slug Input */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-mono">
                    Custom URL Slug
                  </label>
                  <div className="flex items-center rounded-xl border border-neutral-200/90 dark:border-neutral-700/90 bg-white dark:bg-neutral-900 px-3 py-2 focus-within:ring-1 focus-within:ring-brand-500/50">
                    <span className="font-mono text-xs text-neutral-400 select-none mr-1">/p/</span>
                    <input
                      type="text"
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                      placeholder="my-article-slug"
                      className="flex-1 bg-transparent text-neutral-900 dark:text-white font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Permissions Segmented Control */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block font-mono">
                    Permissions
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPermissionMode('view')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-0.5 ${
                        permissionMode === 'view'
                          ? 'border-brand-500/70 bg-brand-50/50 dark:bg-brand-950/40 text-neutral-950 dark:text-white font-semibold'
                          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Eye className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>View Only</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Clean read-only page</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPermissionMode('edit')}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-0.5 ${
                        permissionMode === 'edit'
                          ? 'border-brand-500/70 bg-brand-50/50 dark:bg-brand-950/40 text-neutral-950 dark:text-white font-semibold'
                          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Edit3 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>View &amp; Edit</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Collaborators can suggest diffs</span>
                    </button>
                  </div>
                </div>

                {/* Password Protection */}
                <div className="p-3.5 rounded-xl border border-neutral-200/80 dark:border-neutral-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-neutral-400" />
                      <span className="font-medium text-xs text-neutral-800 dark:text-neutral-200">
                        Password Protection
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enablePassword}
                      onClick={() => setEnablePassword(!enablePassword)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                        enablePassword ? 'bg-brand-600' : 'bg-neutral-300 dark:bg-neutral-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                          enablePassword ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {enablePassword && (
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Passphrase for readers..."
                      className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-white text-xs focus:outline-none focus:border-brand-500 font-sans"
                    />
                  )}
                </div>

                {/* Error Banner */}
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-300 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Actions */}
          {hasCloud && (
            <div className="px-6 py-4 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/40 flex items-center justify-between">
              {publishedRecord?.is_public ? (
                <>
                  <button
                    type="button"
                    onClick={handleUnpublish}
                    disabled={isSubmitting}
                    className="text-rose-600 hover:text-rose-700 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Unpublish</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <a
                      href={publicUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View</span>
                    </a>

                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isSubmitting}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors active:scale-95"
                    >
                      {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Changes</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-end gap-2 w-full">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-medium cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors active:scale-95"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Publish to Web</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Floating Quick Auth Modal */}
        <QuickAuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onSuccess={() => handlePublish()}
        />
      </div>
    </ModalPortal>
  );
};
