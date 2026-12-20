import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { buildSiteSchema } from '../src/config/siteSchema';
import { sanitizeMarkdownForPreview } from '../src/utils/markdownSanitizer';
import { FAQ_ITEMS } from '../src/config/homeFaq';
import { FEATURE_PAGES } from '../src/config/featurePages';
import path from 'node:path';
import { ROUTE_META, SITE_ORIGIN, formatBlogSeoTitle, HOME_HEADLINE, HOME_DESCRIPTION } from '../src/config/seoRoutes';
import { DEFAULT_ARTICLES, Article } from '../src/data/blogArticles';
import { CHANGELOG_RELEASES } from '../src/data/changelogData';

interface PrerenderRoute {
  routePath: string;
  title: string;
  description: string;
  bodyHtml: string;
  extraHeadHtml?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function replaceMetaTag(html: string, attrName: 'name' | 'property', key: string, content: string): string {
  const escaped = escapeHtml(content);
  const regex = new RegExp(`(<meta\\s+[^>]*${attrName}=["']${key}["'][^>]*content=)["'][^"']*["']([^>]*>)`, 'i');
  if (!regex.test(html)) {
    throw new Error(`[prerender] Missing <meta ${attrName}="${key}"> in dist/index.html`);
  }
  return html.replace(regex, (_m, p1: string, p2: string) => `${p1}"${escaped}"${p2}`);
}

function replaceCanonical(html: string, canonicalUrl: string): string {
  const escaped = escapeHtml(canonicalUrl);
  const regex = /(<link\s+[^>]*rel=["']canonical["'][^>]*href=)["'][^"']*["']([^>]*>)/i;
  if (!regex.test(html)) {
    throw new Error('[prerender] Missing <link rel="canonical"> in dist/index.html');
  }
  return html.replace(regex, (_m, p1: string, p2: string) => `${p1}"${escaped}"${p2}`);
}

function applyRouteHtml(baseHtml: string, route: PrerenderRoute): string {
  const canonicalUrl = route.routePath === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${route.routePath}`;
  let html = baseHtml;

  if (!/<title>[^<]*<\/title>/i.test(html)) {
    throw new Error('[prerender] Missing <title> in dist/index.html');
  }
  html = html.replace(/<title>[^<]*<\/title>/i, () => `<title>${escapeHtml(route.title)}</title>`);

  html = replaceMetaTag(html, 'name', 'description', route.description);
  html = replaceMetaTag(html, 'property', 'og:title', route.title);
  html = replaceMetaTag(html, 'property', 'og:description', route.description);
  html = replaceMetaTag(html, 'property', 'og:url', canonicalUrl);
  html = replaceMetaTag(html, 'name', 'twitter:title', route.title);
  html = replaceMetaTag(html, 'name', 'twitter:description', route.description);
  html = replaceCanonical(html, canonicalUrl);

  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json" id="site-structured-data">${safeJsonLd(buildSiteSchema(route.routePath))}</script>`);
  if (route.extraHeadHtml) {
    const extra = route.extraHeadHtml;
    html = html.replace('</head>', () => `${extra}\n  </head>`);
  }

  if (!html.includes('<div id="root"></div>')) {
    throw new Error('[prerender] Missing <div id="root"></div> in dist/index.html');
  }
  html = html.replace('<div id="root"></div>', () => `<div id="root">${route.bodyHtml}</div>`);

  return html;
}

function renderNavLinks(): string {
  return `<nav aria-label="Primary"><a href="/">Home</a> · <a href="/editor">Open Studio</a> · <a href="/mcp">MCP</a> · <a href="/features">Features</a> · <a href="/pricing">Pricing</a> · <a href="/blog">Blog</a> · <a href="/changelog">Changelog</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></nav>`;
}

function buildHomeBody(): string {
  return `<main>
  <header>${renderNavLinks()}</header>
  <section>
    <h1>${escapeHtml(HOME_HEADLINE)}</h1>
    <p class="hero-description">${escapeHtml(HOME_DESCRIPTION)}</p>
    <p><a href="/editor">Start Writing Free</a> · <a href="/mcp">Explore WriterMD MCP</a></p>
  </section>
  <section>
    <h2>Core Capabilities</h2>
    <ul>
      <li><strong>100% Local-First Persistence:</strong> Draft and organize notes offline in browser IndexedDB (subject to browser and device limits) or open local folders directly via the File System Access API (Ctrl+O), with batch .md export and bulk sharing.</li>
      <li><strong>Interactive Live Blocks &amp; 45 Slash Commands:</strong> Native charts (8 types), calculators, data tables, and layout directives (columns, metrics, tabs, details, progress).</li>
      <li><strong>Revision History &amp; Diffs:</strong> Saved checkpoints with a line-by-line diff viewer and automatic Pre-Rollback Backups.</li>
      <li><strong>Metadata, Templates &amp; Linking:</strong> YAML frontmatter cards, interactive starter templates, slash commands (/), anchor-based split sync scroll, and [[wiki-link]] cross-note hover previews.</li>
      <li><strong>KaTeX &amp; Mermaid.js:</strong> Real-time mathematical formulas, Mermaid 11.x flowcharts, GFM footnotes, alert callouts, and interactive CSV-paste tables.</li>
      <li><strong>Lifetime PDF Studio &amp; Word Exports:</strong> Exact preview-to-download parity with Live Block rendering, smart pagination, native PDF bookmarks, 5 design presets, A4/Letter layouts, cover pages, auto TOC, watermarks, Microsoft Word (.docx), HTML, TXT, and slide presentation mode.</li>
      <li><strong>Optional BYOK Gemini Co-Pilot (Mimo Intelligence 2.0):</strong> Bring your own Google Gemini API key (including Gemini 4 Hydrogen) for non-destructive AST section diffs, Live Block generation, StyleDNA instructions, and 6 client-side privacy redaction syntaxes.</li>
      <li><strong>WriterMD MCP Live Bridge:</strong> Connect ChatGPT, Gemini, Claude, Grok, and Muse via OAuth 2.1 + PKCE with per-action approval, before/after diffs, and server-synced Trust Reads.</li>
    </ul>
  </section>
  <section>
    <h2>Connect your AI assistants to your Markdown workspace.</h2>
    <p>Connect ChatGPT, Gemini, Claude, Grok and Muse with permission-controlled access to eligible documents. <a href="/mcp">Explore WriterMD MCP</a>.</p>
    <ul><li><a href="/features/markdown-viewer">Open and preview Markdown files</a></li><li><a href="/blog/katex-math-in-markdown-complete-guide">Write LaTeX math in Markdown</a></li><li><a href="/blog/mermaid-diagrams-markdown-cheatsheet">Create Mermaid diagrams</a></li><li><a href="/blog/why-we-added-interactive-commands-to-markdown">Explore interactive Markdown</a></li></ul>
  </section>
  <section>
    <h2>Frequently Asked Questions</h2>
    <dl>${FAQ_ITEMS.map(({ question, answer }) => `<dt>${escapeHtml(question)}</dt><dd class="faq-answer">${escapeHtml(answer)}</dd>`).join('')}</dl>
  </section>
</main>`;
}

function buildPricingBody(): string {
  return `<main>
  <header>${renderNavLinks()}</header>
  <h1>Transparent, developer-first pricing.</h1>
  <p>WriterMD is 100% local-first. All core Markdown editing, offline IndexedDB persistence, 45 slash commands, Live Blocks, KaTeX math, Mermaid diagrams, and BYOK Gemini AI are free forever.</p>
  <ul>
    <li><strong>Free (₹0 Forever):</strong> Local notes and offline IndexedDB storage, local disk folder access (Ctrl+O), 45 slash commands, Live Blocks, KaTeX, Mermaid, Markdown/HTML/TXT exports, and direct Google Gemini BYOK.</li>
    <li><strong>Lifetime (₹2,799 one-time via Polar.sh):</strong> Everything in Free, plus encrypted cloud sync, true-vector PDF Studio and Word (.docx) exports, live web publishing (shareable &amp; password-protected links), and version snapshots with diff history. Includes a 7-day refund guarantee.</li>
  </ul>
</main>`;
}

function buildMcpBody(): string {
  return `<main>
  <header>${renderNavLinks()}</header>
  <h1>WriterMD MCP — Live Bridge for AI Assistants</h1>
  <p>${escapeHtml(ROUTE_META['/mcp'].description)}</p>
  <ul>
    <li>Sign in, enable MCP, configure your chosen client and keep a connected WriterMD tab open to review incoming requests.</li>
    <li><strong>Supported AI Clients:</strong> ChatGPT, Gemini, Claude, Grok, and Muse with theme-aware brand icons and OAuth 2.1 + PKCE setup.</li>
    <li><strong>Per-Action Approval &amp; Diffs:</strong> Review every search, read, create, edit, and move-to-trash request with before/after diffs and version-conflict protection.</li>
    <li><strong>Server-Synced Trust Reads:</strong> Approve a temporary read window so single-call search and read requests complete smoothly without duplicate prompts.</li>
    <li><strong>Local-First Security:</strong> Zero-cloud documents remain inaccessible, with strict PKCE S256, redirect URI validation, and RFC 7591 client registration.</li>
  </ul>
</main>`;
}

function buildBlogIndexBody(articles: Article[]): string {
  const items = articles
    .map(
      (a) =>
        `<li><article><h2><a href="/blog/${escapeHtml(a.slug || a.id)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.excerpt)}</p></article></li>`
    )
    .join('\n    ');

  return `<main>
  <header>${renderNavLinks()}</header>
  <h1>Engineering &amp; Technical Writing Blog</h1>
  <p>Deep architectural analyses, LaTeX formatting cheatsheets, Mermaid.js tutorials, and plain-text benchmarks from the WriterMD team.</p>
  <ul>
    ${items}
  </ul>
</main>`;
}

function buildBlogPostBody(article: Article): string {
  const markdown = sanitizeMarkdownForPreview(article.content.replace(/^# [^\n]+\n+/, ''));
  const body = renderToStaticMarkup(React.createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeKatex],
    children: markdown,
  }));

  return `<main>
  <header>${renderNavLinks()}</header>
  <article>
    <h1>${escapeHtml(article.title)}</h1>
    <p>${escapeHtml(article.author.name)} · ${escapeHtml(article.date)} · ${escapeHtml(article.readTime)}</p>
    <p>${escapeHtml(article.excerpt)}</p>
    ${body}
    <p><a href="/editor">Try this in WriterMD</a> · <a href="/blog">Explore more Markdown guides</a></p>
  </article>
</main>`;
}

function buildChangelogBody(): string {
  const releases = CHANGELOG_RELEASES.map(
    (rel) =>
      `<section><h2>${escapeHtml(rel.versionLabel)} — ${escapeHtml(rel.title)}</h2><p>${escapeHtml(rel.date)}</p><p>${escapeHtml(rel.summary)}</p></section>`
  ).join('\n  ');

  return `<main>
  <header>${renderNavLinks()}</header>
  <h1>WriterMD Changelog &amp; Releases</h1>
  <p>A chronological record of new writing features, speed improvements, and workspace enhancements across WriterMD.</p>
  ${releases}
</main>`;
}

function buildStaticRoutes(): PrerenderRoute[] {
  const routes: PrerenderRoute[] = [
    {
      routePath: '/',
      title: ROUTE_META['/'].title,
      description: ROUTE_META['/'].description,
      bodyHtml: buildHomeBody(),
    },
    {
      routePath: '/pricing',
      title: ROUTE_META['/pricing'].title,
      description: ROUTE_META['/pricing'].description,
      bodyHtml: buildPricingBody(),
    },
    {
      routePath: '/mcp',
      title: ROUTE_META['/mcp'].title,
      description: ROUTE_META['/mcp'].description,
      bodyHtml: buildMcpBody(),
    },
    {
      routePath: '/blog',
      title: ROUTE_META['/blog'].title,
      description: ROUTE_META['/blog'].description,
      bodyHtml: buildBlogIndexBody(DEFAULT_ARTICLES),
    },
    {
      routePath: '/changelog',
      title: ROUTE_META['/changelog'].title,
      description: ROUTE_META['/changelog'].description,
      bodyHtml: buildChangelogBody(),
    },
    {
      routePath: '/feedback',
      title: ROUTE_META['/feedback'].title,
      description: ROUTE_META['/feedback'].description,
      bodyHtml: `<main><header>${renderNavLinks()}</header><h1>Product Feedback &amp; Issue Tracker</h1><p>${escapeHtml(ROUTE_META['/feedback'].description)}</p></main>`,
    },
    {
      routePath: '/privacy',
      title: ROUTE_META['/privacy'].title,
      description: ROUTE_META['/privacy'].description,
      bodyHtml: `<main><header>${renderNavLinks()}</header><h1>WriterMD Privacy Policy</h1><p>${escapeHtml(ROUTE_META['/privacy'].description)}</p><h2>Local-first storage</h2><p>Documents are stored in your browser by default, subject to browser and device storage limits. Optional cloud sync sends eligible documents to Supabase.</p><h2>Optional AI and publishing</h2><p>Mimo and AI Auto-Style send submitted content to Google Gemini when you choose to use them. Publishing or MCP access is controlled through its respective permissions.</p><h2>Payments and analytics</h2><p>Polar processes lifetime purchases. WriterMD uses first-party aggregate visit, session, active writer and feature usage metrics, and does not run third-party ad trackers.</p></main>`,
    },
    {
      routePath: '/terms',
      title: ROUTE_META['/terms'].title,
      description: ROUTE_META['/terms'].description,
      bodyHtml: `<main><header>${renderNavLinks()}</header><h1>WriterMD Terms of Service</h1><p>${escapeHtml(ROUTE_META['/terms'].description)}</p></main>`,
    },
  ];

  routes.push({
    routePath: '/features', ...ROUTE_META['/features'],
    bodyHtml: `<main><header>${renderNavLinks()}</header><h1>Explore WriterMD features</h1><p>Choose a Markdown workflow and learn how to use it in WriterMD.</p><ul>${FEATURE_PAGES.map(page => `<li><h2><a href="/features/${page.slug}">${escapeHtml(page.headline)}</a></h2><p>${escapeHtml(page.description)}</p></li>`).join('')}</ul><a href="/mcp">Connect your AI assistants with WriterMD MCP</a></main>`,
  });
  for (const page of FEATURE_PAGES) {
    routes.push({ routePath: `/features/${page.slug}`, title: page.title, description: page.description,
      bodyHtml: `<main><header>${renderNavLinks()}</header><a href="/features">All features</a><h1>${escapeHtml(page.headline)}</h1><p>${escapeHtml(page.description)}</p><a href="${page.slug === 'markdown-viewer' ? '/documents' : '/editor'}">${page.slug === 'markdown-viewer' ? 'Open a Markdown file' : 'Start writing free'}</a>${page.sections.map(section => `<section><h2>${escapeHtml(section.heading)}</h2><p>${escapeHtml(section.body)}</p></section>`).join('')}<h2>Example Markdown</h2><pre><code>${escapeHtml(page.example)}</code></pre><p><a href="${page.guide}">${escapeHtml(page.guideLabel)}</a></p></main>`,
    });
  }
  for (const article of DEFAULT_ARTICLES) {
    if (!article.slug) continue;
    const routePath = `/blog/${article.slug}`;
    const pageTitle = formatBlogSeoTitle(article.title);
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: article.title,
      description: article.excerpt,
      datePublished: new Date(article.date).toISOString(),
      ...(article.updatedDate ? { dateModified: new Date(article.updatedDate).toISOString() } : {}),
      author: {
        '@type': 'Person',
        name: article.author.name,
      },
      publisher: {
        '@type': 'Organization',
        name: 'WriterMD',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_ORIGIN}/logo.png`,
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}${routePath}`,
      },
    };

