import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'https://writermd.vercel.app';

const SAMPLE_MD = `# Architecture Notes

A local-first workspace designed for **clarity**, speed, and focus.

## Core Principles

- **Zero lag** — 60fps locked editing and live preview
- **Private by default** — documents stay in your browser
- **Clean export** — PDF, DOCX, HTML, and Markdown

\`\`\`ts
export const config = {
  storage: 'local-indexeddb',
  telemetry: false,
  fpsTarget: 60,
};
\`\`\`

> Write without friction. Keep full ownership of your work.
`;

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: 1920,
      height: 1080,
      deviceScaleFactor: 2, // 3840x2160 4K crispness
    });

    // Force light color scheme
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: 'light' },
    ]);

    // 1. Home Page
    console.log('Capturing Home...');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(outDir, 'screen-home.png') });

    // 2. Editor Page (Initial / Clean)
    console.log('Capturing Editor...');
    await page.goto(`${BASE_URL}/editor`, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    });
    await new Promise((r) => setTimeout(r, 1500));
    await page.screenshot({ path: path.join(outDir, 'screen-editor.png') });

    // 3. Editor with Rich Content (if CodeMirror is present, type/replace sample)
    console.log('Capturing Editor Active State...');
    const cmContent = await page.$('.cm-content');
    if (cmContent) {
      await cmContent.click();
      await page.keyboard.down('Control');
      await page.keyboard.press('KeyA');
      await page.keyboard.up('Control');
      await page.keyboard.press('Backspace');
      await page.evaluate((text) => {
        const el = document.querySelector('.cm-content');
        if (el) {
          el.focus();
          document.execCommand('insertText', false, text);
        }
      }, SAMPLE_MD);
      await new Promise((r) => setTimeout(r, 1200));
    }
    await page.screenshot({ path: path.join(outDir, 'screen-editor-active.png') });

    // 4. Command Palette (Ctrl+K)
    console.log('Capturing Command Palette...');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyK');
    await page.keyboard.up('Control');
    await new Promise((r) => setTimeout(r, 800));
    await page.screenshot({ path: path.join(outDir, 'screen-command.png') });

    // 5. Documents Page
    console.log('Capturing Documents...');
    await page.goto(`${BASE_URL}/documents`, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(outDir, 'screen-documents.png') });

    console.log('Done! 4K screenshots saved to launch-video/public/');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
