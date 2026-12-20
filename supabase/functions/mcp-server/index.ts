// WriterMD MCP Server Edge Function (Phase 1 — Core Live Bridge)
// Protocol: Streamable HTTP JSON-RPC 2.0 (MCP)
// Privacy invariant: NEVER persists document content, search snippets, or diffs in Postgres or logs.

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  REQUEST_EXPIRY_MS,
  buildOAuthMetadata,
  evaluateConnectionHealth,
  jsonResponse,
  mcpCorsHeaders,
  resolvePublicOrigin,
  sha256Hex,
} from '../_shared/mcpCrypto.ts';
import { getWriterMdGuide, validateWriterMdBlock } from '../_shared/writermdGuide.ts';

interface AuthContext {
  userId: string;
  connectionId: string;
  clientLabel: string;
  scopeMode: 'selected' | 'all_eligible';
  allowedActions: 'read_only' | 'read_write';
  allowTrash: boolean;
  primaryDeviceId: string | null;
  trustReadUntil: string | null;
}

function isTrustReadActive(ctx: AuthContext): boolean {
  if (!ctx.trustReadUntil) return false;
  const expiresMs = Date.parse(ctx.trustReadUntil);
  return !Number.isNaN(expiresMs) && expiresMs > Date.now();
}

const PHASE1_TOOLS = [
  {
    name: 'search_documents',
    description:
      'Search eligible WriterMD documents within the user-selected scope. Strict privacy: always requires user approval in WriterMD before titles and matching snippets are returned.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query text' },
        request_id: { type: 'string', description: 'Optional approved request_id to retrieve results' },
      },
      required: ['query'],
    },
  },
  {
    name: 'request_document_read',
    description:
      'Request user approval in WriterMD to read a document or specific heading sections in one batched request. Supports Smart Context Mode (metadata, outline, snippet, section, full). Returns approval_required + request_id.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Document ID to read' },
        sections: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional heading titles to read. Omit for entire document.',
        },
        mode: {
          type: 'string',
          enum: ['metadata', 'outline', 'snippet', 'section', 'full'],
          description: 'Smart Context Mode depth (default: section if sections provided, else full).',
        },
      },
      required: ['doc_id'],
    },
  },
  {
    name: 'read_document',
    description:
      'Retrieve document content for a previously approved read request_id. Content is fetched live from the open WriterMD browser tab and is never saved on the server.',
    inputSchema: {
      type: 'object',
      properties: {
        request_id: { type: 'string', description: 'Approved request_id from request_document_read' },
      },
      required: ['request_id'],
    },
  },
  {
    name: 'get_request_status',
    description: 'Check the status of a pending, approved, rejected, expired, or consumed MCP approval request.',
    inputSchema: {
      type: 'object',
      properties: {
        request_id: { type: 'string', description: 'The MCP approval request ID' },
      },
      required: ['request_id'],
    },
  },
  {
    name: 'get_document_link',
    description: 'Return the direct WriterMD editor URL for a document ID.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Document ID' },
      },
      required: ['doc_id'],
    },
  },
  {
    name: 'create_document',
    description:
      'Propose creating a new local WriterMD document. Requires read_write permission and explicit user approval in WriterMD. Content is relayed ephemerally and never saved on WriterMD servers.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title for the new document' },
        content: { type: 'string', description: 'Initial Markdown content' },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'add_to_document',
    description:
      'Propose adding Markdown content to the beginning (automatically placed AFTER YAML frontmatter) or end of an existing document. Requires read_write permission and explicit approval.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Target document ID' },
        position: { type: 'string', enum: ['beginning', 'end'], description: 'Where to insert the content' },
        content: { type: 'string', description: 'Markdown content to insert' },
      },
      required: ['doc_id', 'position', 'content'],
    },
  },
  {
    name: 'propose_document_edits',
    description:
      'Propose heading-scoped before/after edits against a specific base_version_hash (SHA-256 from read_document). Requires read_write permission and explicit user approval with per-section review.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Target document ID' },
        base_version_hash: { type: 'string', description: 'Exact SHA-256 version_hash returned by read_document' },
        edits: {
          type: 'array',
          description: 'List of exact substring replacements to review and approve individually',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string', description: 'Section heading label' },
              original: { type: 'string', description: 'Exact original substring from the document' },
              replacement: { type: 'string', description: 'Proposed replacement Markdown' },
            },
            required: ['heading', 'original', 'replacement'],
          },
        },
      },
      required: ['doc_id', 'base_version_hash', 'edits'],
    },
  },
  {
    name: 'move_to_trash',
    description:
      'Request moving a single document to the WriterMD Trash (soft delete). Requires allow_trash permission (off by default) and explicit approval. Permanent delete is never available over MCP.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Single document ID to move to Trash' },
      },
      required: ['doc_id'],
    },
  },
  {
    name: 'get_writermd_guide',
    description:
      'Return WriterMD MCP syntax and workflow documentation for a specific topic (overview, chart, calculator, datatable, layout, mermaid, editing).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: ['overview', 'chart', 'calculator', 'datatable', 'layout', 'mermaid', 'editing'],
          description: 'Guide topic to fetch',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'validate_writermd_block',
    description:
      'Validate the syntax of a WriterMD chart, calculator, datatable, layout, or mermaid block before proposing it to the user.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['chart', 'calculator', 'datatable', 'layout', 'mermaid'],
          description: 'Block type to validate',
        },
        code: { type: 'string', description: 'Raw block contents (fences optional)' },
      },
      required: ['type', 'code'],
    },
  },
  {
    name: 'list_documents',
    description:
      'List eligible WriterMD documents (title, doc_id, snippet, tags, updated_at) within the user-selected scope. Requires user approval (or active 15-min Read-Only Session). Pass request_id to retrieve results after approval.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max documents to return (default 200, max 500)' },
        offset: { type: 'number', description: 'Pagination offset (default 0)' },
        tag: { type: 'string', description: 'Optional tag filter' },
        request_id: { type: 'string', description: 'Approved request_id to retrieve document list' },
      },
    },
  },
  {
    name: 'insert_live_block',
    description:
      'Validate and propose inserting a WriterMD live block (chart, calculator, datatable, layout, or mermaid) at the beginning (after YAML frontmatter) or end of a document. Rejects invalid syntax before notifying the user.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Target document ID' },
        type: {
          type: 'string',
          enum: ['chart', 'calculator', 'datatable', 'layout', 'mermaid'],
          description: 'Live block type',
        },
        code: { type: 'string', description: 'Block body (fences optional for chart/calculator/datatable/mermaid)' },
        position: { type: 'string', enum: ['beginning', 'end'], description: 'Where to insert (default: end)' },
      },
      required: ['doc_id', 'type', 'code'],
    },
  },
  {
    name: 'find_related_docs',
    description:
      'Find related eligible WriterMD documents by keyword/tag/title overlap with a target doc_id or topic. Requires user approval (or active 15-min Read-Only Session). Pass request_id to retrieve results after approval.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Target document ID to compare against' },
        topic: { type: 'string', description: 'Optional topic keywords if doc_id is omitted' },
        limit: { type: 'number', description: 'Max related docs to return (default 15, max 50)' },
        request_id: { type: 'string', description: 'Approved request_id to retrieve related documents' },
      },
    },
  },
  {
    name: 'get_document_outline',
    description:
      'Retrieve document headings, hierarchy, word count, section IDs, and interactive live block IDs (chart, calculator, datatable, layout, mermaid) without reading full body text. Pass request_id after approval (or active 15m Trust Reads).',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Document ID to inspect' },
        request_id: { type: 'string', description: 'Approved request_id to retrieve outline' },
      },
    },
  },
  {
    name: 'search_inside_document',
    description:
      'Search inside a single document for a keyword, phrase, or code snippet, returning matching line numbers, enclosing heading, and surrounding context lines. Pass request_id after approval (or active 15m Trust Reads).',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Document ID to search' },
        query: { type: 'string', description: 'Keyword or phrase to find' },
        context_lines: { type: 'number', description: 'Lines of surrounding context (default 2, max 6)' },
        request_id: { type: 'string', description: 'Approved request_id to retrieve matches' },
      },
    },
  },
  {
    name: 'read_multiple_documents',
    description:
      'Request reading up to 15 documents in ONE batched approval request. Supports Smart Context Mode per document (metadata, outline, snippet, section, full). Pass request_id after approval (or active 15m Trust Reads).',
    inputSchema: {
      type: 'object',
      properties: {
        docs: {
          type: 'array',
          description: 'List of documents to read (max 15)',
          items: {
            type: 'object',
            properties: {
              doc_id: { type: 'string' },
              sections: { type: 'array', items: { type: 'string' } },
              mode: { type: 'string', enum: ['metadata', 'outline', 'snippet', 'section', 'full'] },
            },
            required: ['doc_id'],
          },
        },
        request_id: { type: 'string', description: 'Approved request_id to retrieve batch results' },
      },
    },
  },
  {
    name: 'edit_live_block',
    description:
      'Update an existing chart, calculator, datatable, layout, or mermaid block by its unique block_id (from get_document_outline) and base_version_hash. Validates syntax BEFORE notifying the user. Always requires manual approval.',
    inputSchema: {
      type: 'object',
      properties: {
        doc_id: { type: 'string', description: 'Target document ID' },
        base_version_hash: { type: 'string', description: 'Exact SHA-256 version_hash from get_document_outline or read_document' },
        block_id: { type: 'string', description: 'Unique block ID from get_document_outline (e.g. blk_1)' },
        type: {
          type: 'string',
          enum: ['chart', 'calculator', 'datatable', 'layout', 'mermaid'],
          description: 'Live block type',
        },
        code: { type: 'string', description: 'Updated block body (fences optional for chart/calculator/datatable/mermaid)' },
      },
      required: ['doc_id', 'base_version_hash', 'block_id', 'type', 'code'],
    },
  },
];

