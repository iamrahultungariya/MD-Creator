// WriterMD MCP OAuth 2.1 + PKCE (S256) Edge Function
// Supports: discovery metadata, authorize code issuance, token exchange/refresh, revoke.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  ACCESS_TOKEN_TTL_SEC,
  REFRESH_TOKEN_TTL_MS,
  buildOAuthMetadata,
  evaluateConnectionHealth,
  generateOpaqueToken,
  isAllowedRedirectUri,
  isValidPkceChallenge,
  jsonResponse,
  mcpCorsHeaders,
  oauthNoStoreHeaders,
  resolvePublicOrigin,
  sha256Hex,
  verifyPkceS256,
} from '../_shared/mcpCrypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: mcpCorsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'server_error', error_description: 'MCP OAuth is not configured.' }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const url = new URL(req.url);
  const path = url.pathname.replace(/^(?:\/functions\/v1)?\/mcp-oauth/, '') || '/';
  const publicOrigin = resolvePublicOrigin(url, supabaseUrl);
  const baseUrl = `${publicOrigin}/functions/v1/mcp-oauth`;
  const appOrigin = (Deno.env.get('WRITERMD_APP_URL') || 'https://writermd.vercel.app').replace(/\/+$/, '');

  // 1. OAuth 2.1 Authorization Server Metadata
  if (
    req.method === 'GET' &&
    (path === '/.well-known/oauth-authorization-server' ||
      path === '/.well-known/openid-configuration' ||
      path === '/metadata')
  ) {
    return jsonResponse(buildOAuthMetadata(baseUrl, appOrigin));
  }

  // 1b. RFC 7591 Dynamic Client Registration (public PKCE clients, e.g. ChatGPT)
  if (req.method === 'POST' && path === '/register') {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'invalid_client_metadata', error_description: 'Invalid JSON body.' }, 400);
    }

    const rawRedirects = (body as Record<string, unknown>).redirect_uris;
    const redirectUris = Array.isArray(rawRedirects)
      ? rawRedirects.filter((u): u is string => typeof u === 'string' && isAllowedRedirectUri(u) !== null)
      : [];

    if (redirectUris.length === 0) {
      return jsonResponse(
        { error: 'invalid_redirect_uri', error_description: 'At least one valid redirect_uri is required.' },
        400,
      );
    }

    const rawName = (body as Record<string, unknown>).client_name;
    const clientName = typeof rawName === 'string' && rawName.trim() ? rawName.trim().slice(0, 80) : 'MCP Client';
    const clientId = generateOpaqueToken('wmcp_client', 18);

    // Persist DCR client metadata so authorize/token flows can trace registered clients
    const { error: regErr } = await supabase.from('mcp_oauth_clients').insert({
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
    });
    if (regErr) {
      console.warn('[mcp-oauth] failed to persist DCR client:', regErr.message);
    }

    return jsonResponse(
      {
        client_id: clientId,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: 'mcp:read mcp:write',
      },
      201,
    );
  }

  // 1c. Same-domain OAuth Authorization Endpoint (redirects to WriterMD consent UI)
  // Required by clients like Muse that enforce same-domain authorization & token endpoints.
  if (req.method === 'GET' && path === '/authorize') {
    const redirectUri = url.searchParams.get('redirect_uri')?.trim() || '';
    if (!redirectUri || !isAllowedRedirectUri(redirectUri)) {
      return jsonResponse(
        { error: 'invalid_request', error_description: 'A valid https (or localhost) redirect_uri is required.' },
        400,
        oauthNoStoreHeaders,
      );
    }

    const clientId = url.searchParams.get('client_id')?.trim() || '';
    if (!clientId || clientId.length > 128) {
      return jsonResponse(
        { error: 'invalid_request', error_description: 'A valid client_id is required.' },
        400,
        oauthNoStoreHeaders,
      );
    }

    const codeChallenge = url.searchParams.get('code_challenge')?.trim() || '';
    const codeChallengeMethod = url.searchParams.get('code_challenge_method')?.trim() || '';
    if (!codeChallenge || codeChallengeMethod !== 'S256' || !isValidPkceChallenge(codeChallenge)) {
      return jsonResponse(
        { error: 'invalid_request', error_description: 'PKCE code_challenge with method S256 is required.' },
        400,
        oauthNoStoreHeaders,
      );
    }

    const target = new URL(`${appOrigin}/mcp`);
    url.searchParams.forEach((value, key) => {
      target.searchParams.set(key, value);
    });
    target.searchParams.set('oauth', 'authorize');

    return new Response(null, {
      status: 302,
      headers: {
        ...oauthNoStoreHeaders,
        Location: target.toString(),
      },
    });
  }

  // 2. Issue Authorization Code (called by authenticated WriterMD web UI after user consent)
  if (req.method === 'POST' && path === '/authorize') {
    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonResponse({ error: 'unauthorized', error_description: 'Sign in required.' }, 401);
    }

    const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt);
    if (authErr || !user) {
      return jsonResponse({ error: 'unauthorized', error_description: 'Invalid or expired session.' }, 401);
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return jsonResponse({ error: 'invalid_request', error_description: 'Invalid JSON body.' }, 400);
    }

    const {
      client_id,
      client_label,
      redirect_uri,
      code_challenge,
      code_challenge_method,
      scope_mode = 'selected',
      allowed_actions = 'read_write',
      allow_trash = false,
      selected_doc_ids = [],
      connection_id,
    } = body as Record<string, unknown>;

    if (
      typeof client_id !== 'string' ||
      client_id.trim().length === 0 ||
      client_id.trim().length > 128 ||
      typeof redirect_uri !== 'string' ||
      !isAllowedRedirectUri(redirect_uri.trim()) ||
      typeof code_challenge !== 'string' ||
      !isValidPkceChallenge(code_challenge.trim()) ||
      code_challenge_method !== 'S256'
    ) {
      return jsonResponse(
        { error: 'invalid_request', error_description: 'Valid client_id, https/localhost redirect_uri, PKCE code_challenge, and S256 method are required.' },
        400,
        oauthNoStoreHeaders,
      );
    }
    const normalizedClientId = client_id.trim();
    const normalizedRedirectUri = redirect_uri.trim();
    const normalizedCodeChallenge = code_challenge.trim();
    const normalizedClientLabel =
      typeof client_label === 'string' && client_label.trim()
        ? client_label.trim().slice(0, 80)
        : 'Connected AI Client';

    // Create or re-authorize connection with fresh last_reauth_at timestamp
    const nowIso = new Date().toISOString();
    let activeConnId: string;

    if (typeof connection_id === 'string' && connection_id.length > 0) {
      const { data: updated, error: updErr } = await supabase
        .from('mcp_connections')
        .update({
          client_label: normalizedClientLabel,
          scope_mode: scope_mode === 'all_eligible' ? 'all_eligible' : 'selected',
          allowed_actions: allowed_actions === 'read_only' ? 'read_only' : 'read_write',
          allow_trash: Boolean(allow_trash),
          status: 'connected',
          last_reauth_at: nowIso,
          revoked_at: null,
        })
        .eq('id', connection_id)
        .eq('user_id', user.id)
        .select('id')
        .single();
      if (updErr || !updated) {
        return jsonResponse({ error: 'invalid_request', error_description: 'Connection not found.' }, 404);
      }
      activeConnId = updated.id;
    } else {
      const { data: created, error: insErr } = await supabase
        .from('mcp_connections')
        .insert({
          user_id: user.id,
          client_id: normalizedClientId,
          client_label: normalizedClientLabel,
          scope_mode: scope_mode === 'all_eligible' ? 'all_eligible' : 'selected',
          allowed_actions: allowed_actions === 'read_only' ? 'read_only' : 'read_write',
          allow_trash: Boolean(allow_trash),
          status: 'connected',
          last_reauth_at: nowIso,
        })
        .select('id')
        .single();
      if (insErr || !created) {
        return jsonResponse({ error: 'server_error', error_description: 'Failed to create connection.' }, 500);
      }
      activeConnId = created.id;
    }

    // Ensure MCP settings row exists and is enabled
    await supabase.from('mcp_settings').upsert({
      user_id: user.id,
      enabled: true,
      updated_at: nowIso,
    }, { onConflict: 'user_id' });

    // Sync selected documents if scope_mode === 'selected'
    if (scope_mode === 'selected' && Array.isArray(selected_doc_ids)) {
      await supabase.from('mcp_connection_documents').delete().eq('connection_id', activeConnId).eq('user_id', user.id);
      const validIds = selected_doc_ids.filter((id): id is string => typeof id === 'string' && id.length > 0);
      if (validIds.length > 0) {
        await supabase.from('mcp_connection_documents').insert(
          validIds.map((doc_id) => ({ connection_id: activeConnId, user_id: user.id, doc_id })),
        );
      }
    }

    // Issue single-use authorization code
    const code = generateOpaqueToken('wmcp_code', 32);
    const codeHash = await sha256Hex(code);
    const { error: codeErr } = await supabase.from('mcp_oauth_codes').insert({
      code_hash: codeHash,
      user_id: user.id,
      connection_id: activeConnId,
      client_id: normalizedClientId,
      redirect_uri: normalizedRedirectUri,
      code_challenge: normalizedCodeChallenge,
      code_challenge_method: 'S256',
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });

    if (codeErr) {
      return jsonResponse({ error: 'server_error', error_description: 'Failed to store authorization code.' }, 500);
    }

    return jsonResponse({ code, connection_id: activeConnId, expires_in: 300 });
  }

  // 3. Token endpoint (authorization_code & refresh_token)
  if (req.method === 'POST' && path === '/token') {
    const contentType = req.headers.get('content-type') || '';
    let params: Record<string, string> = {};
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData();
      form.forEach((value, key) => { params[key] = String(value); });
    } else {
      params = await req.json().catch(() => ({}));
    }

    const grantType = params.grant_type;

    if (grantType === 'authorization_code') {
      const { code, code_verifier, redirect_uri, client_id } = params;
      if (!code || !code_verifier || !redirect_uri || !client_id) {
        return jsonResponse({ error: 'invalid_request', error_description: 'Missing required OAuth token parameters.' }, 400);
      }

      const codeHash = await sha256Hex(code);
      const { data: codeRow } = await supabase
        .from('mcp_oauth_codes')
        .select('*')
        .eq('code_hash', codeHash)
        .maybeSingle();

      if (!codeRow || codeRow.used_at || Date.parse(codeRow.expires_at) < Date.now()) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'Authorization code is invalid or expired.' }, 400);
      }
      if (codeRow.client_id !== client_id || codeRow.redirect_uri !== redirect_uri) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'Client or redirect URI mismatch.' }, 400);
      }

      const pkceOk = await verifyPkceS256(code_verifier, codeRow.code_challenge);
      if (!pkceOk) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'PKCE verification failed.' }, 400);
      }

      // Mark code used atomically (mcp_oauth_codes is keyed by code_hash, not id)
      const { data: marked, error: markErr } = await supabase
        .from('mcp_oauth_codes')
        .update({ used_at: new Date().toISOString() })
        .eq('code_hash', codeHash)
        .is('used_at', null)
        .select('code_hash')
        .maybeSingle();
      if (markErr) {
        console.error('[mcp-oauth] failed to consume authorization code:', markErr.message);
        return jsonResponse(
          { error: 'server_error', error_description: 'Failed to consume authorization code.' },
          500,
          oauthNoStoreHeaders,
        );
      }
      if (!marked) {
        return jsonResponse(
          { error: 'invalid_grant', error_description: 'Authorization code already used.' },
          400,
          oauthNoStoreHeaders,
        );
      }

      const accessToken = generateOpaqueToken('wmcp_at', 32);
      const refreshToken = generateOpaqueToken('wmcp_rt', 32);
      const [accessHash, refreshHash] = await Promise.all([sha256Hex(accessToken), sha256Hex(refreshToken)]);

      const { error: tokenInsErr } = await supabase.from('mcp_oauth_tokens').insert({
        user_id: codeRow.user_id,
        connection_id: codeRow.connection_id,
        access_token_hash: accessHash,
        refresh_token_hash: refreshHash,
        access_expires_at: new Date(Date.now() + ACCESS_TOKEN_TTL_SEC * 1000).toISOString(),
        refresh_expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString(),
      });
      if (tokenInsErr) {
        return jsonResponse(
          { error: 'server_error', error_description: 'Failed to issue access token.' },
          500,
          oauthNoStoreHeaders,
        );
      }

      return jsonResponse({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: ACCESS_TOKEN_TTL_SEC,
        refresh_token: refreshToken,
        scope: 'mcp:read mcp:write',
      }, 200, oauthNoStoreHeaders);
    }

    if (grantType === 'refresh_token') {
      const { refresh_token } = params;
      if (!refresh_token) {
        return jsonResponse({ error: 'invalid_request', error_description: 'refresh_token is required.' }, 400);
      }

      const refreshHash = await sha256Hex(refresh_token);
      const { data: tokenRow } = await supabase
        .from('mcp_oauth_tokens')
        .select('*')
        .eq('refresh_token_hash', refreshHash)
        .is('revoked_at', null)
        .maybeSingle();

      if (!tokenRow || Date.parse(tokenRow.refresh_expires_at) < Date.now()) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'Refresh token is invalid or expired.' }, 401);
      }

      // Enforce 15-day inactivity & fixed 30-day reauth rule (refresh does NOT reset last_reauth_at!)
      const [{ data: conn }, { data: settings }] = await Promise.all([
        supabase.from('mcp_connections').select('*').eq('id', tokenRow.connection_id).maybeSingle(),
        supabase.from('mcp_settings').select('enabled').eq('user_id', tokenRow.user_id).maybeSingle(),
      ]);

      if (!conn) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'Connection not found.' }, 401, oauthNoStoreHeaders);
      }
      if (params.client_id && conn.client_id && params.client_id !== conn.client_id) {
        return jsonResponse({ error: 'invalid_grant', error_description: 'Client ID mismatch.' }, 401, oauthNoStoreHeaders);
      }

      const health = evaluateConnectionHealth(conn, Boolean(settings?.enabled));
      if (health === 'reauth_required' || health === 'expired_inactivity' || health === 'disconnected') {
        await supabase.from('mcp_connections').update({ status: health }).eq('id', conn.id);
        return jsonResponse({
          error: 'invalid_grant',
          error_description:
            health === 'reauth_required'
              ? 'Reauthentication required (30-day security rule). Please sign in again in WriterMD.'
              : health === 'expired_inactivity'
                ? 'Connection expired after 15 days of inactivity. Please reconnect in WriterMD.'
                : 'Connection has been disconnected.',
        }, 401);
      }

      // Rotate access token
      const newAccessToken = generateOpaqueToken('wmcp_at', 32);
      const newAccessHash = await sha256Hex(newAccessToken);
      await supabase
        .from('mcp_oauth_tokens')
        .update({
          access_token_hash: newAccessHash,
          access_expires_at: new Date(Date.now() + ACCESS_TOKEN_TTL_SEC * 1000).toISOString(),
        })
        .eq('id', tokenRow.id);

      return jsonResponse({
        access_token: newAccessToken,
        token_type: 'Bearer',
        expires_in: ACCESS_TOKEN_TTL_SEC,
        scope: 'mcp:read mcp:write',
      }, 200, oauthNoStoreHeaders);
    }

    return jsonResponse({ error: 'unsupported_grant_type' }, 400);
  }

  // 4. Token revocation endpoint (RFC 7009: supports form-urlencoded & JSON)
  if (req.method === 'POST' && path === '/revoke') {
    const contentType = req.headers.get('content-type') || '';
    let token = '';
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData();
      const raw = form.get('token');
      token = typeof raw === 'string' ? raw : '';
    } else {
      const body = await req.json().catch(() => ({}));
      token = typeof body?.token === 'string' ? body.token : '';
    }
    if (token) {
      const hash = await sha256Hex(token);
      const { data: tokenRow } = await supabase
        .from('mcp_oauth_tokens')
        .update({ revoked_at: new Date().toISOString() })
        .or(`access_token_hash.eq.${hash},refresh_token_hash.eq.${hash}`)
        .select('connection_id')
        .maybeSingle();

      if (tokenRow?.connection_id) {
        await supabase
          .from('mcp_connections')
          .update({ status: 'disconnected', revoked_at: new Date().toISOString() })
          .eq('id', tokenRow.connection_id);
      }
    }
    return jsonResponse({ revoked: true });
  }

  return jsonResponse({ error: 'not_found' }, 404);
});
