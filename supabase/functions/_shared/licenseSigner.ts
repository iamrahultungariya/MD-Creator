export interface OfflineLicensePayload {
  userId: string;
  plan: 'pro_lifetime';
  status: 'active';
  orderId: string | null;
  purchasedAt: string;
  lastVerifiedAt: string;
  cacheExpiresAt: string;
}

export interface SignedOfflineLicense {
  payload: OfflineLicensePayload;
  signature: string; // base64url ECDSA P-256 SHA-256 signature over canonical JSON
  alg: 'ES256';
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64(b64: string): Uint8Array {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(norm);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function importPrivateKey(rawKey: string): Promise<CryptoKey> {
  const trimmed = rawKey.trim();

  if (trimmed.startsWith('{')) {
    const jwk = JSON.parse(trimmed);
    return await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );
  }

  const pemStripped = trimmed
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');

  const der = decodeBase64(pemStripped);
  return await crypto.subtle.importKey(
    'pkcs8',
    der.buffer as ArrayBuffer,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
}

export function canonicalizeLicensePayload(payload: OfflineLicensePayload): string {
  return JSON.stringify({
    userId: payload.userId,
    plan: payload.plan,
    status: payload.status,
    orderId: payload.orderId,
    purchasedAt: payload.purchasedAt,
    lastVerifiedAt: payload.lastVerifiedAt,
    cacheExpiresAt: payload.cacheExpiresAt,
  });
}

export async function signOfflineLicense(
  payload: OfflineLicensePayload,
  privateKeyRaw: string | undefined
): Promise<SignedOfflineLicense | null> {
  if (!privateKeyRaw || !privateKeyRaw.trim()) {
    return null;
  }

  try {
    const key = await importPrivateKey(privateKeyRaw);
    const canonical = canonicalizeLicensePayload(payload);
    const sigBuffer = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      new TextEncoder().encode(canonical)
    );

    return {
      payload,
      signature: toBase64Url(new Uint8Array(sigBuffer)),
      alg: 'ES256',
    };
  } catch (err) {
    console.error('Failed to sign offline license:', err);
    return null;
  }
}
