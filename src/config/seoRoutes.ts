import { FEATURE_PAGES } from './featurePages';

export interface RouteMeta {
  title: string;
  description: string;
}

export const SITE_ORIGIN = 'https://writermd.vercel.app';

export function formatBlogSeoTitle(articleTitle: string, maxLen = 65): string {
  const explicitTitles: Record<string, string> = {
    'A Practical Guide to KaTeX Math in Markdown': 'LaTeX Math in Markdown: KaTeX Examples | WriterMD',
    'Choosing a Markdown Workspace: WriterMD vs. Obsidian vs. Notion': 'WriterMD vs Obsidian vs Notion: Which Fits?',
    'Writing Mermaid Diagrams Directly in Markdown': 'Mermaid Diagrams in Markdown: Examples | WriterMD',
  };
  if (explicitTitles[articleTitle]) return explicitTitles[articleTitle];
  const suffix = ' • WriterMD';
  const full = `${articleTitle}${suffix}`;
  if (full.length <= maxLen) return full;
  const budget = maxLen - suffix.length - 1;
  const trimmed = articleTitle.slice(0, budget).replace(/\s+\S*$/, '');
  return `${trimmed}…${suffix}`;
}

export const HOME_HEADLINE = 'Your private Markdown studio for notes, formulas and diagrams.';
export const HOME_DESCRIPTION = 'Write offline, turn Markdown into interactive documents, and connect your AI assistants when you choose. Start free in your browser.';

export const ROUTE_META: Record<string, RouteMeta> = {
  '/features': { title: 'Markdown Editor Features | WriterMD', description: 'Explore local-first Markdown editing, LaTeX math, interactive documents, PDF and Word export, and optional AI integration.' },
  ...Object.fromEntries(FEATURE_PAGES.map(page => [`/features/${page.slug}`, { title: page.title, description: page.description }])) ,
  '/': {
    title: 'Free Online Markdown Editor with Live Preview | WriterMD',
    description:
      'Write Markdown online with live preview, LaTeX math, Mermaid diagrams and interactive charts. Start free, work offline and keep your files private.',
  },
  '/changelog': {
    title: 'Changelog & Releases • WriterMD',
    description:
      'Explore official version releases, token economy updates, Mimo AI benchmarks, and feature upgrades in WriterMD.',
  },
  '/feedback': {
    title: 'Product Feedback & Issue Tracker • WriterMD',
    description:
      'Share feature ideas, report software defects, and help steer WriterMD development with direct community feedback.',
  },
  '/privacy': {
    title: 'Privacy Policy • WriterMD',
    description:
      'Learn how WriterMD stores local documents, handles optional cloud sync and AI requests, and uses privacy controls.',
  },
  '/terms': {
    title: 'Terms of Service • WriterMD',
    description:
      'Clear, honest, and developer-friendly terms of service for WriterMD local studio and optional cloud sync.',
  },
  '/documents': {
    title: 'My Documents • WriterMD',
    description:
      'Manage offline notes, browse local filesystem directories, and organize markdown documents in WriterMD.',
  },
  '/auth': {
    title: 'Sign In & Cloud Sync • WriterMD',
    description:
      'Sign in to WriterMD to enable multi-device encrypted backup and continuous note synchronization.',
  },
  '/pricing': {
    title: 'Pricing — Free Forever & Lifetime License • WriterMD',
    description:
      'Simple, developer-first pricing. 100% local-first core free forever, or one-time ₹2,799 Lifetime license for cloud sync, PDF Studio, Word (.docx) export, and web publishing.',
  },
  '/mcp': {
    title: 'WriterMD MCP — Connect ChatGPT, Gemini, Claude & More',
    description:
      'Connect ChatGPT, Gemini, Claude, Grok, and Muse to WriterMD via OAuth 2.1 + PKCE Live Bridge with per-action approval, before/after diffs, and server-synced Trust Reads.',
  },
  '/blog': {
    title: 'Engineering & Technical Writing Blog • WriterMD',
    description:
      'Deep architectural analyses, LaTeX formatting cheatsheets, Mermaid.js tutorials, and plain-text benchmarks from the WriterMD team.',
  },
};
