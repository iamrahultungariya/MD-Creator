import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Trash2, X } from 'lucide-react';
import { db, type DocumentMetadata } from '../../db';
import { supabase } from '../../lib/supabase';
import { isDocumentMcpEligible } from '../../services/mcpBridgeService';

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

function defaultClientLabel(redirectUrl: URL | null): string {
  if (!redirectUrl) return 'Connected AI Client';
  const host = redirectUrl.hostname.toLowerCase();
  if (host === 'chatgpt.com' || host.endsWith('.chatgpt.com') || host.endsWith('openai.com')) {
    return 'ChatGPT';
  }
  if (host === 'claude.ai' || host.endsWith('.claude.ai')) {
    return 'Claude';
  }
  if (host === 'grok.com' || host.endsWith('.grok.com') || host === 'x.ai' || host.endsWith('.x.ai')) {
    return 'Grok';
  }
  if (host.includes('muse')) {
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

  const [clientLabel, setClientLabel] = useState(() => defaultClientLabel(redirectUrl));
  const [scopeMode, setScopeMode] = useState<'selected' | 'all_eligible'>('all_eligible');
  const [allowedActions, setAllowedActions] = useState<'read_only' | 'read_write'>('read_write');
  const [allowTrash, setAllowTrash] = useState(false);
  const [eligibleDocs, setEligibleDocs] = useState<DocumentMetadata[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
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
      <section className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4" />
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
    <section className="rounded-md border border-brand-200 dark:border-brand-900 bg-[var(--surface)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border)] bg-brand-50/50 dark:bg-brand-950/20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
          <img src="/logo.png" alt="WriterMD" className="w-5 h-5 rounded-sm object-contain" />
          Authorize AI app connection
        </div>
        <span className="text-[10px] font-mono text-[var(--muted)] truncate max-w-[200px]">
          {redirectUrl?.hostname}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          Choose what <span className="font-semibold text-[var(--text)]">{clientLabel || 'this client'}</span> can
          request through your WriterMD Live Bridge. Every search, read, edit, and Trash action still asks for
          explicit approval inside WriterMD.
        </p>

        <div className="space-y-1.5">
          <label className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
            Connection label
          </label>
          <input
            type="text"
            value={clientLabel}
            onChange={(e) => setClientLabel(e.target.value)}
            maxLength={60}
            className="w-full px-3 py-1.5 rounded-sm border border-[var(--border)] bg-[var(--elevated)] text-xs text-[var(--text)] focus:outline-none focus:border-brand-500"
            placeholder="ChatGPT"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
              Document scope
            </p>
            <div className="flex gap-1">
              {([
                ['all_eligible', 'All eligible'],
                ['selected', 'Selected docs'],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setScopeMode(mode)}
                  className={`flex-1 py-1 px-2 rounded-sm border font-medium transition-colors cursor-pointer ${
                    scopeMode === mode
                      ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
              Allowed actions
            </p>
            <div className="flex gap-1">
              {([
                ['read_only', 'Read only'],
                ['read_write', 'Read & edit'],
              ] as const).map(([perm, label]) => (
                <button
                  key={perm}
                  type="button"
                  onClick={() => setAllowedActions(perm)}
                  className={`flex-1 py-1 px-2 rounded-sm border font-medium transition-colors cursor-pointer ${
                    allowedActions === perm
                      ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {scopeMode === 'selected' && (
          <div className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] p-3 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
              Select eligible documents ({selectedDocIds.length} selected)
            </p>
            {eligibleDocs.length === 0 ? (
              <p className="text-[11px] text-[var(--muted)]">
                No eligible documents found in this browser yet. You can still authorize and add documents later.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto divide-y divide-[var(--border)] rounded-sm border border-[var(--border)] bg-[var(--surface)]">
                {eligibleDocs.map((doc) => (
                  <label
                    key={doc.id}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs hover:bg-[var(--elevated)] cursor-pointer"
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

        <label className="rounded-sm border border-[var(--border)] bg-[var(--elevated)] px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer">
          <div className="space-y-0.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] flex items-center gap-1">
              <Trash2 className="w-3 h-3" />
              Allow move to Trash
            </p>
            <p className="text-[10px] text-[var(--muted)]">Off by default. Permanent delete is never allowed.</p>
          </div>
          <input
            type="checkbox"
            checked={allowTrash}
            onChange={(e) => setAllowTrash(e.target.checked)}
            className="accent-[var(--color-brand-600)]"
          />
        </label>

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-sm px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={handleDeny}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            Deny
          </button>
          <button
            type="button"
            onClick={() => void handleAuthorize()}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {isSubmitting ? 'Authorizing…' : 'Authorize'}
          </button>
        </div>
      </div>
    </section>
  );
};
