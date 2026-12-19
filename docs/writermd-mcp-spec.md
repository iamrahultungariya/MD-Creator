# WriterMD MCP Specification (V1 — Live Bridge)

**Status:** Approved (Design Interview Complete)  
**Date:** 2026-12-19  
**Architecture:** Single Live Bridge for Free & Pro in V1 (Pro direct cloud access deferred to Phase 2)

---

## 1. Locked-In Design Decisions

| Decision | Final Choice |
|---|---|
| **V1 Execution Architecture** | Single **Live Bridge** architecture for both Free & Pro in V1. Direct Supabase cloud MCP access for Pro is Phase 2. |
| **Hosting & Relay** | **Supabase Edge Functions** (stateless Streamable HTTP MCP + OAuth 2.1 endpoints) + **Supabase Realtime Broadcast** (ephemeral relay). Zero new vendor; existing [vercel.json](../vercel.json) CSP already allows `https://*.supabase.co` and `wss://*.supabase.co`. |
| **Zero-DB-Content Guarantee** | Postgres stores **only request/connection/audit metadata**. Approved document content, search results, and diffs are fetched live from the open WriterMD tab over Realtime Broadcast when the AI retrieves them. |
| **Auth & 30-Day Reauth** | **OAuth 2.1 + PKCE** for AI clients, plus a fixed **30-day compulsory re-authentication** requiring fresh login (`prompt=login` / provider re-auth) in WriterMD. Normal MCP usage does **not** reset the 30-day timer. |
| **Inactivity Expiry** | **15 days** with no successful authorized MCP activity marks the connection `expired_inactivity`. Pings and failed requests do **not** reset the timer. |
| **Multi-Tab / Multi-Device** | **Web Locks API / BroadcastChannel** leader-tab lock inside one browser (prevents duplicate approval popups across tabs) + explicit **Primary Bridge device** selection when multiple devices are online. |
| **Document Eligibility** | Uses existing `DocumentMetadata` flags in [src/db/index.ts](../src/db/index.ts). Any document with `isLocalOnly === true`, `isAiExcluded === true`, or `isDeleted === true` is **strictly excluded** from MCP. |
| **Search Privacy** | **Strict Option A** — every `search_documents` call requires explicit WriterMD approval before titles or snippets are returned to the AI. |
| **Edit Diff UX** | **Per-section approve/reject checkboxes** inside the diff modal, plus **Approve all** and **Reject all** actions. |
| **Version Conflict Protection** | **SHA-256 content hash** of the full document as the version token, plus heading-based section addressing with **exact original substring verification** before applying any edit. |
| **Undo / Recovery** | Pre-edit snapshot saved in existing Dexie `revisions` table (tagged with MCP client label) following existing Free plan recovery limits. No unlimited rollback promise. |

---

## 2. Core Data Flow (Zero-DB-Content Live Bridge)

```mermaid
sequenceDiagram
    participant AI as AI Client (OAuth 2.1)
    participant Edge as Supabase Edge Function (MCP)
    participant DB as Postgres (Metadata Only)
    participant RT as Supabase Realtime Broadcast
    participant Tab as WriterMD Leader Tab (IndexedDB)

    AI->>Edge: Tool call (e.g. request_document_read)
    Edge->>DB: Validate token, 15d/30d rules, scope, insert mcp_requests row (status=pending, expires=+10m)
    Edge->>RT: Broadcast "mcp:request_created" {request_id, action, doc_id?}
    RT-->>Tab: Deliver pending request notification
    Edge-->>AI: { status: "approval_required", request_id, approval_url }

    Note over Tab: User clicks [Allow once] / [Deny]
    Tab->>DB: Update mcp_requests (status=approved, approved_at)

    AI->>Edge: read_document(request_id) / get_request_status(request_id)
    Edge->>DB: Verify status=approved, not expired, not consumed
    Edge->>RT: Broadcast "mcp:fetch_approved_result" {request_id, nonce}
    RT-->>Tab: Leader tab reads IndexedDB, checks scope & hash
    Tab->>RT: Broadcast "mcp:approved_result" {request_id, nonce, payload}
    RT-->>Edge: Receive payload ephemerally (never written to DB/logs)
    Edge->>DB: Mark request consumed, log audit metadata (no content), bump last_used_at
    Edge-->>AI: Return approved content
```

