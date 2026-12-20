export const FEATURE_PAGES = [
  {
    slug: 'markdown-viewer', title: 'Free Online Markdown Viewer & MD File Reader | WriterMD',
    headline: 'Open and preview Markdown files online', description: 'Use WriterMD as a free Markdown viewer and MD file reader. Open .md, .markdown or .txt files locally and read formatted notes, diagrams, equations and tables in your browser.',
    sections: [
      { heading: 'How do I open an MD file?', body: 'Go to Documents, choose Import, select an .md, .markdown or .txt file and use simple text import. Open the resulting local note to see Markdown rendered in the editor preview. No account is required for local reading.' },
      { heading: 'Switch to Reader Mode or live preview', body: 'The editor starts in split mode with the source and rendered Markdown side by side. Use the view selector to choose Reader Mode for a dedicated reading view. Tables, task lists, code, LaTeX math and Mermaid diagrams are supported.' },
      { heading: 'Keep control of your Markdown file', body: 'Simple local import stores the note in your browser. Choose optional cloud or AI features only when needed. Export the source as Markdown or HTML; PDF and DOCX require Lifetime access.' },
    ], example: '# Meeting notes\n\n- [x] Read the specification\n- [ ] Review the draft\n\n| Task | Status |\n| --- | --- |\n| Draft | Ready |',
    guide: '/features/offline-markdown-editor', guideLabel: 'Learn about private, offline Markdown editing',
  },
  {
    slug: 'markdown-math', title: 'Online Markdown Math Editor with LaTeX | WriterMD',
    headline: 'Write LaTeX equations in Markdown', description: 'Preview fractions, integrals, matrices and mathematical symbols while writing Markdown in your browser.',
    sections: [
      { heading: 'Write math as plain text', body: 'Use $...$ for inline formulas such as $E=mc^2$. Put larger equations between $$ delimiters on separate lines. WriterMD renders math with KaTeX in the preview.' },
      { heading: 'Build technical notes', body: 'Combine equations with headings, code, tables and Mermaid diagrams. Keep derivations in local Markdown files and export your source for reuse.' },
      { heading: 'Finish and share', body: 'Local math editing is free. PDF Export Studio and Word export require Lifetime access; review your exported formulas before distributing the file.' },
    ], example: '$E = mc^2$', guide: '/blog/katex-math-in-markdown-complete-guide', guideLabel: 'See matrix, integral and symbol examples',
  },
  {
    slug: 'live-blocks', title: 'Interactive Markdown Charts & Calculators | WriterMD',
    headline: 'Create interactive Markdown documents', description: 'Add charts, calculators, sortable tables and structured layouts directly to plain-text Markdown using WriterMD Live Blocks.',
    sections: [
      { heading: 'Insert a Live Block', body: 'Open a document and use /chart, /calculator, /datatable or /columns in the slash command menu. Edit the generated fenced block directly; the preview updates from its data.' },
      { heading: 'Calculate inside a document', body: 'Use an input slider and a formula to estimate a sprint, study schedule or expense. The source remains readable Markdown and does not depend on a separate spreadsheet.' },
      { heading: 'Keep the source portable', body: 'Free local editor supports Live Blocks. The underlying text stays in your .md file. Other Markdown readers may show these WriterMD-specific blocks as code. Lifetime PDF Studio can render supported blocks for sharing.' },
    ], example: '```calculator\ntitle: Sprint Effort Estimate\ninputs:\n  tasks: slider(1, 20, 6, 1)\n  hours_per_task: 2.5\noutputs:\n  total_hours: tasks * hours_per_task\n```', guide: '/blog/why-we-added-interactive-commands-to-markdown', guideLabel: 'Read the interactive Markdown guide',
  },
  {
    slug: 'offline-markdown-editor', title: 'Free Offline Markdown Editor | WriterMD',
    headline: 'Write Markdown offline and keep your files local', description: 'Use local-first Markdown editing in your browser, with offline access after setup, direct file access on supported browsers and optional cloud sync.',
    sections: [
      { heading: 'Start without an account', body: 'Open WriterMD while connected to load the application. Local notes save to browser IndexedDB as you write; after the app has cached successfully, continue without an internet connection.' },
      { heading: 'Work with your files', body: 'Import an existing Markdown file or open a local folder on a browser that supports the File System Access API. Export a Markdown copy or full backup for portability.' },
      { heading: 'Understand offline limits', body: 'Browser storage quotas and site-data clearing affect browser-stored documents. Keep backups of important work. Cloud sync, web publishing and connected AI requests need internet access and their applicable account or license.' },
    ], example: '# Project notes\n- [ ] Draft the report\n- [ ] Export a backup', guide: '/blog/why-local-first-markdown-architecture-wins', guideLabel: 'Learn how local-first storage works',
  },
  {
    slug: 'markdown-to-pdf', title: 'Markdown to PDF Export Studio | WriterMD',
    headline: 'Turn Markdown documents into PDF', description: 'Preview and export Markdown reports with configurable page sizes, themes, margins, tables, formulas and supported interactive content using PDF Studio.',
    sections: [
      { heading: 'Prepare a Markdown document', body: 'Open a local file or create a new note. Structure it with headings, lists, tables and supported math or diagrams. Check the live preview before exporting.' },
      { heading: 'Set up your PDF', body: 'Open PDF Export Studio and choose the layout, page size, margins and visual preset. Add a cover page, contents, page numbering or watermark where useful.' },
      { heading: 'Export and inspect', body: 'Review pagination, diagrams and formulas in the exported document. PDF Studio is part of WriterMD Lifetime access; free local editing and Markdown export remain available.' },
    ], example: '# Project report\n\n## Summary\n\n| Metric | Value |\n| --- | --- |\n| Tasks | 12 |', guide: '/pricing', guideLabel: 'See PDF Studio access and pricing',
  },
  {
    slug: 'markdown-to-word', title: 'Markdown to Word DOCX Export | WriterMD',
    headline: 'Export Markdown to Microsoft Word', description: 'Draft in Markdown, then export an editable Microsoft Word .docx file with WriterMD Lifetime access.',
    sections: [
      { heading: 'Write and review', body: 'Organize your note using Markdown headings, lists, tables and code blocks. Preview the document in WriterMD and correct its structure before exporting.' },
      { heading: 'Export an editable Word file', body: 'Select the Microsoft Word (.docx) export from the editor. Lifetime access is required. The generated file is downloaded through your browser and can be opened in Word.' },
      { heading: 'Preserve your source', body: 'Keep the original Markdown file alongside the Word copy. Complex formulas, diagrams and lists can require review in Word; check the export and correct formatting before submission.' },
    ], example: '# Research notes\n\n## Findings\n\n1. First observation\n2. Second observation', guide: '/pricing', guideLabel: 'See Word export access and pricing',
  },
] as const;
