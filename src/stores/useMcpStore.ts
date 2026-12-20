import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type {
  McpActivityLogEntry,
  McpAllowedActions,
  McpBridgeStatus,
  McpConnection,
  McpProposalPayload,
  McpRequest,
  McpScopeMode,
  McpSettings,
} from '../types/mcp';

const TRUST_READ_STORAGE_KEY = 'writermd_mcp_trust_read_sessions';
export const TRUST_READ_DURATION_MS = 15 * 60 * 1000;

function readTrustReadSessions(): Record<string, number> {
  try {
    const raw = localStorage.getItem(TRUST_READ_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    const valid: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && v > now) valid[k] = v;
    }
    return valid;
  } catch {
    return {};
  }
}

function writeTrustReadSessions(sessions: Record<string, number>) {
  try {
    localStorage.setItem(TRUST_READ_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage errors
  }
}

interface McpState {
  isLoading: boolean;
  error: string | null;
  settings: McpSettings | null;
  connections: McpConnection[];
  pendingRequests: McpRequest[];
  activityLog: McpActivityLogEntry[];
  ephemeralProposals: Record<string, McpProposalPayload>;
  trustReadSessions: Record<string, number>;
  bridgeStatus: McpBridgeStatus;
  isLeaderTab: boolean;
  deviceId: string;
  activeModalRequestId: string | null;

  setDeviceId: (deviceId: string) => void;
  setIsLeaderTab: (isLeader: boolean) => void;
  setBridgeStatus: (status: McpBridgeStatus) => void;
  setActiveModalRequestId: (id: string | null) => void;
  setEphemeralProposal: (requestId: string, proposal: McpProposalPayload) => void;
  clearEphemeralProposal: (requestId: string) => void;
  enableTrustReadSession: (connectionId: string, durationMs?: number) => void;
  clearTrustReadSession: (connectionId: string) => void;
  isTrustReadActive: (connectionId: string) => boolean;

  loadAll: (userId: string) => Promise<void>;
  refreshPendingRequests: (userId: string) => Promise<void>;
  toggleMcpEnabled: (userId: string, enabled: boolean) => Promise<void>;
  setPrimaryDevice: (userId: string, deviceId: string) => Promise<void>;
  updateConnectionPolicy: (
    userId: string,
    connectionId: string,
    patch: Partial<{ scope_mode: McpScopeMode; allowed_actions: McpAllowedActions; allow_trash: boolean }>,
  ) => Promise<void>;
  disconnectConnection: (userId: string, connectionId: string) => Promise<void>;
  disconnectAllConnections: (userId: string) => Promise<void>;
  approveRequest: (userId: string, requestId: string) => Promise<boolean>;
  completeLocalWriteRequest: (
    userId: string,
    requestId: string,
    status: 'consumed' | 'conflict',
    outcome: 'applied' | 'conflict',
    docId?: string | null,
  ) => Promise<void>;
  denyRequest: (userId: string, requestId: string) => Promise<boolean>;
}

export const useMcpStore = create<McpState>((set, get) => ({
  isLoading: false,
  error: null,
  settings: null,
  connections: [],
  pendingRequests: [],
  activityLog: [],
  ephemeralProposals: {},
  trustReadSessions: typeof window !== 'undefined' ? readTrustReadSessions() : {},
  bridgeStatus: 'disconnected',
  isLeaderTab: false,
  deviceId: '',
  activeModalRequestId: null,

  setDeviceId: (deviceId) => set({ deviceId }),
  setIsLeaderTab: (isLeaderTab) => set({ isLeaderTab }),
  setBridgeStatus: (bridgeStatus) => set({ bridgeStatus }),
  setActiveModalRequestId: (activeModalRequestId) => set({ activeModalRequestId }),
  setEphemeralProposal: (requestId, proposal) =>
    set((state) => ({
      ephemeralProposals: { ...state.ephemeralProposals, [requestId]: proposal },
    })),
  clearEphemeralProposal: (requestId) =>
    set((state) => {
      const next = { ...state.ephemeralProposals };
      delete next[requestId];
      return { ephemeralProposals: next };
    }),
  enableTrustReadSession: (connectionId, durationMs = TRUST_READ_DURATION_MS) => {
    const expiresAtMs = Date.now() + durationMs;
    const next = {
      ...readTrustReadSessions(),
      [connectionId]: expiresAtMs,
    };
    writeTrustReadSessions(next);
    set((state) => ({
      trustReadSessions: next,
      connections: state.connections.map((c) =>
        c.id === connectionId ? { ...c, trust_read_until: new Date(expiresAtMs).toISOString() } : c,
      ),
    }));
    const conn = get().connections.find((c) => c.id === connectionId);
    if (supabase && conn) {
      void supabase
        .from('mcp_connections')
        .update({ trust_read_until: new Date(expiresAtMs).toISOString() })
        .eq('id', connectionId)
        .eq('user_id', conn.user_id);
    }
  },
  clearTrustReadSession: (connectionId) => {
    const next = { ...readTrustReadSessions() };
    delete next[connectionId];
    writeTrustReadSessions(next);
    set((state) => ({
      trustReadSessions: next,
      connections: state.connections.map((c) =>
        c.id === connectionId ? { ...c, trust_read_until: null } : c,
      ),
    }));
    const conn = get().connections.find((c) => c.id === connectionId);
    if (supabase && conn) {
      void supabase
        .from('mcp_connections')
        .update({ trust_read_until: null })
        .eq('id', connectionId)
        .eq('user_id', conn.user_id);
    }
  },
  isTrustReadActive: (connectionId) => {
    const expiresAt = get().trustReadSessions[connectionId] ?? readTrustReadSessions()[connectionId];
    return typeof expiresAt === 'number' && expiresAt > Date.now();
  },

  loadAll: async (userId) => {
    if (!supabase) return;
    set({ isLoading: true, error: null });
    try {
      const [settingsRes, connsRes, reqsRes, logRes] = await Promise.all([
        supabase.from('mcp_settings').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('mcp_connections').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        supabase
          .from('mcp_requests')
          .select('*')
          .eq('user_id', userId)
          .eq('status', 'pending')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false }),
        supabase
          .from('mcp_activity_log')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      const settings = settingsRes.data as McpSettings | null;
      const connections = (connsRes.data as McpConnection[] | null) ?? [];
      const pendingRequests = (reqsRes.data as McpRequest[] | null) ?? [];
      const mergedTrust = readTrustReadSessions();
      const now = Date.now();
      for (const c of connections) {
        if (c.trust_read_until) {
          const parsed = Date.parse(c.trust_read_until);
          if (!Number.isNaN(parsed) && parsed > now) {
            mergedTrust[c.id] = parsed;
          } else {
            delete mergedTrust[c.id];
          }
        }
      }
      writeTrustReadSessions(mergedTrust);
      set({
        settings,
        connections,
        pendingRequests,
        activityLog: (logRes.data as McpActivityLogEntry[] | null) ?? [],
        trustReadSessions: mergedTrust,
        activeModalRequestId: get().activeModalRequestId ?? pendingRequests[0]?.id ?? null,
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Unable to load MCP settings.',
      });
    }
  },

  refreshPendingRequests: async (userId) => {
    if (!supabase) return;
    const { data } = await supabase
      .from('mcp_requests')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    const pendingRequests = (data as McpRequest[] | null) ?? [];
    set({
      pendingRequests,
      activeModalRequestId: get().activeModalRequestId ?? pendingRequests[0]?.id ?? null,
    });
  },

  toggleMcpEnabled: async (userId, enabled) => {
    if (!supabase) return;
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('mcp_settings')
      .upsert(
        {
          user_id: userId,
          enabled,
          primary_device_id: get().settings?.primary_device_id ?? (enabled ? get().deviceId || null : null),
          updated_at: nowIso,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single();

    if (!error && data) {
      set({ settings: data as McpSettings });
    }
  },

  setPrimaryDevice: async (userId, deviceId) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('mcp_settings')
      .upsert(
        {
          user_id: userId,
          enabled: get().settings?.enabled ?? true,
          primary_device_id: deviceId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single();

    if (!error && data) {
      set({
        settings: data as McpSettings,
        bridgeStatus: get().isLeaderTab ? 'connected' : 'standby_tab',
      });
    }
  },

  updateConnectionPolicy: async (userId, connectionId, patch) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('mcp_connections')
      .update(patch)
      .eq('id', connectionId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (!error && data) {
      set((state) => ({
        connections: state.connections.map((c) => (c.id === connectionId ? (data as McpConnection) : c)),
      }));
    }
  },

  disconnectConnection: async (userId, connectionId) => {
    if (!supabase) return;
    await supabase
      .from('mcp_connections')
      .update({ status: 'disconnected', revoked_at: new Date().toISOString() })
      .eq('id', connectionId)
      .eq('user_id', userId);
    // Cancel pending approvals for this connection
    await supabase
      .from('mcp_requests')
      .update({ status: 'rejected' })
      .eq('connection_id', connectionId)
      .eq('user_id', userId)
      .eq('status', 'pending');
    await get().loadAll(userId);
  },

  disconnectAllConnections: async (userId) => {
    if (!supabase) return;
    const nowIso = new Date().toISOString();
    await supabase
      .from('mcp_connections')
      .update({ status: 'disconnected', revoked_at: nowIso })
      .eq('user_id', userId)
      .neq('status', 'disconnected');
    await supabase
      .from('mcp_requests')
      .update({ status: 'rejected' })
      .eq('user_id', userId)
      .eq('status', 'pending');
    await get().loadAll(userId);
  },

  approveRequest: async (userId, requestId) => {
    if (!supabase) return false;
    const { error } = await supabase
      .from('mcp_requests')
      .update({ status: 'approved', approved_at: new Date().toISOString() })
      .eq('id', requestId)
      .eq('user_id', userId)
      .eq('status', 'pending');

    if (error) return false;
    const remaining = get().pendingRequests.filter((r) => r.id !== requestId);
    set({
      pendingRequests: remaining,
      activeModalRequestId: remaining[0]?.id ?? null,
    });
    return true;
  },

  completeLocalWriteRequest: async (userId, requestId, status, outcome, docId) => {
    if (!supabase) return;
    const req = get().pendingRequests.find((r) => r.id === requestId);
    const nowIso = new Date().toISOString();
    await supabase
      .from('mcp_requests')
      .update({
        status,
        approved_at: outcome === 'applied' ? nowIso : undefined,
        consumed_at: status === 'consumed' ? nowIso : undefined,
      })
      .eq('id', requestId)
      .eq('user_id', userId);

    if (req) {
      await Promise.all([
        outcome === 'applied'
          ? supabase
              .from('mcp_connections')
              .update({ last_used_at: nowIso })
              .eq('id', req.connection_id)
          : Promise.resolve(),
        supabase.from('mcp_activity_log').insert({
          user_id: userId,
          connection_id: req.connection_id,
          client_label: req.request_meta?.client_label || 'Connected AI Client',
          action: req.action,
          doc_id: docId ?? req.doc_id,
          outcome,
        }),
      ]);
    }

    get().clearEphemeralProposal(requestId);
    const remaining = get().pendingRequests.filter((r) => r.id !== requestId);
    set({
      pendingRequests: remaining,
      activeModalRequestId: remaining[0]?.id ?? null,
    });
    await get().loadAll(userId);
  },

  denyRequest: async (userId, requestId) => {
    if (!supabase) return false;
    const req = get().pendingRequests.find((r) => r.id === requestId);
    const { error } = await supabase
      .from('mcp_requests')
      .update({ status: 'rejected' })
      .eq('id', requestId)
      .eq('user_id', userId)
      .eq('status', 'pending');

    if (error) return false;
    if (req) {
      await supabase.from('mcp_activity_log').insert({
        user_id: userId,
        connection_id: req.connection_id,
        client_label: req.request_meta?.client_label || 'Connected AI Client',
        action: req.action,
        doc_id: req.doc_id,
        outcome: 'denied',
      });
    }
    const remaining = get().pendingRequests.filter((r) => r.id !== requestId);
    set({
      pendingRequests: remaining,
      activeModalRequestId: remaining[0]?.id ?? null,
    });
    return true;
  },
}));
