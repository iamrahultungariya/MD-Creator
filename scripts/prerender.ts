import fs from 'node:fs';
import path from 'node:path';
import { ROUTE_META, SITE_ORIGIN, formatBlogSeoTitle } from '../src/config/seoRoutes';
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
  return `<nav aria-label="Primary"><a href="/">Home</a> · <a href="/editor">Open Studio</a> · <a href="/pricing">Pricing</a> · <a href="/blog">Blog</a> · <a href="/changelog">Changelog</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></nav>`;
}

function buildHomeBody(): string {
  return `<main>
  <header>${renderNavLinks()}</header>
  <section>
    <h1>The plain text studio built for focused writing.</h1>
    <p class="hero-description">WriterMD is a free, offline-first Markdown editor that runs in your browser with zero sign-up. Your notes stay in private local storage with KaTeX math, Mermaid diagrams, PDF/Word export, and an optional BYOK Gemini co-pilot.</p>
  </section>
  <section>
    <h2>Core Capabilities</h2>
    <ul>
      <li><strong>100% Local-First Persistence:</strong> Draft and organize notes offline in browser IndexedDB or open local folders directly via the File System Access API (Ctrl+O), with batch .md export and bulk sharing.</li>
      <li><strong>Revision History &amp; Diffs:</strong> Saved checkpoints with a line-by-line diff viewer and automatic Pre-Rollback Backups.</li>
      <li><strong>Metadata, Templates &amp; Linking:</strong> YAML frontmatter cards, built-in templates, slash commands (/), and [[wiki-link]] cross-note hover previews.</li>
      <li><strong>KaTeX &amp; Mermaid.js:</strong> Real-time mathematical formulas, Mermaid 11.x flowcharts, GFM footnotes, alert callouts, and interactive CSV-paste tables.</li>
      <li><strong>PDF &amp; Word Export Studio:</strong> 5 design presets, A4/Letter layouts, cover pages, auto TOC, watermarks, Microsoft Word (.docx), HTML, and slide presentation mode.</li>
      <li><strong>Optional BYOK Gemini Co-Pilot (Mimo):</strong> Bring your own Google Gemini API key for non-destructive AST section diffs, StyleDNA instructions, and 6 client-side privacy redaction syntaxes.</li>
    </ul>
  </section>
  <section>
    <h2>Frequently Asked Questions</h2>
    <dl>
      <dt>Where are my documents saved?</dt>
      <dd class="faq-answer">Documents are saved locally in your browser IndexedDB or your local filesystem. Nothing is uploaded unless you enable optional cloud sync.</dd>
      <dt>Do I need an account to use WriterMD?</dt>
      <dd class="faq-answer">No account is required. Open WriterMD and start writing immediately, completely offline.</dd>
      <dt>What export formats does WriterMD support?</dt>
      <dd class="faq-answer">Markdown (.md), styled HTML, presentation slides, vector PDF, and Microsoft Word (.docx).</dd>
    </dl>
  </section>
</main>`;
}

function buildPricingBody(): string {
  return `<main>
  <header>${renderNavLinks()}</header>
  <h1>Transparent, developer-first pricing.</h1>
  <p>WriterMD is 100% local-first. All core Markdown editing, offline IndexedDB persistence, KaTeX math, Mermaid diagrams, and BYOK Gemini AI are free forever.</p>
  <ul>
    <li><strong>Starter &amp; BYOK ($0 Forever):</strong> Unlimited local notes, offline IndexedDB storage, local disk folder access, KaTeX, Mermaid, and direct Google Gemini BYOK.</li>
    <li><strong>Early-Bird Lifetime ($49 one-time):</strong> Encrypted multi-device cloud sync, revision history, vector PDF and Word (.docx) studio exports, and password-protected shared links.</li>
    <li><strong>Pro Studio ($8/month or $6/month billed annually):</strong> Full cloud sync, revision diffs, and publication export suite.</li>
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
  const paragraphs = article.content
    .split(/\n{2,}/)
    .slice(0, 12)
    .map((block) => `<p>${escapeHtml(block.trim())}</p>`)
    .join('\n    ');

  return `<main>
  <header>${renderNavLinks()}</header>
  <article>
    <h1>${escapeHtml(article.title)}</h1>
    <p>${escapeHtml(article.author.name)} · ${escapeHtml(article.date)} · ${escapeHtml(article.readTime)}</p>
    <p>${escapeHtml(article.excerpt)}</p>
    ${paragraphs}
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
      bodyHtml: `<main><header>${renderNavLinks()}</header><h1>WriterMD Privacy Policy</h1><p>${escapeHtml(ROUTE_META['/privacy'].description)}</p></main>`,
    },
    {
      routePath: '/terms',
      title: ROUTE_META['/terms'].title,
      description: ROUTE_META['/terms'].description,
      bodyHtml: `<main><header>${renderNavLinks()}</header><h1>WriterMD Terms of Service</h1><p>${escapeHtml(ROUTE_META['/terms'].description)}</p></main>`,
    },
  ];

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
      extraHeadHtml: `    <script type="application/ld+json" id="article-structured-data">${safeJsonLd(schema)}</script>`,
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
