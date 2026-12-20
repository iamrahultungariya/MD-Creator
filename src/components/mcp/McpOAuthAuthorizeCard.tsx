import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { db, type DocumentMetadata } from '../../db';
import { supabase } from '../../lib/supabase';
import { isDocumentMcpEligible } from '../../services/mcpBridgeService';
import { McpClientIcon } from './McpClientIcon';

interface McpOAuthAuthorizeCardProps {
  searchParams: URLSearchParams;
  supabaseUrl: string;
}

function isAllowedRedirectUri(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return parsed;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function defaultClientLabel(redirectUrl: URL | null, clientId = ''): string {
  const host = (redirectUrl?.hostname || '').toLowerCase();
  const idLower = clientId.toLowerCase();
  if (
    host === 'chatgpt.com' ||
    host.endsWith('.chatgpt.com') ||
    host.endsWith('openai.com') ||
    idLower.includes('chatgpt') ||
    idLower.includes('openai')
  ) {
    return 'ChatGPT';
  }
  if (host === 'claude.ai' || host.endsWith('.claude.ai') || idLower.includes('claude')) {
    return 'Claude';
  }
  if (host.includes('antigravity') || idLower.includes('antigravity') || idLower.includes('agy')) {
    return 'Antigravity';
  }
  if (
    host === 'gemini.google.com' ||
    host.endsWith('.google.com') ||
    idLower.includes('gemini')
  ) {
    return 'Gemini';
  }
  if (
    host === 'grok.com' ||
    host.endsWith('.grok.com') ||
    host === 'x.ai' ||
    host.endsWith('.x.ai') ||
    idLower.includes('grok')
  ) {
    return 'Grok';
  }
  if (host.includes('muse') || idLower.includes('muse')) {
    return 'Muse';
  }
  return 'Connected AI Client';
}

export const McpOAuthAuthorizeCard: React.FC<McpOAuthAuthorizeCardProps> = ({
  searchParams,
  supabaseUrl,
}) => {
  const clientId = searchParams.get('client_id')?.trim() || '';
  const redirectUriRaw = searchParams.get('redirect_uri')?.trim() || '';
  const codeChallenge = searchParams.get('code_challenge')?.trim() || '';
  const codeChallengeMethod = searchParams.get('code_challenge_method')?.trim() || '';
  const state = searchParams.get('state') || '';

  const redirectUrl = useMemo(() => isAllowedRedirectUri(redirectUriRaw), [redirectUriRaw]);
  const paramsValid = Boolean(
    clientId && redirectUrl && codeChallenge && codeChallengeMethod === 'S256',
  );

  const [clientLabel, setClientLabel] = useState(() => defaultClientLabel(redirectUrl, clientId));
  const [scopeMode, setScopeMode] = useState<'selected' | 'all_eligible'>('all_eligible');
  const [allowedActions, setAllowedActions] = useState<'read_only' | 'read_write'>('read_write');
  const [allowTrash, setAllowTrash] = useState(false);
  const [eligibleDocs, setEligibleDocs] = useState<DocumentMetadata[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [docSearch, setDocSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const all = await db.documents.toArray();
        const eligible = all
          .filter((d) => isDocumentMcpEligible(d))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        if (active) {
          setEligibleDocs(eligible);
        }
      } catch {
        // Ignore IndexedDB read errors; user can still authorize all_eligible
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return eligibleDocs;
    return eligibleDocs.filter((d) => (d.title || 'Untitled').toLowerCase().includes(q));
  }, [eligibleDocs, docSearch]);

  const toggleDoc = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId],
    );
  };

  const handleDeny = () => {
    if (!redirectUrl) return;
    const target = new URL(redirectUrl.toString());
    target.searchParams.set('error', 'access_denied');
    target.searchParams.set('error_description', 'User denied access in WriterMD.');
    if (state) target.searchParams.set('state', state);
    window.location.assign(target.toString());
  };

  const handleAuthorize = async () => {
    if (!paramsValid || !redirectUrl || !supabase) {
      setError('Authorization request is invalid or WriterMD auth is unavailable.');
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        setError('Your session expired. Please sign in again and retry.');
        setIsSubmitting(false);
        return;
      }

      const res = await fetch(`${supabaseUrl}/functions/v1/mcp-oauth/authorize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          client_id: clientId,
          client_label: clientLabel.trim() || defaultClientLabel(redirectUrl),
          redirect_uri: redirectUriRaw,
          code_challenge: codeChallenge,
          code_challenge_method: 'S256',
          scope_mode: scopeMode,
          allowed_actions: allowedActions,
          allow_trash: allowTrash,
          selected_doc_ids: scopeMode === 'selected' ? selectedDocIds : [],
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.code) {
        setError(payload?.error_description || payload?.error || 'Failed to authorize client.');
        setIsSubmitting(false);
        return;
      }

      const target = new URL(redirectUrl.toString());
      target.searchParams.set('code', String(payload.code));
      if (state) target.searchParams.set('state', state);
      window.location.assign(target.toString());
    } catch {
      setError('Network error while authorizing client. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (!paramsValid) {
    return (
      <section className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Invalid OAuth authorization request
        </div>
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          This link is missing required OAuth 2.1 + PKCE parameters (<code>client_id</code>, valid{' '}
          <code>redirect_uri</code>, <code>code_challenge</code>, and <code>code_challenge_method=S256</code>).
          Start the connection again from your AI client.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-brand-200 dark:border-brand-900/80 bg-[var(--surface)] shadow-lg overflow-hidden">
      {/* Polished Handshake Header */}
      <div className="px-5 py-5 border-b border-[var(--border)] bg-gradient-to-b from-brand-50/70 to-transparent dark:from-brand-950/30 dark:to-transparent flex flex-col items-center text-center gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-xs flex items-center justify-center">
            <img src="/logo.png" alt="WriterMD" className="w-7 h-7 rounded-sm object-contain" />
          </div>
          <ArrowLeftRight className="w-4 h-4 text-[var(--muted)]" />
          <div className="w-11 h-11 rounded-md border border-[var(--border)] bg-[var(--surface)] shadow-xs flex items-center justify-center text-[var(--text)]">
            <McpClientIcon name={clientLabel} clientId={`${clientId} ${redirectUrl?.hostname || ''}`} className="w-6 h-6" />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">
            Connect {clientLabel || 'AI Client'} to WriterMD
          </h2>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[var(--border)] bg-[var(--elevated)] text-[10px] font-mono text-[var(--muted)]">
            <Lock className="w-2.5 h-2.5 text-emerald-500" />
            <span>Redirect: {redirectUrl?.hostname}</span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4">
        <p className="text-xs text-[var(--muted)] leading-relaxed text-center max-w-lg mx-auto">
          Grant <strong className="text-[var(--text)]">{clientLabel || 'this client'}</strong> access to your
          WriterMD Live Bridge. Edits and Trash actions always require review; you can enable{' '}
          <strong className="text-[var(--text)]">Trust Reads</strong> anytime for faster lookups.
        </p>

        {/* Connection Label */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
            Connection name
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-[var(--muted)] pointer-events-none">
              <McpClientIcon name={clientLabel} clientId={`${clientId} ${redirectUrl?.hostname || ''}`} className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={clientLabel}
              onChange={(e) => setClientLabel(e.target.value)}
              maxLength={60}
              className="w-full pl-9 pr-3 py-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-brand-500 transition-colors"
              placeholder="ChatGPT"
            />
          </div>
        </div>

        {/* Permissions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
              Document scope
            </p>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-sm bg-[var(--surface)] border border-[var(--border)]">
              {([
                ['all_eligible', 'All eligible'],
                ['selected', 'Selected docs'],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setScopeMode(mode)}
                  className={`py-1.5 px-2 rounded-sm font-medium transition-colors cursor-pointer ${
                    scopeMode === mode
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
              Allowed actions
            </p>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-sm bg-[var(--surface)] border border-[var(--border)]">
              {([
                ['read_only', 'Read only'],
                ['read_write', 'Read & edit'],
              ] as const).map(([perm, label]) => (
                <button
                  key={perm}
                  type="button"
                  onClick={() => setAllowedActions(perm)}
                  className={`py-1.5 px-2 rounded-sm font-medium transition-colors cursor-pointer ${
                    allowedActions === perm
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Selected Docs Picker */}
        {scopeMode === 'selected' && (
          <div className="rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                Select documents ({selectedDocIds.length} selected)
              </p>
              {eligibleDocs.length > 0 && (
                <div className="relative w-44">
                  <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Filter titles…"
                    className="w-full pl-6 pr-2 py-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[11px] text-[var(--text)] focus:outline-none focus:border-brand-500"
                  />
                </div>
              )}
            </div>
            {filteredDocs.length === 0 ? (
              <p className="text-[11px] text-[var(--muted)]">
                {eligibleDocs.length === 0
                  ? 'No eligible documents found in this browser yet. You can authorize and add documents later.'
                  : 'No documents match your filter.'}
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto divide-y divide-[var(--border)] rounded-sm border border-[var(--border)] bg-[var(--surface)]">
                {filteredDocs.map((doc) => (
                  <label
                    key={doc.id}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs hover:bg-[var(--elevated)] cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(doc.id)}
                      onChange={() => toggleDoc(doc.id)}
                      className="accent-[var(--color-brand-600)]"
                    />
                    <span className="truncate text-[var(--text)]">{doc.title || 'Untitled'}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Trash Toggle */}
        <label className="rounded-md border border-[var(--border)] bg-[var(--elevated)] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:border-[var(--border-strong)] transition-colors">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold text-[var(--text)] flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-[var(--muted)]" />
              Allow move to Trash
            </p>
            <p className="text-[10px] text-[var(--muted)]">Off by default. Permanent delete is never available over MCP.</p>
          </div>
          <input
            type="checkbox"
            checked={allowTrash}
            onChange={(e) => setAllowTrash(e.target.checked)}
            className="accent-[var(--color-brand-600)] w-4 h-4 shrink-0"
          />
        </label>

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
          <span className="inline-flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            PKCE S256 · Revoke anytime in WriterMD MCP
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleDeny}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              Deny
            </button>
            <button
              type="button"
              onClick={() => void handleAuthorize()}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {isSubmitting ? 'Authorizing…' : 'Authorize & Connect'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