const MAX_PROPOSAL_BYTES = 512 * 1024; // 512 KB relay fair-use guard

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

function mcpResult(id: string | number | null, result: Record<string, unknown>) {
  return jsonResponse({ jsonrpc: '2.0', id, result });
}

function mcpError(id: string | number | null, code: number, message: string, data?: Record<string, unknown>) {
  return jsonResponse({ jsonrpc: '2.0', id, error: { code, message, data } });
}

async function authenticateBearer(
  req: Request,
  supabase: SupabaseClient,
): Promise<{ ctx?: AuthContext; error?: string; status?: number }> {
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return { error: 'Missing Authorization Bearer token.', status: 401 };

  const tokenHash = await sha256Hex(token);
  const { data: tokenRow } = await supabase
    .from('mcp_oauth_tokens')
    .select('user_id, connection_id, access_expires_at, revoked_at')
    .eq('access_token_hash', tokenHash)
    .maybeSingle();

  if (!tokenRow || tokenRow.revoked_at || Date.parse(tokenRow.access_expires_at) < Date.now()) {
    return { error: 'Access token is invalid or expired.', status: 401 };
  }

  const [{ data: conn }, { data: settings }] = await Promise.all([
    supabase
      .from('mcp_connections')
      .select('*')
      .eq('id', tokenRow.connection_id)
      .eq('user_id', tokenRow.user_id)
      .maybeSingle(),
    supabase
      .from('mcp_settings')
      .select('enabled, primary_device_id')
      .eq('user_id', tokenRow.user_id)
      .maybeSingle(),
  ]);

  if (!conn) return { error: 'Connection not found.', status: 401 };

  const health = evaluateConnectionHealth(conn, Boolean(settings?.enabled));
  if (health !== 'ok') {
    if (health === 'expired_inactivity' || health === 'reauth_required') {
      await supabase.from('mcp_connections').update({ status: health }).eq('id', conn.id);
    }
    const messages: Record<string, string> = {
      paused: 'MCP is currently turned off in WriterMD. Ask the user to turn it back on.',
      disconnected: 'This connection has been disconnected by the user.',
      expired_inactivity: 'Connection expired after 15 days of inactivity. Ask the user to reconnect in WriterMD.',
      reauth_required: 'Reauthentication required (30-day security rule). Ask the user to sign in again in WriterMD.',
    };
    return { error: messages[health] || 'Connection unavailable.', status: 403 };
  }

  return {
    ctx: {
      userId: tokenRow.user_id,
      connectionId: conn.id,
      clientLabel: conn.client_label,
      scopeMode: conn.scope_mode,
      allowedActions: conn.allowed_actions,
      allowTrash: Boolean(conn.allow_trash),
      primaryDeviceId: settings?.primary_device_id ?? null,
      trustReadUntil: typeof conn.trust_read_until === 'string' ? conn.trust_read_until : null,
    },
  };
}

