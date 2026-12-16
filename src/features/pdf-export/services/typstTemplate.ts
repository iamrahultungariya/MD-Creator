import type { FontFamily, MarginSize, PageSize, PdfConfigState, PdfPreset } from '../types';
import { escapeTypstString, escapeTypstText } from './markdownToTypst';

const MARGIN_MM: Record<MarginSize, string> = {
  compact: '12mm',
  normal: '16mm',
  wide: '24mm',
};

const PAPER_NAME: Record<PageSize, string> = {
  a4: 'a4',
  letter: 'us-letter',
};

const FONT_STACKS: Record<FontFamily, string> = {
  sans: '("Inter", "Liberation Sans", "Noto Sans Gujarati", "Noto Sans Devanagari", "KaTeX_Main")',
  serif: '("Libertinus Serif", "KaTeX_Main", "Noto Sans Gujarati", "Noto Sans Devanagari", "Liberation Sans")',
  mono: '("JetBrains Mono", "KaTeX_Typewriter", "Noto Sans Gujarati", "Noto Sans Devanagari", "Liberation Sans")',
};

interface PresetLayout {
  bodySize: string;
  leading: string;
  parSpacing: string;
  justify: boolean;
  h1Size: string;
  h2Size: string;
  h3Size: string;
  headingColorMode: 'accent' | 'ink';
  headingNumbering: string;
  h1BottomRule: boolean;
  h1LeftBar: boolean;
  quoteRadius: string;
  ruleThickness: string;
}

const PRESET_LAYOUTS: Record<PdfPreset, PresetLayout> = {
  editorial: {
    bodySize: '10.5pt',
    leading: '0.72em',
    parSpacing: '0.9em',
    justify: false,
    h1Size: '20pt',
    h2Size: '14.5pt',
    h3Size: '12pt',
    headingColorMode: 'ink',
    headingNumbering: 'none',
    h1BottomRule: true,
    h1LeftBar: false,
    quoteRadius: '4pt',
    ruleThickness: '0.5pt',
  },
  technical: {
    bodySize: '9.5pt',
    leading: '0.62em',
    parSpacing: '0.72em',
    justify: false,
    h1Size: '17pt',
    h2Size: '13pt',
    h3Size: '11pt',
    headingColorMode: 'ink',
    headingNumbering: '"1.1"',
    h1BottomRule: true,
    h1LeftBar: false,
    quoteRadius: '0pt',
    ruleThickness: '0.8pt',
  },
  academic: {
    bodySize: '10.5pt',
    leading: '0.82em',
    parSpacing: '0.85em',
    justify: true,
    h1Size: '18.5pt',
    h2Size: '13.5pt',
    h3Size: '11.5pt',
    headingColorMode: 'ink',
    headingNumbering: '"1.1"',
    h1BottomRule: false,
    h1LeftBar: false,
    quoteRadius: '2pt',
    ruleThickness: '0.5pt',
  },
  corporate: {
    bodySize: '10.5pt',
    leading: '0.7em',
    parSpacing: '0.9em',
    justify: false,
    h1Size: '21pt',
    h2Size: '15pt',
    h3Size: '12pt',
    headingColorMode: 'accent',
    headingNumbering: 'none',
    h1BottomRule: false,
    h1LeftBar: true,
    quoteRadius: '4pt',
    ruleThickness: '0.75pt',
  },
  minimalist: {
    bodySize: '10pt',
    leading: '0.8em',
    parSpacing: '1.05em',
    justify: false,
    h1Size: '18pt',
    h2Size: '13pt',
    h3Size: '11pt',
    headingColorMode: 'ink',
    headingNumbering: 'none',
    h1BottomRule: false,
    h1LeftBar: false,
    quoteRadius: '0pt',
    ruleThickness: '0.35pt',
  },
};

function sanitizeHexColor(hex: string): string {
  const cleaned = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned) || /^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned;
  }
  return '#8257F5';
}

