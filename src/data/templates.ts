export type TemplateCategory = 'Academic' | 'Engineering' | 'Product' | 'Productivity' | 'Skill';

export interface MarkdownTemplate {
  id: string;
  title: string;
  category: TemplateCategory;
  desc: string;
  badge?: string;
  content: string;
}

export const MARKDOWN_TEMPLATES: MarkdownTemplate[] = [
  // ── 1. ENGINEERING RFC & ARCHITECTURE DESIGN ──────────────────────
  {
    id: 'engineering-rfc',
    title: 'Engineering RFC & Architecture Design.md',
    category: 'Engineering',
    desc: 'Gold-standard technical proposal (RFC) for systems architecture, API contracts, data schemas, and reliability SLAs.',
    badge: 'Engineering Standard',
    content: `# RFC-[000]: [Systems Architecture / Initiative Title]

> [!IMPORTANT]
> **Author**: [Lead Engineer / Systems Architect]  
> **Status**: In Review (Draft / In Review / Approved / Implemented)  
> **Target Release**: Q4 2026 • **Reviewers**: @infra-lead, @security-team, @staff-eng  
> **Last Updated**: ${new Date().toISOString().split('T')[0]}

---

## 1. Executive Summary & Problem Context
Provide a concise 2-3 paragraph overview of the technical challenge. What bottleneck or scalability limit necessitates this design, and what is the impact of not solving it?

- **Core Problem**: Our document synchronization queue experiences lock contention under high concurrency (>10,000 req/s).
- **Proposed Solution**: Introduce a write-ahead log with client-side conflict-free replicated data types (CRDT) backed by IndexedDB and edge workers.
- **Estimated Effort**: 3 sprints (1 Staff Engineer, 2 Fullstack Engineers).

---

## 2. Goals & Non-Goals

### Goals
- Achieve sub-10ms keystroke-to-disk local persistence latency.
- Provide automatic multi-master conflict resolution with zero data loss.
- Maintain backward compatibility with current Markdown AST serialization schemas.

### Non-Goals
- Real-time video/voice streaming over WebRTC (deferred to Phase 3).
- Legacy browser support for engines lacking Web Workers and IndexedDB v3.

---

## 3. High-Level System Architecture

\`\`\`mermaid
flowchart TD
    Client["Client Browser (IndexedDB Local Vault)"] -->|"Delta Sync (gRPC/WS)"| Gateway["Edge API Gateway (Cloudflare / Envoy)"]
    Gateway -->|"Batch Writes"| SyncService["Sync & Resolution Engine"]
    SyncService -->|"Fast Cache"| Redis[("Redis Cluster")]
    SyncService -->|"Durable Store"| Postgres[("PostgreSQL 16 Primary")]
\`\`\`

### Architectural Components
1. **Client Persistence Engine**: Local-first IndexedDB storage guaranteeing 100% offline functionality.
2. **Edge Ingestion Layer**: Authenticates requests via JWT, validates payload schemas, and rates limits clients.
3. **Conflict Resolution Worker**: Applies state-based LWW (Last-Write-Wins) or CRDT operations in monotonic sequence.

---

## 4. API & Interface Specifications

### Endpoint: \`POST /api/v2/documents/sync\`
Submits a batch of client mutations to the cloud synchronization engine.

#### Request Headers
\`\`\`http
Authorization: Bearer <user_token>
Content-Type: application/json
X-Client-Version: 0.9.2
\`\`\`

#### Request Payload
\`\`\`json
{
  "documentId": "doc_9832_vault",
  "clientTimestamp": "2026-09-30T10:00:00Z",
  "baseRevision": 42,
  "operations": [
    {
      "op": "insert",
      "position": 128,
      "text": "## Architecture Specifications\n"
    }
  ]
}
\`\`\`

#### Response: \`200 OK\`
\`\`\`json
{
  "status": "synchronized",
  "serverRevision": 43,
  "checksum": "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
}
\`\`\`

---

## 5. Data Storage & Schema Migrations

| Table Name | Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| \`documents\` | \`id\` | UUID | PRIMARY KEY | Unique document identifier |
| \`documents\` | \`user_id\` | UUID | REFERENCES auth.users | Document owner ID |
| \`documents\` | \`content\` | TEXT | NOT NULL | Raw GFM Markdown payload |
| \`documents\` | \`version\` | BIGINT | DEFAULT 1 | Monotonic revision vector |
| \`documents\` | \`updated_at\`| TIMESTAMPTZ | NOT NULL | Last modification timestamp |

---

## 6. Performance SLAs & Reliability
- **p95 Read Latency**: < 15ms (Edge cached).
- **p99 Write Latency**: < 60ms (Durable PostgreSQL commit).
- **Availability Target**: 99.95% uptime with multi-region failover replicas.
- **Data Loss Tolerance (RPO)**: 0 seconds for local IndexedDB; < 5 seconds for cloud sync.

---

## 7. Security, Privacy & Access Control
- All payloads encrypted at rest via AES-256-GCM.
- Transport strictly requires TLS 1.3 with HSTS preloading.
- Supabase Row-Level Security (RLS) policies prevent unauthorized cross-tenant read/write access.

---

## 8. Phased Rollout & Rollback Plan

\`\`\`
[Stage 1: Internal Dogfooding (10% Traffic)] ➔ [Stage 2: Beta Testers (25%)] ➔ [Stage 3: 100% Production]
\`\`\`

- **Rollback Trigger**: If error rate exceeds 0.05% or sync latency p99 exceeds 150ms over a 5-minute window.
- **Rollback Procedure**: Revert feature flag \`ENABLE_V2_SYNC\` in edge config; clients automatically fall back to v1 REST polling without client reload.

---

## 9. Open Questions & Alternatives Considered
1. *Considered OT vs CRDT*: Chose state-based CRDTs due to offline-first requirements without continuous server connection.
2. *Open Question*: Should binary asset attachments be deduplicated on client or in edge bucket storage?
`
  },

  // ── 2. PRODUCT REQUIREMENTS DOCUMENT (PRD) ──────────────────────
  {
    id: 'product-spec-prd',
    title: 'Product Requirements Document (PRD).md',
    category: 'Product',
    desc: 'Modern executive PRD aligning product vision, user problem statements, personas, functional scope matrix, and OKR metrics.',
    badge: 'Product Standard',
    content: `# PRD: [Feature / Product Initiative Name]

> [!IMPORTANT]
> **Product Lead**: [PM Name] • **Engineering Lead**: [Tech Lead Name]  
> **Target Release**: v1.0 Launch (Q4 2026) • **Status**: Ready for Engineering  
> **Executive Sponsor**: [Executive Name] • **Design Lead**: [Designer Name]

---

## 1. Executive Summary & The "Why Now"
Provide a high-impact overview of this product initiative. Why is this feature essential for user growth, retention, or workflow velocity right now?

- **Vision**: Empower knowledge workers, engineers, and technical creators to draft publication-ready Markdown documents with zero friction and uncompromised local privacy.
- **Market Opportunity**: Modern writing tools have become sluggish and bloated with unsolicited AI popups and complex databases. Users want a clean, lightning-fast typing sanctuary.

---

## 2. Target Personas & Core User Journeys

| Persona | Role & Context | Core Pain Point | How This Initiative Solves It |
| :--- | :--- | :--- | :--- |
| **Alex (The Staff Engineer)** | Writes RFCs, API specs, and system designs daily | Slow browser editors freeze during long markdown files | 0ms keystroke latency with local IndexedDB persistence |
| **Elena (The Technical Writer)** | Crafts user guides and SDK documentation | Exporting to clean vector PDF destroys formatting | Sandboxed PDF studio with running headers and custom TOC |
| **Jordan (The Privacy Purist)** | Works in strict offline or regulated environments | Proprietary cloud apps store data on unknown servers | 100% local-first data ownership; files remain pure standard \`.md\` |

---

## 3. Success Metrics & Key Results (OKRs)

| Objective | Key Metric (KPI) | Baseline | Target Goal | Measurement Method |
| :--- | :--- | :--- | :--- | :--- |
| **Typing Responsiveness** | Input Keystroke Latency | 28ms | < 2ms (Zero lag) | Browser Performance API |
| **Document Retention** | 30-Day Active Writer Rate | 42% | > 65% | Client-side telemetry opt-in |
| **Export Satisfaction** | PDF / Word Export Success Rate | 88% | > 99.5% | Client export error reporting |
| **Feature Adoption** | Slash Command (/) Usage | 15% of sessions | > 60% of sessions | Interaction frequency audit |

---

## 4. Functional Requirements & Scope Matrix

### Phase 1: Must-Have (P0 - Critical for Launch)
- [x] **FR-1.1**: Centered paper writing canvas with dimmed line numbers and generous horizontal margin.
- [x] **FR-1.2**: Floating formatting dock anchored above text cursor with 2-second auto-dismiss on typing.
- [x] **FR-1.3**: Raycast/Linear style mouse-following border glow on document library cards.
- [ ] **FR-1.4**: Instant one-click publication link generation with optional password protection.

### Phase 2: Should-Have (P1 - High Priority)
- [ ] **FR-2.1**: Revision history timeline with visual inline diff comparison and 1-click restore.
- [ ] **FR-2.2**: Client-side WebP image optimizer automatically compressing drag-and-drop images.
- [ ] **FR-2.3**: Word count focus sprints with pomodoro timer telemetry.

### Phase 3: Nice-to-Have (P2 - Post-v1.0 Polish)
- [ ] **FR-3.1**: Custom community theme marketplace with user-defined CSS palettes.
- [ ] **FR-3.2**: Multi-user real-time collaborative peer-to-peer editing via WebRTC.

---

## 5. Non-Functional Requirements (NFRs)
- **Zero-Flicker Navigation**: All page route transitions must maintain previous screen content during chunk loads without flashing blank loaders.
- **High-Contrast Dark Mode**: Text selection in writing and preview modes must pass WCAG AAA contrast ratio standards (minimum 7:1 against background).
- **Offline Resilience**: The application must function 100% offline as a Progressive Web App (PWA) with cached service workers.

---

## 6. Edge Cases & Mitigations
1. **Network Interruption during Cloud Sync**: Client queues unsynced operations in an IndexedDB outbox and retries with exponential backoff once \`navigator.onLine\` triggers.
2. **Extreme Document Size (>100,000 words)**: CodeMirror 6 viewport virtualization ensures only visible DOM lines are rendered, preventing memory exhaustion.
3. **Accidental Tab Closure**: Unsaved buffer changes trigger \`beforeunload\` alert; auto-save writes to disk every 400ms.

---

## 7. Milestones & Launch Checklist
- [x] **Milestone 1**: Core Markdown Engine & KaTeX Formula integration completed.
- [x] **Milestone 2**: Raycast/Linear card redesign and dark mode contrast fix deployed.
- [ ] **Milestone 3**: End-to-end user testing with 50 beta engineering leads.
- [ ] **Milestone 4**: v1.0 Public Production Release.
`
  },

  // ── 3. AGENT SKILL BLUEPRINT (SKILL.md) ─────────────────────────
  {
    id: 'agent-skill-blueprint',
    title: 'Agent Skill Blueprint (SKILL.md)',
    category: 'Skill',
    desc: 'Reusable base template for authoring AI Agent SKILL.md files with YAML frontmatter, triggers, workflow steps, and verification rules.',
    badge: 'Agent Skill Base',
    content: `---
name: [skill-kebab-case-name]
description: >-
  [Concise 1-2 sentence summary of what this skill does and the exact situations
  when the agent should load and follow it.]
---

# [Skill Title]

> [!NOTE]
> **Scope**: [Define the exact domain, files, or workflows this skill governs.]  
> **When to Load**: [List specific user intents, file types, or trigger conditions.]

---

## 1. Outcome & Objective
State in one clear sentence what will be true once this skill's workflow completes:
- **Primary Outcome**: [e.g., Target module is updated with minimal diff and verified by tests.]

---

## 2. Trigger Conditions
Load and apply this skill whenever:
1. The user asks to **[primary action / keyword]**.
2. A task touches **[specific directory, config, or file pattern]**.
3. **[Edge case or quality gate]** must be enforced before completion.

---

## 3. Core Workflow Steps

### Step 1: Ground & Inspect
- Locate the owning files before proposing or writing edits.
- Read existing callers, types, and tests to preserve contracts.

### Step 2: Plan & Execute Minimal Changes
- Keep changes strictly scoped to the requested outcome.
- Reuse existing project helpers, tokens, and patterns rather than duplicating logic.

### Step 3: Verify Before Reporting
- Run the narrowest failing-capable check (unit tests, typecheck, linter, or UI flow).
- Confirm zero regressions on adjacent features.

---

## 4. Rules & Guardrails (Do Not Skip)
- **Rule 1**: Never fabricate file paths, symbol names, or test results.
- **Rule 2**: Do not introduce unrequested refactors or extra dependencies.
- **Rule 3**: [Add domain-specific constraint here.]

---

## 5. Output & Completion Checklist
- [ ] Owning files read and verified before editing
- [ ] Minimal, clean diff applied
- [ ] Typecheck / targeted tests executed and passing
- [ ] Final summary cites only observed files and verified results

---

## 6. Example Usage
\`\`\`markdown
User: "Use @[skill-kebab-case-name] to [example task]."
Agent:
1. Reads owning files -> identifies exact lines.
2. Applies scoped change -> runs verification check.
3. Reports exact files changed and test output.
\`\`\`
`
  },

  // ── 4. ACADEMIC NOTES & EXAM PREPARATION ──────────────────────────
  {
    id: 'academic-notes-and-exam-preparation',
    title: 'academic-notes-and-exam-preparation.md',
    category: 'Academic',
    desc: 'Structured study workspace for college lectures, semester exams, formulas, Mermaid diagrams, collapsible Q&A, and revision tracking.',
    badge: 'Student Essential',
    content: `# Study Notes — Unit 01: Database Management Systems (DBMS)

> [!NOTE]
> **Subject**: Database Management Systems (CS-502)  
> **Semester**: Semester 5 • **Unit / Chapter**: Unit 01 — Relational Model & Normalization  
> **Exam Weightage**: 18 Marks • **Last Revised**: ${new Date().toISOString().split('T')[0]}

:::progress{value=65 max=100 label="Unit 01 Revision Progress"}
:::

---

## 1. Learning Objectives
- Understand the relational data model, keys (Primary, Candidate, Foreign), and integrity constraints.
- Normalize unnormalized schemas up to **BCNF** to eliminate insertion, update, and deletion anomalies.
- Apply relational algebra operations ($\\sigma$, $\\pi$, $\\bowtie$) to query structured tables.

---

## 2. Key Concepts & Definitions

| Term | Definition | Exam Keyword |
| --- | --- | --- |
| **Super Key** | Any set of attributes that uniquely identifies a tuple in a relation. | Uniqueness |
| **Candidate Key** | Minimal super key with no redundant attributes. | Minimal Super Key |
| **Functional Dependency ($X \\to Y$)** | Value of $X$ uniquely determines the value of $Y$. | Determinant |
| **BCNF** | Stronger 3NF where for every non-trivial FD $X \\to Y$, $X$ is a super key. | Super Key Determinant |

---

## 3. Detailed Notes with Examples

### Normalization Pipeline
1. **1NF (First Normal Form)**: Atomic values only; no repeating groups or multi-valued attributes.
2. **2NF (Second Normal Form)**: In 1NF + no **partial dependency** (non-prime attribute depending on part of a composite key).
3. **3NF (Third Normal Form)**: In 2NF + no **transitive dependency** ($A \\to B$ and $B \\to C$ where $B$ is non-prime).
4. **BCNF (Boyce-Codd Normal Form)**: Every determinant is a candidate/super key.

> [!TIP]
> **Quick Exam Rule**: Every relation in BCNF is automatically in 3NF, 2NF, and 1NF—but the reverse is not always true.

---

## 4. Formulas & Diagrams

### Relational Algebra & Cardinality Formula
$$
\\text{Lossless Join Condition: } (R_1 \\cap R_2) \\to R_1 \\quad \\text{or} \\quad (R_1 \\cap R_2) \\to R_2
$$

\`\`\`mermaid
flowchart LR
    UNF["Unnormalized Table"] -->|"Remove multi-valued attrs"| NF1["1NF"]
    NF1 -->|"Remove partial dependency"| NF2["2NF"]
    NF2 -->|"Remove transitive dependency"| NF3["3NF"]
    NF3 -->|"Every determinant = Super Key"| BCNF["BCNF"]
\`\`\`

---

## 5. Important Questions (2, 3 & 5 Marks)

### 2-Mark Questions
1. Define **Entity Integrity** and **Referential Integrity** constraints.
2. Differentiate between **Super Key** and **Candidate Key** with one example.

### 3-Mark Questions
1. Explain **Insertion, Update, and Deletion anomalies** using an unnormalized Student-Course table.
2. Write the closure of attribute set $A^+$ given $F = \\{A \\to B, B \\to C, CD \\to E\\}$.

### 5-Mark Questions
1. Decompose $R(A, B, C, D, E)$ with functional dependencies into **3NF** and verify lossless-join & dependency preservation.

---

## 6. Practice Questions (Collapsible Answers)

<details>
<summary>Q1. Given R(A, B, C, D) and F = {A → B, B → C, C → D}. Find the Candidate Key and highest normal form.</summary>

**Answer:**
- Attribute closure $A^+ = \\{A, B, C, D\\}$, so **$A$ is the Candidate Key**.
- Prime attribute = $\\{A\\}$; Non-prime = $\\{B, C, D\\}$.
- Since $B \\to C$ and $C \\to D$ are transitive dependencies on non-prime attributes, $R$ is in **2NF** (not 3NF).

</details>

<details>
<summary>Q2. Why is a Foreign Key allowed to contain NULL values in SQL?</summary>

**Answer:**  
A Foreign Key can be \`NULL\` when the relationship is **optional** (e.g., an \`Employee\` row whose \`DepartmentID\` is not yet assigned). Referential integrity only requires that *non-null* foreign key values match an existing primary key in the parent table.

</details>

---

## 7. Quick Revision Cheat Sheet
- **1NF**: Atomic cells, unique rows.
- **2NF**: No partial dependency on composite PK.
- **3NF**: No transitive dependency ($\\text{Non-prime} \\to \\text{Non-prime}$).
- **BCNF**: LHS of every non-trivial FD must be a super key.
- **ACID**: Atomicity, Consistency, Isolation, Durability.

---

## 8. Chapter Completion Checklist
- [x] Read lecture slides & textbook examples
- [x] Memorize key definitions & normalization rules
- [ ] Solve 5 previous-year 5-mark numerical problems
- [ ] Complete timed 20-minute self-test

---

## 9. Self-Assessment & Revision Tracker

\`\`\`datatable
title: Topic Confidence Tracker
pageSize: 10
aggregate: avg
Topic, Notes Done, Practice Solved, Confidence (%)
Keys & Constraints, Yes, 6, 90
Functional Dependencies, Yes, 4, 75
1NF to 3NF Decomposition, Yes, 3, 65
BCNF & Lossless Joins, In Progress, 1, 45
\`\`\`
`
  },

  // ── 5. PROJECT DOCUMENTATION & TECHNICAL REPORT ───────────────────
  {
    id: 'project-documentation-and-technical-report',
    title: 'project-documentation-and-technical-report.md',
    category: 'Engineering',
    desc: 'Complete software project report for college final-year projects, hackathons, and engineering deliverables with ER diagrams and test cases.',
    badge: 'Academic · Engineering',
    content: `# Project Report — [Project Name]

> [!IMPORTANT]
> **Version**: v1.0 • **Date**: ${new Date().toISOString().split('T')[0]}  
> **Team / Author**: [Your Name / Team Name] • **Domain**: Full-Stack / AI Systems  
> **Repository**: \`github.com/username/project-name\`

---

## 1. Project Overview & Abstract
Write a crisp 1–2 paragraph abstract summarizing what the system builds, who it serves, the core technical architecture, and the measurable outcome achieved.

> [!NOTE]
> **PDF Cover Page Tip**: Use **PDF Export Studio** to render this report with a clean cover page, automatic table of contents, and vector Mermaid diagrams.

---

## 2. Problem Statement & Proposed Solution
- **Problem Statement**: Existing workflows suffer from slow manual processing, fragmented data storage, and lack of real-time offline reliability.
- **Proposed Solution**: Build a local-first web application powered by IndexedDB, modular REST/Edge APIs, and automated validation pipelines.

---

## 3. Objectives & Scope
### Objectives
- Deliver sub-100ms interactive UI response times for core user workflows.
- Ensure offline-first persistence with conflict-safe cloud synchronization.
- Maintain >= 90% automated test coverage across critical business logic.

### Scope
- **In Scope**: User authentication, core CRUD workflows, real-time analytics dashboard, PDF/CSV export.
- **Out of Scope**: Native iOS/Android binaries (planned for v2.0).

---

## 4. Functional & Non-Functional Requirements

| ID | Category | Requirement | Priority |
| --- | --- | --- | --- |
| **FR-01** | Functional | Users can create, edit, search, and export structured records offline. | High |
| **FR-02** | Functional | Role-based access control for standard users and administrators. | High |
| **NFR-01** | Performance | Initial page load < 1.5s on 4G connections. | Medium |
| **NFR-02** | Security | All API routes protected by JWT auth and input schema validation. | Critical |

---

## 5. Technology Stack

::::columns{cols=2}
:::metric{label="Frontend" value="React + TS" delta="Vite + Tailwind"}
:::
:::metric{label="Backend & DB" value="Postgres" delta="IndexedDB Local"}
:::
::::

- **Frontend**: React 19, TypeScript, Tailwind CSS
- **State & Storage**: Zustand, TanStack Query, IndexedDB (Dexie)
- **Backend**: Node.js / Edge Functions, PostgreSQL (Supabase)
- **Testing & CI**: Vitest / Node Test Runner, GitHub Actions

---

## 6. System Architecture

\`\`\`mermaid
flowchart TD
    UI["Client Web App (React + IndexedDB)"] -->|"HTTPS / JSON"| API["API Gateway & Auth Layer"]
    API -->|"Validated Queries"| Service["Core Application Service"]
    Service -->|"Read / Write"| DB[("PostgreSQL Database")]
    Service -->|"Async Jobs"| Worker["Background Export / Sync Worker"]
\`\`\`

---

## 7. ER Diagram & Database Schema

\`\`\`mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ TASKS : contains
    USERS {
        uuid id PK
        string email
        string role
        timestamp created_at
    }
    PROJECTS {
        uuid id PK
        uuid user_id FK
        string title
        string status
    }
    TASKS {
        uuid id PK
        uuid project_id FK
        string title
        boolean completed
    }
\`\`\`

---

## 8. Module-Wise Implementation

### Module A: Local Persistence & Sync Engine
\`\`\`typescript
export async function saveProjectRecord(id: string, payload: ProjectInput) {
  await db.projects.put({
    id,
    ...payload,
    updatedAt: Date.now(),
    syncStatus: 'pending',
  });
}
\`\`\`

### Module B: Export & Reporting Pipeline
- Compiles structured Markdown/JSON data into print-ready PDF and structured CSV outputs.

---

## 9. Screenshots & Output
- \`[Insert Dashboard Screenshot Here]\`
- \`[Insert Architecture / Result Output Screenshot Here]\`

---

## 10. Testing & Test Cases

\`\`\`datatable
title: System Verification & Test Suite
pageSize: 10
aggregate: avg
Test ID, Module, Expected Outcome, Status, Pass Rate (%)
TC-01, Auth Flow, Valid JWT issued on login, Passed, 100
TC-02, Offline Save, Record persists in IndexedDB, Passed, 100
TC-03, Export PDF, Vector diagrams render cleanly, Passed, 100
TC-04, Edge Validation, Rejects malformed payload (400), Passed, 100
\`\`\`

---

## 11. Limitations & Future Enhancements
- **Current Limitations**: Single-user workspace editing; large media attachments are capped by browser storage quota.
- **Future Enhancements**: Real-time multiplayer collaboration via CRDTs and native mobile companion apps.

---

## 12. Conclusion & References
1. **Conclusion**: The project successfully demonstrates a reliable, fast, and maintainable architecture ready for production deployment.
2. **References**:
   - MDN Web Docs — *IndexedDB API & Service Workers*
   - React & TypeScript Official Documentation
`
  },

  // ── 6. DEVELOPER WORKSPACE & SPRINT JOURNAL ───────────────────────
  {
    id: 'developer-workspace-and-sprint-journal',
    title: 'developer-workspace-and-sprint-journal.md',
    category: 'Productivity',
    desc: 'Daily engineering workspace for sprint objectives, bug tracking, technical debt, performance metrics, and time estimation.',
    badge: 'Daily Workspace',
    content: `# Sprint 04 — Developer Workspace & Journal

> [!NOTE]
> **Sprint Window**: Dec 14 – Dec 21, 2026 • **Owner**: Solo / Core Eng  
> **Focus**: Parser stability, bundle optimization, and PWA release readiness.

::::columns{cols=3}
:::metric{label="Tasks Done" value="12" delta="+4 this week"}
:::
:::metric{label="Open Tasks" value="04" delta="2 high priority"}
:::
:::metric{label="Build Time" value="3.8s" delta="-18% faster"}
:::
::::

---

## 1. Weekly Sprint Objectives
- [x] Eliminate markdown parser edge-case crashes on nested code blocks.
- [x] Reduce initial JS bundle size below 220 KB gzipped.
- [ ] Ship automated PWA update activation without stale reload loops.

---

## 2. Daily Development Logs

### Thursday — Dec 17
- **Completed**: Fixed \`CommandPaletteModal\` backdrop blur lag and updated starter templates.
- **Next**: Run production build and verify \`vite-plugin-pwa\` service worker lifecycle.

### Wednesday — Dec 16
- **Completed**: Added interactive block support (\`chart\`, \`calculator\`, \`datatable\`) in PDF Studio.
- **Notes**: Bundled local TTF fonts eliminated the 30s remote font hang.

---

## 3. Prioritized Task Backlog
- [x] **[P0]** Fix parser crash on unclosed math blocks
- [x] **[P1]** Optimize \`Cmd + K\` modal open latency
- [ ] **[P1]** Add keyboard shortcut hints to slash menu
- [ ] **[P2]** Refactor duplicate export helper utilities

---

## 4. Bug Tracker

\`\`\`datatable
title: Active & Resolved Bugs
pageSize: 10
aggregate: count
ID, Summary, Severity, Status, Owner
BUG-104, PWA stuck on old SW until version bump, High, In Progress, Core
BUG-103, Cmd+K backdrop blur drops frames on low-end GPU, Medium, Fixed, UI
BUG-102, Currency $50 parsed as inline KaTeX, High, Fixed, Parser
BUG-101, Callout note block rendered grey in PDF, Low, Fixed, PDF Studio
\`\`\`

---

## 5. Technical Debt Register
| Area | Debt Description | Impact | Planned Fix |
| --- | --- | --- | --- |
| **Templates** | Static category icon mapping | Low | Map category metadata cleanly |
| **SW Cache** | Manual semver-only update check | High | Add buildId + \`skipWaiting\` |

---

## 6. Implementation Decisions
- **Decision**: Use \`registerType: 'autoUpdate'\` with \`skipWaiting: true\` + \`buildId\` check in \`version.json\`.
- **Rationale**: Prevents users from getting stuck on stale cached bundles even when deploying hotfixes on the same semver.

---

## 7. Code Snippets & Useful Commands
\`\`\`powershell
# Run full typecheck + production build
npm run build

# Run targeted test suite
npm test
\`\`\`

---

## 8. Performance Tracking & Time Estimator

\`\`\`chart
type: line
title: Weekly Build Time (seconds)
color: #8257F5
width: 2.5
smooth: true
points: true
data:
  Mon: 5.4
  Tue: 4.9
  Wed: 4.3
  Thu: 3.8
\`\`\`

\`\`\`calculator
title: Sprint Capacity & Effort Estimator
currency: hrs
inputs:
  remaining_tasks: slider(1, 20, 4, 1)
  avg_hours_per_task: 2.5
  buffer_hours: 3
outputs:
  estimated_work: remaining_tasks * avg_hours_per_task
  total_with_buffer: estimated_work + buffer_hours
\`\`\`

---

## 9. Blockers & Dependencies
- Waiting on final QA verification of payment webhook status on staging.

---

## 10. Release Checklist
- [x] \`npm run build\` passes with zero TypeScript errors
- [ ] All interactive blocks verified in live preview & PDF Studio
- [ ] Changelog updated and deployed

---

## 11. Weekly Retrospective
- **What went well**: Shipping local bundled fonts and live blocks in PDF Studio dramatically improved UX.
- **What to improve**: Catch service worker caching issues earlier with an automated preview check.
`
  }
];