**Privacy invariant:** Document content, titles/snippets from search, and edit diffs MUST NOT be written to Postgres tables, analytics, or normal application logs. Content is encrypted in transit (HTTPS/WSS). Do not claim "end-to-end encrypted" or "content never touches a server."

---

## 3. Codebase Anchors

- **Local DB & Flags:** [src/db/index.ts](../src/db/index.ts) — Dexie `MdWriterDB` with `documents` (`isLocalOnly`, `isAiExcluded`, `isDeleted`), `document_cache`, `revisions` (delta-compressed snapshots), `sync_queue`.
- **Cloud Sync (reference for Phase 2 Pro):** [src/lib/supabase.ts](../src/lib/supabase.ts) — already checks `doc.isLocalOnly` and `is_ai_excluded`.
- **Live Blocks (for `get_writermd_guide` & `validate_writermd_block`):**
  - [src/features/live-blocks/calculator/calculatorParser.ts](../src/features/live-blocks/calculator/calculatorParser.ts)
  - [src/features/live-blocks/charts/chartParser.ts](../src/features/live-blocks/charts/chartParser.ts)
  - [src/features/live-blocks/tables/tableDataParser.ts](../src/features/live-blocks/tables/tableDataParser.ts)
  - [src/features/live-blocks/layouts/remarkLiveLayouts.ts](../src/features/live-blocks/layouts/remarkLiveLayouts.ts)
- **CSP:** [vercel.json](../vercel.json) — already permits `https://*.supabase.co wss://*.supabase.co`.
- **Existing Backend Pattern:** `supabase/functions/*` (Deno Edge Functions) + `supabase/migrations/*`.

---

## 4. Database Schema Blueprint (Metadata Only)

### `mcp_settings`
- `user_id` (uuid, PK, references `auth.users`)
- `enabled` (boolean, default `false`) — MCP On vs Paused
- `primary_device_id` (text, nullable) — Active Live Bridge device identifier
- `updated_at` (timestamptz)

### `mcp_connections`
- `id` (uuid, PK)
- `user_id` (uuid, FK)
- `client_id` (text) — OAuth client ID
- `client_label` (text) — Verified client name or user-assigned label (never blindly label unverified clients as "ChatGPT")
- `scope_mode` (text: `'selected' | 'all_eligible'`)
- `allowed_actions` (text: `'read_only' | 'read_write'`)
- `allow_trash` (boolean, default `false`)
- `status` (text: `'connected' | 'paused' | 'expired_inactivity' | 'reauth_required' | 'disconnected'`)
- `last_reauth_at` (timestamptz, NOT NULL) — Fixed 30-day clock; updated **only** on fresh login/re-auth
- `last_used_at` (timestamptz, nullable) — 15-day inactivity clock; updated **only** on successful authorized MCP activity
- `created_at` (timestamptz)
- `revoked_at` (timestamptz, nullable)

### `mcp_connection_documents`
- `connection_id` (uuid, FK)
- `doc_id` (text)
- `added_at` (timestamptz)
- Composite PK `(connection_id, doc_id)` — used when `scope_mode = 'selected'`.

### `mcp_requests` (No Document Content)
- `id` (uuid, PK) — Also serves as idempotency key
- `user_id` (uuid, FK)
- `connection_id` (uuid, FK)
- `action` (text: `'search' | 'read' | 'create' | 'prepend' | 'append' | 'edit' | 'trash'`)
- `doc_id` (text, nullable)
- `requested_sections` (jsonb, nullable) — Heading identifiers only, no body text
- `base_version_hash` (text, nullable) — SHA-256 hash of document at proposal time
- `status` (text: `'pending' | 'approved' | 'rejected' | 'consumed' | 'expired' | 'conflict'`)
- `expires_at` (timestamptz) — `created_at + 10 minutes`
- `approved_at` (timestamptz, nullable)
- `consumed_at` (timestamptz, nullable)
- `created_at` (timestamptz)