function buildCoverPage(documentTitle: string, config: PdfConfigState, accentHex: string, inkHex: string, mutedHex: string): string {
  const title = escapeTypstText(documentTitle.trim() || 'Untitled Document');
  const subtitle = escapeTypstText(config.coverSubtitle.trim());
  const author = escapeTypstText(config.coverAuthor.trim());
  const org = escapeTypstText(config.coverOrg.trim());

  const lines: string[] = [
    '#page(header: none, footer: none, margin: (x: 24mm, y: 26mm))[',
    '  #v(1fr)',
  ];

  if (org) {
    lines.push(
      `  #text(size: 10pt, weight: "bold", tracking: 1.4pt, fill: rgb("${accentHex}"))[${org}]`,
      '  #v(10pt)',
    );
  }

  lines.push(
    `  #block(stroke: (left: 3.5pt + rgb("${accentHex}")), inset: (left: 14pt, y: 4pt))[`,
    `    #text(size: 28pt, weight: "bold", fill: rgb("${inkHex}"))[${title}]`,
  );

  if (subtitle) {
    lines.push(
      '    #v(8pt)',
      `    #text(size: 13pt, fill: rgb("${mutedHex}"))[${subtitle}]`,
    );
  }

  lines.push('  ]');
  lines.push('  #v(2fr)');

  if (author) {
    lines.push(
      `  #line(length: 100%, stroke: 0.6pt + rgb("${mutedHex}").transparentize(65%))`,
      '  #v(8pt)',
      `  #text(size: 10pt, weight: "semibold", fill: rgb("${inkHex}"))[${author}]`,
    );
  }

  lines.push(']', '#pagebreak()');
  return lines.join('\n');
}

/**
 * Wraps converted Typst body content with full page geometry, theme colors,
 * typography preset, cover page, real-page-number TOC, running headers/footers,
 * and optional watermark.
 */
