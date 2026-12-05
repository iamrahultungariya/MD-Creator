<div align="center">
  <img src="public/logo.png" alt="WriterMD Logo" width="64" height="64" />
  <h1>WriterMD</h1>
  <p>
    <strong>Free, offline-first Markdown editor and writing studio in your browser.</strong>
  </p>
  <p>
    <a href="https://writermd.vercel.app"><strong>Launch WriterMD</strong></a> ·
    <a href="https://writermd.vercel.app/editor">Open Editor</a> ·
    <a href="https://writermd.vercel.app/pricing">Pricing</a> ·
    <a href="https://writermd.vercel.app/blog">Blog</a> ·
    <a href="https://writermd.vercel.app/changelog">Changelog</a>
  </p>
</div>

<p align="center">
  <img src="public/og-image.png" alt="WriterMD Studio Preview" width="840" />
</p>

## Overview

**[WriterMD](https://writermd.vercel.app)** is a local-first Markdown editor built for developers, students, researchers, and technical writers. It boots in the browser with zero sign-up required, persists documents locally in IndexedDB, supports direct local disk folders via the File System Access API (`Ctrl+O`), and exports clean Markdown, HTML, slides, PDF, and Word (`.docx`) files.

---

## Core Features

- **100% Local-First & Offline:** Notes are stored locally in your browser via IndexedDB (Dexie) with sub-10ms autosave, plus direct local folder access (`Ctrl+O`).
- **CodeMirror 6 Editor:** Fast plain-text editing with syntax highlighting, slash commands (`/`), and optional Vim keybindings.
- **Technical Typesetting:** Native **KaTeX** LaTeX math (`$...$` and `$$...$$`) with currency-safe parsing and **Mermaid 11** diagrams (flowcharts, sequence, state, class diagrams).
- **Interactive Tables & Callouts:** WYSIWYG spreadsheet table editor with CSV paste and GitHub-style alert callouts (`[!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!CAUTION]`).
- **Publication Exports:** Export to `.md`, styled `.html`, presentation slides, vector `.pdf`, and Microsoft Word `.docx`.
- **Optional BYOK Gemini Co-Pilot (Mimo):** Connect your own Google AI Studio API key (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash`) for non-destructive AST section diffs with zero platform markup.
- **Optional Cloud Sync:** Sign in to enable multi-device encrypted sync via Supabase while keeping private-marked documents strictly local.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19, TypeScript, Vite 6 |
| **Styling** | Tailwind CSS v4, Geist & Literata Variable Fonts |
| **Editor** | CodeMirror 6, `@replit/codemirror-vim` |
| **Local Storage** | Dexie (IndexedDB), W3C File System Access API |
| **Rendering & Export** | `react-markdown`, KaTeX, Mermaid 11, `jspdf`, `docx` |
| **Optional Sync & AI** | Supabase, Google GenAI SDK (`@google/genai`) |
| **PWA & SEO** | `vite-plugin-pwa`, static route prerendering (`scripts/prerender.ts`) |

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev

# 3. Typecheck, build, and prerender static marketing routes
npm run build

# 4. Run tests
npm test
```

> Copy `.env.example` to `.env` if you want to configure optional Supabase cloud sync locally. The core local-first editor works with zero environment variables.

---

## Project Structure

```text
├── public/               # Static assets, robots.txt, sitemap.xml, llms.txt
├── scripts/
│   └── prerender.ts      # Post-build static HTML prerenderer for SEO routes
├── src/
│   ├── components/       # UI components (home, editor, auth, common, admin)
│   ├── config/           # Feature flags & shared SEO route metadata
│   ├── data/             # Blog articles & changelog data
│   ├── db/               # Dexie IndexedDB schema & seed data
│   ├── features/         # Editor, Mimo AI, PDF/DOCX export modules
│   ├── pages/            # Route views (Home, Editor, Pricing, Blog, Changelog)
│   └── stores/           # Zustand state stores
└── tests/                # Node test runner suites (home, mimo, admin, feedback)
```

---

## License

MIT License — see [Terms](https://writermd.vercel.app/terms) and [Privacy](https://writermd.vercel.app/privacy).