/**
 * Ephemeral Realtime Broadcast request/response to the user's open WriterMD leader tab.
 * Document content passes solely through the Realtime Broadcast channel — never stored in Postgres.
 */
async function fetchFromLiveBridge(
  supabase: SupabaseClient,
  userId: string,
  requestId: string,
  timeoutMs = 8000,
): Promise<{ ok: true; payload: unknown } | { ok: false; reason: string }> {
  const channelName = `mcp-bridge:${userId}`;
  const nonce = crypto.randomUUID();

  return await new Promise((resolve) => {
    let settled = false;
    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: false, ack: true } },
    });

    const cleanup = () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        // ignore cleanup error
      }
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        reason: 'WriterMD Bridge is disconnected or did not respond in time. Keep WriterMD open and connected, then retry.',
      });
    }, timeoutMs);

    channel
      .on('broadcast', { event: 'mcp:approved_result' }, ({ payload }) => {
        if (settled) return;
        if (payload?.request_id === requestId && payload?.nonce === nonce) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          if (payload.error) {
            resolve({ ok: false, reason: String(payload.error) });
          } else {
            resolve({ ok: true, payload: payload.data });
          }
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.send({
            type: 'broadcast',
            event: 'mcp:fetch_approved_result',
            payload: { request_id: requestId, nonce },
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          resolve({ ok: false, reason: 'Failed to connect to Live Bridge channel.' });
        }
      });
  });
}

async function notifyNewRequest(supabase: SupabaseClient, userId: string, payload: Record<string, unknown>) {
  const channel = supabase.channel(`mcp-bridge:${userId}`);
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      supabase.removeChannel(channel);
      resolve();
    }, 2500);
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.send({ type: 'broadcast', event: 'mcp:request_created', payload });
        clearTimeout(timer);
        supabase.removeChannel(channel);
        resolve();
      }
    });
  });
}