export function buildTypstDocument(
  documentTitle: string,
  typstBody: string,
  config: PdfConfigState,
): string {
  const isDark = config.pdfTheme === 'dark';
  const paper = PAPER_NAME[config.pageSize];
  const margin = MARGIN_MM[config.margins];
  const fontStack = FONT_STACKS[config.fontFamily];
  const layout = PRESET_LAYOUTS[config.preset];
  const accentHex = sanitizeHexColor(config.accentColor);

  const bgHex = isDark ? '#0f172a' : '#ffffff';
  const inkHex = isDark ? '#f1f5f9' : '#111827';
  const mutedHex = isDark ? '#94a3b8' : '#6b7280';
  const codeBgHex = isDark ? '#1e293b' : '#f8fafc';
  const codeBorderHex = isDark ? '#334155' : '#e2e8f0';
  const tableHeaderBgHex = isDark ? '#1e293b' : '#f9fafb';
  const ruleHex = isDark ? '#334155' : '#e5e7eb';
  const headingColorHex = layout.headingColorMode === 'accent' ? accentHex : inkHex;

  const safeTitle = escapeTypstText(documentTitle.trim() || 'Document');
  const safeWatermark = config.watermarkText.trim();

  const headerExpr = config.includePageNumbers
    ? `context { if counter(page).get().first() > 1 or ${config.includeCoverPage ? 'false' : 'true'} [ #set text(size: 8.5pt, fill: rgb("${mutedHex}")); #grid(columns: (1fr, auto), align: (left, right), [${safeTitle}], []); #v(-4pt); #line(length: 100%, stroke: 0.5pt + rgb("${ruleHex}")) ] }`
    : 'none';

  const footerExpr = config.includePageNumbers
    ? `context [ #set text(size: 8.5pt, fill: rgb("${mutedHex}")); #line(length: 100%, stroke: 0.5pt + rgb("${ruleHex}")); #v(-4pt); #grid(columns: (1fr, auto), align: (left, right), [${safeTitle}], [Page #counter(page).display("1 / 1", both: true)]) ]`
    : 'none';

  const watermarkExpr = safeWatermark
    ? `rotate(-35deg, text(size: 46pt, weight: "bold", fill: rgb("${mutedHex}").transparentize(82%), [${escapeTypstText(safeWatermark)}]))`
    : 'none';

  const safeAuthor = config.coverAuthor.trim();
  const documentAuthorArg = safeAuthor ? `, author: ("${escapeTypstString(safeAuthor)}",)` : '';

  const h1ShowRule = layout.h1BottomRule
    ? `#show heading.where(level: 1): it => { block(width: 100%, below: 0.7em, inset: (bottom: 4pt), stroke: (bottom: ${layout.ruleThickness} + rgb("${ruleHex}")))[#text(size: ${layout.h1Size}, weight: "bold", fill: rgb("${headingColorHex}"))[#it]] }`
    : layout.h1LeftBar
    ? `#show heading.where(level: 1): it => { block(width: 100%, below: 0.7em, inset: (left: 10pt, y: 2pt), stroke: (left: 3.5pt + rgb("${accentHex}")))[#text(size: ${layout.h1Size}, weight: "bold", fill: rgb("${headingColorHex}"))[#it]] }`
    : `#show heading.where(level: 1): set text(size: ${layout.h1Size}, weight: "${config.preset === 'minimalist' ? 'semibold' : 'bold'}", fill: rgb("${headingColorHex}"))`;

  const preamble = [
    `// WriterMD PDF Engine V2 — Preset: ${escapeTypstString(config.preset)} (${config.pdfTheme})`,
    `#set document(title: "${escapeTypstString(documentTitle.trim() || 'Document')}"${documentAuthorArg})`,
    `#set page(`,
    `  paper: "${paper}",`,
    `  margin: (x: ${margin}, y: ${margin}),`,
    `  fill: rgb("${bgHex}"),`,
    `  header: ${headerExpr},`,
    `  footer: ${footerExpr},`,
    `  background: ${watermarkExpr},`,
    `)`,
    `#set text(font: ${fontStack}, size: ${layout.bodySize}, fill: rgb("${inkHex}"))`,
    `#set par(leading: ${layout.leading}, spacing: ${layout.parSpacing}, justify: ${layout.justify})`,
    `#set heading(numbering: ${layout.headingNumbering}, outlined: true)`,
    `#show heading: set block(sticky: true, above: 1.25em, below: 0.55em)`,
    h1ShowRule,
    `#show heading.where(level: 2): set text(size: ${layout.h2Size}, weight: "${config.preset === 'minimalist' ? 'semibold' : 'bold'}", fill: rgb("${headingColorHex}"))`,
    `#show heading.where(level: 3): set text(size: ${layout.h3Size}, weight: "semibold", fill: rgb("${headingColorHex}"))`,
    `#show outline.entry.where(level: 1): it => { v(6pt, weak: true); strong(it) }`,
    `#show figure: set block(breakable: false)`,
    `#show link: set text(fill: rgb("${accentHex}"))`,
    `#show raw.where(block: true): it => block(`,
    `  width: 100%,`,
    `  fill: rgb("${codeBgHex}"),`,
    `  stroke: 0.6pt + rgb("${codeBorderHex}"),`,
    `  radius: 4pt,`,
    `  inset: 9pt,`,
    `  breakable: true,`,
    `  text(font: ("JetBrains Mono", "KaTeX_Typewriter", "Liberation Sans"), size: 8.5pt, it),`,
    `)`,
    `#show raw.where(block: false): box.with(`,
    `  fill: rgb("${codeBgHex}"),`,
    `  inset: (x: 3pt, y: 0pt),`,
    `  outset: (y: 2pt),`,
    `  radius: 2pt,`,
    `)`,
    `#show quote.where(block: true): it => block(`,
    `  width: 100%,`,
    `  fill: rgb("${codeBgHex}"),`,
    `  stroke: (left: 3pt + rgb("${accentHex}")),`,
    `  radius: (right: ${layout.quoteRadius}),`,
    `  inset: (left: 10pt, right: 8pt, y: 7pt),`,
    `  it.body,`,
    `)`,
    `#set table(`,
    `  stroke: ${layout.ruleThickness} + rgb("${ruleHex}"),`,
    `  inset: 6pt,`,
    `  fill: (_, y) => if y == 0 { rgb("${tableHeaderBgHex}") } else { none },`,
    `)`,
    `#show table.cell.where(y: 0): set text(weight: "bold")`,
  ].join('\n');

  const sections: string[] = [preamble];

  if (config.includeCoverPage) {
    sections.push(buildCoverPage(documentTitle, config, accentHex, inkHex, mutedHex));
  }

  if (config.includeToc) {
    sections.push(
      '#outline(title: [Table of Contents], indent: auto, depth: 3)',
      '#pagebreak()',
    );
  }

  sections.push(typstBody.trim() || '// Empty document');

  return sections.join('\n\n') + '\n';
}