    routes.push({
      routePath,
      title: pageTitle,
      description: article.excerpt,
      bodyHtml: buildBlogPostBody(article),
      extraHeadHtml: `    <script type="application/ld+json" id="article-structured-data">${safeJsonLd(schema)}</script>
    <script type="application/ld+json" id="breadcrumb-structured-data">${safeJsonLd({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
      { '@type': 'ListItem', position: 3, name: article.title, item: `${SITE_ORIGIN}${routePath}` },
    ] })}</script>`,
    });
  }

  return routes;
}

function main(): void {
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexPath = path.join(distDir, 'index.html');

  if (!fs.existsSync(indexPath)) {
    throw new Error(`[prerender] dist/index.html not found at ${indexPath}. Run vite build first.`);
  }

  const baseHtml = fs.readFileSync(indexPath, 'utf-8');
  const routes = buildStaticRoutes();

  // Generate the sitemap from the same catalogue as the static route output.
  // Omit lastmod when a dependable modification date is unavailable.
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(({ routePath }) => `  <url><loc>${escapeHtml(`${SITE_ORIGIN}${routePath}`)}</loc>${DEFAULT_ARTICLES.find(article => `/blog/${article.slug}` === routePath)?.updatedDate ? `<lastmod>${DEFAULT_ARTICLES.find(article => `/blog/${article.slug}` === routePath)?.updatedDate}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap, 'utf-8');
  fs.writeFileSync(path.resolve('public', 'sitemap.xml'), sitemap, 'utf-8');

  // The app shell is separate from the searchable home page.
  const appShell = baseHtml
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/, '')
    .replace(/<title>[^<]*<\/title>/, '<title>WriterMD</title>');
  fs.writeFileSync(path.join(distDir, 'app.html'), replaceMetaTag(appShell, 'name', 'robots', 'noindex, follow'), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'public-app.html'), appShell, 'utf-8');
  fs.writeFileSync(path.join(distDir, '404.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | WriterMD</title></head><body><main><h1>Page not found</h1><p><a href="/">Return to WriterMD</a></p></main></body></html>', 'utf-8');

  for (const route of routes) {
    const html = applyRouteHtml(baseHtml, route);
    const outFile =
      route.routePath === '/'
        ? indexPath
        : path.join(distDir, route.routePath.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, html, 'utf-8');
  }

  console.log(`[prerender] Generated static HTML for ${routes.length} routes.`);
}

main();
