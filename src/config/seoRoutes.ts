export interface RouteMeta {
  title: string;
  description: string;
}

export const SITE_ORIGIN = 'https://writermd.vercel.app';

export function formatBlogSeoTitle(articleTitle: string, maxLen = 65): string {
  const suffix = ' • WriterMD';
  const full = `${articleTitle}${suffix}`;
  if (full.length <= maxLen) return full;
  const budget = maxLen - suffix.length - 1;
  const trimmed = articleTitle.slice(0, budget).replace(/\s+\S*$/, '');
  return `${trimmed}…${suffix}`;
}

export const ROUTE_META: Record<string, RouteMeta> = {
  '/': {
    title: 'WriterMD — Free, Offline-First Markdown Editor & Studio',
    description:
      'WriterMD is a free, offline-first Markdown editor and writing studio with instant local persistence, KaTeX math, Mermaid diagrams, PDF/Word export, and optional Mimo Gemini AI.',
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
      'Our privacy commitment: 100% local-first IndexedDB storage, direct local disk access, zero third-party trackers, and AI privacy controls.',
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
    title: 'Pricing — Free Forever & Early-Bird Lifetime • WriterMD',
    description:
      'Transparent, developer-first pricing. 100% local-first core free forever, with early-bird lifetime license and pro cloud sync.',
  },
  '/blog': {
    title: 'Engineering & Technical Writing Blog • WriterMD',
    description:
      'Deep architectural analyses, LaTeX formatting cheatsheets, Mermaid.js tutorials, and plain-text benchmarks from the WriterMD team.',
  },
};