### `mcp_activity_log` (No Document Content)
- `id` (uuid, PK)
- `user_id` (uuid, FK)
- `connection_id` (uuid, FK)
- `client_label` (text)
- `action` (text)
- `doc_id` (text, nullable)
- `doc_title_snapshot` (text, nullable) — Optional; omit or keep minimal per privacy review
- `outcome` (text: `'allowed' | 'denied' | 'applied' | 'conflict' | 'expired' | 'error'`)
- `created_at` (timestamptz)

### `mcp_oauth_codes` / `mcp_oauth_tokens`
- Standard OAuth 2.1 + PKCE (`code_challenge`, `code_challenge_method = 'S256'`, `redirect_uri`, short-lived hashed access tokens).

**RLS:** Every table enforces `auth.uid() = user_id`. Edge Functions use service role only after verifying OAuth bearer token + connection state.

---

## 5. V1 MCP Toolset (18 Tools)

| Tool | Approval | Behavior |
|---|---|---|
| `list_documents` | Required (or 15m Trust Reads) | Lists eligible local docs in scope (default limit `200`, max `500`, optional `offset` & `tag` filter), sorted by `updatedAt` desc. |
| `search_documents` | Required (or 15m Trust Reads) | Searches eligible local docs in scope (up to `200` matches); approval modal warns that titles and matching snippets will be shared. |
| `find_related_docs` | Required (or 15m Trust Reads) | Ranks related eligible docs by tag (`+4`), title (`+3`), and snippet (`+1`) keyword overlap for a target `doc_id` or `topic`. |
| `get_document_outline` | Required (or 15m Trust Reads) | Returns headings, hierarchy, word count, section IDs, and unique interactive block IDs (`blk_1`, `blk_2`, ...) without full body text. |
| `search_inside_document` | Required (or 15m Trust Reads) | Searches inside a single document returning line numbers, enclosing heading, and surrounding context lines (`±0..6`). |
| `read_multiple_documents` | Required (or 15m Trust Reads) | Batches up to 15 document reads into ONE approval request with per-doc Smart Context Mode (`metadata`, `outline`, `snippet`, `section`, `full`). |
| `request_document_read` | Required (or 15m Trust Reads) | Creates read approval request for full doc or specific heading sections; supports Smart Context Mode (`metadata`, `outline`, `snippet`, `section`, `full`). |
| `read_document` | Consumes approved request | Fetches approved content live from leader tab via Realtime Broadcast. |
| `create_document` | Always Manual | Shows title + content preview; if `scope_mode = 'selected'`, user chooses whether new doc gets future MCP access. |
| `add_to_document` | Always Manual | Supports **Add to beginning** (inserts *after* YAML frontmatter if present) and **Add to end**. |
| `insert_live_block` | Always Manual | Validates `chart`, `calculator`, `datatable`, `layout`, or `mermaid` syntax *before* sending approval popup; wraps fenced block and shows validated badge in modal. |
| `edit_live_block` | Always Manual | Updates an existing live block by unique `block_id` (from `get_document_outline`) and `base_version_hash`. Validates syntax before notifying the user. |
| `propose_document_edits` | Always Manual (per-section) | Requires prior read + `base_version_hash`. Modal shows before/after diff with per-section checkboxes + Approve all / Reject all. |
| `move_to_trash` | Always Manual + `allow_trash` | Moves single doc to WriterMD Trash. Permanent delete is **never** exposed over MCP. |
| `get_request_status` | None (metadata only) | Returns `pending | approved | rejected | expired | consumed | conflict`. |
| `get_writermd_guide` | None | Topic-scoped syntax docs (`overview`, `chart`, `calculator`, `datatable`, `layout`, `mermaid`, `editing`). Generated from actual WriterMD parser specs. |
| `validate_writermd_block` | None | Validates block syntax using the real live-blocks parser rules. |
| `get_document_link` | None | Returns deep link to open document in WriterMD. |

### Smart Context Mode
Supported on `request_document_read` and `read_multiple_documents`:
- `metadata` — Title, ID, tags, word count, `version_hash`
- `outline` — Headings, section IDs, live block IDs, word count
- `snippet` — Relevant short excerpt
- `section` — Selected heading sections
- `full` — Entire document

