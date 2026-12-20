export type McpScopeMode = 'selected' | 'all_eligible';
export type McpAllowedActions = 'read_only' | 'read_write';

export type McpConnectionStatus =
  | 'connected'
  | 'paused'
  | 'expired_inactivity'
  | 'reauth_required'
  | 'disconnected';

export type McpAction = 'search' | 'read' | 'create' | 'prepend' | 'append' | 'edit' | 'trash';

export type McpRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'consumed'
  | 'expired'
  | 'conflict';

export type McpBridgeStatus = 'disconnected' | 'connected' | 'standby_tab' | 'wrong_device';

export interface McpSettings {
  user_id: string;
  enabled: boolean;
  primary_device_id: string | null;
  updated_at: string;
}

export interface McpConnection {
  id: string;
  user_id: string;
  client_id: string;
  client_label: string;
  scope_mode: McpScopeMode;
  allowed_actions: McpAllowedActions;
  allow_trash: boolean;
  status: McpConnectionStatus;
  last_reauth_at: string;
  last_used_at: string | null;
  trust_read_until?: string | null;
  created_at: string;
  revoked_at: string | null;
}

export type McpContextMode = 'metadata' | 'outline' | 'snippet' | 'section' | 'full';

export interface McpBatchDocRequest {
  doc_id: string;
  sections?: string[];
  mode?: McpContextMode;
}

export interface McpRequestMeta {
  query?: string;
  sections?: string[];
  client_label?: string;
  position?: 'beginning' | 'end';
  section_count?: number;
  title_hint?: string;
  sub_action?: 'list' | 'related' | 'live_block' | 'outline' | 'search_in_doc' | 'batch_read' | 'edit_live_block';
  limit?: number;
  offset?: number;
  tag?: string;
  block_type?: string;
  block_id?: string;
  context_mode?: McpContextMode;
  context_lines?: number;
  batch_docs?: McpBatchDocRequest[];
}

export interface McpSectionEdit {
  id: string;
  heading: string;
  original: string;
  replacement: string;
}

/**
 * Ephemeral proposal payload delivered ONLY over Realtime Broadcast.
 * NEVER stored in Postgres or localStorage (zero-DB-content invariant).
 */
export type McpProposalPayload =
  | {
      kind: 'create';
      title: string;
      content: string;
    }
  | {
      kind: 'prepend' | 'append';
      position: 'beginning' | 'end';
      addition: string;
      block_type?: string;
    }
  | {
      kind: 'edit';
      base_version_hash: string;
      edits: McpSectionEdit[];
    }
  | {
      kind: 'edit_live_block';
      base_version_hash: string;
      block_id: string;
      block_type: string;
      replacement: string;
    }
  | {
      kind: 'trash';
    };

export interface McpRequest {
  id: string;
  user_id: string;
  connection_id: string;
  action: McpAction;
  doc_id: string | null;
  request_meta: McpRequestMeta;
  base_version_hash: string | null;
  status: McpRequestStatus;
  expires_at: string;
  approved_at: string | null;
  consumed_at: string | null;
  created_at: string;
}

export interface McpActivityLogEntry {
  id: string;
  user_id: string;
  connection_id: string | null;
  client_label: string;
  action: string;
  doc_id: string | null;
  outcome: 'allowed' | 'denied' | 'applied' | 'conflict' | 'expired' | 'error';
  created_at: string;
}

export interface McpSearchResultItem {
  doc_id: string;
  title: string;
  snippet: string;
  updated_at: number;
  tags?: string[];
}
