export interface ChangelogItem {
  type: 'added' | 'changed' | 'performance' | 'removed' | 'fixed';
  title: string;
  description: string;
  badge?: string;
}

export interface ChangelogRelease {
  version: string;
  versionLabel: string;
  date: string;
  title: string;
  summary: string;
  tag: 'Latest' | 'Stable' | 'Major';
  metrics?: Array<{
    label: string;
    value: string;
  }>;
  items: ChangelogItem[];
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '3.1.6',
    versionLabel: 'v3.1.6',
    date: 'December 8, 2026',
    title: 'Centered Editor Mode Switcher, Compact Header & Mobile Bar Polish',
    summary:
      'v3.1.6 refines the editor header with uniform button sizing, a truly centered workspace mode switcher, a compact save status indicator, and cleaner mobile navigation routing.',
    tag: 'Latest',
    metrics: [
      { label: 'Header Controls', value: 'Uniform 32px' },
      { label: 'Mode Switcher', value: 'True Center Grid' },
      { label: 'Save Indicator', value: 'Compact Status' },
    ],
    items: [
      {
        type: 'changed',
        title: 'Centered Mode Switcher & Uniform Editor Header Buttons',
        description:
          'Switched the editor navbar to a 3-column grid so the Split/Write/Read/Present mode selector stays mathematically centered across all screen sizes, with all header buttons standardized to 32px height.',
        badge: 'Editor UI',
      },
      {
        type: 'changed',
        title: 'Compact Save Status Indicator',
        description:
          'Replaced the verbose Local Saved / Cloud Synced pill with a compact status indicator that saves horizontal space on mobile and desktop.',
      },
      {
        type: 'fixed',
        title: 'Mobile Bottom Nav Routing & Editor Slash Trigger',
        description:
          'Kept the mobile bottom navigation visible on Documents Vault while hiding it on Editor routes, aligned the mobile editor "/" slash trigger button to match adjacent toolbar controls, and removed the redundant Studio button from navigation.',
        badge: 'Hotfix',
      },
    ],
  },
  {
    version: '3.1.5',
    versionLabel: 'v3.1.5',
    date: 'December 8, 2026',
    title: 'Mobile Bottom Navigation, Skill Blueprint & Vault Refinements',
    summary:
      'v3.1.5 introduces a fixed mobile bottom navigation bar with a More drawer, adds the Agent Skill Blueprint template, eliminates dark-to-light theme switching lag, and tightens Documents Vault mobile usability.',
    tag: 'Stable',
    metrics: [
      { label: 'Mobile Nav', value: 'Bottom Bar + Drawer' },
      { label: 'Theme Switch', value: 'Zero-Lag 200ms' },
      { label: 'New Template', value: 'SKILL.md Base' },
    ],
    items: [
      {
        type: 'added',
        title: 'Mobile Bottom Navigation & More Drawer',
        description:
          'Added a viewport-anchored mobile bottom navigation bar with quick access to Home, Documents, Pricing, and a More bottom sheet for remaining links and command search.',
        badge: 'Navigation',
      },
      {
        type: 'added',
        title: 'Agent Skill Blueprint (SKILL.md) Template',
        description:
          'Added a dedicated Skill template category and starter blueprint with YAML frontmatter, trigger conditions, execution steps, and verification checklists.',
        badge: 'Templates',
      },
      {
        type: 'performance',
        title: 'Instant Dark-to-Light Theme Switching',
        description:
          'Disabled competing CSS color transitions during active theme swaps and streamlined the radial view transition to eliminate dark-to-light frame drops.',
      },
      {
        type: 'changed',
        title: 'Documents Vault Grouping, Mobile Pagination & Typography Polish',
        description:
          'Locked mobile Documents Vault pagination to 6 notes per page, hid the desktop per-page selector on mobile, grouped Select/Import/Tools controls, fixed Tools menu alignment, standardized profile trigger height, modernized active nav indicators, and refined global typography.',
      },
    ],
  },
  {
    version: '3.1.0',
    versionLabel: 'v3.1.0',
    date: 'December 7, 2026',
    title: 'Resilient PWA Architecture, Three-Layer Local Vault & Hybrid Offline Sync',
    summary:
      'v3.1.0 hardens WriterMD as a local-first progressive web app with cache-busting deployment safety, network-aware offline export warming, a three-layer data protection vault, and queued cloud synchronization.',
    tag: 'Stable',
    metrics: [
      { label: 'Data Protection', value: '3-Layer Vault' },
      { label: 'Offline Readiness', value: 'PDF / DOCX / Mermaid / KaTeX' },
      { label: 'Sync Recovery', value: 'Auto-Drain Queue' },
    ],
    items: [
      {
        type: 'added',
        title: 'Three-Layer Zero-Data-Loss Vault',
        description:
          'Combines Browser Persistent Storage Shield, debounced Local Disk Auto-Mirroring to real .md files via the File System Access API, and full portable JSON vault backup and restore including embedded images.',
        badge: 'Storage',
      },
      {
        type: 'performance',
        title: 'Network-Aware Offline Export & Diagram Pack',
        description:
          'Warms KaTeX, Mermaid, jsPDF, and DOCX modules during browser idle time only on fast, non-Data-Saver connections, plus a manual Offline Pack control in Storage Preferences.',
      },
      {
        type: 'added',
        title: 'Persistent Offline Sync Queue & Graceful AI State',
        description:
          'Offline document edits coalesce in an IndexedDB sync_queue and automatically push to Supabase upon reconnect, while Mimo displays a clear offline status banner without failing requests.',
      },
      {
        type: 'fixed',
        title: 'Cache Hardening & Self-Healing Preload Recovery',
        description:
          'Adds strict no-cache headers for entrypoints, immutable asset caching, Workbox outdated cache cleanup, and automatic stale-cache purging on Vite preload errors.',
      },
    ],
  },
  {
    version: '3.0.0',
    versionLabel: 'v3.0.0',
    date: 'December 5, 2026',
    title: 'WriterMD 3.0 — Unified Brand, Cleaner Workspace & Refined Controls',
    summary:
      'Welcome to WriterMD v3.0.0. This major release unifies the WriterMD name across your entire writing space, introduces a calmer and more consistent interface, and refines how you organize, rename, and manage your notes.',
    tag: 'Stable',
    metrics: [
      { label: 'Brand Identity', value: 'WriterMD' },
      { label: 'Interface Polish', value: 'Unified Controls' },
      { label: 'Release', value: 'v3.0.0' },
    ],
    items: [
      {
        type: 'changed',
        title: 'Unified WriterMD Identity & Starter Guides',
        description:
          'Every page, export, help article, and starter document—including Welcome to WriterMD and the User Guide & Quick Reference—now shares the unified WriterMD name.',
      },
      {
        type: 'changed',
        title: 'Refreshed Home Page & Interactive Preview',
        description:
          'Clearer, jargon-free messaging across the landing page, an interactive workspace preview with matching checklist items, and a dedicated section to report issues or share your review.',
      },
      {
        type: 'changed',
        title: 'Cleaner Documents Library & Rename Dialog',
        description:
          'Renaming a note now opens a spacious, dedicated dialog instead of a cramped inline box. Tag filters are streamlined to three primary pills with an overflow menu, and the multi-select action bar stays cleanly above the footer.',
      },
      {
        type: 'changed',
        title: 'Minimal Storage Overview & Cleaner Editor Workspace',
        description:
          'Redesigned the local storage summary into a calm, distraction-free view, removed unused editor clutter, and simplified assistant model choices.',
      },
      {
        type: 'changed',
        title: 'Consistent Buttons & Monochrome Navigation',
        description:
          'Standardized button heights and rounded corners across the navigation bar, documents library, dialogs, and editor, paired with a taller navigation bar and monochrome theme and install controls.',
      },
      {
        type: 'performance',
        title: 'Faster Initial Page Loading',
        description:
          'Pages now load noticeably faster on first visit with cleaner page titles and descriptions.',
      },
    ],
  },
  {
    version: '2.3.0',
    versionLabel: 'v2.3.0',
    date: 'November 11, 2026',
    title: 'Gemini 3.x AI Companion, Modular Intent Architecture & Modern Studio Launch',
    summary:
      'Official v2.3.0 release featuring modular intent micro-prompts for Mimo AI, 65% token drop on conceptual queries, thinking token budget clamping, transparent pricing tiers, and a refined developer-first landing experience.',
    tag: 'Stable',
    metrics: [
      { label: 'Token Reduction', value: 'Up to 80%' },
      { label: 'Supported AI Family', value: 'Gemini 3.x Only' },
      { label: 'Local Cold Boot', value: '<80ms' },
    ],
    items: [
      {
        type: 'performance',
        title: 'Modular Mimo Intent Engine',
        description:
          'Mimo replaces monolithic prompts with specialized micro-prompts per intent. General conceptual questions no longer ingest active document lines, saving thousands of tokens per conversation.',
      },
      {
        type: 'added',
        title: 'Dynamic Thinking Token Budget Clamping',
        description:
          'Direct edits, grammar checks, and translations now execute with 0 thinking token burn for instant streaming, while complex research synthesis accesses full deep reasoning.',
      },
      {
        type: 'added',
        title: 'Studio Pricing & Transparent Tier Architecture',
        description:
          'Clear 3-tier structure: Free (100% Local-First with Gemini 3.x BYOK), Pro ($8/mo or $49 Lifetime Early-Bird), and Team workspaces.',
      },
      {
        type: 'changed',
        title: 'Streamlined Codebase & Bundle Diet',
        description:
          'Pruned intrusive feedback popups and heavy WebGL runtimes in favor of responsive 60fps 2D animated mascot states and lightweight local persistence.',
      },
    ],
  },
  {
    version: '2.2.2',
    versionLabel: 'v2.2.2',
    date: 'November 11, 2026',
    title: 'Document Privacy Protection, Reliable Exports & Writing Polish',
    summary:
      'This update secures public document sharing, keeps math equations clean alongside everyday prices, ensures Word exports include all images without cutoffs, and keeps your editor place intact during background sync.',
    tag: 'Stable',
    items: [
      {
        type: 'fixed',
        title: 'Protected Public Document Sharing',
        description:
          'Password-protected shared links now remain strictly locked until the correct password is entered. Shared notes also preserve an automatic version backup before any collaborator submits edits.',
      },
      {
        type: 'fixed',
        title: 'Accurate Math & Formula Typesetting',
        description:
          'Everyday prices and currency values like $20 and $50 are no longer confused with math formulas. Mathematical equations and AI text changes preserve display symbols and formatting cleanly.',
      },
      {
        type: 'fixed',
        title: 'Complete Microsoft Word (.docx) Exports',
        description:
          'Exported Word documents now include embedded photos and illustrations, and longer documents with code blocks or divider lines will no longer get cut off.',
      },
      {
        type: 'fixed',
        title: 'Editor Cursor & Scroll Retention',
        description:
          'When updates sync from your other devices or tabs in the background, your cursor and scroll position remain right where you are reading or typing.',
      },
      {
        type: 'fixed',
        title: 'Task Checkbox Accuracy',
        description:
          'Clicking interactive checkboxes in the preview window toggles the exact checklist item clicked, even when code examples or snippets are present in your note.',
      },
      {
        type: 'fixed',
        title: 'Lighter Device Storage for Version History',
        description:
          'Saved revision history now stores compact changes rather than duplicating the entire text on every edit, keeping your note history complete while saving local disk space.',
      },
      {
        type: 'fixed',
        title: 'Presentation Mode Keyboard Navigation',
        description:
          'Pressing Escape during a slideshow now dismisses open notes or shortcuts first before leaving fullscreen or exiting the presentation.',
      },
    ],
  },
  {
    version: '2.2.1',
    versionLabel: 'v2.2.1',
    date: 'November 11, 2026',
    title: 'Instant Multi-Device Sync, Realtime Conflict Guard & Sub-3s App Update Detection',
    summary:
      'This release brings real-time cross-device note synchronization in under 500ms with non-destructive conflict prevention, instant multi-tab communication (<5ms), and sub-3-second app update notifications paired with a seamless minimalist update experience.',
    tag: 'Stable',
    metrics: [
      { label: 'Cross-Device Sync', value: '< 500ms Latency' },
      { label: 'Multi-Tab Sync', value: '< 5ms (Broadcast)' },
      { label: 'Update Detection', value: '< 3s Latency' },
      { label: 'Conflict Safety', value: '100% Non-Destructive' },
    ],
    items: [
      {
        type: 'performance',
        title: 'Sub-500ms Cross-Device Realtime Sync',
        description:
          'Document edits and cloud changes reflect across your devices in under half a second over persistent Supabase Realtime channels. When waking or focusing a tab, an unthrottled lightweight delta sync pulls modified notes in <100ms.',
        badge: 'Instant Sync',
      },
      {
        type: 'added',
        title: 'Non-Destructive Conflict Guard',
        description:
          'Incoming remote edits never clobber active typing. An automated revision snapshot is preserved before conflicts arise, and an interactive conflict banner lets you cleanly choose between your local draft and remote edits.',
        badge: 'Zero Overwrites',
      },
      {
        type: 'added',
        title: 'Instant App Update Detection (<3s)',
        description:
          'New app versions are detected in under 3 seconds using an ultra-lightweight 52-byte endpoint. A minimalist elevated update banner features a smooth progress sweep and atomic, draft-safe reloads without infinite refresh loops.',
        badge: 'Seamless Updates',
      },
      {
        type: 'performance',
        title: 'Instant Multi-Tab Broadcast Sync',
        description:
          'Open tabs on the same device synchronize instantly (<5ms) using native BroadcastChannel events, completely eliminating tab-switching freezes and redundant server queries.',
        badge: '< 5ms Broadcast',
      },
      {
        type: 'fixed',
        title: 'Automatic Content Caching on Remote Events',
        description:
          'Fixed an issue where remote update events only synchronized metadata. Note contents are now immediately fetched and stored in local indexed storage for instant offline and preview availability.',
        badge: 'Reliable Cache',
      },
    ],
  },
  {
    version: '2.2.0',
    versionLabel: 'v2.2.0',
    date: 'November 9, 2026',
    title: 'Faster Startup, Calmer Design & Smarter Suggestions',
    summary:
      'This update cleans up the entire workspace for a faster, distraction-free writing experience. The app opens noticeably quicker, pages load with instant previews, and Mimo now remembers the writing tasks you use most.',
    tag: 'Stable',
    metrics: [
      { label: 'App Startup', value: 'Opens Instantly' },
      { label: 'Page Transitions', value: 'Instant Previews' },
      { label: 'Visual Design', value: 'Calm & Minimal' },
      { label: 'Cloud Backup', value: 'Automatic & Silent' },
    ],
    items: [
      {
        type: 'performance',
        title: 'Faster Page Load Times',
        description:
          'Cleaned up unused background fonts so the app opens noticeably faster on both desktop and mobile, especially over cellular or slower networks.',
        badge: 'Faster Load',
      },
      {
        type: 'changed',
        title: 'Instant Screen Previews',
        description:
          'Replaced the old spinning loading screen with instant skeleton previews. Switching between your notes, settings, and documents now feels instant and smooth.',
        badge: 'Smooth Feel',
      },
      {
        type: 'added',
        title: 'Mimo Learns Your Writing Habits',
        description:
          'Mimo quietly notices what you ask for most—such as quick summaries, comparison tables, or proofreading—and puts those suggestions first so you spend less time typing prompts.',
        badge: 'Personalized',
      },
      {
        type: 'added',
        title: 'Seamless Device Sync',
        description:
          'Your learned writing shortcuts and preferences automatically sync across your laptop, tablet, and phone in the background without any manual steps.',
        badge: 'Multi-Device',
      },
      {
        type: 'changed',
        title: 'Compact, Helpful Suggestions',
        description:
          'Replaced bulky suggestion boxes with neat, single-line recommendation chips anchored right above the chat bar, giving you quick actions based on your current note.',
        badge: 'Clean Workspace',
      },
      {
        type: 'removed',
        title: 'Distraction-Free Visuals',
        description:
          'Cleaned up flashy neon colors, busy icon boxes, and visual clutter across menus and buttons, leaving a calm, studio-grade writing space focused on your words.',
        badge: 'Focused',
      },
      {
        type: 'added',
        title: 'Quick Slash Commands (/)',
        description:
          'Type "/" inside Mimo\'s prompt box or the editor to instantly see shortcuts for summarizing, generating tables, cleaning markdown notes, and polishing prose.',
        badge: 'Shortcuts',
      },
    ],
  },
];
