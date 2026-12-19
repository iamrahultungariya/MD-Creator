import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  FilePlus2,
  FileText,
  GitCompare,
  ListPlus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../db';
import { useAuthStore } from '../../stores/useAuthStore';
import { useMcpStore } from '../../stores/useMcpStore';
import {
  executeApprovedLocalAdd,
  executeApprovedLocalCreate,
  executeApprovedLocalEdit,
  executeApprovedLocalEditLiveBlock,
  executeApprovedLocalTrash,
  hasYamlFrontmatter,
} from '../../services/mcpBridgeService';
import { ModalPortal } from '../common/ModalPortal';

function formatCountdown(expiresAt: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.parse(expiresAt) - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const McpApprovalModal: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const pendingRequests = useMcpStore((s) => s.pendingRequests);
  const connections = useMcpStore((s) => s.connections);
  const ephemeralProposals = useMcpStore((s) => s.ephemeralProposals);
  const activeModalRequestId = useMcpStore((s) => s.activeModalRequestId);
  const setActiveModalRequestId = useMcpStore((s) => s.setActiveModalRequestId);
  const approveRequest = useMcpStore((s) => s.approveRequest);
  const completeLocalWriteRequest = useMcpStore((s) => s.completeLocalWriteRequest);
  const denyRequest = useMcpStore((s) => s.denyRequest);

  const [docTitle, setDocTitle] = useState<string | null>(null);
  const [docHasFrontmatter, setDocHasFrontmatter] = useState(false);
  const [selectedEditIds, setSelectedEditIds] = useState<Set<string>>(new Set());
  const [allowNewDocAccess, setAllowNewDocAccess] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const request = pendingRequests.find((r) => r.id === activeModalRequestId) ?? null;
  const proposal = request ? ephemeralProposals[request.id] : undefined;
  const connection = request ? connections.find((c) => c.id === request.connection_id) : undefined;

  useEffect(() => {
    if (!request) return;
    setConflictError(null);
    setActionError(null);
    setAllowNewDocAccess(false);
    if (proposal?.kind === 'edit') {
      setSelectedEditIds(new Set(proposal.edits.map((e) => e.id)));
    } else {
      setSelectedEditIds(new Set());
    }
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [request?.id, proposal?.kind]);

  useEffect(() => {
    let active = true;
    if (!request?.doc_id) {
      setDocTitle(null);
      setDocHasFrontmatter(false);
      return;
    }
    Promise.all([db.documents.get(request.doc_id), db.document_cache.get(request.doc_id)])
      .then(([doc, cached]) => {
        if (!active) return;
        setDocTitle(doc?.title ?? request.doc_id);
        setDocHasFrontmatter(cached?.content ? hasYamlFrontmatter(cached.content) : false);
      })
      .catch(() => {
        if (!active) return;
        setDocTitle(request.doc_id);
        setDocHasFrontmatter(false);
      });
    return () => {
      active = false;
    };
  }, [request?.doc_id]);

  if (!user || !request) return null;

  const isExpired = Date.parse(request.expires_at) <= nowMs;
  const clientLabel = request.request_meta?.client_label || connection?.client_label || 'Connected AI Client';
  const sections = request.request_meta?.sections ?? [];
  const isSelectedScope = connection?.scope_mode === 'selected';

  const headerMeta = (() => {
    const subAction = request.request_meta?.sub_action;
    switch (request.action) {
      case 'search':
        if (subAction === 'list') {
          return { title: 'List documents', subtitle: `${clientLabel} wants to browse your eligible document list`, Icon: Search };
        }
        if (subAction === 'related') {
          return { title: 'Find related documents', subtitle: `${clientLabel} wants to find related docs by topic/tags`, Icon: Search };
        }
        return { title: 'Search documents', subtitle: `${clientLabel} wants to search your allowed documents`, Icon: Search };
      case 'read':
        if (subAction === 'outline') {
          return { title: 'Read document outline', subtitle: `${clientLabel} wants headings & live block IDs (no full body)`, Icon: FileText };
        }
        if (subAction === 'search_in_doc') {
          return { title: 'Search inside document', subtitle: `${clientLabel} wants matching lines & context inside one doc`, Icon: Search };
        }
        if (subAction === 'batch_read') {
          const count = request.request_meta?.batch_docs?.length ?? 0;
          return { title: `Batch read (${count} docs)`, subtitle: `${clientLabel} requested one batched read approval`, Icon: FileText };
        }
        return { title: 'Read document', subtitle: `${clientLabel} wants to read content from this browser`, Icon: FileText };
      case 'create':
        return { title: 'Create document', subtitle: `${clientLabel} wants to create a new local document`, Icon: FilePlus2 };
      case 'prepend':
        return {
          title: subAction === 'live_block' ? 'Insert live block (beginning)' : 'Add to beginning',
          subtitle: `${clientLabel} wants to prepend ${request.request_meta?.block_type ? `a validated ${request.request_meta.block_type} block` : 'content'}`,
          Icon: ListPlus,
        };
      case 'append':
        return {
          title: subAction === 'live_block' ? 'Insert live block (end)' : 'Add to end',
          subtitle: `${clientLabel} wants to append ${request.request_meta?.block_type ? `a validated ${request.request_meta.block_type} block` : 'content'}`,
          Icon: ListPlus,
        };
      case 'edit':
        if (subAction === 'edit_live_block') {
          return {
            title: `Update live block (${request.request_meta?.block_id || 'block'})`,
            subtitle: `${clientLabel} proposed updating a validated ${request.request_meta?.block_type || 'live'} block`,
            Icon: GitCompare,
          };
        }
        return { title: 'Review proposed edits', subtitle: `${clientLabel} proposed section changes`, Icon: GitCompare };
      case 'trash':
        return { title: 'Move to Trash', subtitle: `${clientLabel} requested moving a document to Trash`, Icon: Trash2 };
    }
  })();

  const Icon = headerMeta.Icon;

  const toggleEditId = (id: string) => {
    setSelectedEditIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeny = async () => {
    setBusy(true);
    await denyRequest(user.id, request.id);
    setBusy(false);
  };

  const handleApprove = async (approveAllEdits = false) => {
    setBusy(true);
    setActionError(null);
    setConflictError(null);

    try {
      if (request.action === 'search' || request.action === 'read') {
        await approveRequest(user.id, request.id);
        return;
      }

      if (request.action === 'create') {
        if (!proposal || proposal.kind !== 'create') {
          setActionError('Proposal content is no longer in memory. Ask the AI to resend the request.');
          return;
        }
        const result = await executeApprovedLocalCreate(
          proposal.title,
          proposal.content,
          request.connection_id,
          isSelectedScope ? allowNewDocAccess : false,
        );
        await completeLocalWriteRequest(user.id, request.id, 'consumed', 'applied', result.doc_id);
        return;
      }

      if (request.action === 'prepend' || request.action === 'append') {
        if (!proposal || (proposal.kind !== 'prepend' && proposal.kind !== 'append')) {
          setActionError('Proposal content is no longer in memory. Ask the AI to resend the request.');
          return;
        }
        await executeApprovedLocalAdd(request, proposal.addition, proposal.position, clientLabel);
        await completeLocalWriteRequest(user.id, request.id, 'consumed', 'applied', request.doc_id);
        return;
      }

      if (request.action === 'edit') {
        if (proposal?.kind === 'edit_live_block') {
          const res = await executeApprovedLocalEditLiveBlock(
            request,
            proposal.base_version_hash,
            proposal.block_id,
            proposal.replacement,
            clientLabel,
          );
          if (!res.ok) {
            setConflictError(res.detail);
            await completeLocalWriteRequest(user.id, request.id, 'conflict', 'conflict', request.doc_id);
            return;
          }
          await completeLocalWriteRequest(user.id, request.id, 'consumed', 'applied', request.doc_id);
          return;
        }
        if (!proposal || proposal.kind !== 'edit') {
          setActionError('Edit diff payload is no longer in memory. Ask the AI to resend the proposal.');
          return;
        }
        const idsToApply = approveAllEdits ? new Set(proposal.edits.map((e) => e.id)) : selectedEditIds;
        const res = await executeApprovedLocalEdit(
          request,
          proposal.base_version_hash,
          proposal.edits,
          idsToApply,
          clientLabel,
        );
        if (!res.ok) {
          if (res.reason === 'version_conflict' || res.reason === 'substring_mismatch') {
            setConflictError(res.detail);
            await completeLocalWriteRequest(user.id, request.id, 'conflict', 'conflict', request.doc_id);
          } else {
            setActionError(res.detail);
          }
          return;
        }
        await completeLocalWriteRequest(user.id, request.id, 'consumed', 'applied', request.doc_id);
        return;
      }

      if (request.action === 'trash') {
        await executeApprovedLocalTrash(request);
        await completeLocalWriteRequest(user.id, request.id, 'consumed', 'applied', request.doc_id);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to apply this MCP request.');
    } finally {
      setBusy(false);
    }
  };

  const isWideModal = request.action === 'edit' || request.action === 'create' || request.action === 'prepend' || request.action === 'append';
  const isDanger = request.action === 'trash';

  return (
    <ModalPortal isOpen={Boolean(user && request)} onClose={() => setActiveModalRequestId(null)}>
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4 animate-in fade-in duration-150"
        onClick={(e) => {
          if (e.target === e.currentTarget) setActiveModalRequestId(null);
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mcp-approval-title"
          className={`w-full ${
            isWideModal ? 'max-w-2xl' : 'max-w-md'
          } bg-[var(--surface)] border border-[var(--border)] rounded-md shadow-xl overflow-hidden flex flex-col max-h-[88vh] text-[var(--text)] font-sans`}
        >
          {/* Header — matches PreferencesModal */}
          <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface)] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 ${
                  isDanger
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                    : 'bg-brand-50 dark:bg-brand-950/40 border-brand-200 dark:border-brand-900 text-brand-600 dark:text-brand-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <h2 id="mcp-approval-title" className="font-semibold text-sm tracking-tight text-[var(--text)] truncate">
                  {headerMeta.title}
                </h2>
                <p className="text-[11px] text-[var(--muted)] truncate">{headerMeta.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModalRequestId(null)}
              className="p-1.5 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer"
              aria-label="Close approval modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[var(--surface)] text-xs">
            {/* Conflict banner */}
            {conflictError && (
              <div className="flex items-start gap-2.5 rounded-sm border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Version conflict detected</p>
                  <p className="leading-relaxed">{conflictError}</p>
                </div>
              </div>
            )}

            {actionError && (
              <div className="flex items-start gap-2.5 rounded-sm border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-rose-900 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{actionError}</p>
              </div>
            )}

            {/* SEARCH / LIST / RELATED */}
            {request.action === 'search' && (
              <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3.5 space-y-1.5">
                {request.request_meta?.sub_action === 'list' ? (
                  <>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Document index request</p>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      Shares titles, short snippets, tags, and last-updated times for up to{' '}
                      <strong className="text-[var(--text)]">{request.request_meta?.limit || 200}</strong> eligible documents
                      {request.request_meta?.tag ? ` tagged #${request.request_meta.tag}` : ''}.
                    </p>
                  </>
                ) : request.request_meta?.sub_action === 'related' ? (
                  <>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Related documents request</p>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      Finds up to <strong className="text-[var(--text)]">{request.request_meta?.limit || 15}</strong> related documents
                      {docTitle ? ` for "${docTitle}"` : request.request_meta?.query ? ` matching "${request.request_meta.query}"` : ''}.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Search query</p>
                    <p className="text-sm font-medium text-[var(--text)] font-mono">
                      &ldquo;{request.request_meta?.query}&rdquo;
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      Matching document titles and snippets from your allowed scope may be shared.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* READ / OUTLINE / SEARCH_IN_DOC / BATCH_READ */}
            {request.action === 'read' && (
              <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3.5 space-y-2.5">
                {request.request_meta?.sub_action === 'batch_read' ? (
                  <>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">
                      Documents requested ({request.request_meta?.batch_docs?.length ?? 0})
                    </p>
                    <ul className="space-y-1 max-h-48 overflow-y-auto text-[var(--text-secondary)]">
                      {(request.request_meta?.batch_docs ?? []).map((item, idx) => (
                        <li
                          key={`${item.doc_id}-${idx}`}
                          className="font-mono text-[11px] px-2 py-1 rounded-sm bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-2"
                        >
                          <span className="truncate">{item.doc_id}</span>
                          <span className="text-[10px] uppercase text-[var(--muted)] shrink-0">
                            {item.mode || (item.sections?.length ? 'section' : 'full')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Document</p>
                      <p className="text-sm font-medium text-[var(--text)] mt-0.5">{docTitle ?? request.doc_id}</p>
                    </div>
                    {request.request_meta?.sub_action === 'outline' ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Outline only: heading hierarchy, word count, section IDs, and interactive block IDs (no full body text).
                      </p>
                    ) : request.request_meta?.sub_action === 'search_in_doc' ? (
                      <div className="space-y-1">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">In-document search query</p>
                        <p className="text-sm font-medium text-[var(--text)] font-mono">
                          &ldquo;{request.request_meta?.query}&rdquo;
                        </p>
                        <p className="text-[11px] text-[var(--muted)]">
                          Returns matching headings with ±{request.request_meta?.context_lines ?? 2} surrounding lines.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Access requested</p>
                        {sections.length > 0 ? (
                          <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                            {sections.map((section) => (
                              <li key={section} className="font-mono text-[11px] px-2 py-1 rounded-sm bg-[var(--surface)] border border-[var(--border)]">
                                # {section}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-[var(--text-secondary)] mt-0.5">
                            Mode: <span className="font-mono uppercase text-[11px]">{request.request_meta?.context_mode || 'full'}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* EDIT LIVE BLOCK PREVIEW */}
            {request.action === 'edit' && proposal?.kind === 'edit_live_block' && (
              <div className="space-y-2.5">
                <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Target block</p>
                    <p className="text-xs font-mono text-[var(--text)] mt-0.5">{proposal.block_id}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Validated {proposal.block_type}
                  </span>
                </div>
                <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3 font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {proposal.replacement}
                </pre>
              </div>
            )}

            {/* CREATE */}
            {request.action === 'create' && (
              <div className="space-y-3">
                <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3.5 space-y-1">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Proposed title</p>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {proposal?.kind === 'create' ? proposal.title : 'Pending preview'}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">Location: Local WriterMD documents (IndexedDB)</p>
                </div>
                {proposal?.kind === 'create' && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Content preview</p>
                    <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3 font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {proposal.content || '(empty document)'}
                    </pre>
                  </div>
                )}
                {isSelectedScope && (
                  <label className="flex items-start gap-2.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowNewDocAccess}
                      onChange={(e) => setAllowNewDocAccess(e.target.checked)}
                      className="mt-0.5 accent-[var(--color-brand-600)]"
                    />
                    <span className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      Allow <strong className="text-[var(--text)]">{clientLabel}</strong> future MCP access to this new document
                      (selected-documents mode).
                    </span>
                  </label>
                )}
              </div>
            )}

            {/* PREPEND / APPEND */}
            {(request.action === 'prepend' || request.action === 'append') && (
              <div className="space-y-3">
                <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Document</p>
                    <p className="text-sm font-medium text-[var(--text)] mt-0.5">{docTitle ?? request.doc_id}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {request.request_meta?.block_type && (
                      <span className="px-2 py-0.5 rounded-sm border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Validated {request.request_meta.block_type}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      {request.action === 'prepend' ? 'Beginning' : 'End'}
                    </span>
                  </div>
                </div>
                {request.action === 'prepend' && docHasFrontmatter && (
                  <p className="text-[11px] text-[var(--muted)] rounded-sm border border-[var(--border)] bg-[var(--elevated)] px-3 py-2">
                    YAML frontmatter detected. New content will be inserted right after the frontmatter block to preserve metadata.
                  </p>
                )}
                {proposal && (proposal.kind === 'prepend' || proposal.kind === 'append') && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Content to add</p>
                    <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3 font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {proposal.addition}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* EDIT (Before / After Diff with per-section checkboxes) */}
            {request.action === 'edit' && proposal?.kind !== 'edit_live_block' && (
              <div className="space-y-3">
                <div className="rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">Document</p>
                    <p className="text-sm font-medium text-[var(--text)] mt-0.5">{docTitle ?? request.doc_id}</p>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--muted)]">
                    {proposal?.kind === 'edit'
                      ? `${selectedEditIds.size} / ${proposal.edits.length} selected`
                      : `${request.request_meta?.section_count ?? 0} sections`}
                  </span>
                </div>

                {proposal?.kind === 'edit' ? (
                  <div className="space-y-2.5">
                    {proposal.edits.map((edit, idx) => {
                      const checked = selectedEditIds.has(edit.id);
                      return (
                        <div
                          key={edit.id}
                          className={`rounded-sm border transition-colors ${
                            checked
                              ? 'border-[var(--border-strong)] bg-[var(--surface)]'
                              : 'border-[var(--border)] bg-[var(--elevated)] opacity-65'
                          }`}
                        >
                          <label className="flex items-center gap-2.5 px-3 py-2 border-b border-[var(--border)] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEditId(edit.id)}
                              className="accent-[var(--color-brand-600)]"
                            />
                            <span className="font-semibold text-[var(--text)]">
                              {idx + 1}. {edit.heading}
                            </span>
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                            <div className="p-2.5 space-y-1">
                              <p className="text-[10px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                Before
                              </p>
                              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-[var(--text-secondary)] max-h-36 overflow-y-auto">
                                {edit.original}
                              </pre>
                            </div>
                            <div className="p-2.5 space-y-1">
                              <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                After
                              </p>
                              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-[var(--text)] max-h-36 overflow-y-auto">
                                {edit.replacement}
                              </pre>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[var(--muted)] rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3">
                    Waiting for ephemeral diff payload. Keep WriterMD open when the AI proposes edits.
                  </p>
                )}
              </div>
            )}

            {/* TRASH */}
            {request.action === 'trash' && (
              <div className="rounded-sm bg-[var(--elevated)] border border-rose-200 dark:border-rose-900/60 p-3.5 space-y-1.5">
                <p className="text-[10px] font-medium uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Move to Trash (reversible)
                </p>
                <p className="text-sm font-semibold text-[var(--text)]">{docTitle ?? request.doc_id}</p>
                <p className="text-[11px] text-[var(--muted)]">
                  This uses WriterMD&rsquo;s normal Trash flow so you can restore the document later. Permanent delete is never available over MCP.
                </p>
              </div>
            )}

            {/* Privacy / Recovery Notice */}
            <div className="flex items-start gap-2 rounded-sm bg-[var(--elevated)] border border-[var(--border)] p-3 text-[11px] text-[var(--muted)]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-600 dark:text-brand-400" />
              <p className="leading-relaxed">
                {request.action === 'search' || request.action === 'read'
                  ? 'Approved content is encrypted in transit through WriterMD’s relay to your connected AI provider and is never saved to WriterMD’s database.'
                  : request.action === 'edit' || request.action === 'prepend' || request.action === 'append'
                  ? 'A pre-edit recovery snapshot is saved locally in your document history (subject to your plan’s recovery limits).'
                  : 'This action runs directly against your local browser database after your approval.'}
              </p>
            </div>

            {/* Countdown */}
            <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Clock className="w-3.5 h-3.5" />
                {isExpired ? 'Request expired' : `Expires in ${formatCountdown(request.expires_at, nowMs)}`}
              </span>
              <span>One-time approval</span>
            </div>
          </div>

          {/* Footer — matches PreferencesModal */}
          <div className="px-5 py-3 border-t border-[var(--border)] flex flex-wrap items-center justify-end gap-2 bg-[var(--surface)] shrink-0 text-xs">
            <button
              type="button"
              onClick={handleDeny}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-sm border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)] font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              {request.action === 'search' || request.action === 'read' ? 'Deny' : 'Reject'}
            </button>

            {request.action === 'edit' && proposal?.kind === 'edit' && proposal.edits.length > 1 && (
              <button
                type="button"
                onClick={() => void handleApprove(true)}
                disabled={busy || isExpired}
                className="px-3.5 py-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--elevated)] hover:bg-[var(--subtle)] text-[var(--text)] font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                Approve all
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleApprove(false)}
              disabled={
                busy ||
                isExpired ||
                (request.action === 'edit' && proposal?.kind === 'edit' && selectedEditIds.size === 0)
              }
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer ${
                isDanger
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-brand-600 hover:bg-brand-500'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {request.action === 'search' || request.action === 'read'
                ? 'Allow once'
                : request.action === 'create'
                ? 'Create document'
                : request.action === 'trash'
                ? 'Move to Trash'
                : request.action === 'edit'
                ? `Apply ${selectedEditIds.size || ''} selected`
                : 'Approve & add'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
