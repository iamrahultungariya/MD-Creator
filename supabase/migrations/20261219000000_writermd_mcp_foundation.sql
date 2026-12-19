-- WriterMD MCP Foundation (Phase 1 — Live Bridge, Metadata Only)
-- Privacy invariant: NEVER store document content, search snippets, or edit diffs in Postgres.

-- 1. Per-user MCP settings
CREATE TABLE IF NOT EXISTS public.mcp_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  primary_device_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mcp_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mcp_settings"
  ON public.mcp_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mcp_settings"
  ON public.mcp_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mcp_settings"
  ON public.mcp_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. Connected AI clients
CREATE TABLE IF NOT EXISTS public.mcp_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  client_label text NOT NULL,
  scope_mode text NOT NULL DEFAULT 'selected' CHECK (scope_mode IN ('selected', 'all_eligible')),
  allowed_actions text NOT NULL DEFAULT 'read_write' CHECK (allowed_actions IN ('read_only', 'read_write')),
  allow_trash boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'connected' CHECK (
    status IN ('connected', 'paused', 'expired_inactivity', 'reauth_required', 'disconnected')
  ),
  -- Fixed 30-day clock: updated ONLY on fresh login/re-authentication
  last_reauth_at timestamptz NOT NULL DEFAULT now(),
  -- 15-day inactivity clock: updated ONLY on successful authorized MCP activity
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_mcp_connections_user_status
  ON public.mcp_connections (user_id, status);

ALTER TABLE public.mcp_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mcp_connections"
  ON public.mcp_connections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mcp_connections"
  ON public.mcp_connections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mcp_connections"
  ON public.mcp_connections FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own mcp_connections"
  ON public.mcp_connections FOR DELETE
  USING (auth.uid() = user_id);

-- 3. Selected-document scope join table (used when scope_mode = 'selected')
CREATE TABLE IF NOT EXISTS public.mcp_connection_documents (
  connection_id uuid NOT NULL REFERENCES public.mcp_connections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  doc_id text NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (connection_id, doc_id)
);

CREATE INDEX IF NOT EXISTS idx_mcp_conn_docs_user
  ON public.mcp_connection_documents (user_id, connection_id);

ALTER TABLE public.mcp_connection_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own mcp_connection_documents"
  ON public.mcp_connection_documents FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Ephemeral approval requests (NO document content, NO snippets, NO diffs)
CREATE TABLE IF NOT EXISTS public.mcp_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES public.mcp_connections(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (
    action IN ('search', 'read', 'create', 'prepend', 'append', 'edit', 'trash')
  ),
  doc_id text,
  -- Optional non-sensitive metadata: heading labels for read, query text for search approval UI
  request_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  base_version_hash text,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'approved', 'rejected', 'consumed', 'expired', 'conflict')
  ),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  approved_at timestamptz,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mcp_requests_user_status
  ON public.mcp_requests (user_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_mcp_requests_conn
  ON public.mcp_requests (connection_id, created_at DESC);

ALTER TABLE public.mcp_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mcp_requests"
  ON public.mcp_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own mcp_requests"
  ON public.mcp_requests FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Activity log (metadata only)
CREATE TABLE IF NOT EXISTS public.mcp_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connection_id uuid REFERENCES public.mcp_connections(id) ON DELETE SET NULL,
  client_label text NOT NULL,
  action text NOT NULL,
  doc_id text,
  outcome text NOT NULL CHECK (
    outcome IN ('allowed', 'denied', 'applied', 'conflict', 'expired', 'error')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mcp_activity_log_user_created
  ON public.mcp_activity_log (user_id, created_at DESC);

ALTER TABLE public.mcp_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mcp_activity_log"
  ON public.mcp_activity_log FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mcp_activity_log"
  ON public.mcp_activity_log FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 6. OAuth 2.1 + PKCE authorization codes (server-only via service role)
CREATE TABLE IF NOT EXISTS public.mcp_oauth_codes (
  code_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES public.mcp_connections(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  redirect_uri text NOT NULL,
  code_challenge text NOT NULL,
  code_challenge_method text NOT NULL CHECK (code_challenge_method = 'S256'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes'),
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mcp_oauth_codes ENABLE ROW LEVEL SECURITY;
-- No direct client policies: accessed strictly by mcp-oauth Edge Function with service role.

-- 7. OAuth 2.1 hashed tokens (server-only via service role)
CREATE TABLE IF NOT EXISTS public.mcp_oauth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES public.mcp_connections(id) ON DELETE CASCADE,
  access_token_hash text NOT NULL UNIQUE,
  refresh_token_hash text UNIQUE,
  access_expires_at timestamptz NOT NULL,
  refresh_expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mcp_oauth_tokens_conn
  ON public.mcp_oauth_tokens (connection_id);

ALTER TABLE public.mcp_oauth_tokens ENABLE ROW LEVEL SECURITY;
-- No direct client policies: accessed strictly by mcp-oauth & mcp-server Edge Functions.