async function consumeApprovedRequest(
  supabase: SupabaseClient,
  requestId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('mcp_requests')
    .update({ status: 'consumed', consumed_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('status', 'approved')
    .select('id')
    .maybeSingle();
  return !error && Boolean(data);
}

async function bumpLastUsedAndLog(
  supabase: SupabaseClient,
  ctx: AuthContext,
  action: string,
  docId: string | null,
  outcome: 'allowed' | 'denied' | 'applied' | 'conflict' | 'expired' | 'error',
) {
  await Promise.all([
    outcome === 'allowed' || outcome === 'applied'
      ? supabase.from('mcp_connections').update({ last_used_at: new Date().toISOString() }).eq('id', ctx.connectionId)
      : Promise.resolve(),
    supabase.from('mcp_activity_log').insert({
      user_id: ctx.userId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      action,
      doc_id: docId,
      outcome,
    }),
  ]);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: mcpCorsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const appOrigin = (Deno.env.get('WRITERMD_APP_URL') || 'https://writermd.vercel.app').replace(/\/+$/, '');
  const reqUrl = new URL(req.url);
  const path = reqUrl.pathname.replace(/^(?:\/functions\/v1)?\/mcp-server/, '') || '/';
  const publicOrigin = resolvePublicOrigin(reqUrl, supabaseUrl);
  const serverUrl = `${publicOrigin}/functions/v1/mcp-server`;
  const oauthBaseUrl = `${publicOrigin}/functions/v1/mcp-oauth`;
  const resourceMetadataUrl = `${serverUrl}/.well-known/oauth-protected-resource`;
  const wwwAuthenticate = `Bearer realm="writermd-mcp", resource_metadata="${resourceMetadataUrl}", scope="mcp:read mcp:write"`;

  // RFC 9728 OAuth 2.0 Protected Resource Metadata (required for MCP OAuth auto-discovery)
  if (req.method === 'GET' && path.startsWith('/.well-known/oauth-protected-resource')) {
    return jsonResponse({
      resource: serverUrl,
      resource_name: 'WriterMD',
      logo_uri: `${appOrigin}/logo.png`,
      resource_documentation: `${appOrigin}/mcp`,
      authorization_servers: [oauthBaseUrl],
      bearer_methods_supported: ['header'],
      scopes_supported: ['mcp:read', 'mcp:write'],
    });
  }

  // OAuth 2.1 Authorization Server Metadata fallback on the MCP server origin/path
  if (
    req.method === 'GET' &&
    (path === '/.well-known/oauth-authorization-server' ||
      path === '/.well-known/openid-configuration')
  ) {
    return jsonResponse(buildOAuthMetadata(oauthBaseUrl, appOrigin));
  }

  if (req.method !== 'POST') {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (req.method === 'GET' && !authHeader.trim()) {
      return jsonResponse(
        { error: 'unauthorized', error_description: 'Missing Authorization Bearer token.' },
        401,
        { 'WWW-Authenticate': wwwAuthenticate },
      );
    }
    return jsonResponse({ error: 'Method not allowed. Use POST with JSON-RPC 2.0.' }, 405);
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'MCP server is not configured.' }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const auth = await authenticateBearer(req, supabase);
  if (!auth.ctx) {
    const status = auth.status || 401;
    return jsonResponse(
      { error: auth.error },
      status,
      status === 401 ? { 'WWW-Authenticate': wwwAuthenticate } : {},
    );
  }
  const ctx = auth.ctx;

  const rpc = await req.json().catch(() => null);
  if (!rpc || rpc.jsonrpc !== '2.0' || typeof rpc.method !== 'string') {
    return mcpError(null, -32600, 'Invalid JSON-RPC 2.0 request.');
  }
  const id = rpc.id ?? null;

  if (rpc.method === 'initialize') {
    return mcpResult(id, {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: {
        name: 'writermd-mcp',
        title: 'WriterMD',
        version: '4.1.0',
        websiteUrl: appOrigin,
        icons: [
          {
            src: `${appOrigin}/logo.png`,
            mimeType: 'image/png',
            sizes: ['512x512'],
          },
          {
            src: `${appOrigin}/apple-touch-icon.png`,
            mimeType: 'image/png',
            sizes: ['180x180'],
          },
          {
            src: `${appOrigin}/favicon-32x32.png`,
            mimeType: 'image/png',
            sizes: ['32x32'],
          },
        ],
      },
    });
  }

  // MCP JSON-RPC notifications (e.g. notifications/initialized) must return 202 Accepted, never -32601
  if (rpc.method.startsWith('notifications/')) {
    return new Response(null, { status: 202, headers: mcpCorsHeaders });
  }

  if (rpc.method === 'ping') {
    return mcpResult(id, {});
  }

  if (rpc.method === 'tools/list') {
    return mcpResult(id, { tools: PHASE1_TOOLS });
  }

  if (rpc.method !== 'tools/call') {
    return mcpError(id, -32601, `Unsupported method: ${rpc.method}`);
  }

  const toolName = rpc.params?.name;
  const args = (rpc.params?.arguments ?? {}) as Record<string, unknown>;

  // --- Tool: get_document_link ---
  if (toolName === 'get_document_link') {
    const docId = String(args.doc_id || '').trim();
    if (!docId) return mcpError(id, -32602, 'doc_id is required.');
    return mcpResult(id, {
      content: [{ type: 'text', text: `${appOrigin}/editor/${encodeURIComponent(docId)}` }],
    });
  }

  // --- Tool: get_request_status ---
  if (toolName === 'get_request_status') {
    const requestId = String(args.request_id || '').trim();
    if (!requestId) return mcpError(id, -32602, 'request_id is required.');

    const { data: reqRow } = await supabase
      .from('mcp_requests')
      .select('id, action, doc_id, status, expires_at, approved_at, consumed_at')
      .eq('id', requestId)
      .eq('user_id', ctx.userId)
      .eq('connection_id', ctx.connectionId)
      .maybeSingle();

    if (!reqRow) return mcpError(id, -32004, 'Approval request not found.');

    let effectiveStatus = reqRow.status;
    if (effectiveStatus === 'pending' && Date.parse(reqRow.expires_at) < Date.now()) {
      effectiveStatus = 'expired';
      await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
    }

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          request_id: reqRow.id,
          action: reqRow.action,
          doc_id: reqRow.doc_id,
          status: effectiveStatus,
          expires_at: reqRow.expires_at,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}`,
        }),
      }],
    });
  }

  // --- Tool: search_documents (Strict Option A) ---
  if (toolName === 'search_documents') {
    const query = String(args.query || '').trim();
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';

    // If caller provides an approved request_id, fetch live results
    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'search')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action) return mcpError(id, -32004, 'Search approval request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'search', null, 'expired');
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'expired', message: 'Search approval expired. Create a new search request.' }) }],
        });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              status: 'already_completed',
              request_id: reqRow.id,
              message: 'This approved search request was already completed (duplicate-action protection).',
            }),
          }],
        });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              status: reqRow.status,
              request_id: reqRow.id,
              approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}`,
              message: reqRow.status === 'pending' ? 'Search request pending approval. Open WriterMD to approve.' : `Search request is ${reqRow.status}.`,
            }),
          }],
        });
      }

      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
      if (!bridgeRes.ok) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: bridgeRes.reason }],
        });
      }

      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
        });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'search', null, 'allowed');
      return mcpResult(id, {
        content: [{ type: 'text', text: JSON.stringify({ status: 'ok', results: bridgeRes.payload }) }],
      });
    }

    if (!query) return mcpError(id, -32602, 'query is required.');

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const trustActive = isTrustReadActive(ctx);
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'search',
        request_meta: { query, client_label: ctx.clientLabel },
        status: trustActive ? 'approved' : 'pending',
        approved_at: trustActive ? new Date().toISOString() : null,
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create search approval request.');

    if (trustActive) {
      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, created.id);
      if (bridgeRes.ok) {
        await consumeApprovedRequest(supabase, created.id);
        await bumpLastUsedAndLog(supabase, ctx, 'search', null, 'allowed');
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'ok', results: bridgeRes.payload }) }],
        });
      }
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: bridgeRes.reason }],
      });
    }

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'search',
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      query,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Search request pending approval. Open WriterMD to approve sharing matching document titles and snippets.',
        }),
      }],
    });
  }

  // --- Tool: request_document_read ---
  if (toolName === 'request_document_read') {
    const docId = String(args.doc_id || '').trim();
    if (!docId) return mcpError(id, -32602, 'doc_id is required.');

    // Enforce selected scope server-side
    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }],
        });
      }
    }

    const sections = Array.isArray(args.sections)
      ? args.sections.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    const rawMode = typeof args.mode === 'string' ? args.mode.trim().toLowerCase() : '';
    const contextMode = ['metadata', 'outline', 'snippet', 'section', 'full'].includes(rawMode)
      ? rawMode
      : (sections.length > 0 ? 'section' : 'full');

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const trustActive = isTrustReadActive(ctx);
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'read',
        doc_id: docId,
        request_meta: { sections, context_mode: contextMode, client_label: ctx.clientLabel },
        status: trustActive ? 'approved' : 'pending',
        approved_at: trustActive ? new Date().toISOString() : null,
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create read approval request.');

    if (trustActive) {
      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, created.id);
      if (bridgeRes.ok) {
        await consumeApprovedRequest(supabase, created.id);
        await bumpLastUsedAndLog(supabase, ctx, 'read', docId, 'allowed');
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'ok', ...(bridgeRes.payload as Record<string, unknown>) }) }],
        });
      }
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: bridgeRes.reason }],
      });
    }

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'read',
      doc_id: docId,
      sections,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Read request pending approval. Open WriterMD to approve this request.',
        }),
      }],
    });
  }

  // --- Tool: read_document ---
  if (toolName === 'read_document') {
    const requestId = String(args.request_id || '').trim();
    if (!requestId) return mcpError(id, -32602, 'request_id is required.');

    const { data: reqRow } = await supabase
      .from('mcp_requests')
      .select('*')
      .eq('id', requestId)
      .eq('user_id', ctx.userId)
      .eq('connection_id', ctx.connectionId)
      .eq('action', 'read')
      .maybeSingle();

    if (!reqRow || reqRow.request_meta?.sub_action) return mcpError(id, -32004, 'Read approval request not found.');
    if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
      await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
      await bumpLastUsedAndLog(supabase, ctx, 'read', reqRow.doc_id, 'expired');
      return mcpResult(id, {
        content: [{ type: 'text', text: JSON.stringify({ status: 'expired', message: 'Approval expired. Create a new read request.' }) }],
      });
    }
    if (reqRow.status === 'consumed') {
      return mcpResult(id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            status: 'already_completed',
            request_id: reqRow.id,
            message: 'This approved read request was already completed (duplicate-action protection).',
          }),
        }],
      });
    }
    if (reqRow.status !== 'approved') {
      return mcpResult(id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            status: reqRow.status,
            request_id: reqRow.id,
            approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}`,
            message: reqRow.status === 'pending' ? 'Read request pending approval. Open WriterMD to approve.' : `Read request is ${reqRow.status}.`,
          }),
        }],
      });
    }

    const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
    if (!bridgeRes.ok) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: bridgeRes.reason }],
      });
    }

    if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
      return mcpResult(id, {
        content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
      });
    }
    await bumpLastUsedAndLog(supabase, ctx, 'read', reqRow.doc_id, 'allowed');
    return mcpResult(id, {
      content: [{ type: 'text', text: JSON.stringify({ status: 'ok', document: bridgeRes.payload }) }],
    });
  }

  // --- Tool: get_writermd_guide (Phase 3) ---
  if (toolName === 'get_writermd_guide') {
    const topic = String(args.topic || 'overview');
    const guide = getWriterMdGuide(topic);
    if (!guide.ok) {
      return mcpResult(id, { isError: true, content: [{ type: 'text', text: guide.error }] });
    }
    return mcpResult(id, {
      content: [{ type: 'text', text: guide.content }],
    });
  }

  // --- Tool: validate_writermd_block (Phase 3) ---
  if (toolName === 'validate_writermd_block') {
    const type = String(args.type || '');
    const code = String(args.code ?? '');
    const validation = validateWriterMdBlock(type, code);
    return mcpResult(id, {
      content: [{ type: 'text', text: JSON.stringify(validation) }],
    });
  }

  // --- Tool: list_documents (Metadata index, uses action='search' + sub_action='list') ---
  if (toolName === 'list_documents') {
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';
    const limit = Math.min(Math.max(Number(args.limit) || 200, 1), 500);
    const offset = Math.max(Number(args.offset) || 0, 0);
    const tag = typeof args.tag === 'string' ? args.tag.trim() : '';

    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'search')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action !== 'list') return mcpError(id, -32004, 'List approval request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'list_documents', null, 'expired');
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'expired', message: 'List approval expired. Create a new request.' }) }],
        });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
        });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              status: reqRow.status,
              request_id: reqRow.id,
              approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}`,
              message: reqRow.status === 'pending' ? 'Document list request pending approval. Open WriterMD to approve.' : `Request is ${reqRow.status}.`,
            }),
          }],
        });
      }

      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
      if (!bridgeRes.ok) {
        return mcpResult(id, { isError: true, content: [{ type: 'text', text: bridgeRes.reason }] });
      }
      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
        });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'list_documents', null, 'allowed');
      return mcpResult(id, {
        content: [{ type: 'text', text: JSON.stringify({ status: 'ok', documents: bridgeRes.payload }) }],
      });
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'search',
        request_meta: {
          sub_action: 'list',
          limit,
          offset,
          tag: tag || undefined,
          client_label: ctx.clientLabel,
        },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create document list request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'search',
      sub_action: 'list',
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Document list request sent to WriterMD. Approve it (or wait for Read-Only Session auto-approve), then call list_documents with request_id.',
        }),
      }],
    });
  }

  // --- Tool: find_related_docs (uses action='search' + sub_action='related') ---
  if (toolName === 'find_related_docs') {
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';
    const docId = typeof args.doc_id === 'string' ? args.doc_id.trim() : '';
    const topic = typeof args.topic === 'string' ? args.topic.trim() : '';
    const limit = Math.min(Math.max(Number(args.limit) || 15, 1), 50);

    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'search')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action !== 'related') return mcpError(id, -32004, 'Related-docs approval request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'find_related_docs', reqRow.doc_id, 'expired');
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'expired', message: 'Request expired. Create a new request.' }) }],
        });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
        });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              status: reqRow.status,
              request_id: reqRow.id,
              approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}`,
              message: reqRow.status === 'pending' ? 'Related-docs request pending approval. Open WriterMD to approve.' : `Request is ${reqRow.status}.`,
            }),
          }],
        });
      }

      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
      if (!bridgeRes.ok) {
        return mcpResult(id, { isError: true, content: [{ type: 'text', text: bridgeRes.reason }] });
      }
      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }],
        });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'find_related_docs', reqRow.doc_id, 'allowed');
      return mcpResult(id, {
        content: [{ type: 'text', text: JSON.stringify({ status: 'ok', related: bridgeRes.payload }) }],
      });
    }

    if (!docId && !topic) {
      return mcpError(id, -32602, 'Provide either doc_id or topic.');
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'search',
        doc_id: docId || null,
        request_meta: {
          sub_action: 'related',
          query: topic || undefined,
          limit,
          client_label: ctx.clientLabel,
        },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create related-docs request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'search',
      sub_action: 'related',
      doc_id: docId || null,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Related-documents request sent to WriterMD. Approve it, then call find_related_docs with request_id.',
        }),
      }],
    });
  }

  // --- Tool: insert_live_block (Validated one-shot live block proposal) ---
  if (toolName === 'insert_live_block') {
    if (ctx.allowedActions !== 'read_write') {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'This connection is set to Read only. Ask the user to enable Read and edit in WriterMD MCP.' }],
      });
    }
    const docId = String(args.doc_id || '').trim();
    const blockType = String(args.type || '').trim().toLowerCase();
    const rawCode = String(args.code ?? '').trim();
    const position = args.position === 'beginning' ? 'beginning' : 'end';
    if (!docId || !blockType || !rawCode) {
      return mcpError(id, -32602, 'doc_id, type, and code are required.');
    }

    const validation = validateWriterMdBlock(blockType, rawCode);
    if (!validation.valid) {
      return mcpResult(id, {
        isError: true,
        content: [{
          type: 'text',
          text: JSON.stringify({
            status: 'validation_failed',
            type: blockType,
            errors: validation.errors,
            warnings: validation.warnings,
            message: 'Fix the block syntax errors and retry insert_live_block.',
          }),
        }],
      });
    }

    const cleanedBody = rawCode
      .replace(/^```[a-zA-Z0-9_-]*\s*\r?\n/, '')
      .replace(/\r?\n```\s*$/, '');
    const formattedBlock = blockType === 'layout'
      ? cleanedBody
      : `\`\`\`${blockType}\n${cleanedBody}\n\`\`\``;

    if (byteLength(formattedBlock) > MAX_PROPOSAL_BYTES) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'Live block exceeds the 512 KB relay size limit.' }],
      });
    }

    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }],
        });
      }
    }

    const action = position === 'beginning' ? 'prepend' : 'append';
    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action,
        doc_id: docId,
        request_meta: {
          sub_action: 'live_block',
          block_type: blockType,
          position,
          client_label: ctx.clientLabel,
        },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create live block proposal.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action,
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: { kind: action, position, addition: formattedBlock, block_type: blockType },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          type: blockType,
          warnings: validation.warnings,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: `Validated ${blockType} block proposal sent to WriterMD. Open WriterMD to review and approve.`,
        }),
      }],
    });
  }

  // --- Tool: get_document_outline (P0 — action='read', sub_action='outline') ---
  if (toolName === 'get_document_outline') {
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';
    const docId = String(args.doc_id || '').trim();

    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'read')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action !== 'outline') return mcpError(id, -32004, 'Outline approval request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'get_document_outline', reqRow.doc_id, 'expired');
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'expired' }) }] });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: reqRow.status, request_id: reqRow.id, approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}` }) }],
        });
      }
      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
      if (!bridgeRes.ok) return mcpResult(id, { isError: true, content: [{ type: 'text', text: bridgeRes.reason }] });
      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'get_document_outline', reqRow.doc_id, 'allowed');
      return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'ok', outline: bridgeRes.payload }) }] });
    }

    if (!docId) return mcpError(id, -32602, 'doc_id is required.');
    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, { isError: true, content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }] });
      }
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'read',
        doc_id: docId,
        request_meta: { sub_action: 'outline', client_label: ctx.clientLabel },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (insErr || !created) return mcpError(id, -32000, 'Failed to create outline request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'read',
      sub_action: 'outline',
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Outline request sent to WriterMD. Approve it (or wait for 15m Trust Reads), then call get_document_outline with request_id.',
        }),
      }],
    });
  }

  // --- Tool: search_inside_document (P0 — action='read', sub_action='search_in_doc') ---
  if (toolName === 'search_inside_document') {
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';
    const docId = String(args.doc_id || '').trim();
    const query = String(args.query || '').trim();
    const contextLines = Math.min(Math.max(Number(args.context_lines ?? 2), 0), 6);

    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'read')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action !== 'search_in_doc') return mcpError(id, -32004, 'In-document search request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'search_inside_document', reqRow.doc_id, 'expired');
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'expired' }) }] });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: reqRow.status, request_id: reqRow.id, approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}` }) }],
        });
      }
      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id);
      if (!bridgeRes.ok) return mcpResult(id, { isError: true, content: [{ type: 'text', text: bridgeRes.reason }] });
      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'search_inside_document', reqRow.doc_id, 'allowed');
      return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'ok', result: bridgeRes.payload }) }] });
    }

    if (!docId || !query) return mcpError(id, -32602, 'doc_id and query are required.');
    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, { isError: true, content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }] });
      }
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'read',
        doc_id: docId,
        request_meta: { sub_action: 'search_in_doc', query, context_lines: contextLines, client_label: ctx.clientLabel },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (insErr || !created) return mcpError(id, -32000, 'Failed to create in-document search request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'read',
      sub_action: 'search_in_doc',
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'In-document search request sent to WriterMD. Approve it, then call search_inside_document with request_id.',
        }),
      }],
    });
  }

  // --- Tool: read_multiple_documents (P0 — single batched approval, action='read', sub_action='batch_read') ---
  if (toolName === 'read_multiple_documents') {
    const requestId = typeof args.request_id === 'string' ? args.request_id.trim() : '';

    if (requestId) {
      const { data: reqRow } = await supabase
        .from('mcp_requests')
        .select('*')
        .eq('id', requestId)
        .eq('user_id', ctx.userId)
        .eq('connection_id', ctx.connectionId)
        .eq('action', 'read')
        .maybeSingle();

      if (!reqRow || reqRow.request_meta?.sub_action !== 'batch_read') return mcpError(id, -32004, 'Batch read request not found.');
      if (Date.parse(reqRow.expires_at) < Date.now() && reqRow.status !== 'consumed') {
        await supabase.from('mcp_requests').update({ status: 'expired' }).eq('id', reqRow.id);
        await bumpLastUsedAndLog(supabase, ctx, 'read_multiple_documents', null, 'expired');
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'expired' }) }] });
      }
      if (reqRow.status === 'consumed') {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      if (reqRow.status !== 'approved') {
        return mcpResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ status: reqRow.status, request_id: reqRow.id, approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(reqRow.id)}` }) }],
        });
      }
      const bridgeRes = await fetchFromLiveBridge(supabase, ctx.userId, reqRow.id, 12000);
      if (!bridgeRes.ok) return mcpResult(id, { isError: true, content: [{ type: 'text', text: bridgeRes.reason }] });
      if (!(await consumeApprovedRequest(supabase, reqRow.id))) {
        return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'already_completed', request_id: reqRow.id }) }] });
      }
      await bumpLastUsedAndLog(supabase, ctx, 'read_multiple_documents', null, 'allowed');
      return mcpResult(id, { content: [{ type: 'text', text: JSON.stringify({ status: 'ok', documents: bridgeRes.payload }) }] });
    }

    const rawDocs = Array.isArray(args.docs) ? args.docs : [];
    const batchDocs = rawDocs
      .slice(0, 15)
      .map((entry) => {
        const rec = (entry ?? {}) as Record<string, unknown>;
        const docId = String(rec.doc_id || '').trim();
        const sections = Array.isArray(rec.sections)
          ? rec.sections.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : undefined;
        const rawMode = typeof rec.mode === 'string' ? rec.mode.trim().toLowerCase() : '';
        const mode = ['metadata', 'outline', 'snippet', 'section', 'full'].includes(rawMode) ? rawMode : undefined;
        return { doc_id: docId, ...(sections?.length ? { sections } : {}), ...(mode ? { mode } : {}) };
      })
      .filter((d) => d.doc_id.length > 0);

    if (batchDocs.length === 0) return mcpError(id, -32602, 'docs must be a non-empty array of { doc_id, sections?, mode? }.');

    // Enforce selected scope server-side for every requested document in the batch
    if (ctx.scopeMode === 'selected') {
      const requestedIds = batchDocs.map((d) => d.doc_id);
      const { data: allowedRows } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .in('doc_id', requestedIds);
      const allowedSet = new Set((allowedRows ?? []).map((r) => r.doc_id));
      const unauthorized = requestedIds.filter((docId) => !allowedSet.has(docId));
      if (unauthorized.length > 0) {
        return mcpResult(id, {
          isError: true,
          content: [{
            type: 'text',
            text: `One or more documents are outside your selected scope: ${unauthorized.join(', ')}`,
          }],
        });
      }
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'read',
        request_meta: { sub_action: 'batch_read', batch_docs: batchDocs, client_label: ctx.clientLabel },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (insErr || !created) return mcpError(id, -32000, 'Failed to create batch read request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'read',
      sub_action: 'batch_read',
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          count: batchDocs.length,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: `Batch read request (${batchDocs.length} docs) sent to WriterMD. Approve it once, then call read_multiple_documents with request_id.`,
        }),
      }],
    });
  }

  // --- Tool: edit_live_block (P0 — action='edit', sub_action='edit_live_block') ---
  if (toolName === 'edit_live_block') {
    if (ctx.allowedActions !== 'read_write') {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'This connection is set to Read only. Ask the user to enable Read and edit in WriterMD MCP.' }],
      });
    }
    const docId = String(args.doc_id || '').trim();
    const baseVersionHash = String(args.base_version_hash || '').trim();
    const blockId = String(args.block_id || '').trim();
    const blockType = String(args.type || '').trim().toLowerCase();
    const rawCode = String(args.code ?? '').trim();
    if (!docId || !baseVersionHash || !blockId || !blockType || !rawCode) {
      return mcpError(id, -32602, 'doc_id, base_version_hash, block_id, type, and code are required.');
    }

    const validation = validateWriterMdBlock(blockType, rawCode);
    if (!validation.valid) {
      return mcpResult(id, {
        isError: true,
        content: [{
          type: 'text',
          text: JSON.stringify({
            status: 'validation_failed',
            block_id: blockId,
            type: blockType,
            errors: validation.errors,
            warnings: validation.warnings,
            message: 'Fix the block syntax errors and retry edit_live_block.',
          }),
        }],
      });
    }

    const cleanedBody = rawCode
      .replace(/^```[a-zA-Z0-9_-]*\s*\r?\n/, '')
      .replace(/\r?\n```\s*$/, '');
    const formattedBlock = blockType === 'layout'
      ? cleanedBody
      : `\`\`\`${blockType}\n${cleanedBody}\n\`\`\``;

    if (byteLength(formattedBlock) > MAX_PROPOSAL_BYTES) {
      return mcpResult(id, { isError: true, content: [{ type: 'text', text: 'Live block exceeds the 512 KB relay size limit.' }] });
    }

    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, { isError: true, content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }] });
      }
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'edit',
        doc_id: docId,
        base_version_hash: baseVersionHash,
        request_meta: {
          sub_action: 'edit_live_block',
          block_id: blockId,
          block_type: blockType,
          client_label: ctx.clientLabel,
        },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (insErr || !created) return mcpError(id, -32000, 'Failed to create live block edit proposal.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'edit',
      sub_action: 'edit_live_block',
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: {
        kind: 'edit_live_block',
        base_version_hash: baseVersionHash,
        block_id: blockId,
        block_type: blockType,
        replacement: formattedBlock,
      },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          block_id: blockId,
          type: blockType,
          warnings: validation.warnings,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: `Validated update for ${blockId} (${blockType}) sent to WriterMD. Open WriterMD to review and approve.`,
        }),
      }],
    });
  }

  // --- Tool: create_document (Phase 2 — zero-DB-content) ---
  if (toolName === 'create_document') {
    if (ctx.allowedActions !== 'read_write') {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'This connection is set to Read only. Ask the user to enable Read and edit in WriterMD MCP.' }],
      });
    }
    const title = String(args.title || '').trim();
    const content = String(args.content ?? '');
    if (!title) return mcpError(id, -32602, 'title is required.');
    if (byteLength(content) > MAX_PROPOSAL_BYTES) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'Proposed document content exceeds the 512 KB relay size limit.' }],
      });
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'create',
        request_meta: { client_label: ctx.clientLabel },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create document proposal.');

    // Proposal content delivered ONLY via ephemeral Realtime Broadcast — never stored in Postgres.
    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'create',
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: { kind: 'create', title, content },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Document creation proposal sent to WriterMD. Open WriterMD to review and approve.',
        }),
      }],
    });
  }

  // --- Tool: add_to_document (Phase 2 — zero-DB-content) ---
  if (toolName === 'add_to_document') {
    if (ctx.allowedActions !== 'read_write') {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'This connection is set to Read only. Ask the user to enable Read and edit in WriterMD MCP.' }],
      });
    }
    const docId = String(args.doc_id || '').trim();
    const position = args.position === 'beginning' ? 'beginning' : args.position === 'end' ? 'end' : null;
    const addition = String(args.content ?? '');
    if (!docId || !position || !addition.trim()) {
      return mcpError(id, -32602, 'doc_id, position ("beginning" | "end"), and content are required.');
    }
    if (byteLength(addition) > MAX_PROPOSAL_BYTES) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'Content addition exceeds the 512 KB relay size limit.' }],
      });
    }

    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }],
        });
      }
    }

    const action = position === 'beginning' ? 'prepend' : 'append';
    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action,
        doc_id: docId,
        request_meta: { client_label: ctx.clientLabel, position },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create add-content proposal.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action,
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: { kind: action, position, addition },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: `Add-to-${position} request sent to WriterMD. Open WriterMD to review and approve.`,
        }),
      }],
    });
  }

  // --- Tool: propose_document_edits (Phase 2 — zero-DB-content) ---
  if (toolName === 'propose_document_edits') {
    if (ctx.allowedActions !== 'read_write') {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'This connection is set to Read only. Ask the user to enable Read and edit in WriterMD MCP.' }],
      });
    }
    const docId = String(args.doc_id || '').trim();
    const baseVersionHash = String(args.base_version_hash || '').trim();
    const rawEdits = Array.isArray(args.edits) ? args.edits : [];
    if (!docId || !baseVersionHash || rawEdits.length === 0) {
      return mcpError(id, -32602, 'doc_id, base_version_hash, and non-empty edits array are required.');
    }

    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }],
        });
      }
    }

    const edits = rawEdits
      .map((e, idx) => ({
        id: `edit_${idx + 1}`,
        heading: String((e as Record<string, unknown>)?.heading || `Section ${idx + 1}`),
        original: String((e as Record<string, unknown>)?.original ?? ''),
        replacement: String((e as Record<string, unknown>)?.replacement ?? ''),
      }))
      .filter((e) => e.original.length > 0);

    if (edits.length === 0) {
      return mcpError(id, -32602, 'Each edit must include a non-empty "original" substring.');
    }
    const totalEditBytes = byteLength(JSON.stringify(edits));
    if (totalEditBytes > MAX_PROPOSAL_BYTES) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'Edit proposal exceeds the 512 KB relay size limit.' }],
      });
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'edit',
        doc_id: docId,
        base_version_hash: baseVersionHash,
        request_meta: {
          client_label: ctx.clientLabel,
          section_count: edits.length,
          sections: edits.map((e) => e.heading),
        },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create edit proposal.');

    // Diffs & original/replacement text pass ONLY via ephemeral Realtime Broadcast — never persisted in Postgres.
    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'edit',
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: { kind: 'edit', base_version_hash: baseVersionHash, edits },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: `Edit proposal (${edits.length} section${edits.length === 1 ? '' : 's'}) sent to WriterMD. Open WriterMD to review diffs and approve.`,
        }),
      }],
    });
  }

  // --- Tool: move_to_trash (Phase 2 — single doc soft-delete only) ---
  if (toolName === 'move_to_trash') {
    if (!ctx.allowTrash) {
      return mcpResult(id, {
        isError: true,
        content: [{ type: 'text', text: 'Trash permission is disabled for this connection. Ask the user to enable "Allow move to Trash" in WriterMD MCP.' }],
      });
    }
    const docId = String(args.doc_id || '').trim();
    if (!docId) return mcpError(id, -32602, 'doc_id is required.');

    if (ctx.scopeMode === 'selected') {
      const { data: allowedDoc } = await supabase
        .from('mcp_connection_documents')
        .select('doc_id')
        .eq('connection_id', ctx.connectionId)
        .eq('doc_id', docId)
        .maybeSingle();
      if (!allowedDoc) {
        return mcpResult(id, {
          isError: true,
          content: [{ type: 'text', text: 'Document access removed or outside selected scope.' }],
        });
      }
    }

    const expiresAt = new Date(Date.now() + REQUEST_EXPIRY_MS).toISOString();
    const { data: created, error: insErr } = await supabase
      .from('mcp_requests')
      .insert({
        user_id: ctx.userId,
        connection_id: ctx.connectionId,
        action: 'trash',
        doc_id: docId,
        request_meta: { client_label: ctx.clientLabel },
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (insErr || !created) return mcpError(id, -32000, 'Failed to create trash request.');

    await notifyNewRequest(supabase, ctx.userId, {
      request_id: created.id,
      action: 'trash',
      doc_id: docId,
      connection_id: ctx.connectionId,
      client_label: ctx.clientLabel,
      expires_at: expiresAt,
      proposal: { kind: 'trash' },
    });

    return mcpResult(id, {
      content: [{
        type: 'text',
        text: JSON.stringify({
          status: 'approval_required',
          request_id: created.id,
          expires_at: expiresAt,
          approval_url: `${appOrigin}/mcp?request=${encodeURIComponent(created.id)}`,
          message: 'Move-to-Trash request sent to WriterMD. Open WriterMD to confirm.',
        }),
      }],
    });
  }

  return mcpError(id, -32601, `Unknown tool: ${toolName}`);
});
