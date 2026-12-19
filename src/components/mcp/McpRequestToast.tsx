import React, { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useMcpStore } from '../../stores/useMcpStore';
import { startLiveBridge, stopLiveBridge } from '../../services/mcpBridgeService';

const REQUEST_LABEL: Record<string, string> = {
  search: 'search your documents',
  read: 'read a document',
  create: 'create a new document',
  prepend: 'add content to the beginning',
  append: 'add content to the end',
  edit: 'edit document sections',
  trash: 'move a document to Trash',
};

/**
 * Keeps the WriterMD Live Bridge active across all routes (e.g. /editor, /documents)
 * and surfaces a subtle floating toast whenever an MCP approval request arrives.
 */
export const McpRequestToast: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const settings = useMcpStore((s) => s.settings);
  const pendingRequests = useMcpStore((s) => s.pendingRequests);
  const connections = useMcpStore((s) => s.connections);
  const activeModalRequestId = useMcpStore((s) => s.activeModalRequestId);
  const loadAll = useMcpStore((s) => s.loadAll);
  const setActiveModalRequestId = useMcpStore((s) => s.setActiveModalRequestId);
  const denyRequest = useMcpStore((s) => s.denyRequest);

  useEffect(() => {
    if (!user) {
      stopLiveBridge();
      return;
    }
    void loadAll(user.id);
  }, [user, loadAll]);

  useEffect(() => {
    if (!user || !settings?.enabled) {
      stopLiveBridge();
      return;
    }
    startLiveBridge(user.id);
  }, [user, settings?.enabled]);

  if (!user || !settings?.enabled || pendingRequests.length === 0) return null;

  // Hide toast while the approval modal is already open for the user
  if (activeModalRequestId && pendingRequests.some((r) => r.id === activeModalRequestId)) {
    return null;
  }

  const req = pendingRequests[0];
  const conn = connections.find((c) => c.id === req.connection_id);
  const clientLabel = req.request_meta?.client_label || conn?.client_label || 'Connected AI Client';
  const subAction = req.request_meta?.sub_action;
  const actionText =
    subAction === 'list'
      ? 'list your documents'
      : subAction === 'related'
        ? 'find related documents'
        : subAction === 'outline'
          ? 'read a document outline'
          : subAction === 'search_in_doc'
            ? 'search inside a document'
            : subAction === 'batch_read'
              ? `batch read ${req.request_meta?.batch_docs?.length ?? 'multiple'} documents`
              : subAction === 'edit_live_block'
                ? `update live block ${req.request_meta?.block_id || ''}`.trim()
                : subAction === 'live_block' && req.request_meta?.block_type
                  ? `insert a ${req.request_meta.block_type} block`
                  : REQUEST_LABEL[req.action] || req.action;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[115] w-[320px] max-w-[calc(100vw-2rem)] rounded-md border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl p-3.5 space-y-2.5 text-[var(--text)] font-sans animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <img src="/logo.png" alt="WriterMD" className="w-5 h-5 rounded-sm object-contain shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold truncate">
              MCP Approval ({pendingRequests.length})
            </p>
            <p className="text-[11px] text-[var(--muted)] leading-snug">
              <strong className="text-[var(--text)]">{clientLabel}</strong> wants to {actionText}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void denyRequest(user.id, req.id)}
          className="p-1 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer shrink-0"
          aria-label="Deny request"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => void denyRequest(user.id, req.id)}
          className="px-2.5 py-1 rounded-sm border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer"
        >
          Deny
        </button>
        <button
          type="button"
          onClick={() => setActiveModalRequestId(req.id)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold cursor-pointer"
        >
          <Check className="w-3 h-3" />
          Review
        </button>
      </div>
    </div>
  );
};
