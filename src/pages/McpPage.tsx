import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Laptop,
  Power,
  Radio,
  ShieldCheck,
  Trash2,
  Unplug,
  X,
} from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { ModalPortal } from '../components/common/ModalPortal';
import { useAuthStore } from '../stores/useAuthStore';
import { useMcpStore } from '../stores/useMcpStore';
import { startLiveBridge, stopLiveBridge } from '../services/mcpBridgeService';
import { McpOAuthAuthorizeCard } from '../components/mcp/McpOAuthAuthorizeCard';
import { McpClientIcon } from '../components/mcp/McpClientIcon';

const STATUS_BADGE: Record<string, { text: string; className: string }> = {
  connected: {
    text: 'Connected',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  },
  paused: {
    text: 'Paused',
    className: 'bg-[var(--elevated)] text-[var(--text-secondary)] border-[var(--border)]',
  },
  expired_inactivity: {
    text: 'Expired (15d inactivity)',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  },
  reauth_required: {
    text: 'Reauth required (30d)',
    className:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
  },
  disconnected: {
    text: 'Disconnected',
    className: 'bg-[var(--elevated)] text-[var(--muted)] border-[var(--border)]',
  },
};

const OUTCOME_BADGE: Record<string, string> = {
  allowed: 'text-emerald-700 dark:text-emerald-400',
  applied: 'text-brand-600 dark:text-brand-400',
  denied: 'text-[var(--muted)]',
  conflict: 'text-amber-700 dark:text-amber-400',
  expired: 'text-[var(--muted)]',
  error: 'text-rose-600 dark:text-rose-400',
};

const ACTION_LABEL: Record<string, string> = {
  search: 'search your documents',
  read: 'read a document',
  create: 'create a new document',
  prepend: 'add content to the beginning',
  append: 'add content to the end',
  edit: 'edit document sections',
  trash: 'move a document to Trash',
};

function describeRequestAction(req: { action: string; request_meta?: { sub_action?: string; block_type?: string; block_id?: string; batch_docs?: unknown[] } }): string {
  const sub = req.request_meta?.sub_action;
  if (sub === 'list') return 'list your documents';
  if (sub === 'related') return 'find related documents';
  if (sub === 'outline') return 'read a document outline';
  if (sub === 'search_in_doc') return 'search inside a document';
  if (sub === 'batch_read') return `batch read ${req.request_meta?.batch_docs?.length ?? 'multiple'} documents`;
  if (sub === 'edit_live_block') return `update live block ${req.request_meta?.block_id || ''}`.trim();
  if (sub === 'live_block' && req.request_meta?.block_type) return `insert a validated ${req.request_meta.block_type} block`;
  return ACTION_LABEL[req.action] || req.action;
}

const TOOL_GROUPS = [
  {
    title: 'Discovery & Reading',
    note: 'Supports 15m Trust Reads',
    tools: [
      { name: 'list_documents', desc: 'Browse up to 500 eligible docs with optional tag filter.' },
      { name: 'search_documents', desc: 'Keyword search across titles, snippets, and full bodies (up to 200).' },
      { name: 'find_related_docs', desc: 'Rank related docs by tag, title, and snippet overlap.' },
      { name: 'get_document_outline', desc: 'Headings, word count, section IDs, and live block IDs (no full body).' },
      { name: 'search_inside_document', desc: 'Line-level search with enclosing heading and context lines.' },
      { name: 'read_multiple_documents', desc: 'Batch read up to 15 docs in one approval request.' },
      { name: 'request_document_read / read_document', desc: 'Read with Smart Context Mode (metadata, outline, snippet, section, full).' },
    ],
  },
  {
    title: 'Safe Writing & Live Blocks',
    note: 'Always manual approval',
    tools: [
      { name: 'create_document', desc: 'Create a new local document in IndexedDB.' },
      { name: 'add_to_document', desc: 'Insert at beginning (frontmatter-safe) or end.' },
      { name: 'insert_live_block', desc: 'Validate & insert chart, calculator, datatable, layout, or mermaid.' },
      { name: 'edit_live_block', desc: 'Update an existing interactive block by block_id & version hash.' },
      { name: 'propose_document_edits', desc: 'Per-section diff review with SHA-256 conflict protection.' },
      { name: 'move_to_trash', desc: 'Soft-delete a single doc (off by default, no permanent delete).' },
    ],
  },
  {
    title: 'Guides & Utilities',
    note: 'No approval needed',
    tools: [
      { name: 'get_writermd_guide', desc: 'Live syntax & workflow guide for AI clients.' },
      { name: 'validate_writermd_block', desc: 'Check block syntax before proposing edits.' },
      { name: 'get_request_status', desc: 'Check pending / approved / expired / conflict status.' },
      { name: 'get_document_link', desc: 'Return direct WriterMD editor link.' },
    ],
  },
];

