import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContentHash,
  extractSectionsFromMarkdown,
  isDocumentMcpEligible,
} from '../../src/services/mcpBridgeService';
import {
  INACTIVITY_EXPIRY_MS,
  REAUTH_EXPIRY_MS,
  evaluateConnectionHealth,
} from '../../supabase/functions/_shared/mcpCrypto';

describe('WriterMD MCP Phase 1 Core Helpers', () => {
  it('excludes local-only, AI-excluded, and trashed documents', () => {
    assert.equal(isDocumentMcpEligible({}), true);
    assert.equal(isDocumentMcpEligible({ isLocalOnly: false, isAiExcluded: false, isDeleted: false }), true);
    assert.equal(isDocumentMcpEligible({ isLocalOnly: true }), false);
    assert.equal(isDocumentMcpEligible({ isAiExcluded: true }), false);
    assert.equal(isDocumentMcpEligible({ isDeleted: true }), false);
  });

  it('extracts requested heading sections cleanly without bleeding into sibling headings', () => {
    const md = [
      '# Project Plan',
      'Intro line',
      '## Payment System',
      'Cash on delivery only.',
      '### Notes',
      'Sub note.',
      '## Delivery',
      'Local delivery only.',
    ].join('\n');

    const extracted = extractSectionsFromMarkdown(md, ['Payment System', 'Missing Section', 'delivery']);
    assert.equal(extracted.length, 3);
    assert.equal(extracted[0].found, true);
    assert.match(extracted[0].content, /Cash on delivery only\./);
    assert.match(extracted[0].content, /### Notes/);
    assert.doesNotMatch(extracted[0].content, /Local delivery only\./);

    assert.equal(extracted[1].found, false);
    assert.equal(extracted[1].content, '');

    assert.equal(extracted[2].found, true);
    assert.match(extracted[2].content, /Local delivery only\./);
  });

  it('computes deterministic SHA-256 content hashes', async () => {
    const h1 = await computeContentHash('hello world');
    const h2 = await computeContentHash('hello world');
    const h3 = await computeContentHash('hello world!');
    assert.equal(h1.length, 64);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });

  it('enforces 15-day inactivity and fixed 30-day reauthentication rules independently', () => {
    const now = Date.UTC(2026, 11, 19, 12, 0, 0);
    const iso = (ms: number) => new Date(ms).toISOString();

    // Healthy connection
    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: iso(now - 5 * 86400_000),
          last_used_at: iso(now - 2 * 86400_000),
          created_at: iso(now - 5 * 86400_000),
        },
        true,
        now,
      ),
      'ok',
    );

    // Paused when MCP disabled
    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: iso(now),
          last_used_at: iso(now),
          created_at: iso(now),
        },
        false,
        now,
      ),
      'paused',
    );

    // 30-day reauth required EVEN IF used 1 minute ago
    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: iso(now - REAUTH_EXPIRY_MS),
          last_used_at: iso(now - 60_000),
          created_at: iso(now - REAUTH_EXPIRY_MS),
        },
        true,
        now,
      ),
      'reauth_required',
    );

    // 15-day inactivity expired EVEN IF reauthenticated 16 days ago
    assert.equal(
      evaluateConnectionHealth(
        {
          status: 'connected',
          last_reauth_at: iso(now - 16 * 86400_000),
          last_used_at: iso(now - INACTIVITY_EXPIRY_MS),
          created_at: iso(now - 16 * 86400_000),
        },
        true,
        now,
      ),
      'expired_inactivity',
    );
  });
});
