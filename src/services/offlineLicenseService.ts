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
  signature: string;
  alg: 'ES256';
}

export interface OfflineLicenseVerificationResult {
  valid: boolean;
  reason?:
    | 'missing_license'
    | 'missing_public_key'
    | 'user_mismatch'
    | 'invalid_status'
    | 'invalid_signature'
    | 'expired_refresh_window'
    | 'clock_tamper_detected';
  payload?: OfflineLicensePayload;
}

const DB_NAME = 'writermd_billing_cache';
const DB_VERSION = 1;
const STORE_NAME = 'licenses';
const MAX_BACKWARD_CLOCK_SKEW_MS = 5 * 60 * 1000;

const memoryFallbackStore = new Map<string, SignedOfflineLicense>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openLicenseDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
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

function decodeBase64Url(b64u: string): Uint8Array {
  const norm = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (norm.length % 4)) % 4;
  const padded = norm + '='.repeat(padLen);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function importPublicKey(rawKey: string): Promise<CryptoKey> {
  const trimmed = rawKey.trim();

  if (trimmed.startsWith('{')) {
    const jwk = JSON.parse(trimmed);
    return await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
  }

  const pemStripped = trimmed
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s+/g, '');

  const der = decodeBase64Url(pemStripped);
  return await crypto.subtle.importKey(
    'spki',
    der.buffer as ArrayBuffer,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
}

function getConfiguredPublicKey(): string | undefined {
  try {
    return (import.meta as any)?.env?.VITE_LICENSE_SIGNING_PUBLIC_KEY;
  } catch {
    return undefined;
  }
}

export async function verifySignedOfflineLicense(
  license: SignedOfflineLicense | null | undefined,
  expectedUserId: string,
  options?: {
    publicKeyRaw?: string;
    nowMs?: number;
  }
): Promise<OfflineLicenseVerificationResult> {
  if (!license || !license.payload || !license.signature) {
    return { valid: false, reason: 'missing_license' };
  }

  const { payload, signature } = license;

  if (payload.userId !== expectedUserId) {
    return { valid: false, reason: 'user_mismatch' };
  }

  if (payload.status !== 'active' || payload.plan !== 'pro_lifetime') {
    return { valid: false, reason: 'invalid_status' };
  }

  const publicKeyRaw = options?.publicKeyRaw ?? getConfiguredPublicKey();
  if (!publicKeyRaw || !publicKeyRaw.trim()) {
    return { valid: false, reason: 'missing_public_key' };
  }

  try {
    const key = await importPublicKey(publicKeyRaw);
    const canonical = canonicalizeLicensePayload(payload);
    const sigBytes = decodeBase64Url(signature);
    const dataBytes = new TextEncoder().encode(canonical);

    const isSigValid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      sigBytes.buffer as ArrayBuffer,
      dataBytes.buffer as ArrayBuffer
    );

    if (!isSigValid) {
      return { valid: false, reason: 'invalid_signature' };
    }
  } catch {
    return { valid: false, reason: 'invalid_signature' };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const lastVerifiedMs = Date.parse(payload.lastVerifiedAt);
  const cacheExpiresMs = Date.parse(payload.cacheExpiresAt);

  if (!Number.isFinite(lastVerifiedMs) || !Number.isFinite(cacheExpiresMs)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  if (nowMs < lastVerifiedMs - MAX_BACKWARD_CLOCK_SKEW_MS) {
    return { valid: false, reason: 'clock_tamper_detected' };
  }

  if (nowMs > cacheExpiresMs) {
    return { valid: false, reason: 'expired_refresh_window' };
  }

  return { valid: true, payload };
}

export async function saveOfflineLicense(license: SignedOfflineLicense): Promise<void> {
  if (!license?.payload?.userId) return;

  if (!hasIndexedDb()) {
    memoryFallbackStore.set(license.payload.userId, license);
    return;
  }

  try {
    const db = await openLicenseDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        userId: license.payload.userId,
        license,
        cachedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    memoryFallbackStore.set(license.payload.userId, license);
  }
}

export async function loadOfflineLicense(userId: string): Promise<SignedOfflineLicense | null> {
  if (!userId) return null;

  if (!hasIndexedDb()) {
    return memoryFallbackStore.get(userId) ?? null;
  }

  try {
    const db = await openLicenseDb();
    const record = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(userId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.license ?? null;
  } catch {
    return memoryFallbackStore.get(userId) ?? null;
  }
}

export async function getValidOfflineLicense(
  userId: string,
  options?: { publicKeyRaw?: string; nowMs?: number }
): Promise<OfflineLicenseVerificationResult> {
  const cached = await loadOfflineLicense(userId);
  return await verifySignedOfflineLicense(cached, userId, options);
}

export async function clearOfflineLicense(userId?: string): Promise<void> {
  if (userId) {
    memoryFallbackStore.delete(userId);
  } else {
    memoryFallbackStore.clear();
  }

  if (!hasIndexedDb()) return;

  try {
    const db = await openLicenseDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (userId) {
        store.delete(userId);
      } else {
        store.clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage cleanup errors
  }
}
