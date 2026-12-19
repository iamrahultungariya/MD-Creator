// Shared cryptographic & expiry policy helpers for WriterMD MCP Edge Functions

export const INACTIVITY_EXPIRY_MS = 15 * 24 * 60 * 60 * 1000; // 15 days
export const REAUTH_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const REQUEST_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
export const ACCESS_TOKEN_TTL_SEC = 60 * 60; // 1 hour
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // capped by last_reauth_at

export const mcpCorsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, mcp-session-id',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
};

export function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...mcpCorsHeaders, 'Content-Type': 'application/json' },
  });
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Base64Url(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const binary = String.fromCharCode(...new Uint8Array(hash));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateOpaqueToken(prefix: string, byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  const binary = String.fromCharCode(...buf);
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${prefix}_${encoded}`;
}

export async function verifyPkceS256(verifier: string, expectedChallenge: string): Promise<boolean> {
  if (!verifier || verifier.length < 43 || verifier.length > 128) return false;
  const computed = await sha256Base64Url(verifier);
  if (computed.length !== expectedChallenge.length) return false;
  // Constant-time compare
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ expectedChallenge.charCodeAt(i);
  }
  return diff === 0;
}

export type ConnectionHealthCode =
  | 'ok'
  | 'paused'
  | 'disconnected'
  | 'expired_inactivity'
  | 'reauth_required';

export function evaluateConnectionHealth(
  conn: {
    status: string;
    last_reauth_at: string;
    last_used_at: string | null;
    created_at: string;
  },
  mcpEnabled: boolean,
  nowMs = Date.now(),
): ConnectionHealthCode {
  if (conn.status === 'disconnected') return 'disconnected';
  if (!mcpEnabled || conn.status === 'paused') return 'paused';

  const reauthAt = Date.parse(conn.last_reauth_at);
  if (Number.isNaN(reauthAt) || nowMs - reauthAt >= REAUTH_EXPIRY_MS) {
    return 'reauth_required';
  }

  const lastActivityRef = conn.last_used_at ? Date.parse(conn.last_used_at) : Date.parse(conn.created_at);
  if (!Number.isNaN(lastActivityRef) && nowMs - lastActivityRef >= INACTIVITY_EXPIRY_MS) {
    return 'expired_inactivity';
  }

  return 'ok';
}
