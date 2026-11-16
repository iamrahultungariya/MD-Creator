# Design Document: MD Writer 7-Day Growth Marketing Execution System

**Date:** 2026-11-16  
**Status:** In Review (Approaches selected: Approach A)  
**Author:** Rahul Tungariya / Growth Architecture Team  
**Scope:** 7-Day Sprint (Monday, Nov 16, 2026 – Sunday, Nov 22, 2026, Asia/Kolkata Timezone)  
**Target Product:** MD Writer v2.3.0 ([https://writermd.vercel.app](https://writermd.vercel.app))

---

## 1. Intent and the "Why"
MD Writer v2.3.0 is a production-grade, local-first plain text studio featuring sub-10ms IndexedDB persistence, W3C File System Access API (`Ctrl+O`) disk access, CodeMirror 6, embedded KaTeX LaTeX math with currency symbol protection, Mermaid 11.x diagrams, spreadsheet table pasting, client-side vector PDF and Word DOCX export, and Google Gemini 3.x BYOK AI (3.5 Flash-Lite, 3.5 Flash, 3.8 Flash) with AST non-destructive diffs.

Despite superior engineering, high-performance cold boot (<80ms), and an honest pricing model ($0 Free BYOK, $49 Early-Bird Lifetime, $8/mo Pro), MD Writer faces the classic solo-founder distribution hurdle: zero dedicated marketing staff, limited daily time budget (<45 mins/day), and intense competition from legacy cloud suites (Notion) and plugin-heavy desktop vaults (Obsidian).

This design doc outlines the end-to-end, research-backed 7-day marketing strategy and asset engine designed to build authentic awareness, generate genuine product trials, foster community relationships, collect qualitative feedback, and convert power users into early adopters.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Deliver the Complete 7-Day Execution System:** Full production of Sections A through M per the master growth marketing intelligence specification.
2. **Execute Approach A (Dual-Pillar Alternating Funnel):** Alternate daily between Developer Sovereignty (Days 1, 3, 5) and Academic/STEM Typesetting (Days 2, 4, 6), culminating in an analytics retrospective on Day 7.
3. **Ready-to-Publish Copy:** Complete, platform-native content for X (Twitter), Reddit, LinkedIn, DEV.to, Product Hunt, and YouTube Shorts. Zero placeholders, zero generic prompts.
4. **Authentic Community Outreach:** Direct engagement plans for verified subreddits (r/selfhosted, r/webdev, r/SideProject, r/ObsidianMD, r/LaTeX, r/college) adhering strictly to community rules, self-promotion guidelines, and transparent founder disclosures.
5. **Measurable Attribution:** Structured UTM tracking, defined weekly KPI baselines, and 3 low-cost growth experiments.

### Non-Goals
1. **Paid Advertising:** No Google Ads, Meta Ads, or sponsored influencer placements.
2. **Mass Social Automation:** No spam bots, auto-DMs, or reciprocal engagement pods.
3. **Fabricated Metrics:** No fake upvotes, inflated user stats, or simulated testimonials.
4. **Full Multi-Platform Exhaustion:** Restricting daily execution to high-signal channels rather than trying to maintain 10+ social accounts simultaneously.

### Anti-Goals
1. **Generic AI Slop:** No emoji-stuffed corporate jargon ("Revolutionize your workflow with next-gen AI synergy! 🚀🔥").
2. **Deceptive Astroturfing:** Never posing as an impartial user or concealing founder status.
3. **Overpromising:** Never advertising features unverified in the v2.3.0 codebase.
4. **Founder Burnout:** The daily plan must not require more than 30–45 minutes of founder time per day.

---

## 3. Global Constraints
- **Timezone:** Asia/Kolkata (IST).
- **Calendar Dates:** Monday, Nov 16, 2026 to Sunday, Nov 22, 2026.
- **Audience Scope:** Two primary audiences (Developers/Engineers & STEM Students/Researchers) and one secondary audience (Technical Bloggers/Documentation Authors).
- **Core Product Verification:** All claims cross-referenced with `c:\Users\Rahul\OneDrive\Desktop\md Writter` codebase and `https://writermd.vercel.app`.

---

## 4. Approaches Considered

### Approach A: Dual-Pillar Alternating Funnel (Selected)
- **Concept:** Days 1, 3, 5 target Developer Sovereignty & Anti-SaaS (IndexedDB, File System Access API `Ctrl+O`, zero telemetry, local Git workflow, sub-10ms atomic persistence). Days 2, 4, 6 target Academic/STEM Typesetting (KaTeX math parsing, regex currency shielding, Mermaid 11 diagrams, spreadsheet table paste, vector PDF export). Day 7 unifies the retrospective.
- **Why Selected:** Clean separation of messaging prevents confusing developers with math tips or academic researchers with filesystem APIs. Allows independent measurement of conversion rates across technical subreddits and developer X communities.

### Approach B: Unified Sovereign Technical Studio Thesis
- **Concept:** One continuous narrative framing MD Writer as the "Sovereign Technical Studio for Engineers Who Write Equations, Specs, and Diagrams."
- **Why Dropped:** High cognitive load per post; trying to explain local-first architecture and KaTeX matrices in a single thread dilutes the immediate value proposition for both groups.

### Approach C: Workflow Migration & Pain-Point Inversion
- **Concept:** Direct side-by-side teardowns contrasting MD Writer against Obsidian and Notion pain points.
- **Why Dropped:** High risk of triggering defensive backlash from loyalist communities; demands excessive founder time monitoring contentious comment threads.

---

## 5. Architectural Breakdown of Marketing Pillars

### Pillar 1: Developer Sovereignty (Audience 1)
- **Pain Points:** Cloud latency, mandatory logins, keystroke telemetry, proprietary storage lock-in, Electron memory bloat, cloud sync subscription walls ($8–$10/mo).
- **MD Writer Solutions:** 100% local IndexedDB storage, W3C File System Access API (`Ctrl+O`) to edit local files on disk directly in the browser, 0ms typing latency, cold boot <80ms, MIT/open-standard plain markdown.
- **Primary Channels:** X (Build in Public / Dev discussions), Reddit (r/selfhosted, r/webdev, r/SideProject), DEV.to technical architecture deep-dives.

### Pillar 2: Technical & STEM Typesetting (Audience 2)
- **Pain Points:** Heavy LaTeX compilation times, dollar sign currency parsing bugs ($50 breaking math blocks), clumsy table formatting in plain text, blurry rasterized math exports.
- **MD Writer Solutions:** Real-time embedded KaTeX ($...$, $$...$$), custom regex currency shielding, Mermaid 11.js sequence/flowchart diagrams, spreadsheet-to-markdown table paste, camera-ready Vector PDF & Word DOCX export with native equations.
- **Primary Channels:** Reddit (r/ObsidianMD, r/LaTeX, r/college, r/productivity), X visual demonstrations, YouTube Shorts screen recordings.

### Pillar 3: Supporting AI Differentiator (Mimo)
- **Positioning:** Supporting value-add rather than standalone gimmick. Mimo operates strictly on Google Gemini 3.x BYOK (free tier / wholesale token pricing), features non-destructive AST diffs, and respects `/private` privacy tags.

---

## 6. Daily Execution Architecture (Nov 16 – Nov 22, 2026)

| Day | Date | Pillar / Focus | Primary Platform | Asset Deliverable | Target Effort |
|:---|:---|:---|:---|:---|:---|
| **Day 1** | Mon, Nov 16 | Dev Sovereignty: The File System API | X (Twitter) + r/SideProject | 6-post technical thread + honest founder Reddit post | 40 mins |
| **Day 2** | Tue, Nov 17 | STEM Typesetting: KaTeX & Currency Shield | r/Markdown + r/LaTeX + X | Visual comparison demo & practical guide | 35 mins |
| **Day 3** | Wed, Nov 18 | Developer Architecture: 0ms Typing Latency | DEV.to / Hashnode + LinkedIn | In-depth technical architecture breakdown | 45 mins |
| **Day 4** | Thu, Nov 19 | STEM Typesetting: Mermaid & Spreadsheet Tables | YouTube Shorts + X Video | 30s screen-capture video script & graphic carousel | 40 mins |
| **Day 5** | Fri, Nov 20 | Founder Story: Why I Built MD Writer | Indie Hackers + X (BiP) | Personal journey, lessons learned, and transparent pricing | 35 mins |
| **Day 6** | Sat, Nov 21 | Distribution Experiment: Directory & Showcase | Product Hunt Prep / DevHunt / Uneed | Showcase listing copy & interactive demo link | 30 mins |
| **Day 7** | Sun, Nov 22 | Review, Measurement & Feedback Synthesis | Internal Analytics + Feedback Loop | Analytics review, UTM audit, and week 2 roadmap | 30 mins |

---

## 7. Builder Check Resolutions (Decisions Settled)
1. **Monetization & CTA Funnel Alignment:** 
   - *Status:* Resolved to match v2.3.0 implementation in `src/services/paymentService.ts` and `CheckoutModal.tsx`.
   - *Decision:* The primary funnel CTA across all public posts is **"Start Writing Immediately in Studio (Zero sign-up / 100% offline)"**. The conversion CTA is **"Lock in Early-Bird Lifetime Rate ($49) or Start Free Pro Trial"** using the existing modal lead reservation engine. Success metrics will track genuine studio trials, document creation events, and early-bird reservation leads, avoiding premature Stripe billing friction.
2. **Subreddit Policy Compliance (Day 2):** 
   - *Status:* Resolved to protect founder time budget and avoid moderation flags.
   - *Decision:* Day 2 primary community destination is **r/Markdown** and **r/LaTeX** with an educational focus on KaTeX inline math parsing and currency symbol regex protection (`$20` vs `$E=mc^2$`). r/ObsidianMD is reserved solely for contextual comments where users specifically ask about LaTeX rendering plugin latency.

---

## 8. What's Left to the Builder
- Generate the exhaustive Sections A through M in the exact format required by the skill specification.
- Write every ready-to-publish post with verbatim copy, hooks, CTAs, UTM links, and community response scripts.
- Detail the visual and video production briefs with exact aspect ratios, timestamps, on-screen text, and UI framing.
- Formulate the 3 growth experiments, attribution matrix, and next-week recommendations.
