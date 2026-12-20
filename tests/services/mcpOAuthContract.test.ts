import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildOAuthMetadata,
  evaluateConnectionHealth,
  isAllowedRedirectUri,
  isValidPkceChallenge,
  sha256Base64Url,
  verifyPkceS256,
} from '../../supabase/functions/_shared/mcpCrypto';

describe('MCP OAuth contract & schema guards', () => {
  it('exposes same-domain OAuth endpoints for Muse/ChatGPT/Gemini/Grok', () => {
    const base = 'https://example.supabase.co/functions/v1/mcp-oauth';
    const meta = buildOAuthMetadata(base);
    assert.equal(meta.issuer, base);
    assert.equal(meta.authorization_endpoint, `${base}/authorize`);
    assert.equal(meta.token_endpoint, `${base}/token`);
    assert.equal(meta.registration_endpoint, `${base}/register`);
    assert.equal(meta.revocation_endpoint, `${base}/revoke`);
    assert.deepEqual(meta.code_challenge_methods_supported, ['S256']);
    assert.deepEqual(meta.token_endpoint_auth_methods_supported, ['none']);
  });

  it('validates redirect_uris safely (https or localhost http only)', () => {
    assert.notEqual(isAllowedRedirectUri('https://chatgpt.com/connector_platform_oauth_redirect'), null);
    assert.notEqual(isAllowedRedirectUri('http://localhost:3000/callback'), null);
    assert.notEqual(isAllowedRedirectUri('http://127.0.0.1:8787/cb'), null);
    assert.equal(isAllowedRedirectUri('http://evil.example.com/cb'), null);
    assert.equal(isAllowedRedirectUri('javascript:alert(1)'), null);
  });

  it('verifies PKCE S256 challenge and verifier end-to-end', async () => {
    const verifier = 'a'.repeat(48);
    const challenge = await sha256Base64Url(verifier);
    assert.equal(isValidPkceChallenge(challenge), true);
    assert.equal(await verifyPkceS256(verifier, challenge), true);
    assert.equal(await verifyPkceS256('b'.repeat(48), challenge), false);
  });

  it('enforces 15-day inactivity and 30-day fixed reauth clock', () => {
    const now = Date.now();
    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: new Date(now - 5 * 86_400_000).toISOString(),
          last_used_at: new Date(now - 2 * 86_400_000).toISOString(),
          created_at: new Date(now - 5 * 86_400_000).toISOString(),
        },
        true,
        now,
      ),
      'ok',
    );

    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: new Date(now - 20 * 86_400_000).toISOString(),
          last_used_at: new Date(now - 16 * 86_400_000).toISOString(),
          created_at: new Date(now - 20 * 86_400_000).toISOString(),
        },
        true,
        now,
      ),
      'expired_inactivity',
    );

    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: new Date(now - 31 * 86_400_000).toISOString(),
          last_used_at: new Date(now - 1 * 86_400_000).toISOString(),
          created_at: new Date(now - 31 * 86_400_000).toISOString(),
        },
        true,
        now,
      ),
      'reauth_required',
    );
  });

  it('guards against the mcp_oauth_codes .select("id") schema regression', () => {
    const oauthSource = readFileSync(
      resolve(process.cwd(), 'supabase/functions/mcp-oauth/index.ts'),
      'utf8',
    );
    assert.match(oauthSource, /\.from\('mcp_oauth_codes'\)/);
    assert.match(oauthSource, /\.select\('code_hash'\)/);
    assert.doesNotMatch(oauthSource, /\.from\('mcp_oauth_codes'\)[\s\S]{0,200}\.select\('id'\)/);
  });

  it('ensures every notifyNewRequest payload includes connection_id', () => {
    const serverSource = readFileSync(
      resolve(process.cwd(), 'supabase/functions/mcp-server/index.ts'),
      'utf8',
    );
    const calls = serverSource.match(/await notifyNewRequest\([\s\S]*?\}\);/g) ?? [];
    assert.ok(calls.length >= 8, `Expected at least 8 notifyNewRequest calls, found ${calls.length}`);
    for (const call of calls) {
      assert.match(call, /connection_id:\s*ctx\.connectionId/);
    }
  });
});
