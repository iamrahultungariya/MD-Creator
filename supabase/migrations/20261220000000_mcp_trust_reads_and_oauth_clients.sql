-- WriterMD MCP Reliability & Trust Reads Migration
-- 1. Server-side Trust Reads session timestamp on mcp_connections
ALTER TABLE public.mcp_connections
  ADD COLUMN IF NOT EXISTS trust_read_until timestamptz;

-- 2. Persist RFC 7591 Dynamic Client Registration (DCR) clients
CREATE TABLE IF NOT EXISTS public.mcp_oauth_clients (
  client_id text PRIMARY KEY,
  client_name text NOT NULL,
  redirect_uris text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mcp_oauth_clients ENABLE ROW LEVEL SECURITY;
-- No direct client policies: accessed strictly by mcp-oauth Edge Function with service role.