function daysUntilReauth(lastReauthAt: string): number {
  const expiresAt = Date.parse(lastReauthAt) + 30 * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
}

export const McpPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const {
    settings,
    connections,
    pendingRequests,
    activityLog,
    bridgeStatus,
    deviceId,
    isLoading,
    loadAll,
    toggleMcpEnabled,
    setPrimaryDevice,
    updateConnectionPolicy,
    disconnectConnection,
    disconnectAllConnections,
    setActiveModalRequestId,
    trustReadSessions,
    enableTrustReadSession,
    clearTrustReadSession,
  } = useMcpStore();

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [openToolGroups, setOpenToolGroups] = useState<Record<string, boolean>>({});
  const [activityExpanded, setActivityExpanded] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<
    | { mode: 'single'; id: string; label: string; clientId?: string }
    | { mode: 'all'; count: number }
    | null
  >(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [searchParams] = useSearchParams();
  const deepLinkedRequestId = searchParams.get('request')?.trim() || '';
  const isOAuthAuthorize = searchParams.get('oauth') === 'authorize';
  const authRedirectPath = isOAuthAuthorize
    ? `/mcp?${searchParams.toString()}`
    : '/mcp';

  const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
  const mcpEndpointUrl = `${supabaseUrl}/functions/v1/mcp-server`;
  const mcpPluginDescription =
    'Connect WriterMD to search, read, create, and safely edit your local Markdown documents with live approval inside WriterMD.';

  useEffect(() => {
    if (!user) return;
    void loadAll(user.id);
    if (settings?.enabled) {
      startLiveBridge(user.id);
    } else {
      stopLiveBridge();
    }
  }, [user, settings?.enabled, loadAll]);

  // Refresh countdown for active 15-min Read-Only Sessions
  useEffect(() => {
    const hasActive = Object.values(trustReadSessions).some((exp) => exp > Date.now());
    if (!hasActive) return;
    const id = setInterval(() => setNowMs(Date.now()), 10_000);
    return () => clearInterval(id);
  }, [trustReadSessions]);

  // Phase 4: Deep-link `/mcp?request=<id>` opens the matching approval modal automatically
  useEffect(() => {
    if (!deepLinkedRequestId || pendingRequests.length === 0) return;
    const match = pendingRequests.find((r) => r.id === deepLinkedRequestId);
    if (match) {
      setActiveModalRequestId(match.id);
    }
  }, [deepLinkedRequestId, pendingRequests, setActiveModalRequestId]);

  // Phase 4: Refresh pending requests when tab resumes from background suspension or network reconnects
  useEffect(() => {
    if (!user) return;
    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        void loadAll(user.id);
      }
    };
    window.addEventListener('online', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    return () => {
      window.removeEventListener('online', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [user, loadAll]);

  const handleCopyEndpoint = async () => {
    await navigator.clipboard.writeText(mcpEndpointUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyDescription = async () => {
    await navigator.clipboard.writeText(mcpPluginDescription);
    setCopiedDesc(true);
    setTimeout(() => setCopiedDesc(false), 2000);
  };

  const bridgeInfo = (() => {
    switch (bridgeStatus) {
      case 'connected':
        return { text: 'Connected', dot: 'bg-emerald-500' };
      case 'standby_tab':
        return { text: 'Standby tab', dot: 'bg-amber-500' };
      case 'wrong_device':
        return { text: 'Different primary device', dot: 'bg-amber-500' };
      default:
        return { text: 'Disconnected', dot: 'bg-[var(--text-subtle)]' };
    }
  })();

  const mcpEnabled = Boolean(settings?.enabled);
  const activeConnections = connections.filter((c) => c.status !== 'disconnected');
  const recentActivityVisible = activityExpanded ? activityLog : activityLog.slice(0, 5);
  const hiddenActivityCount = Math.max(0, activityLog.length - 5);

  const toggleToolGroup = (title: string) => {
    setOpenToolGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleConfirmDisconnect = async () => {
    if (!user || !disconnectTarget) return;
    setIsDisconnecting(true);
    try {
      if (disconnectTarget.mode === 'single') {
        await disconnectConnection(user.id, disconnectTarget.id);
      } else {
        await disconnectAllConnections(user.id);
      }
      setDisconnectTarget(null);
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
          <div className="flex items-start gap-3">
            <Link
              to="/documents"
              className="mt-0.5 p-2 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors"
              aria-label="Back to documents"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <img src="/logo.png" alt="WriterMD" className="w-6 h-6 rounded-sm object-contain" />
                <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">WriterMD MCP — Live Bridge for AI Assistants</h1>
                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider bg-[var(--elevated)] text-[var(--muted)] border border-[var(--border)]">
                  Live Bridge
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] max-w-xl leading-relaxed">
                Connect ChatGPT, Gemini, Claude, Grok and Muse to eligible WriterMD documents with approval-controlled reads and edits.
              </p>
            </div>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => void toggleMcpEnabled(user.id, !mcpEnabled)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                mcpEnabled
                  ? 'border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--elevated)]'
                  : 'bg-brand-600 hover:bg-brand-500 text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {mcpEnabled ? 'Turn off MCP' : 'Enable MCP'}
            </button>
          )}
        </div>

        {!user && (
          <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-sm font-semibold">How WriterMD MCP works</h2>
            <p className="text-sm text-[var(--muted)]">Use supported AI clients to find documents, read selected sections, create drafts and propose edits with before/after diffs. Local-only documents are excluded from MCP access.</p>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--muted)]">
              <li>Sign in to WriterMD, enable MCP and choose your document access scope.</li>
              <li>Connect a supported AI client using the MCP setup URL and OAuth authorization.</li>
              <li>Keep a WriterMD tab open and connected. Review incoming requests or allow a temporary read-only session.</li>
            </ol>
          </section>
        )}

        {!user ? (
          <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-4">
            <div className="w-10 h-10 mx-auto rounded-sm bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text)]">Sign in to enable WriterMD MCP</h2>
              <p className="text-xs text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                Authentication is required to authorize AI clients and enforce the 15-day inactivity and 30-day
                reauthentication security rules.
              </p>
            </div>
            <Link
              to={`/auth?redirect=${encodeURIComponent(authRedirectPath)}`}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
            >
              Sign in
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </section>
        ) : (
          <>
            {isOAuthAuthorize && (
              <McpOAuthAuthorizeCard
                searchParams={searchParams}
                supabaseUrl={supabaseUrl}
              />
            )}

            {/* Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">MCP Status</p>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${mcpEnabled ? 'bg-emerald-500' : 'bg-[var(--text-subtle)]'}`} />
                  <span className="text-sm font-semibold text-[var(--text)]">{mcpEnabled ? 'Enabled' : 'Off'}</span>
                </div>
                <p className="text-[11px] text-[var(--muted)]">
                  {mcpEnabled
                    ? 'Authorized AI apps can submit approval requests.'
                    : 'All incoming MCP requests are rejected.'}
                </p>
              </div>

              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">Live Bridge</p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="w-3.5 h-3.5 text-[var(--muted)]" />
                    <span className={`w-2 h-2 rounded-full ${bridgeInfo.dot}`} />
                    <span className="text-sm font-semibold text-[var(--text)]">{bridgeInfo.text}</span>
                  </div>
                  {bridgeStatus === 'wrong_device' && deviceId && (
                    <button
                      type="button"
                      onClick={() => void setPrimaryDevice(user.id, deviceId)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-sm border border-[var(--border-strong)] bg-[var(--elevated)] hover:bg-[var(--subtle)] text-[var(--text)] cursor-pointer"
                    >
                      Use this browser
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[var(--muted)] inline-flex items-center gap-1.5">
                  <Laptop className="w-3 h-3" />
                  Keep this tab open and connected while using MCP.
                </p>
              </div>
            </div>

            {/* Privacy Banner */}
            <section className="rounded-md border border-[var(--border)] bg-[var(--elevated)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                Your documents stay on this device
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                Originals stay in this browser&rsquo;s IndexedDB. When you approve a request, selected content is encrypted
                in transit through WriterMD&rsquo;s relay to your connected AI provider and is not intentionally saved to
                WriterMD&rsquo;s database. Zero-cloud (local-only) and AI-excluded documents remain unavailable.
              </p>
            </section>

            {/* Pending Approvals */}
            {pendingRequests.length > 0 && (
              <section className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4" />
                  Pending approvals ({pendingRequests.length})
                </div>
                <div className="space-y-2">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-[var(--surface)] border border-[var(--border)] px-3.5 py-2.5"
                    >
                      <div className="text-xs">
                        <span className="font-semibold text-[var(--text)]">
                          {req.request_meta?.client_label || 'Connected AI Client'}
                        </span>{' '}
                        <span className="text-[var(--muted)]">
                          wants to {describeRequestAction(req)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveModalRequestId(req.id)}
                        className="px-3 py-1 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Connected Apps & Permissions */}
            <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 bg-[var(--surface)]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Connected AI apps</h2>
                {activeConnections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDisconnectTarget({ mode: 'all', count: activeConnections.length })}
                    className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Disconnect all
                  </button>
                )}
              </div>

              <div className="p-4">
                {isLoading ? (
                  <p className="text-xs text-[var(--muted)]">Loading connections…</p>
                ) : activeConnections.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">
                    No AI apps connected yet. Copy the MCP endpoint below into your AI client to get started.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {activeConnections.map((conn) => {
                      const badge = STATUS_BADGE[conn.status] ?? STATUS_BADGE.disconnected;
                      const daysLeft = daysUntilReauth(conn.last_reauth_at);
                      const isActive = conn.status !== 'disconnected';
                      return (
                        <div key={conn.id} className="py-3.5 first:pt-0 last:pb-0 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-center text-[var(--text)] shrink-0">
                                  <McpClientIcon name={conn.client_label} clientId={conn.client_id} className="w-4 h-4" />
                                </span>
                                <span className="text-sm font-semibold text-[var(--text)]">{conn.client_label}</span>
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${badge.className}`}>
                                  {badge.text}
                                </span>
                              </div>
                              {conn.status === 'connected' && daysLeft <= 3 && (
                                <p className="text-[11px] text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  Reauthentication required in {daysLeft} day{daysLeft === 1 ? '' : 's'}.
                                </p>
                              )}
                            </div>
                            {isActive && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDisconnectTarget({
                                    mode: 'single',
                                    id: conn.id,
                                    label: conn.client_label,
                                    clientId: conn.client_id,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-900 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-colors cursor-pointer"
                              >
                                <Unplug className="w-3 h-3" />
                                Disconnect
                              </button>
                            )}
                          </div>

                          {isActive && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 text-[11px]">
                              <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-2.5 space-y-1.5">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                                  Document scope
                                </p>
                                <div className="flex gap-1">
                                  {(['selected', 'all_eligible'] as const).map((mode) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      onClick={() => void updateConnectionPolicy(user.id, conn.id, { scope_mode: mode })}
                                      className={`flex-1 py-1 px-2 rounded-sm border font-medium transition-colors cursor-pointer ${
                                        conn.scope_mode === mode
                                          ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                                          : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                                      }`}
                                    >
                                      {mode === 'selected' ? 'Selected' : 'All eligible'}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-2.5 space-y-1.5">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                                  Allowed actions
                                </p>
                                <div className="flex gap-1">
                                  {(['read_only', 'read_write'] as const).map((perm) => (
                                    <button
                                      key={perm}
                                      type="button"
                                      onClick={() =>
                                        void updateConnectionPolicy(user.id, conn.id, { allowed_actions: perm })
                                      }
                                      className={`flex-1 py-1 px-2 rounded-sm border font-medium transition-colors cursor-pointer ${
                                        conn.allowed_actions === perm
                                          ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                                          : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                                      }`}
                                    >
                                      {perm === 'read_only' ? 'Read only' : 'Read & edit'}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <label className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-2.5 flex items-center justify-between gap-2 cursor-pointer">
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] flex items-center gap-1">
                                    <Trash2 className="w-3 h-3" />
                                    Move to Trash
                                  </p>
                                  <p className="text-[10px] text-[var(--muted)]">Off by default</p>
                                </div>
                                <input
                                  type="checkbox"
                                  checked={Boolean(conn.allow_trash)}
                                  onChange={(e) =>
                                    void updateConnectionPolicy(user.id, conn.id, { allow_trash: e.target.checked })
                                  }
                                  className="accent-[var(--color-brand-600)]"
                                />
                              </label>

                              {(() => {
                                const expiresAt = trustReadSessions[conn.id] ?? 0;
                                const active = expiresAt > nowMs;
                                const minsLeft = active ? Math.max(1, Math.ceil((expiresAt - nowMs) / 60_000)) : 0;
                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      active ? clearTrustReadSession(conn.id) : enableTrustReadSession(conn.id)
                                    }
                                    className={`rounded-sm border p-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                      active
                                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                                        : 'border-[var(--border)] bg-[var(--elevated)] hover:bg-[var(--subtle)]'
                                    }`}
                                  >
                                    <div className="space-y-0.5">
                                      <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        Trust reads (15m)
                                      </p>
                                      <p className={`text-[10px] ${active ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-[var(--muted)]'}`}>
                                        {active ? `Active · ${minsLeft}m left` : 'Edits stay manual'}
                                      </p>
                                    </div>
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${active ? 'bg-emerald-500' : 'bg-[var(--text-subtle)]'}`} />
                                  </button>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Setup Guide */}
            <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Connect an AI app</h2>
              </div>
              <div className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">MCP Server URL</p>
                  <div className="flex items-center gap-2 rounded-sm bg-[var(--elevated)] border border-[var(--border)] px-3 py-2">
                    <code className="text-[11px] font-mono text-[var(--text-secondary)] flex-1 truncate">
                      {mcpEndpointUrl}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyEndpoint()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--subtle)] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedUrl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedUrl ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                    Plugin Description (for ChatGPT)
                  </p>
                  <div className="flex items-center gap-2 rounded-sm bg-[var(--elevated)] border border-[var(--border)] px-3 py-2">
                    <span className="text-[11px] text-[var(--text-secondary)] flex-1 leading-relaxed">
                      {mcpPluginDescription}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyDescription()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--subtle)] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedDesc ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedDesc ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-sm border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]">
                        <McpClientIcon name="ChatGPT" className="w-3.5 h-3.5" />
                      </span>
                      <p className="text-xs font-semibold text-[var(--text)]">ChatGPT</p>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-[var(--muted)] space-y-1 leading-relaxed">
                      <li>Open <strong className="text-[var(--text)]">Plugins</strong> → <strong className="text-[var(--text)]">Add</strong> → <strong className="text-[var(--text)]">Add custom MCP server</strong>.</li>
                      <li>Enter name: <code className="font-mono text-[var(--text-secondary)]">WriterMD</code>.</li>
                      <li>Paste the <strong className="text-[var(--text)]">Plugin Description</strong> from above.</li>
                      <li>Select <strong className="text-[var(--text)]">Server URL</strong> and paste the <strong className="text-[var(--text)]">MCP Server URL</strong> above.</li>
                      <li>Tick the confirmation checkbox.</li>
                      <li>Click <strong className="text-[var(--text)]">Create as plugin</strong> and authorize in WriterMD.</li>
                    </ol>
                  </div>

                  <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-sm border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]">
                        <McpClientIcon name="Gemini" className="w-3.5 h-3.5" />
                      </span>
                      <p className="text-xs font-semibold text-[var(--text)]">Gemini</p>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-[var(--muted)] space-y-1 leading-relaxed">
                      <li>Open <strong className="text-[var(--text)]">Customization</strong> → <strong className="text-[var(--text)]">Connector</strong> → <strong className="text-[var(--text)]">Custom</strong>.</li>
                      <li>Paste the <strong className="text-[var(--text)]">MCP Server URL</strong> from above.</li>
                      <li>Click <strong className="text-[var(--text)]">Next</strong> and authorize in WriterMD.</li>
                    </ol>
                  </div>

                  <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-sm border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]">
                        <McpClientIcon name="Grok" className="w-3.5 h-3.5" />
                      </span>
                      <p className="text-xs font-semibold text-[var(--text)]">Grok</p>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-[var(--muted)] space-y-1 leading-relaxed">
                      <li>Open <strong className="text-[var(--text)]">Connect Apps</strong> → <strong className="text-[var(--text)]">Add MCP Server</strong> and paste the URL above.</li>
                      <li>Set <strong className="text-[var(--text)]">Client ID</strong> to <code className="font-mono text-[var(--text-secondary)]">writermd-grok</code>.</li>
                      <li>Leave <strong className="text-[var(--text)]">Client Secret</strong> empty.</li>
                      <li>Set <strong className="text-[var(--text)]">Token Auth Method</strong> to <code className="font-mono text-[var(--text-secondary)]">none</code> and click <strong className="text-[var(--text)]">Save &amp; Connect</strong>.</li>
                    </ol>
                  </div>

                  <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-sm border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text)]">
                        <McpClientIcon name="Muse" className="w-3.5 h-3.5" />
                      </span>
                      <p className="text-xs font-semibold text-[var(--text)]">Muse</p>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-[var(--muted)] space-y-1 leading-relaxed">
                      <li>Add the <strong className="text-[var(--text)]">MCP Server URL</strong> from above in Muse OAuth MCP setup.</li>
                      <li>All OAuth endpoints (<code className="font-mono text-[var(--text-secondary)]">authorize</code>, <code className="font-mono text-[var(--text-secondary)]">token</code>, <code className="font-mono text-[var(--text-secondary)]">register</code>, <code className="font-mono text-[var(--text-secondary)]">revoke</code>) now share the same domain automatically.</li>
                      <li>Approve access in the WriterMD consent screen that opens.</li>
                    </ol>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                  Keep a WriterMD tab open while using MCP — requests show up both here and via a floating corner toast inside the editor.
                </p>
              </div>
            </section>

            {/* Available MCP Tools Reference */}
            <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                  Available MCP tools (18)
                </h2>
                <span className="text-[10px] font-mono text-[var(--muted)]">
                  Smart Context Mode: metadata · outline · snippet · section · full
                </span>
              </div>
              <div className="p-4 space-y-2">
                {TOOL_GROUPS.map((group) => {
                  const isOpen = Boolean(openToolGroups[group.title]);
                  return (
                    <div
                      key={group.title}
                      className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleToolGroup(group.title)}
                        aria-expanded={isOpen}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--subtle)] transition-colors cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-xs font-semibold text-[var(--text)]">{group.title}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]">
                            {group.tools.length}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--muted)]">
                            {group.note}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform duration-150 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <ul className="px-3.5 py-3 border-t border-[var(--border)] bg-[var(--surface)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                          {group.tools.map((tool) => (
                            <li
                              key={tool.name}
                              className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-2 space-y-0.5"
                            >
                              <code className="text-[10px] font-mono font-semibold text-[var(--text)] block break-words">
                                {tool.name}
                              </code>
                              <span className="text-[10px] text-[var(--muted)] leading-snug block">
                                {tool.desc}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent Activity */}
            <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 bg-[var(--surface)]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Recent activity</h2>
                {activityLog.length > 0 && (
                  <span className="text-[10px] font-mono text-[var(--muted)]">
                    Showing {recentActivityVisible.length} of {activityLog.length}
                  </span>
                )}
              </div>
              <div className="p-4 space-y-3">
                {activityLog.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">No MCP activity recorded yet.</p>
                ) : (
                  <>
                    <div className="divide-y divide-[var(--border)]">
                      {recentActivityVisible.map((entry) => {
                        const entryConn = entry.connection_id
                          ? connections.find((c) => c.id === entry.connection_id)
                          : undefined;
                        return (
                        <div key={entry.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0 flex items-center gap-2 truncate">
                            <McpClientIcon
                              name={entry.client_label}
                              clientId={entryConn?.client_id}
                              className="w-4 h-4 text-[var(--muted)] shrink-0"
                            />
                            <div className="min-w-0 truncate">
                              <span className="font-semibold text-[var(--text)]">{entry.client_label}</span>{' '}
                              <span className="text-[var(--muted)] font-mono text-[11px]">{entry.action}</span>{' '}
                              <span className={`font-mono text-[11px] ${OUTCOME_BADGE[entry.outcome] ?? 'text-[var(--muted)]'}`}>
                                ({entry.outcome})
                              </span>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-[var(--muted)] shrink-0">
                            {new Date(entry.created_at).toLocaleString()}
                          </span>
                        </div>
                        );
                      })}
                    </div>
                    {hiddenActivityCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setActivityExpanded((prev) => !prev)}
                        className="w-full py-1.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] hover:bg-[var(--subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            activityExpanded ? 'rotate-180' : ''
                          }`}
                        />
                        {activityExpanded
                          ? 'Collapse older activity'
                          : `Show ${hiddenActivityCount} older ${hiddenActivityCount === 1 ? 'entry' : 'entries'}`}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* Disconnect Confirmation Modal */}
            <ModalPortal
              isOpen={Boolean(disconnectTarget)}
              onClose={() => {
                if (!isDisconnecting) setDisconnectTarget(null);
              }}
            >
              {disconnectTarget && (
                <div
                  className="fixed inset-0 z-[125] flex items-center justify-center bg-black/45 p-4 animate-in fade-in duration-150"
                  onClick={(e) => {
                    if (e.target === e.currentTarget && !isDisconnecting) setDisconnectTarget(null);
                  }}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="mcp-disconnect-title"
                    className="w-full max-w-md rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden text-[var(--text)] font-sans"
                  >
                    <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-sm border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                          {disconnectTarget.mode === 'single' ? (
                            <McpClientIcon
                              name={disconnectTarget.label}
                              clientId={disconnectTarget.clientId}
                              className="w-4 h-4"
                            />
                          ) : (
                            <Unplug className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <h3 id="mcp-disconnect-title" className="text-sm font-semibold truncate">
                          {disconnectTarget.mode === 'single'
                            ? `Disconnect ${disconnectTarget.label}?`
                            : `Disconnect all (${disconnectTarget.count}) apps?`}
                        </h3>
                      </div>
                      <button
                        type="button"
                        disabled={isDisconnecting}
                        onClick={() => setDisconnectTarget(null)}
                        className="p-1 rounded-sm text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer disabled:opacity-50"
                        aria-label="Cancel disconnect"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="px-5 py-4 space-y-2 text-xs text-[var(--muted)] leading-relaxed">
                      <p>
                        {disconnectTarget.mode === 'single' ? (
                          <>
                            <strong className="text-[var(--text)]">{disconnectTarget.label}</strong> will immediately lose access to your WriterMD MCP bridge.
                          </>
                        ) : (
                          <>
                            All <strong className="text-[var(--text)]">{disconnectTarget.count}</strong> connected AI apps will immediately lose access to your WriterMD MCP bridge.
                          </>
                        )}
                      </p>
                      <p>Any pending approval requests will be rejected. You can reconnect anytime by re-authorizing.</p>
                    </div>
                    <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--elevated)] flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isDisconnecting}
                        onClick={() => setDisconnectTarget(null)}
                        className="px-3.5 py-1.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--subtle)] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDisconnecting}
                        onClick={() => void handleConfirmDisconnect()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Unplug className="w-3.5 h-3.5" />
                        {isDisconnecting ? 'Disconnecting…' : 'Disconnect'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </ModalPortal>
          </>
        )}
      </main>
    </div>
  );
};
