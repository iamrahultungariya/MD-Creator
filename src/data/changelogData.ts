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
    version: '3.3.0',
    versionLabel: 'v3.3.0',
    date: 'December 2026',
    title: 'Interactive Live Blocks, Solid UI Cleanup & Faster Builds',
    summary:
      'v3.3.0 adds interactive charts, calculators, data tables, and smart layouts inside Markdown notes, cleans up modals and Mimo AI surfaces to use solid theme colors, and speeds up builds and low-end device performance.',
    tag: 'Latest',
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