### UX & OAuth Discovery Additions (v1.4)
- **OAuth 2.1 Auto-Discovery + DCR:** `mcp-server` serves RFC 9728 `/.well-known/oauth-protected-resource` + `WWW-Authenticate` on `401`; `mcp-oauth` serves RFC 7591 `POST /register` and `/.well-known/openid-configuration`; `/mcp?oauth=authorize` renders `McpOAuthAuthorizeCard`.
- **Global Live Approval Toast (`McpRequestToast`):** Keeps the Live Bridge active across all app routes and shows a floating corner toast with **Review** / **Deny** whenever a request arrives while the modal is closed.
- **Trust Reads (15 min):** Per-connection client-side (`localStorage`) toggle that auto-approves `list_documents`, `search_documents`, `find_related_docs`, and `read` requests for 15 minutes while keeping all write/trash actions strictly manual.

---

## 6. Connection State & Expiry Rules

| Condition | Status | Behavior |
|---|---|---|
| User turns MCP off | `paused` | Rejects all MCP requests; retains connection metadata. |
| 15 days no successful authorized activity | `expired_inactivity` | Rejects requests; requires reconnect/login. Pings/errors do **not** reset clock. |
| 30 days since `last_reauth_at` | `reauth_required` | Rejects requests; requires **fresh sign-in** (`prompt=login`). Normal tool use does **not** reset clock. Show in-app reminder 3 days before expiry. |
| User clicks Disconnect | `disconnected` | Revokes tokens & access immediately; cancels pending approvals. |
| Leader tab closed / offline | `bridge_disconnected` | Returned as clear human-readable error; UI clearly distinguishes **MCP On** vs **Bridge Connected**. |

---

## 7. Phased Implementation Plan

### Phase 1 — Core Live Bridge (Milestone 1)
1. **DB Migration:** `supabase/migrations/20261219000000_writermd_mcp_foundation.sql` (tables, RLS, indexes).
2. **OAuth 2.1 + PKCE & MCP Edge Functions:**
   - `supabase/functions/mcp-oauth/*` (authorize, token, revoke, discovery metadata, 30-day `last_reauth_at` enforcement).
   - `supabase/functions/mcp-server/index.ts` (Streamable HTTP endpoint, `search_documents`, `request_document_read`, `read_document`, `get_request_status`, `get_document_link`, Realtime Broadcast relay).
3. **Browser Live Bridge Client:**
   - `src/services/mcpBridgeService.ts` (Web Locks leader-tab election, Realtime Broadcast listener, device ID registration, eligibility filter excluding `isLocalOnly`/`isAiExcluded`/`isDeleted`, SHA-256 hashing helper).
   - `src/stores/useMcpStore.ts` (MCP status, Bridge status, pending approval queue, recent activity).
4. **WriterMD MCP Page & Approval UI:**
   - Dedicated MCP management page (status, Bridge status, connected apps, scope mode, permissions, platform setup guides, Disconnect / Turn off MCP).
   - Approval modal for Search and Read (`Allow once` / `Deny`, 10-min countdown).

### Phase 2 — Safe Local Changes
- `create_document` (with post-create scope toggle in selected mode).
- `add_to_document` (frontmatter-safe beginning / end).
- `propose_document_edits` (SHA-256 conflict check + heading-based section replacement + exact substring check + per-section checkboxes).
- Pre-edit `revisions` snapshot tagged with MCP client label + `mcp_activity_log` UI.
- `move_to_trash` (permission toggle default off + single-doc confirmation).

### Phase 3 — WriterMD-Specific Powers
- `get_writermd_guide` and `validate_writermd_block` derived directly from `src/features/live-blocks/*` parsers.

### Phase 4 — Compatibility, Security & Cost Verification
- End-to-end testing across ChatGPT, Gemini, and Grok supported surfaces.
- Background tab suspension, reconnect, duplicate request idempotency, slow network tests.
- Log/analytics audit verifying zero document content leakage before displaying public privacy copy.
- Measure request count, payload sizes, and relay cost (metadata only) to set beta fair-use limits.
