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
  'Access-Control-Expose-Headers': 'WWW-Authenticate, Mcp-Session-Id',
};

export function resolvePublicOrigin(reqUrl: URL, supabaseUrl?: string | null): string {
  if (reqUrl.hostname === 'localhost' || reqUrl.hostname === '127.0.0.1') {
    return reqUrl.origin;
  }
  if (supabaseUrl) {
    try {
      return new URL(supabaseUrl).origin;
    } catch {
      // fall through to request host
    }
  }
  return `https://${reqUrl.host}`;
}

export const oauthNoStoreHeaders = {
  'Cache-Control': 'no-store',
  'Pragma': 'no-cache',
  'Referrer-Policy': 'no-referrer',
};

export function isAllowedRedirectUri(raw: string): URL | null {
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

export function isValidPkceChallenge(challenge: string): boolean {
  return /^[A-Za-z0-9\-_]{43,128}$/.test(challenge);
}

export function buildOAuthMetadata(oauthBaseUrl: string, appOrigin?: string): Record<string, unknown> {
  const origin = appOrigin ? appOrigin.replace(/\/+$/, '') : '';
  return {
    issuer: oauthBaseUrl,
    authorization_endpoint: `${oauthBaseUrl}/authorize`,
    token_endpoint: `${oauthBaseUrl}/token`,
    registration_endpoint: `${oauthBaseUrl}/register`,
    revocation_endpoint: `${oauthBaseUrl}/revoke`,
    ...(origin
      ? {
          logo_uri: `${origin}/logo.png`,
          service_documentation: `${origin}/mcp`,
        }
      : {}),
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mcp:read', 'mcp:write'],
  };
}

export function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...mcpCorsHeaders, ...extraHeaders, 'Content-Type': 'application/json' },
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
