import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalizeLicensePayload,
  clearOfflineLicense,
  getValidOfflineLicense,
  saveOfflineLicense,
  verifySignedOfflineLicense,
  type OfflineLicensePayload,
  type SignedOfflineLicense,
} from '../../src/services/offlineLicenseService';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createTestKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const publicJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return {
    privateKey: keyPair.privateKey,
    publicKeyRaw: JSON.stringify(publicJwk),
  };
}

async function signTestPayload(
  payload: OfflineLicensePayload,
  privateKey: CryptoKey
): Promise<SignedOfflineLicense> {
  const canonical = canonicalizeLicensePayload(payload);
  const sigBuf = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    new TextEncoder().encode(canonical)
  );
  return {
    payload,
    signature: toBase64Url(new Uint8Array(sigBuf)),
    alg: 'ES256',
  };
}

test('verifySignedOfflineLicense accepts valid ECDSA-P256 license within 30-day window', async () => {
  const { privateKey, publicKeyRaw } = await createTestKeyPair();
  const now = Date.now();
  const payload: OfflineLicensePayload = {
    userId: 'user-123',
    plan: 'pro_lifetime',
    status: 'active',
    orderId: 'ord-001',
    purchasedAt: new Date(now - 3600_000).toISOString(),
    lastVerifiedAt: new Date(now).toISOString(),
    cacheExpiresAt: new Date(now + 30 * 24 * 3600_000).toISOString(),
  };

  const signed = await signTestPayload(payload, privateKey);
  const result = await verifySignedOfflineLicense(signed, 'user-123', {
    publicKeyRaw,
    nowMs: now + 60_000,
  });

  assert.equal(result.valid, true);
  assert.equal(result.payload?.orderId, 'ord-001');
});

test('verifySignedOfflineLicense rejects tampered payload', async () => {
  const { privateKey, publicKeyRaw } = await createTestKeyPair();
  const now = Date.now();
  const signed = await signTestPayload(
    {
      userId: 'user-123',
      plan: 'pro_lifetime',
      status: 'active',
      orderId: 'ord-001',
      purchasedAt: new Date(now).toISOString(),
      lastVerifiedAt: new Date(now).toISOString(),
      cacheExpiresAt: new Date(now + 30 * 24 * 3600_000).toISOString(),
    },
    privateKey
  );

  // Tamper with expiration
  const tampered: SignedOfflineLicense = {
    ...signed,
    payload: {
      ...signed.payload,
      cacheExpiresAt: new Date(now + 3650 * 24 * 3600_000).toISOString(),
    },
  };

  const result = await verifySignedOfflineLicense(tampered, 'user-123', {
    publicKeyRaw,
    nowMs: now,
  });

  assert.equal(result.valid, false);
  assert.equal(result.reason, 'invalid_signature');
});

test('verifySignedOfflineLicense rejects user mismatch and missing public key', async () => {
  const { privateKey, publicKeyRaw } = await createTestKeyPair();
  const now = Date.now();
  const signed = await signTestPayload(
    {
      userId: 'user-A',
      plan: 'pro_lifetime',
      status: 'active',
      orderId: 'ord-A',
      purchasedAt: new Date(now).toISOString(),
      lastVerifiedAt: new Date(now).toISOString(),
      cacheExpiresAt: new Date(now + 30 * 24 * 3600_000).toISOString(),
    },
    privateKey
  );

  const mismatch = await verifySignedOfflineLicense(signed, 'user-B', {
    publicKeyRaw,
    nowMs: now,
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.reason, 'user_mismatch');

  const noKey = await verifySignedOfflineLicense(signed, 'user-A', {
    publicKeyRaw: '',
    nowMs: now,
  });
  assert.equal(noKey.valid, false);
  assert.equal(noKey.reason, 'missing_public_key');
});

test('verifySignedOfflineLicense rejects expired refresh window and backward clock tampering', async () => {
  const { privateKey, publicKeyRaw } = await createTestKeyPair();
  const now = Date.now();
  const signed = await signTestPayload(
    {
      userId: 'user-123',
      plan: 'pro_lifetime',
      status: 'active',
      orderId: 'ord-001',
      purchasedAt: new Date(now).toISOString(),
      lastVerifiedAt: new Date(now).toISOString(),
      cacheExpiresAt: new Date(now + 30 * 24 * 3600_000).toISOString(),
    },
    privateKey
  );

  const expired = await verifySignedOfflineLicense(signed, 'user-123', {
    publicKeyRaw,
    nowMs: now + 31 * 24 * 3600_000,
  });
  assert.equal(expired.valid, false);
  assert.equal(expired.reason, 'expired_refresh_window');

  const clockTampered = await verifySignedOfflineLicense(signed, 'user-123', {
    publicKeyRaw,
    nowMs: now - 60 * 60_000, // 1 hour backward
  });
  assert.equal(clockTampered.valid, false);
  assert.equal(clockTampered.reason, 'clock_tamper_detected');
});

test('saveOfflineLicense, getValidOfflineLicense, and clearOfflineLicense isolate users and clear on signOut', async () => {
  const { privateKey, publicKeyRaw } = await createTestKeyPair();
  const now = Date.now();
  const signed = await signTestPayload(
    {
      userId: 'user-1',
      plan: 'pro_lifetime',
      status: 'active',
      orderId: 'ord-1',
      purchasedAt: new Date(now).toISOString(),
      lastVerifiedAt: new Date(now).toISOString(),
      cacheExpiresAt: new Date(now + 30 * 24 * 3600_000).toISOString(),
    },
    privateKey
  );

  await saveOfflineLicense(signed);

  const user1Check = await getValidOfflineLicense('user-1', { publicKeyRaw, nowMs: now });
  assert.equal(user1Check.valid, true);

  const user2Check = await getValidOfflineLicense('user-2', { publicKeyRaw, nowMs: now });
  assert.equal(user2Check.valid, false);
  assert.equal(user2Check.reason, 'missing_license');

  await clearOfflineLicense();
  const afterSignOut = await getValidOfflineLicense('user-1', { publicKeyRaw, nowMs: now });
  assert.equal(afterSignOut.valid, false);
  assert.equal(afterSignOut.reason, 'missing_license');
});
