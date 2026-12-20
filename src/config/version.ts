export const APP_VERSION = '4.1.0';
export const APP_VERSION_LABEL = 'v4.1.0';
export const APP_VERSION_FULL = 'v4.1.0 — Faster MCP Reads, Refined Dashboard & OAuth Hardening';
export const MIMO_VERSION = '4.1.0';
export const MIMO_VERSION_LABEL = 'v4.1.0';
export const getUpdateStorageKey = (version: string = APP_VERSION) => `md_writer_seen_update_${version}`;
