import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public');
const token = process.env.OBSCURA_TOKEN;
const baseUrl = process.env.WRITERMD_URL || 'https://writermd.vercel.app';

if (!token) {
  throw new Error(
    'Missing OBSCURA_TOKEN environment variable. Set OBSCURA_TOKEN before running capture-mcp.mjs.'
  );
}

const CDP = `wss://api.obscura.sh/cdp?token=${encodeURIComponent(token)}`;
const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

async function measureButton(page, textMatcher) {
  return page.evaluate((needle) => {
    const candidates = Array.from(document.querySelectorAll('button, a'));
    const el = candidates.find((node) =>
      (node.textContent || '').trim().toLowerCase().includes(needle.toLowerCase())
    );
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      label: (el.textContent || '').trim(),
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
    };
  }, textMatcher);
}

async function run() {
  const browser = await puppeteer.connect({ browserWSEndpoint: CDP });

  try {
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: 'light' },
    ]);

    console.log(`Connecting via Obscura CDP and capturing ${baseUrl}/mcp ...`);
    await page.goto(`${baseUrl}/mcp`, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    });
    await new Promise((r) => setTimeout(r, 1200));

    await page.screenshot({ path: path.join(outDir, 'mcp-page.png') });

    const coords = {
      capturedAt: new Date().toISOString(),
      url: `${baseUrl}/mcp`,
      viewport: { width: VIEWPORT.width, height: VIEWPORT.height },
      buttons: {
        toggleMcp:
          (await measureButton(page, 'Turn off MCP')) ??
          (await measureButton(page, 'Enable MCP')),
        trustReads: await measureButton(page, 'Trust reads'),
        copyUrl: await measureButton(page, 'Copy'),
        signIn: await measureButton(page, 'Sign in'),
      },
    };

    fs.writeFileSync(
      path.join(outDir, 'mcp-coords.json'),
      JSON.stringify(coords, null, 2)
    );
    console.log('Saved public/mcp-page.png and public/mcp-coords.json.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
