export type ChangelogSectionId = 'new-features' | 'ui' | 'ux' | 'performance' | 'fixes';

export interface ChangelogItem {
  section: ChangelogSectionId;
  type: 'added' | 'changed' | 'performance' | 'removed' | 'fixed';
  title: string;
  description: string;
  badge?: string;
}

export interface ChangelogSectionMeta {
  id: ChangelogSectionId;
  label: string;
  description: string;
}

export const CHANGELOG_SECTIONS: ChangelogSectionMeta[] = [
  {
    id: 'new-features',
    label: 'New Features',
    description: 'New interactive blocks and editor tools you can use directly inside your notes.',
  },
  {
    id: 'ui',
    label: 'UI',
    description: 'Visual updates for cleaner surfaces, consistent colors, and sharper corners.',
  },
  {
    id: 'ux',
    label: 'UX',
    description: 'Small usability improvements for shortcuts, modals, storage limits, and mobile.',
  },
  {
    id: 'performance',
    label: 'Performance',
    description: 'Speed improvements for low-end devices, page loads, and production builds.',
  },
  {
    id: 'fixes',
    label: 'Bug Fixes',
    description: 'Resolved type errors, layout edge cases, and editor wiring bugs.',
  },
];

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
    version: '3.5.0',
    versionLabel: 'v3.5.0',
    date: 'December 2026',
    title: 'Mimo Intelligence 2.0, Gemini 4 Hydrogen & Speed Boost',
    summary:
      'v3.5.0 makes Mimo smarter and more personal right on your device, adds support for the new Gemini 4 Hydrogen model, upgrades Mimo Settings with a faster Ctrl+Shift+L shortcut, and delivers smoother performance across the editor and command palette.',
    tag: 'Latest',
    metrics: [
      { label: 'Version', value: 'v3.5.0' },
      { label: 'AI Engine', value: 'Mimo 2.0' },
      { label: 'Updates', value: '5 Highlights' },
    ],
    items: [
      {
        section: 'new-features',
        type: 'added',
        title: 'Mimo Intelligence 2.0',
        description:
          'Mimo now understands your intent, writing style, and active goals instead of just counting words. It adapts suggestions to the document you are working on, learns your preferred language and next steps locally on your device, and keeps everything under your control.',
        badge: 'Mimo 2.0',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'New Model Support: Gemini 4 Hydrogen',
        description:
          'Added full support for Gemini 4 Hydrogen with Extra-High reasoning mode. Mimo Settings also gets a dedicated Intelligence & Privacy tab to pause, export, or reset learned preferences, plus a faster Ctrl+Shift+L shortcut.',
        badge: 'New Model',
      },
      {
        section: 'performance',
        type: 'performance',
        title: 'Command Palette & Chat Performance Boost',
        description:
          'Reduced unnecessary screen refreshes while typing or chatting with Mimo, added compact 3-line previews with a Load More button for long AI edits, and sped up document list and preview loading.',
        badge: 'Speed',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Cleaner Mimo Drawer & Editor Toolbar',
        description:
          'Simplified Mimo suggestions to show cleanly on the main screen without extra icons or clutter, fixed the Pin Reference Notes (@doc) menu, removed seasonal winter accents, and streamlined the mobile bottom toolbar.',
        badge: 'UI Polish',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Copy Button, Suggestions & Loading Fixes',
        description:
          'Fixed one-click copy on Mimo responses and edit cards, resolved errors when sending prompts or updating suggestion feedback, and fixed PDF preview loading issues.',
        badge: 'Bug Fixes',
      },
    ],
  },
  {
    version: '3.4.2',
    versionLabel: 'v3.4.2',
    date: 'December 2026',
    title: 'Payment Integration, Lifetime Model, New Templates & Mimo Blocks',
    summary:
      'v3.4.2 activates live payment integration in WriterMD with a one-time Lifetime plan (replacing subscriptions), introduces 3 interactive starter templates for students and developers, adds full interactive block support to Mimo AI, and fixes PWA updates.',
    tag: 'Stable',
    metrics: [
      { label: 'Version', value: 'v3.4.2' },
      { label: 'Licensing', value: 'Lifetime Plan' },
      { label: 'Updates', value: '4 Items' },
    ],
    items: [
      {
        section: 'new-features',
        type: 'changed',
        title: 'Live Payment Integration & Lifetime Model',
        description:
          'Previously, payment screens were present in the app but inactive, leaving all Pro features unlocked for free. Payment integration is now live—non-premium users can purchase a one-time Lifetime license (replacing the subscription model) to unlock Cloud Sync, PDF Export Studio, and Word (.docx) export.',
        badge: 'Payments',
      },
      {
        section: 'new-features',
        type: 'added',
        title: '3 New Interactive Starter Templates',
        description:
          'Added Academic Notes & Exam Preparation, Project Documentation & Technical Report, and Developer Workspace & Sprint Journal. Each template is a functional starter document built with progress trackers, collapsible Q&As, Mermaid ER/flowcharts, data tables, charts, and calculators.',
        badge: 'Templates',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Mimo AI Support for Interactive Blocks',
        description:
          'Mimo now natively understands and generates WriterMD interactive blocks including ```chart, ```calculator, ```datatable, :::columns, :::metric, :::tabs, :::progress, and <details> sections.',
        badge: 'Mimo AI',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Instant PWA Update Detection & Activation',
        description:
          'Fixed service worker lifecycle and cache invalidation so new deployments are detected and applied cleanly without users getting stuck on stale reloads.',
        badge: 'PWA',
      },
    ],
  },
  {
    version: '3.4.1',
    versionLabel: 'v3.4.1',
    date: 'December 2026',
    title: 'PDF Studio Live Blocks, Instant Fonts & Visual Parity',
    summary:
      'v3.4.1 brings full rendering support for live charts, calculators, data tables, and layout directives (columns, metrics, tabs, details, progress) to PDF Studio, eliminates the 30-second font/preset hang with bundled offline fonts, matches WriterMD callout colors (purple Notes, emerald Tips, etc.), and makes the PDF Studio UI snappy.',
    tag: 'Stable',
    metrics: [
      { label: 'Version', value: 'v3.4.1' },
      { label: 'Startup & Fonts', value: 'Offline Ready' },
      { label: 'Updates', value: '7 Items' },
    ],
    items: [
      {
        section: 'new-features',
        type: 'added',
        title: 'Live Charts, Calculators, Data Tables & Layout Directives in PDF',
        description:
          'PDF Studio now renders interactive ```chart blocks (line, area, bar, hbar, pie, donut, scatter, radar) as crisp vector SVGs, ```calculator blocks as evaluated input/output cards, ```datatable blocks with totals/averages, and :::columns, :::metric, :::tabs, :::details, and :::progress layouts instead of raw code or text.',
        badge: 'PDF Studio',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Eliminated 30s Preset Hang & Broken Font Selection',
        description:
          'Fixed a 404 Inter font URL, removed the blocking 17-font remote preload on preset/font switches, bundled local Sans/Serif/Mono TTF weights for instant offline compilation, and stopped destroying the Typst WASM compiler when switching between Sans-Serif, Serif, and Mono.',
        badge: 'Fonts & Speed',
      },
      {
        section: 'ui',
        type: 'fixed',
        title: 'Matched Callout Colors, Highlights, Keyboard Badges & Dark Mode',
        description:
          'Fixed > [!NOTE] callouts appearing grey in PDFs—Notes now render in Brand Violet (#8257F5), Tips in Emerald, Warnings in Amber, Important in Purple, and Caution in Rose, matching the live preview. Also fixed ==highlight==, <kbd>, <details>, image:// embeds, and dark-mode table/code contrast.',
        badge: 'Visual Parity',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Distinct Design Presets & Clean State Switching',
        description:
          'Gave Editorial, Technical RFC, Academic, Corporate, and Minimalist presets distinct heading rules, numbering, and spacing, and ensured switching presets cleanly updates cover page, TOC, and accent swatches.',
        badge: 'Presets',
      },
      {
        section: 'performance',
        type: 'performance',
        title: 'Eliminated PDF Studio Popup Lag & Keystroke Stutters',
        description:
          'Cached PDF.js module loading and font transfers, stabilized page canvas keys across recompiles, debounced zoom and text input changes (watermark/cover metadata), and cancelled stale compile jobs cleanly.',
        badge: 'Performance',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Snappy, Zero-Animation Studio Controls',
        description:
          'Removed backdrop blur, fade-in delays, and heavy transition animations across PDF Studio so opening the modal and toggling options feel crisp and instant.',
        badge: 'UI',
      },
      {
        section: 'ux',
        type: 'changed',
        title: 'Mobile Download Access & Clean Print Fallback',
        description:
          'Made the 1-click PDF Download button accessible on all screen sizes and excluded fenced code block comments from the sidebar Table of Contents heading counter.',
        badge: 'Workflow',
      },
    ],
  },
  {
    version: '3.4.0',
    versionLabel: 'v3.4.0',
    date: 'December 2026',
    title: 'New PDF Studio — True Vector Export, Smart Pagination & Multilingual Support',
    summary:
      'v3.4.0 introduces the rebuilt PDF Studio with selectable, searchable vector PDFs, exact preview-to-download matching, intelligent pagination, content-aware tables, native PDF bookmarks, and crisp multilingual & emoji rendering.',
    tag: 'Stable',
    metrics: [
      { label: 'Version', value: 'v3.4.0' },
      { label: 'PDF Output', value: '100% Vector' },
      { label: 'New Changes', value: '15 Items' },
    ],
    items: [
      // New Features
      {
        section: 'new-features',
        type: 'added',
        title: 'Selectable & Searchable Vector PDFs',
        description:
          'Exported PDFs now contain crisp, native text and vector graphics so you can select, copy, search, and zoom to any level without blurriness.',
        badge: 'PDF Studio',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'True-to-Preview Output (WYSIWYG)',
        description:
          'The live PDF Studio preview displays the exact compiled pages you will download — zero layout mismatch or unexpected page shifts.',
        badge: 'PDF Studio',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Native Bookmarks & Accurate Table of Contents',
        description:
          'Generated PDFs now include clickable sidebar bookmarks for headings and a Table of Contents whose page numbers always match actual pages.',
        badge: 'Navigation',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Multilingual Scripts & Full Emoji Support',
        description:
          'Automatic font support for English, Hindi, Gujarati, mathematical symbols, and full-color emojis across both headings and body content.',
        badge: 'Typography',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Diagrams, Charts & Embedded Images in PDF',
        description:
          'Mermaid diagrams, charts, and embedded images are rendered cleanly inside exported PDFs with automatic light and dark theme matching.',
        badge: 'Visuals',
      },

      // UI
      {
        section: 'ui',
        type: 'changed',
        title: 'Live PDF Studio Page Viewport',
        description:
          'Inspect every compiled page inside the studio with live page counts, compilation timing, zoom controls, and instant retry on errors.',
        badge: 'Preview',
      },
      {
        section: 'ui',
        type: 'added',
        title: 'Conversion Notes Drawer',
        description:
          'Non-intrusive warning notes highlight any unsupported HTML or formatting edge cases right inside the PDF Studio toolbar.',
        badge: 'Feedback',
      },

      // UX
      {
        section: 'ux',
        type: 'changed',
        title: 'Content-Aware Tables & Repeated Headers',
        description:
          'Tables automatically size columns to fit content, wrap long text cleanly, and repeat table headers when spanning multiple pages.',
        badge: 'Tables',
      },
      {
        section: 'ux',
        type: 'changed',
        title: 'Zero-Orphan Smart Pagination',
        description:
          'Headings stay attached to their following paragraphs, short code blocks stay together, and long code blocks split cleanly across pages.',
        badge: 'Layout',
      },
      {
        section: 'ux',
        type: 'added',
        title: 'Instant Repeat Downloads',
        description:
          'Downloading a PDF after previewing saves immediately without re-rendering when document content and settings have not changed.',
        badge: 'Workflow',
      },

      // Performance
      {
        section: 'performance',
        type: 'performance',
        title: 'Non-Blocking Compilation & Smaller Files',
        description:
          'PDF preparation runs smoothly without freezing the editor and produces significantly smaller, cleaner PDF files than image-based exports.',
        badge: 'Speed',
      },
      {
        section: 'performance',
        type: 'performance',
        title: 'Smooth 100+ Page Preview Virtualization',
        description:
          'Pages outside the visible viewport automatically release memory while scrolling, keeping 100-page documents fast and responsive.',
        badge: 'Memory',
      },

      // Bug Fixes
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Fixed Non-Selectable & Blurry PDF Text',
        description:
          'Replaced the old screenshot-style page capture that stored pages as flat images with zero selectable text.',
        badge: 'Export',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Fixed Broken Page Breaks & Half-Empty Pages',
        description:
          'Resolved unnecessary mid-page gaps, orphan headings at page bottoms, and mismatched Table of Contents page numbers.',
        badge: 'Pagination',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Fixed Clipped Table Headers & Missing Body Emojis',
        description:
          'Fixed narrow equal-width table columns cutting off header text and emojis disappearing in body headings.',
        badge: 'Formatting',
      },
    ],
  },
  {
    version: '3.3.0',
    versionLabel: 'v3.3.0',
    date: 'December 2026',
    title: 'Interactive Live Blocks, Solid UI Cleanup & Faster Builds',
    summary:
      'v3.3.0 adds interactive charts, calculators, data tables, and smart layouts inside Markdown notes, cleans up modals and Mimo AI surfaces to use solid theme colors, and speeds up builds and low-end device performance.',
    tag: 'Stable',
    metrics: [
      { label: 'Version', value: 'v3.3.0' },
      { label: 'Live Blocks', value: '4 Types' },
      { label: 'New Changes', value: '16 Items' },
    ],
    items: [
      // New Features
      {
        section: 'new-features',
        type: 'added',
        title: 'Interactive Charts (```chart & /chart)',
        description:
          'Create line, area, bar, horizontal bar, pie, donut, radar, and scatter charts inside Markdown with hover tooltips and custom colors.',
        badge: 'Live Blocks',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Interactive Calculators (```calculator & /calculator)',
        description:
          'Build live calculators with number, slider, percent, toggle, and dropdown inputs, custom output formats, reset, and save defaults.',
        badge: 'Live Blocks',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Interactive Data Tables (```datatable & Explore)',
        description:
          'Search, sort, hide or show columns, paginate, view Sum/Avg totals, export CSV, or click Explore on any standard Markdown table.',
        badge: 'Live Blocks',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Smart Layouts & Zoomable Diagrams',
        description:
          'Added columns, metric cards, tabs, collapsible details, and progress bars (:::), plus 60%–200% zoom and Copy SVG on Mermaid diagrams.',
        badge: 'Live Blocks',
      },
      {
        section: 'new-features',
        type: 'added',
        title: 'Mobile Indent & Outdent Buttons',
        description:
          'Added Out (|<-) and In (->|) buttons to the mobile editor toolbar so indenting lists and blocks on phones is easy.',
        badge: 'Mobile',
      },

      // UI
      {
        section: 'ui',
        type: 'changed',
        title: 'Export Modal & Editor Header Cleanup',
        description:
          'Removed the extra download button from the editor header (export is in the Tools menu) and updated the Export modal with neutral cards and brand hover highlights.',
        badge: 'Export',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Consistent Modal, Input & Button Colors',
        description:
          'Aligned API Key, Preferences, Storage, and Rename modals to shared surface, border, and focus colors, while keeping global inputs neutral.',
        badge: 'Design',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Sharper Corners Across the App',
        description:
          'Reduced oversized rounded corners (rounded-2xl/xl to rounded-md, rounded-lg to rounded-sm) across 110+ UI files for a cleaner look.',
        badge: 'Design',
      },
      {
        section: 'ui',
        type: 'changed',
        title: 'Upgraded Calculator Visuals',
        description:
          'Refreshed the calculator header, slider track fill, toggle switches, percent suffix inputs, and highlighted main result card.',
        badge: 'Live Blocks',
      },

      // UX
      {
        section: 'ux',
        type: 'changed',
        title: 'Windows-Friendly Shortcut Label (Ctrl+K)',
        description:
          'Updated the command search shortcut badge in the top navigation bar from ⌘K to Ctrl+K.',
        badge: 'Navbar',
      },
      {
        section: 'ux',
        type: 'removed',
        title: 'Removed Extra Modal Close Buttons',
        description:
          'Removed duplicate footer Close buttons in the PWA Install and Storage Details modals; use the top-right X button instead.',
        badge: 'Modals',
      },
      {
        section: 'ux',
        type: 'changed',
        title: 'Better Undo Delete Toast Position',
        description:
          'Moved the delete undo toast to the bottom-right corner with solid surface colors so it does not cover mobile navigation.',
        badge: 'Documents',
      },

      // Performance
      {
        section: 'performance',
        type: 'performance',
        title: 'Smoother Dialogs & Toasts on Low-End Devices',
        description:
          'Removed heavy spring animations and background blur from the confirm dialog and undo delete toast to stop frame drops.',
        badge: 'Runtime',
      },
      {
        section: 'performance',
        type: 'performance',
        title: 'On-Demand Loading for Tables & Charts',
        description:
          'Lazy-loaded interactive data tables and split ECharts into a separate cached chunk so the editor opens with less upfront JavaScript.',
        badge: 'Bundle',
      },

      // Bug Fixes
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Editor & Toolbar Type Fixes',
        description:
          'Fixed lint callback prop wiring in CodeMirror, removed unused imports and handlers, and restored missing store imports on the editor page.',
        badge: 'Editor',
      },
      {
        section: 'fixes',
        type: 'fixed',
        title: 'Nested Layout & API Key Vault Fixes',
        description:
          'Fixed nested ::: directive blocks in split-pane preview and updated WebCrypto buffer types in the Mimo API key vault.',
        badge: 'Stability',
      },
    ],
  },
];
