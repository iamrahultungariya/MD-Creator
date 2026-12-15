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
    version: '3.2.0',
    versionLabel: 'v3.2.0',
    date: 'December 2026',
    title: 'AST Word (.docx) Export, Auto-Sync Trash & Frontmatter Redesign',
    summary:
      'v3.2.0 adds AST-based Word (.docx) export with OMML math equations, smart .txt/.md file import with drag-and-drop, automatic trash synchronization, and a redesigned frontmatter inspector.',
    tag: 'Latest',
    items: [
      {
        type: 'added',
        title: 'AST-Based Word (.docx) Export & OMML Math',
        description:
          'Added a full AST-to-DOCX exporter supporting headings, lists, tables, code blocks, callouts, and native Office Math (OMML) equations.',
        badge: 'Export',
      },
      {
        type: 'added',
        title: 'Smart .txt / .md Import & Drag-and-Drop',
        description:
          'Added drag-and-drop document import with an AI formatting prompt option for plain text and markdown files.',
        badge: 'Vault',
      },
      {
        type: 'changed',
        title: 'Auto-Sync Trash & 3-State Save Indicator',
        description:
          'Soft-deleted documents in Recycle Bin sync across devices automatically, and the editor header displays a 3-state save indicator (cloud synced, saved locally, or unsaved).',
      },
      {
        type: 'changed',
        title: 'Frontmatter Redesign & Timestamp Preservation',
        description:
          'Redesigned the YAML frontmatter panel and fixed markdown emoji parsing so timestamps like 0:08: are preserved without false shortcode matches.',
      },
    ],
  },
  {
    version: '3.1.6',
    versionLabel: 'v3.1.6',
    date: 'December 2026',
    title: 'Centered Editor Mode Switcher & Mobile Navigation Polish',
    summary:
      'Refines the editor header layout with uniform 32px controls, a centered workspace mode switcher, and cleaner mobile bottom navigation routing.',
    tag: 'Stable',
    items: [
      {
        type: 'changed',
        title: 'Centered Mode Switcher & Uniform Header Controls',
        description:
          'Updated the editor header to a 3-column grid so the Split, Write, Read, and Present switcher stays centered across screen sizes with uniform 32px button heights.',
        badge: 'Editor UI',
      },
      {
        type: 'fixed',
        title: 'Mobile Bottom Nav & Slash Trigger Alignment',
        description:
          'Kept mobile bottom navigation visible on Documents Vault while hiding it on Editor routes, aligned the mobile slash trigger button, and removed the redundant Studio link.',
      },
    ],
  },
  {
    version: '3.1.5',
    versionLabel: 'v3.1.5',
    date: 'November 2026',
    title: 'Mobile Bottom Navigation, Skill Template & Vault Fixes',
    summary:
      'Adds dedicated mobile bottom navigation, a new skill document template, and local vault reliability fixes.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'Mobile Bottom Navigation & Skill Template',
        description:
          'Added a mobile bottom navigation bar for quick switching and introduced a structured Skill template in the templates gallery.',
        badge: 'Mobile',
      },
      {
        type: 'fixed',
        title: 'Local Vault Sync & UI Refinements',
        description:
          'Resolved edge cases in local IndexedDB vault synchronization and refined spacing across document cards.',
      },
    ],
  },
  {
    version: '3.1.0',
    versionLabel: 'v3.1.0',
    date: 'November 2026',
    title: 'Image Studio, PWA Offline Hardening & Feedback Hub',
    summary:
      'Introduces Image Studio, hardens PWA offline caching and update reloads, and adds the in-app feedback prompt.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'Image Studio & In-App Feedback Hub',
        description:
          'Added local image management tools, a streamlined feedback prompt modal, and a decluttered navigation bar.',
        badge: 'Studio',
      },
      {
        type: 'performance',
        title: 'PWA Offline Cache & Reliable App Update Reload',
        description:
          'Hardened service worker precaching, offline warmup, and reload handling so app updates apply cleanly without stale banners.',
        badge: 'PWA',
      },
    ],
  },
  {
    version: '3.0.0',
    versionLabel: 'v3.0.0',
    date: 'October 2026',
    title: 'WriterMD Rebrand, Mimo 2.0 & Apple iOS Emoji Engine',
    summary:
      'Major milestone unifying the brand to WriterMD, launching Mimo 2.0 with interactive cards, and adding pagination, Apple iOS emoji rendering, and SEO/prerender updates.',
    tag: 'Major',
    items: [
      {
        type: 'added',
        title: 'Mimo 2.0 Companion & Interactive Cards',
        description:
          'Introduced Mimo 2.0 with document-aware context, clarification cards, diff preview cards, slash commands, and /compact history compaction.',
        badge: 'Mimo',
      },
      {
        type: 'added',
        title: 'Apple iOS Emoji Engine & Document Pagination',
        description:
          'Added native-style emoji rendering, document list pagination, and static prerendering for core marketing and documentation routes.',
      },
      {
        type: 'changed',
        title: 'Unified Brand Identity to WriterMD',
        description:
          'Updated branding, Open Graph metadata, llms.txt, and structured JSON-LD schemas across the application.',
      },
    ],
  },
  {
    version: '2.6.0',
    versionLabel: 'v2.6.0',
    date: 'September 2026',
    title: 'Live Mermaid Diagrams, Callout Alerts & Local Snapshots',
    summary:
      'Adds debounced Mermaid diagram rendering, distinct GitHub-style alert colors, accordion blocks, and local revision snapshots.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'Live Mermaid Diagrams & Distinct Callout Alerts',
        description:
          'Added debounced Mermaid diagram previews and distinct styling for Note, Tip, Important, Warning, and Caution callouts.',
        badge: 'Markdown',
      },
      {
        type: 'added',
        title: 'Local Revision Snapshots',
        description:
          'Added local IndexedDB revision history so writers can inspect and restore previous document states offline.',
      },
    ],
  },
  {
    version: '2.5.0',
    versionLabel: 'v2.5.0',
    date: 'August 2026',
    title: 'Outline Navigator, Global Confirm & Cloud Sync',
    summary:
      'Introduces the document outline navigator, global confirmation dialogs, and multi-device cloud synchronization.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'Outline Navigator & Global Confirm Dialog',
        description:
          'Added a heading outline sidebar for navigating long documents and a unified confirmation dialog for destructive actions.',
        badge: 'Workspace',
      },
      {
        type: 'added',
        title: 'Cloud Sync & Batch Document Actions',
        description:
          'Added Supabase cloud synchronization, bulk document selection, and multi-document export/delete actions.',
      },
    ],
  },
  {
    version: '2.1.0',
    versionLabel: 'v2.1.0',
    date: 'July 2026',
    title: 'Mimo Context Engine, BYOK Gemini Keys & Cross-Note Linking',
    summary:
      'Expands Mimo with Google AI Studio BYOK support, live quota telemetry, Style DNA, and cross-note linking.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'Bring Your Own Key (BYOK) for Gemini & Live Telemetry',
        description:
          'Added local encrypted storage for user Gemini API keys with daily request/token usage meters and model selection.',
        badge: 'Mimo',
      },
      {
        type: 'added',
        title: 'Cross-Note Insights & Style DNA',
        description:
          'Enabled Mimo to reference pinned workspace notes and match document tone using Style DNA settings.',
      },
    ],
  },
  {
    version: '2.0.0',
    versionLabel: 'v2.0.0',
    date: 'June 2026',
    title: 'Real-Time Sync Migrations, CodeMirror & Web Worker Parser',
    summary:
      'Major editor architecture upgrade moving to CodeMirror 6, a dedicated Web Worker markdown parser, and real-time sync.',
    tag: 'Major',
    items: [
      {
        type: 'added',
        title: 'CodeMirror 6 Editor & Web Worker Markdown Parser',
        description:
          'Switched to CodeMirror 6 with on-demand chunking, Vim mode support, and off-main-thread markdown parsing in a Web Worker.',
        badge: 'Core',
      },
      {
        type: 'added',
        title: 'Presentation Mode, Interactive Tables & Public Publishing',
        description:
          'Added slide presentation view, interactive markdown table editing, local folder vault support, and public document links.',
      },
    ],
  },
  {
    version: '1.2.5',
    versionLabel: 'v1.2.5',
    date: 'May 2026',
    title: 'ErrorBoundary, KaTeX Math & Storage Telemetry',
    summary:
      'Hardens application stability with global ErrorBoundary, KaTeX math rendering, and storage usage telemetry.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: 'KaTeX Formula Rendering & Global ErrorBoundary',
        description:
          'Configured global KaTeX CSS and rehype-katex math support alongside a global ErrorBoundary for extension and runtime resilience.',
        badge: 'Stability',
      },
      {
        type: 'changed',
        title: 'Storage Telemetry & Security Sanitization',
        description:
          'Refined IndexedDB storage breakdown metrics and hardened HTML sanitization and CSP headers.',
      },
    ],
  },
  {
    version: '1.0.0',
    versionLabel: 'v1.0.0',
    date: 'April 2026',
    title: 'Official Launch: Design System Tokens & Preferences',
    summary:
      'Official v1.0.0 release introducing semantic design system tokens, the Preferences modal, and clipboard table pasting.',
    tag: 'Major',
    items: [
      {
        type: 'added',
        title: 'Design System Tokens & Preferences Modal',
        description:
          'Standardized light and dark surface/border/accent CSS variables and launched the 3-tab Preferences modal for editor, toolbar, and storage settings.',
        badge: 'Design',
      },
      {
        type: 'added',
        title: 'Clipboard Table Parser & Link Hover Previews',
        description:
          'Added automatic conversion of pasted spreadsheet data into markdown tables and rich hover previews for external links.',
      },
    ],
  },
  {
    version: '0.8.0',
    versionLabel: 'v0.8.0',
    date: 'March 2026',
    title: 'Templates Studio, Find & Replace & Slash Commands',
    summary:
      'Adds a 2-pane Templates Studio, in-editor Find & Replace, and expanded slash commands.',
    tag: 'Stable',
    items: [
      {
        type: 'added',
        title: '2-Pane Templates Studio & Advanced Slash Commands',
        description:
          'Added browsable starter templates and slash command insertion for headings, lists, code blocks, and tables.',
        badge: 'Editor',
      },
      {
        type: 'added',
        title: 'In-Editor Find & Replace & Export Hub',
        description:
          'Added in-editor search and replace along with a unified Export Modal for PDF, Markdown, and HTML.',
      },
    ],
  },
  {
    version: '0.1.0',
    versionLabel: 'v0.1.0',
    date: 'February 2026',
    title: 'Initial Release: Offline-First Markdown Workspace & PDF Studio',
    summary:
      'First release of the local-first Markdown editor, IndexedDB document library, PDF Export Studio, and Visual Table Builder.',
    tag: 'Major',
    items: [
      {
        type: 'added',
        title: 'Split-Pane Markdown Editor & Document Library',
        description:
          'Launched the offline-first IndexedDB document vault with live split-pane markdown preview and document management.',
        badge: 'Core',
      },
      {
        type: 'added',
        title: 'PDF Export Studio & Visual Table Builder',
        description:
          'Included printable PDF export themes and a visual table builder for generating markdown tables.',
      },
    ],
  },
];
