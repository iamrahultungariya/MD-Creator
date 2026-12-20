export type BlogCategory = 'Engineering' | 'Productivity' | 'Guides' | 'Architecture' | 'Design';

export interface Article {
  id: string;
  user_id?: string | null;
  title: string;
  slug?: string;
  excerpt: string;
  category: BlogCategory;
  readTime: string;
  date: string;
  updatedDate?: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  featured?: boolean;
  content: string;
  isUserCreated?: boolean;
  status: 'pending' | 'published' | 'rejected';
  submittedAt?: string;
  userEmail?: string;
}

export const CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Engineering',
  'Productivity',
  'Guides',
  'Architecture',
  'Design'
];

export const DEFAULT_ARTICLES: Article[] = [
  {
    id: 'art-interactive-commands',
    title: 'Why We Added Interactive Commands to Markdown',
    slug: 'why-we-added-interactive-commands-to-markdown',
    excerpt: 'Plain Markdown is great for prose, but it falls short for sprint tracking, study notes, and project reports. Here is why we built interactive slash commands that stay 100% plain text.',
    category: 'Engineering',
    readTime: '5 min read',
    date: 'Dec 17, 2026',
    featured: true,
    status: 'published',
    author: {
      name: 'Rahul Tungariya',
      role: 'Founder & Lead Architect',
      avatar: '/logo.png',
    },
    content: `# Why We Added Interactive Commands to Markdown

Markdown won because it is simple, portable, and readable even without a special viewer. You can open a \`.md\` file twenty years from now in any text editor and still read every word.

But if you use Markdown every day for engineering reports, sprint journals, or college study notes, you eventually hit a wall. You end up opening a spreadsheet just to total a few numbers, taking screenshots of charts from another tool, or writing awkward HTML just to put two metrics side by side.

We did not want to turn WriterMD into a proprietary block database where your notes are trapped inside JSON. Instead, we asked a simpler question: **what if interactive widgets lived inside standard Markdown fenced blocks?**

## Plain Text First, Interactive When Rendered

Every interactive command in WriterMD—whether you trigger it with \`/chart\`, \`/calculator\`, \`/datatable\`, \`/metric\`, or \`/columns\`—inserts clean, human-readable text into your document.

\`\`\`calculator
title: Sprint Effort Estimate
currency: hrs
inputs:
  tasks: slider(1, 20, 6, 1)
  hours_per_task: 2.5
outputs:
  total_hours: tasks * hours_per_task
\`\`\`

In the editor, it is just a readable block you can version-control in Git or copy into an email. In the preview pane, it becomes a live calculator with interactive sliders. And when you export through **PDF Export Studio**, WriterMD evaluates and renders those blocks as crisp vector graphics instead of raw code.

## Built for Real Repeat Workflows

We focused on commands people actually reach for during real work:

- **\`/datatable\`**: Sortable, searchable tables with automatic \`sum\`, \`avg\`, and \`count\` aggregations for bug trackers and study topics.
- **\`/chart\`**: Line, bar, area, pie, donut, scatter, and radar charts generated directly from simple key-value data.
- **\`/calculator\`**: Live formulas with sliders so you can model costs, timelines, or capacity right inside a spec.
- **\`/columns\`, \`/metric\`, and \`/tabs\`**: Clean report layouts without fighting CSS or HTML tables.

## No Lock-In

If you ever move your files out of WriterMD, nothing breaks. Your headings, lists, math, data, and formulas remain intact as readable text. Interactive commands simply bridge the gap between static notes and a working document.`,
  },
  {
    id: 'art-katex-guide',
    title: 'A Practical Guide to KaTeX Math in Markdown',
    slug: 'katex-math-in-markdown-complete-guide',
    excerpt: 'Write clean inline equations, matrices, and integrals in Markdown using KaTeX—without breaking your notes whenever you type a dollar sign.',
    category: 'Guides',
    readTime: '6 min read',
    date: 'Nov 4, 2026',
    updatedDate: '2026-12-20',
    featured: true,
    status: 'published',
    author: {
      name: 'Rahul Tungariya',
      role: 'Founder & Lead Architect',
      avatar: '/logo.png',
    },
    content: `# A Practical Guide to KaTeX Math in Markdown

If you are writing computer science notes, physics derivations, or ML papers, full LaTeX toolchains can feel heavy when all you want is fast note-taking. **KaTeX** gives you crisp mathematical typesetting right inside Markdown, with near-instant rendering as you type.

## 1. Inline vs. Display Math

WriterMD follows standard LaTeX delimiters:
- **Inline math** uses single dollar signs: \`$E = mc^2$\` renders as $E = mc^2$.
- **Display blocks** use double dollar signs on their own lines:

\`\`\`latex
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$
\`\`\`

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

## 2. Avoiding the Dollar-Sign Trap

One of the most annoying bugs in Markdown math parsers happens when you write about money:
> *"The plan costs $20 for students and $50 for teams."*

A naive parser sees two dollar signs and tries to turn the middle of your sentence into an equation. WriterMD's tokenizer checks for currency patterns so normal prices stay plain text while actual math expressions render cleanly.

## 3. Formulas You Will Use Most

### Fractions and Roots
\`\`\`latex
$$
f(x) = \\frac{a + b}{\\sqrt{c^2 + d^2}}
$$
\`\`\`

$$
f(x) = \\frac{a + b}{\\sqrt{c^2 + d^2}}
$$

### Sums and Limits
\`\`\`latex
$$
\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}, \\quad \\lim_{x \\to 0} \\frac{\\sin(x)}{x} = 1
$$
\`\`\`

$$
\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}, \\quad \\lim_{x \\to 0} \\frac{\\sin(x)}{x} = 1
$$

### Matrices
\`\`\`latex
$$
\\mathbf{A} = \\begin{pmatrix}
a_{11} & a_{12} \\\\
a_{21} & a_{22}
\\end{pmatrix}
$$
\`\`\`

$$
\\mathbf{A} = \\begin{pmatrix}
a_{11} & a_{12} \\\\
a_{21} & a_{22}
\\end{pmatrix}
$$

## 4. Common KaTeX Symbols and Matrix Questions

To write the mathematical equivalence symbol, use \`$a \\equiv b$\` (congruence or equivalence), or \`$a \\Leftrightarrow b$\` (if and only if). Use \`$a = b$\` for ordinary equality. These symbols have different mathematical meanings.

For a matrix with square brackets, use \`bmatrix\`. For parentheses, use \`pmatrix\`. Separate columns with \`&\` and rows with two backslashes. A complete display example is:

\`\`\`latex
$$
\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}
$$
\`\`\`

$$
\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}
$$

[Open the free WriterMD editor](/editor) to preview these examples, or learn how to [add Mermaid diagrams to Markdown](/blog/mermaid-diagrams-markdown-cheatsheet).

## 5. Clean Print & PDF Exports

When you export a note from **PDF Export Studio** (Lifetime access), KaTeX equations are compiled as vector math rather than blurry screenshots, so your equations stay sharp at any zoom level.`,
  },
  {
    id: 'art-local-first',
    title: 'Why WriterMD Stores Your Notes Locally First',
    slug: 'why-local-first-markdown-architecture-wins',
    excerpt: 'How IndexedDB, offline caching, and optional cloud sync keep typing instant and ensure your notes never depend on an internet connection.',
    category: 'Architecture',
    readTime: '7 min read',
    date: 'Nov 8, 2026',
    status: 'published',
    author: {
      name: 'Rahul Tungariya',
      role: 'Founder & Lead Architect',
      avatar: '/logo.png',
    },
    content: `# Why WriterMD Stores Your Notes Locally First

Most web editors treat your browser as a thin terminal: every edit is sent to a remote server, and if your connection drops on a train or in a lecture hall, the editor stalls or loses your work.

WriterMD takes the opposite approach. Your device is the primary home for your notes, and cloud sync is an optional layer on top.

## How Data Flows in WriterMD

\`\`\`mermaid
flowchart TD
    User([Keystroke]) --> CM[CodeMirror 6 Editor]
    CM -->|Instant Local Write| IDB[(Browser IndexedDB)]
    CM -.->|Optional Local Folder| FS[Disk .md Files]
    IDB -.->|Optional Cloud Sync| Cloud[(Supabase PostgreSQL)]
\`\`\`

### 1. Zero Network Wait While Writing
When you type in WriterMD, changes are saved directly to your browser's **IndexedDB** within milliseconds. You never wait for a server response just to save a paragraph, and you can use the entire app offline.

### 2. Work Directly with Local Folders
Using the browser's File System Access API, you can open a local folder from your machine and edit real \`.md\` files on disk—handy when your documentation lives inside a Git repository.

### 3. Keep Sensitive Text Out of AI Prompts
If you use Mimo AI with your own Gemini API key, any section wrapped in \`<privateDetail>\` or \`<private>\` is stripped locally before a request leaves your browser.`,
  },
  {
    id: 'art-mermaid-guide',
    title: 'Writing Mermaid Diagrams Directly in Markdown',
    slug: 'mermaid-diagrams-markdown-cheatsheet',
    excerpt: 'A quick, practical reference for adding flowcharts, sequence diagrams, ER schemas, and state machines to your technical docs.',
    category: 'Engineering',
    readTime: '5 min read',
    date: 'Nov 10, 2026',
    status: 'published',
    author: {
      name: 'Rahul Tungariya',
      role: 'Founder & Lead Architect',
      avatar: '/logo.png',
    },
    content: `# Writing Mermaid Diagrams Directly in Markdown

Drawing architecture diagrams by hand in a design tool is fine once, until the system changes and you have to re-export five PNGs. With **Mermaid.js**, your diagrams live right next to your documentation as plain text.

## 1. Flowcharts

Use \`flowchart LR\` for left-to-right pipelines or \`flowchart TD\` for top-down architecture maps:

\`\`\`mermaid
flowchart LR
    Client[Browser Client] -->|HTTPS| Gateway[API Gateway]
    Gateway --> Auth[Auth Service]
    Gateway --> DB[(PostgreSQL)]
\`\`\`

## 2. Sequence Diagrams

Great for documenting API handshakes, auth flows, and webhook lifecycles:

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User
    participant App
    participant API
    User->>App: Click Export PDF
    App->>API: Compile Document
    API-->>App: Return Vector PDF
\`\`\`

## 3. State Diagrams

Useful for order states, review workflows, and background job lifecycles:

\`\`\`mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> InReview: Submit
    InReview --> Approved: Pass QA
    InReview --> Draft: Request Changes
    Approved --> Published: Deploy
    Published --> [*]
\`\`\`

Because Mermaid renders to SVG, every diagram scales cleanly in dark mode, light mode, and exported PDFs.`,
  },
  {
    id: 'art-benchmark-comparison',
    title: 'Choosing a Markdown Workspace: WriterMD vs. Obsidian vs. Notion',
    slug: 'md-writer-vs-obsidian-vs-notion',
    excerpt: 'An honest comparison of startup speed, offline reliability, math rendering, and pricing across three popular writing tools.',
    category: 'Productivity',
    readTime: '6 min read',
    date: 'Nov 11, 2026',
    status: 'published',
    author: {
      name: 'Rahul Tungariya',
      role: 'Founder & Lead Architect',
      avatar: '/logo.png',
    },
    content: `# Choosing a Markdown Workspace: WriterMD vs. Obsidian vs. Notion

Different writing tools optimize for different jobs. Notion is built around team wikis and databases, Obsidian shines as a desktop PKM vault with community plugins, and WriterMD is built to be a fast, browser-native Markdown workspace with built-in math, diagrams, interactive blocks, and clean PDF exports.

## Side-by-Side Comparison

| Dimension | WriterMD | Obsidian | Notion |
| :--- | :--- | :--- | :--- |
| **Where It Runs** | Browser & PWA (Instant) | Desktop / Mobile App | Cloud Web & Desktop |
| **Default Storage** | Local IndexedDB | Local Markdown Vault | Remote Cloud |
| **Offline Support** | Full (out of the box) | Full | Limited |
| **Math & Diagrams** | Built-in KaTeX & Mermaid | Built-in / Plugins | Built-in Blocks |
| **Interactive Blocks** | Charts, Calculators, Data Tables | Community Plugins | Native Databases |
| **Pricing Model** | Free Local · One-Time Lifetime Pro | Free Local · Monthly Sync | Monthly Subscription |

## Which One Fits You?

- Choose **Notion** if you need a shared company wiki with permissions and team databases.
- Choose **Obsidian** if you want a desktop-first second brain with hundreds of community plugins.
- Choose **WriterMD** if you want to open a browser tab, write immediately with zero setup, use interactive charts/calculators/diagrams, and export polished PDFs without paying a recurring monthly fee.`,
  },
];
