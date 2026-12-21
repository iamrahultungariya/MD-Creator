/**
 * One shared sample document across Scenes 3, 4, 5, and 6 so the viewer experiences
 * a single connected writing workflow instead of disconnected mockups.
 */
export const SAMPLE_DOC = {
  title: 'Product Launch Notes',
  fileName: 'product-launch-notes.md',
  folder: 'Workspace',
  heading: 'Launch Checklist',
  paragraphBefore:
    'We need to ship the release notes before Friday and make sure every feature mentioned is actually available on the free plan, without adding fluff or confusing users.',
  paragraphAfter:
    'Ship release notes before Friday. Keep every claim anchored to the free plan—clear, accurate, and free of fluff.',
  tableRows: [
    { item: 'Release notes', owner: 'Maya', status: 'Ready' },
    { item: 'Editor guide', owner: 'Rahul', status: 'In review' },
    { item: 'MCP permissions', owner: 'Dev', status: 'Approved' },
  ],
  codeSnippet: `export const release = {\n  plan: 'free',\n  storage: 'local-first',\n  sync: 'optional',\n};`,
  metrics: {
    words: 148,
    readTime: '1 min read',
    mode: 'VIM · NORMAL',
  },
} as const;
