# Minimal Editor Declutter & Final Polishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform MD Writer into a minimal, distraction-free markdown studio by cleaning up editor clutter, fixing navigation active states, adding breathing room to Cmd+K, aligning the homepage demo 1:1 with real app rendering, modernizing the publish experience, and implementing strict Pro feature gating with a 49-user 1-month free coupon.

**Architecture:** Client-side React 19 + TypeScript + Tailwind CSS application using CodeMirror 6, IndexedDB (Dexie), and Supabase. Clutter is removed from header/toolbar/status bars; state indicators are streamlined to a single navbar badge; the coupon system provides atomic validation with plan auto-adjustment to monthly.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, Lucide Icons, CodeMirror 6, Framer Motion, Dexie.js, Supabase Client.

**Spec:** User request for final polishing and minimalization across 6 designated phases.

## Global Constraints
- Do not break existing document saving, export, or keyboard shortcuts.
- No two-way binding between markdown title heading and document filename (user can edit title freely).
- Lifetime tier is strictly claim/reservation only (live payment not active yet).
- Coupon `FIRST49` / `PRO49` strictly grants 1 month of Pro Studio free, capped at 49 users. If Yearly is selected, it shifts to Monthly.

---

## Phase 1: Global Navigation & Command Palette Polishing

### Task 1: Active Nav Link Highlight in Navbar
**Files:**
- Modify: `src/components/home/Navbar.tsx`

- [ ] **Step 1: Implement active section scrollspy and route detection**
  - Track active route (`/blog`, `/documents`) via `location.pathname`.
  - On the home page (`/`), track active section (`features`, `architecture`, `pricing`, `faq`) using an IntersectionObserver or scroll position listener.
  - Apply active link pill styling: `bg-neutral-100 dark:bg-neutral-800 text-neutral-950 dark:text-white font-semibold px-2.5 py-1 rounded-lg` with smooth transition.
  - Also apply active styling to mobile drawer links.
- [ ] **Step 2: Verify active link highlighting in browser / build**
  - Confirm `/documents` and `/blog` links highlight when on those routes.
  - Confirm scrolling past sections on Home page highlights Features, Architecture, Pricing, FAQ appropriately.

### Task 2: Modernize Search Bar & Breathing Room in Command Palette
**Files:**
- Modify: `src/components/common/CommandPaletteModal.tsx`

- [ ] **Step 1: Refactor Search Bar Container & Spacing**
  - Increase input container padding from `px-4 py-3.5` to `px-5 py-4 sm:py-4.5`.
  - Upgrade search icon to `w-5 h-5 text-neutral-400 dark:text-neutral-500`.
  - Modernize input field: `text-sm sm:text-base font-medium placeholder-neutral-400 dark:placeholder-neutral-500`.
  - Enhance ESC badge and clear button with clean padding and subtle border tokens.
  - Add breathing room to results list (`p-3 space-y-1`) and items with comfortable padding (`px-3.5 py-2.5 rounded-xl`).
- [ ] **Step 2: Verify Command Palette appearance & interactions**
  - Press `Cmd+K` / `Ctrl+K` or click search, confirm spacious modern look and responsive keyboard navigation.

---

## Phase 2: Editor Decluttering & Minimalization

### Task 3: Initialize Document Content Title on Creation
**Files:**
- Modify: `src/components/document/CreateDocumentModal.tsx`

- [ ] **Step 1: Use provided filename as initial Markdown H1 heading**
  - When user creates a document with a filename (e.g., `My Document` or `meeting-notes.md`), extract the clean name without `.md`.
  - Set the initial markdown content for blank template to `# ${cleanName}\n\nStart typing...`.
  - Ensure no ongoing two-way sync is introduced (user is free to edit the text or filename independently).

### Task 4: Streamline Editor Header (Remove Title Input, PWA Button; Add Status Indicator)
**Files:**
- Modify: `src/features/editor/components/EditorHeader.tsx`

- [ ] **Step 1: Remove document title input and mobile title sub-row**
  - Remove `<input>` for document title from desktop header (Zone 1) and mobile sub-row (`sm:hidden`).
  - Keep the "Back to Docs" arrow button cleanly aligned.
- [ ] **Step 2: Add consolidated Status Indicator in Editor Navbar**
  - Display a clean status badge in the header:
    - If user is signed in to Supabase & document is synced: `☁️ Cloud Synced` (or `Cloud Sync`).
    - Otherwise: `● Local Saved` (or `Saving...` / `Saved (Offline)`).
  - Clicking this status indicator opens storage / sync details.
- [ ] **Step 3: Remove PWA Install Button from Editor Header**
  - Remove `<PwaInstallButton variant="compact" />` from `EditorHeader.tsx`.

### Task 5: Clean Editor Status Bar (Remove ~minutes and Dexie local private)
**Files:**
- Modify: `src/features/editor/components/EditorStatusBar.tsx`

- [ ] **Step 1: Remove ~minutes read time and Dexie private telemetry**
  - Remove `~{readingTime} min read` from left stats.
  - Remove `⚡ Dexie Local (Private)` / `⚡ Dexie + ☁️ Synced` from bottom right.
  - Leave essential telemetry: cursor Ln/Col, lines, words, chars, focus tools, and sprint timer.

### Task 6: Strip Tools Menu Clutter
**Files:**
- Modify: `src/features/editor/components/EditorToolsMenu.tsx`
- Modify: `src/features/editor/components/EditorMobileOverflowMenu.tsx`

