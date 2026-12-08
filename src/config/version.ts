export const APP_VERSION = '3.1.6';
export const APP_VERSION_LABEL = 'v3.1.6';
export const APP_VERSION_FULL = 'v3.1.6 (Resilient PWA Architecture, Three-Layer Local Vault & Hybrid Offline Sync)';
export const MIMO_VERSION = '3.1.6';
export const MIMO_VERSION_LABEL = 'v3.1.6';
export const getUpdateStorageKey = (version: string = APP_VERSION) => `md_writer_seen_update_${version}`;