- [ ] **Step 1: Remove clutter items from Tools menu**
  - Remove Mimo, Print & PDF Studio, Table Builder, Embed Image Studio, Templates Library, Preferences & Settings, Clear Content, and Delete Document from `EditorToolsMenu.tsx`.
  - Keep Document Outline and Revision History in the menu.
  - Mirror cleanup in `EditorMobileOverflowMenu.tsx` if needed.

### Task 7: Clean Document Sidebar (Stats & Info tabs)
**Files:**
- Modify: `src/components/editor/DocumentDrawer.tsx`

- [ ] **Step 1: Remove Silent/Speech reading time and Readability grade from Stats tab**
  - Remove Silent Reading Time, Speaking / Speech Time, and Readability Grade block.
  - Retain word, char, and line counters.
- [ ] **Step 2: Remove Clear Content and Delete Document from Info tab**
  - Remove the "Danger Zone Actions" section (Clear Editor Content and Delete Document buttons) from the Info tab.

### Task 8: Remove Green Dot & Subtitle Text from Pane Headers
**Files:**
- Modify: `src/features/editor/components/EditorWorkspace.tsx`
- Modify: `src/features/editor/components/EditorPreviewPane.tsx`

- [ ] **Step 1: Remove green dot next to Raw Markdown**
  - In `EditorWorkspace.tsx`, remove `<span className="w-2 h-2 rounded-xs bg-emerald-500 dark:bg-emerald-400" />`.
- [ ] **Step 2: Remove GFM subtitle text from Live Rendered Preview**
  - In `EditorPreviewPane.tsx`, remove `<span className="text-[11px] text-neutral-500 ...">GFM • KaTeX Math • Highlights</span>`.

---

## Phase 3: Home Page Demo Realism & Hero Section Polish

### Task 9: Clean 1:1 Relatable Home Page Workspace Demo
**Files:**
- Modify: `src/components/home/StudioWorkspaceDemo.tsx`

- [ ] **Step 1: Remove mode toggles & artificial rainbow syntax colors**
  - Remove `Technical Specs`, `KaTeX Math`, `Mimo AI Diff` mode switches.
  - Remove rainbow colored lines in the raw markdown code display.
- [ ] **Step 2: Provide an authentic, relatable markdown snippet with 1:1 render**
  - Use a relatable Project/Meeting note with title, bold text, bulleted tasks, and a quote.
  - Ensure the rendered right pane matches the exact text and format of the raw left pane.

---

## Phase 4: Publish Experience & Minimal Modal Overhaul

### Task 10: Remove Icon from Publish Button in Header
**Files:**
- Modify: `src/features/editor/components/EditorHeader.tsx`

- [ ] **Step 1: Remove Globe icon from Publish button**
  - Remove `<Globe className="w-3.5 h-3.5" />`, leaving clean text `Publish`.

### Task 11: Minimal, Premium Publish Modal Redesign
**Files:**
- Modify: `src/components/editor/PublishModal.tsx`

- [ ] **Step 1: Redesign PublishModal matching Mimo Drawer aesthetic**
  - Streamline header, backdrop, and card container with smooth framer-motion animations.
  - Minimal clean inputs for slug and optional password protection.
  - Modern toggle switches and clean action buttons (`Publish to Web`, `Copy Link`, `Unpublish`).

---

## Phase 5: Pro Feature Locking & 49-User Free Month Coupon

### Task 12: Implement FIRST49 Coupon Engine with 49-User Limit
**Files:**
- Create: `src/services/couponService.ts`
- Modify: `src/services/paymentService.ts`

- [ ] **Step 1: Add coupon redemption logic with atomic 49-user cap**
  - Define `FIRST49` (and alias `PRO49`).
  - Track claimed redemptions (capped at 49) locally and via Supabase when connected.
  - Grant 30 days of Pro Studio access (`proExpiresAt = Date.now() + 30 days`).
  - Return remaining spots count and clear error when cap is reached.

### Task 13: Update CheckoutModal for Pro Studio Rules & Coupon Auto-Shift
**Files:**
- Modify: `src/components/checkout/CheckoutModal.tsx`

- [ ] **Step 1: Enforce coupon rules in CheckoutModal**
  - If coupon is applied while `pro_annual` (Yearly) is selected, automatically switch `selectedPlanId` to `pro_monthly` with toast/notice: "Switched to Monthly plan. 1st month free applied!"
  - If user is on `lifetime`, reject coupon with message: "Coupon applies strictly to Pro Studio monthly plan. Lifetime is early-bird claim only."
  - Show remaining spots available out of 49.

### Task 14: Gate Pro Features behind Pro Paywall
**Files:**
- Modify: `src/pages/EditorPage.tsx`
- Modify: `src/features/editor/components/EditorHeader.tsx`

- [ ] **Step 1: Add Pro gating checks**
  - PDF Studio export (`onOpenPdfStudio`): if not `isUserPro()`, open CheckoutModal with `pro_monthly` and show prompt.
  - DOCX export (`handleExportDocx`): if not `isUserPro()`, open CheckoutModal.
  - Revisions history (`onOpenRevisions`): if not `isUserPro()`, open CheckoutModal.
  - Cloud sync toggle: require Pro for multi-device cloud synchronization.

---

## Phase 6: End-to-End Build & Visual Verification

### Task 15: TypeScript Build & Visual Verification
**Files:**
- Verify: full project

- [ ] **Step 1: Run `npm run build`**
  - Verify zero TypeScript or Vite bundle errors.
- [ ] **Step 2: Verify responsive layouts on desktop and mobile**
  - Verify Editor, Home page, Navbar, Publish modal, and Checkout modal.
