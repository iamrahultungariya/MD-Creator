import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import type {
  Blockquote,
  Code,
  Delete,
  Emphasis,
  Heading,
  Html,
  Image,
  InlineCode,
  Link,
  List,
  ListItem,
  Paragraph,
  Root,
  RootContent,
  Strong,
  Table,
  TableCell,
  Text,
} from 'mdast';
import { normalizeDirectiveNesting } from '../../live-blocks/layouts/remarkLiveLayouts';
import { parseCalculatorBlock } from '../../live-blocks/calculator/calculatorParser';
import { evaluateFormulaSet } from '../../live-blocks/calculator/mathEvaluator';
import { parseDataTableBlock, extractNumericValue } from '../../live-blocks/tables/tableDataParser';
import type { PdfTheme } from '../types';

export interface ConversionWarning {
  type: 'unsupported-html' | 'unsupported-node' | 'diagram-placeholder' | 'remote-image';
  message: string;
  line?: number;
}

export type MarkdownToTypstWarning = ConversionWarning;

export interface DiagramBlockRef {
  id: string;
  kind: 'mermaid' | 'echarts' | 'chart';
  source: string;
  line?: number;
}

export interface ImageAssetRef {
  id: string;
  url: string;
  alt: string;
}

export interface MarkdownToTypstOptions {
  /** Convert `---` thematic breaks into weak page breaks instead of horizontal rules. */
  hrAsPageBreak?: boolean;
  /** Keep small code blocks (<= this many lines) together on one page (default: 25). */
  smallCodeBlockMaxLines?: number;
  /** Target PDF theme for theme-aware callouts, tables, and live cards (default: 'light'). */
  pdfTheme?: PdfTheme;
  /** Document accent hex color (default: '#8257F5'). */
  accentColor?: string;
}

export interface MarkdownToTypstResult {
  typstBody: string;
  warnings: ConversionWarning[];
  diagrams: DiagramBlockRef[];
  images: ImageAssetRef[];
  stats: {
    headings: number;
    tables: number;
    codeBlocks: number;
    mathBlocks: number;
  };
}

interface MathNode {
  type: 'math' | 'inlineMath';
  value: string;
  position?: { start?: { line?: number } };
}

interface DirectiveNode {
  type: 'containerDirective' | 'leafDirective' | 'textDirective';
  name: string;
  attributes?: Record<string, string | null | undefined>;
  children?: RootContent[];
  position?: { start?: { line?: number } };
}

interface ThemePalette {
  isDark: boolean;
  accentHex: string;
  inkHex: string;
  mutedHex: string;
  surfaceBgHex: string;
  cardBgHex: string;
  headerBgHex: string;
  zebraBgHex: string;
  borderHex: string;
  highlightFillExpr: string;
}

interface ConverterContext {
  options: Required<MarkdownToTypstOptions>;
  theme: ThemePalette;
  warnings: ConversionWarning[];
  diagrams: DiagramBlockRef[];
  images: ImageAssetRef[];
  stats: MarkdownToTypstResult['stats'];
}

interface CalloutStyle {
  label: string;
  accentHex: string;
  lightFillHex: string;
  darkFillHex: string;
  lightBadgeBgHex: string;
  darkBadgeBgHex: string;
  lightTitleHex: string;
  darkTitleHex: string;
}

const CALLOUT_STYLES: Record<string, CalloutStyle> = {
  NOTE: {
    label: 'NOTE',
    accentHex: '#8257F5',
    lightFillHex: '#F6F3FF',
    darkFillHex: '#1D1530',
    lightBadgeBgHex: '#ECE6FF',
    darkBadgeBgHex: '#2F1A63',
    lightTitleHex: '#5A2FBF',
    darkTitleHex: '#C4B5FD',
  },
  TIP: {
    label: 'TIP',
    accentHex: '#059669',
    lightFillHex: '#ECFDF5',
    darkFillHex: '#0D261F',
    lightBadgeBgHex: '#D1FAE5',
    darkBadgeBgHex: '#064E3B',
    lightTitleHex: '#047857',
    darkTitleHex: '#6EE7B7',
  },
  WARNING: {
    label: 'WARNING',
    accentHex: '#D97706',
    lightFillHex: '#FFFBEB',
    darkFillHex: '#291D0B',
    lightBadgeBgHex: '#FEF3C7',
    darkBadgeBgHex: '#78350F',
    lightTitleHex: '#B45309',
    darkTitleHex: '#FCD34D',
  },
  IMPORTANT: {
    label: 'IMPORTANT',
    accentHex: '#7C3AED',
    lightFillHex: '#F5F3FF',
    darkFillHex: '#201436',
    lightBadgeBgHex: '#EDE9FE',
    darkBadgeBgHex: '#4C1D95',
    lightTitleHex: '#6D28D9',
    darkTitleHex: '#DDD6FE',
  },
  CAUTION: {
    label: 'CAUTION',
    accentHex: '#E11D48',
    lightFillHex: '#FFF1F2',
    darkFillHex: '#2D1119',
    lightBadgeBgHex: '#FFE4E6',
    darkBadgeBgHex: '#881337',
    lightTitleHex: '#BE123C',
    darkTitleHex: '#FDA4AF',
  },
};

const SHORTCODE_EMOJI_MAP: Record<string, string> = {
  rocket: '🚀',
  fire: '🔥',
  sparkles: '✨',
  heart: '❤️',
  star: '⭐',
  check: '✅',
  zap: '⚡',
  bulb: '💡',
  memo: '📝',
  book: '📖',
  tada: '🎉',
  party: '🎉',
  warning: '⚠️',
  info: 'ℹ️',
  pin: '📌',
  link: '🔗',
  laptop: '💻',
  calendar: '📅',
};

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkDirective);

function buildThemePalette(pdfTheme: PdfTheme, accentColor: string): ThemePalette {
  const isDark = pdfTheme === 'dark';
  const cleanAccent = /^#[0-9a-fA-F]{3,6}$/.test(accentColor.trim())
    ? accentColor.trim()
    : '#8257F5';
  return {
    isDark,
    accentHex: cleanAccent,
    inkHex: isDark ? '#f1f5f9' : '#111827',
    mutedHex: isDark ? '#94a3b8' : '#64748b',
    surfaceBgHex: isDark ? '#1e293b' : '#f8fafc',
    cardBgHex: isDark ? '#162032' : '#ffffff',
    headerBgHex: isDark ? '#1e293b' : '#f3f4f6',
    zebraBgHex: isDark ? '#141e30' : '#f9fafb',
    borderHex: isDark ? '#334155' : '#e2e8f0',
    highlightFillExpr: isDark ? 'rgb("#854d0e").transparentize(25%)' : 'rgb("#fef08a")',
  };
}

/**
 * Escapes Typst markup-significant characters in plain text nodes.
 */
export function escapeTypstText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/([#$*_[\]<>@`~])/g, '\\$1');
}

/**
 * Escapes a string for use inside a Typst double-quoted string literal `"..."`.
 */
export function escapeTypstString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Converts common LaTeX math expressions into Typst math syntax.
 */
export function latexMathToTypst(latex: string): string {
  let out = latex.trim();

  for (let i = 0; i < 4; i++) {
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, 'frac($1, $2)');
  }

  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
  }

  out = out.replace(/\\(?:text|mathrm|textbf)\{([^{}]+)\}/g, '"$1"');

  const symbolMap: Array<[RegExp, string]> = [
    [/\\times\b/g, 'times'],
    [/\\cdot\b/g, 'dot'],
    [/\\div\b/g, 'div'],
    [/\\pm\b/g, 'plus.minus'],
    [/\\leq\b/g, '<='],
    [/\\geq\b/g, '>='],
    [/\\neq\b/g, '!='],
    [/\\approx\b/g, 'approx'],
    [/\\infty\b/g, 'infinity'],
    [/\\sum\b/g, 'sum'],
    [/\\prod\b/g, 'product'],
    [/\\int\b/g, 'integral'],
    [/\\rightarrow\b|\\to\b/g, 'arrow.r'],
    [/\\leftarrow\b/g, 'arrow.l'],
    [/\\Rightarrow\b/g, 'arrow.r.double'],
    [/\\alpha\b/g, 'alpha'],
    [/\\beta\b/g, 'beta'],
    [/\\gamma\b/g, 'gamma'],
    [/\\delta\b/g, 'delta'],
    [/\\theta\b/g, 'theta'],
    [/\\lambda\b/g, 'lambda'],
    [/\\mu\b/g, 'mu'],
    [/\\pi\b/g, 'pi'],
    [/\\sigma\b/g, 'sigma'],
    [/\\omega\b/g, 'omega'],
    [/\\Delta\b/g, 'Delta'],
    [/\\Sigma\b/g, 'Sigma'],
    [/\\Omega\b/g, 'Omega'],
    [/\\left\(/g, '('],
    [/\\right\)/g, ')'],
    [/\\left\[/g, '['],
    [/\\right\]/g, ']'],
  ];

  for (const [pattern, replacement] of symbolMap) {
    out = out.replace(pattern, replacement);
  }

  out = out.replace(/\^\{([^{}]+)\}/g, '^($1)');
  out = out.replace(/_\{([^{}]+)\}/g, '_($1)');

  return out;
}

function stripFrontmatter(markdown: string): string {
  const match = markdown.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
  return match ? markdown.slice(match[0].length) : markdown;
}

/**
 * Normalizes ChatGPT-style \( ... \) / \[ ... \] math delimiters, ==highlights==,
 * emoji shortcodes, and single-line/smart-quoted ::: directives outside code fences.
 */
function preprocessMarkdownForTypst(markdown: string): string {
  const protectedCode: string[] = [];
  let text = markdown.replace(/\r\n/g, '\n').replace(/(```[\s\S]*?```|`[^`\n]+`)/g, (m) => {
    const token = `%%TY_CODE_${protectedCode.length}%%`;
    protectedCode.push(m);
    return token;
  });

  // Normalize LaTeX \(...\) and \[...\]
  text = text.replace(/(?:\\\\\[|\\\[)([\s\S]*?)(?:\\\\\]|\\\])/g, (_, math: string) => {
    return `\n$$\n${math.trim()}\n$$\n`;
  });
  text = text.replace(/(?:\\\\\([ \t]*|\\\([ \t]*)([^\n]+?)(?:[ \t]*\\\\\)|[ \t]*\\\))/g, (_, math: string) => {
    return `$${math.trim()}$`;
  });

  // Normalize ==highlight== to <mark>...</mark>
  text = text.replace(/(?<!=)==(?!=)([^=\r\n]+?)(?<!=)==(?!=)/g, '<mark>$1</mark>');

  // Expand known :shortcode: tokens to Unicode emoji so Twemoji/font pipeline renders them
  text = text.replace(/:([a-z0-9_+-]+):/gi, (full, code: string) => {
    const emoji = SHORTCODE_EMOJI_MAP[code.toLowerCase()];
    return emoji ?? full;
  });

  // Normalize curly quotes inside directive {...} attributes and split inline directive markers
  text = text.replace(/(::::?[a-zA-Z][\w-]*)\{([^}]*)\}/g, (_, head: string, attrs: string) => {
    const cleanAttrs = attrs.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    return `${head}{${cleanAttrs}}`;
  });

  // Split multiple directives written on one line onto separate lines so remark-directive parses them
  text = text
    .replace(/([^\n])\s+(::::?[a-zA-Z][\w-]*(?:\{[^}]*\})?)/g, '$1\n$2')
    .replace(/(::::?[a-zA-Z][\w-]*(?:\{[^}]*\})?)[ \t]+([^\n])/g, '$1\n$2')
    .replace(/([^\n])[ \t]+(::::?)(?=\s|$)/g, '$1\n$2')
    .replace(/^[ \t]*(::::?)[ \t]+([^\n])/gm, '$1\n$2');

  text = normalizeDirectiveNesting(text);

  return text.replace(/%%TY_CODE_(\d+)%%/g, (_, idx: string) => protectedCode[Number(idx)] ?? '');
}

function isSafeLinkUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('#')) return true;
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:')
  );
}

function extractPlainText(node: RootContent | TableCell): string {
  if ('value' in node && typeof node.value === 'string') {
    return node.value;
  }
  if ('children' in node && Array.isArray(node.children)) {
    return (node.children as RootContent[]).map(extractPlainText).join('');
  }
  return '';
}

function renderInlineNodes(nodes: RootContent[], ctx: ConverterContext): string {
  const parts: string[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === 'html') {
      const tag = (node as Html).value.trim();

      if (/^<br\s*\/?>$/i.test(tag)) {
        parts.push(' \\\n');
        continue;
      }

      const inlineTagMatch = /^<(kbd|mark|sub|sup)\b[^>]*>$/i.exec(tag);
      if (inlineTagMatch) {
        const tagName = inlineTagMatch[1].toLowerCase();
        const closePattern = new RegExp(`^<\\/${tagName}>$`, 'i');
        let closeIdx = -1;
        for (let j = i + 1; j < nodes.length; j++) {
          if (nodes[j].type === 'html' && closePattern.test((nodes[j] as Html).value.trim())) {
            closeIdx = j;
            break;
          }
        }
        if (closeIdx !== -1) {
          const inner = renderInlineNodes(nodes.slice(i + 1, closeIdx), ctx);
          i = closeIdx;
          if (tagName === 'kbd') {
            parts.push(
              `#box(fill: rgb("${ctx.theme.headerBgHex}"), stroke: 0.5pt + rgb("${ctx.theme.borderHex}"), radius: 3pt, inset: (x: 4pt, y: 1pt), outset: (y: 1.5pt))[#text(font: ("JetBrains Mono", "KaTeX_Typewriter", "Liberation Sans"), size: 8.5pt, weight: "semibold")[${inner}]]`,
            );
          } else if (tagName === 'mark') {
            parts.push(`#highlight(fill: ${ctx.theme.highlightFillExpr}, extent: 1.5pt)[${inner}]`);
          } else if (tagName === 'sub') {
            parts.push(`#sub[${inner}]`);
          } else if (tagName === 'sup') {
            parts.push(`#super[${inner}]`);
          }
          continue;
        }
      }
    }

    parts.push(renderNode(node, ctx));
  }

  return parts.join('');
}

function renderInlineCode(node: InlineCode): string {
  const val = node.value;
  const matches = val.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(maxRun + 1);
  const pad = val.startsWith('`') || val.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${val}${pad}${fence}`;
}

function formatCalcOutputValue(
  val: number,
  format: 'currency' | 'percent' | 'number',
  currency: string,
  locale: string,
): string {
  const safeVal = Number.isFinite(val) ? val : 0;
  let formatted = '';
  try {
    formatted = safeVal.toLocaleString(locale || 'en-IN', { maximumFractionDigits: 2 });
  } catch {
    formatted = safeVal.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (format === 'percent') return `${formatted}%`;
  if (format === 'number' || !currency) return formatted;
  return `${currency}${formatted}`;
}

function renderCalculatorBlockToTypst(source: string, ctx: ConverterContext): string | null {
  const parsed = parseCalculatorBlock(source);
  if (!parsed.ok) return null;

  const { spec } = parsed;
  const defaults: Record<string, number> = {};
  for (const field of spec.inputs) {
    defaults[field.key] = field.defaultValue;
  }

  let computed: Record<string, number> = {};
  try {
    computed = evaluateFormulaSet(spec.outputs, defaults);
  } catch {
    return null;
  }

  const title = escapeTypstText(spec.title || 'Interactive Calculator');
  const subtitle = spec.subtitle
    ? `\n  #text(size: 8.5pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(spec.subtitle)}]`
    : '';

  const inputRows = spec.inputs
    .map((f) => {
      const valText =
        f.kind === 'toggle'
          ? f.defaultValue ? 'On' : 'Off'
          : f.kind === 'percent'
          ? `${f.defaultValue}%`
          : f.kind === 'select'
          ? f.options.find((o) => o.value === f.defaultValue)?.label ?? String(f.defaultValue)
          : `${f.defaultValue.toLocaleString(spec.locale || 'en-IN')}${f.kind === 'slider' ? ` (${f.min}–${f.max})` : ''}`;
      return `    [${escapeTypstText(f.label)}], [#align(right, text(weight: "semibold")[${escapeTypstText(valText)}])],`;
    })
    .join('\n');

  const outputCards = spec.outputs
    .map((out) => {
      const formatted = formatCalcOutputValue(
        computed[out.key] ?? 0,
        out.format,
        spec.currency,
        spec.locale,
      );
      const isHighlight = Boolean(out.highlight);
      const fillExpr = isHighlight
        ? `rgb("${ctx.theme.accentHex}").transparentize(${ctx.theme.isDark ? '78%' : '90%'})`
        : `rgb("${ctx.theme.surfaceBgHex}")`;
      const strokeExpr = isHighlight
        ? `0.8pt + rgb("${ctx.theme.accentHex}")`
        : `0.6pt + rgb("${ctx.theme.borderHex}")`;
      return [
        `    block(breakable: false, width: 100%, inset: 8pt, radius: 4pt, fill: ${fillExpr}, stroke: ${strokeExpr})[`,
        `      #text(size: 8pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(out.label)}] \\ `,
        `      #text(size: 13pt, weight: "bold", fill: rgb("${isHighlight ? ctx.theme.accentHex : ctx.theme.inkHex}"))[${escapeTypstText(formatted)}] \\ `,
        `      #text(size: 7.5pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(out.expression)}]`,
        '    ]',
      ].join('\n');
    })
    .join(',\n');

  const outCols = spec.outputs.length >= 2 ? '(1fr, 1fr)' : '(1fr,)';

  return [
    `#block(breakable: false, width: 100%, radius: 6pt, stroke: 0.75pt + rgb("${ctx.theme.borderHex}"), fill: rgb("${ctx.theme.cardBgHex}"), inset: 11pt)[`,
    `  #block(width: 100%, inset: (bottom: 6pt), stroke: (bottom: 0.6pt + rgb("${ctx.theme.borderHex}")))[`,
    `    #text(size: 10.5pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[${title}]${subtitle}`,
    '  ]',
    '  #v(6pt)',
    `  #text(size: 8pt, weight: "bold", fill: rgb("${ctx.theme.mutedHex}"))[INPUTS (DEFAULT SNAPSHOT)]`,
    '  #v(2pt)',
    '  #table(',
    '    columns: (1fr, auto),',
    '    inset: 4.5pt,',
    `    stroke: 0.4pt + rgb("${ctx.theme.borderHex}"),`,
    `    fill: none,`,
    inputRows,
    '  )',
    '  #v(6pt)',
    `  #text(size: 8pt, weight: "bold", fill: rgb("${ctx.theme.mutedHex}"))[COMPUTED OUTPUTS]`,
    '  #v(2pt)',
    `  #grid(columns: ${outCols}, gutter: 7pt,`,
    outputCards,
    '  )',
    ']',
  ].join('\n');
}

function renderDataTableBlockToTypst(source: string, ctx: ConverterContext): string | null {
  const parsed = parseDataTableBlock(source);
  if (!parsed.ok) return null;

  const { spec } = parsed;
  const rawColSpecs: string[] = spec.columns.map((c) => (c.isNumeric ? 'auto' : '1fr'));
  const colSpecs =
    rawColSpecs.length > 1 && rawColSpecs.every((c) => c === 'auto')
      ? ['1fr', ...rawColSpecs.slice(1)]
      : rawColSpecs;
  const alignments = spec.columns.map((c) => (c.isNumeric ? 'right' : 'left'));

  const headerCells = spec.columns
    .map((c) => `[#strong[${escapeTypstText(c.header)}]]`)
    .join(', ');

  const bodyRows = spec.rows
    .map((row) => {
      const cells = spec.columns
        .map((c) => `[${escapeTypstText(row[c.id] ?? '')}]`)
        .join(', ');
      return `    ${cells},`;
    })
    .join('\n');

  let summaryRow = '';
  if (spec.aggregate !== 'none' && spec.columns.some((c) => c.isNumeric)) {
    const aggCells = spec.columns
      .map((c, idx) => {
        if (idx === 0 && !c.isNumeric) {
          return `[#strong[${spec.aggregate === 'avg' ? 'Average' : 'Total'}]]`;
        }
        if (!c.isNumeric) return '[]';
        const nums = spec.rows
          .map((r) => extractNumericValue(r[c.id] ?? ''))
          .filter((n): n is number => n !== null);
        if (nums.length === 0) return '[]';
        const total = nums.reduce((a, b) => a + b, 0);
        const val = spec.aggregate === 'avg' ? total / nums.length : total;
        return `[#strong[${escapeTypstText(val.toLocaleString(undefined, { maximumFractionDigits: 2 }))}]]`;
      })
      .join(', ');
    summaryRow = `\n    ${aggCells},`;
  }

  const titleHeader = spec.title
    ? `  #text(size: 10pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[${escapeTypstText(spec.title)}]\n  #v(4pt)\n`
    : '';

  return [
    '#block(breakable: true, width: 100%)[',
    `${titleHeader}  #table(`,
    `    columns: (${colSpecs.join(', ')}),`,
    `    align: (${alignments.join(', ')}),`,
    '    inset: 6pt,',
    `    stroke: 0.5pt + rgb("${ctx.theme.borderHex}"),`,
    `    fill: (_, y) => if y == 0 { rgb("${ctx.theme.headerBgHex}") } else if calc.odd(y) { rgb("${ctx.theme.zebraBgHex}") } else { none },`,
    `    table.header(${headerCells}),`,
    `${bodyRows}${summaryRow}`,
    '  )',
    ']',
  ].join('\n');
}

function renderCodeBlock(node: Code, ctx: ConverterContext): string {
  const lang = (node.lang || '').trim().toLowerCase();

  if (lang === 'mermaid' || lang === 'echarts' || lang === 'chart') {
    const id = `diagram-${ctx.diagrams.length + 1}`;
    ctx.diagrams.push({
      id,
      kind: lang,
      source: node.value,
      line: node.position?.start?.line,
    });
    return `#block(breakable: false, width: 100%, inset: 10pt, stroke: 0.5pt + rgb("${ctx.theme.borderHex}"), radius: 4pt)[#text(size: 9pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(`[${lang.toUpperCase()} Diagram: ${id}]`)}]] // @asset:${id}`;
  }

  if (lang === 'calculator') {
    const calcTypst = renderCalculatorBlockToTypst(node.value, ctx);
    if (calcTypst) return calcTypst;
  }

  if (lang === 'datatable') {
    const tableTypst = renderDataTableBlockToTypst(node.value, ctx);
    if (tableTypst) return tableTypst;
  }

  ctx.stats.codeBlocks += 1;
  const lineCount = node.value.split(/\r?\n/).length;
  const breakable = lineCount > ctx.options.smallCodeBlockMaxLines;
  const langArg = lang ? `, lang: "${escapeTypstString(lang)}"` : '';
  const escapedCode = escapeTypstString(node.value);

  // Inner #raw is styled by template's `#show raw.where(block: true)` to avoid double-nested boxes
  return `#block(breakable: ${breakable}, width: 100%)[#raw("${escapedCode}"${langArg}, block: true)]`;
}

function computeTableColumns(table: Table): string {
  const rows = table.children;
  if (rows.length === 0) return '(auto,)';

  const colCount = Math.max(...rows.map((r) => r.children.length), 1);
  const maxLens = new Array<number>(colCount).fill(1);

  for (const row of rows) {
    row.children.forEach((cell, idx) => {
      const len = extractPlainText(cell).trim().length;
      if (len > maxLens[idx]) {
        maxLens[idx] = len;
      }
    });
  }

  const specs: string[] = maxLens.map((len) => {
    if (len <= 10) return 'auto';
    if (len <= 28) return '1fr';
    if (len <= 60) return '1.6fr';
    return '2.4fr';
  });

  if (specs.length > 1 && specs.every((s) => s === 'auto')) {
    return `(${[...specs.slice(0, -1), '1fr'].join(', ')})`;
  }

  return `(${specs.join(', ')})`;
}

function renderTable(table: Table, ctx: ConverterContext): string {
  ctx.stats.tables += 1;
  const rows = table.children;
  if (rows.length === 0) return '';

  const columnsSpec = computeTableColumns(table);
  const alignments = (table.align ?? []).map((a) => {
    if (a === 'center') return 'center';
    if (a === 'right') return 'right';
    return 'left';
  });
  const alignSpec =
    alignments.length > 0 ? `(${alignments.join(', ')})` : 'left';

  const [headerRow, ...bodyRows] = rows;

  const renderCells = (cells: TableCell[], isHeader: boolean): string =>
    cells
      .map((cell) => {
        const inner = renderInlineNodes(cell.children as RootContent[], ctx).trim();
        return isHeader ? `[#strong[${inner}]]` : `[${inner}]`;
      })
      .join(', ');

  const headerPart = headerRow
    ? `  table.header(${renderCells(headerRow.children, true)}),\n`
    : '';

  const bodyPart = bodyRows
    .map((row) => `  ${renderCells(row.children, false)},`)
    .join('\n');

  const colCount = Math.max(...rows.map((r) => r.children.length), 1);
  const compactWideTable = colCount >= 6 ? '  #set text(size: 8.5pt)\n' : '';
  const cellInset = colCount >= 6 ? '5pt' : '7pt';

  return [
    '#block(breakable: true, width: 100%)[',
    `${compactWideTable}  #table(`,
    `    columns: ${columnsSpec},`,
    `    align: ${alignSpec},`,
    `    inset: ${cellInset},`,
    `    stroke: 0.5pt + rgb("${ctx.theme.borderHex}"),`,
    `    fill: (_, y) => if y == 0 { rgb("${ctx.theme.headerBgHex}") } else if calc.odd(y) { rgb("${ctx.theme.zebraBgHex}") } else { none },`,
    `${headerPart}${bodyPart}`,
    '  )',
    ']',
  ].join('\n');
}

function renderList(list: List, ctx: ConverterContext, depth = 0): string {
  const indent = '  '.repeat(depth);
  const lines: string[] = [];

  list.children.forEach((item: ListItem) => {
    const marker = list.ordered ? '+' : '-';
    const taskPrefix =
      typeof item.checked === 'boolean'
        ? item.checked
          ? '[✓] '
          : '[ ] '
        : '';

    const childBlocks: string[] = [];
    const nestedLists: string[] = [];

    for (const child of item.children) {
      if (child.type === 'list') {
        nestedLists.push(renderList(child, ctx, depth + 1));
      } else if (child.type === 'paragraph') {
        childBlocks.push(renderInlineNodes(child.children as RootContent[], ctx));
      } else {
        childBlocks.push(renderNode(child, ctx));
      }
    }

    const firstLine = `${indent}${marker} ${taskPrefix}${childBlocks.join(' ')}`.trimEnd();
    lines.push(firstLine);
    if (nestedLists.length > 0) {
      lines.push(...nestedLists);
    }
  });

  return lines.join('\n');
}

function renderBlockquote(node: Blockquote, ctx: ConverterContext): string {
  const rawInner = node.children
    .map((child) => renderNode(child, ctx))
    .filter(Boolean)
    .join('\n\n');

  const alertMatch = rawInner.match(/^\\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\\\]\s*/i);
  if (alertMatch) {
    const kind = alertMatch[1].toUpperCase();
    const style = CALLOUT_STYLES[kind] ?? CALLOUT_STYLES.NOTE;
    const body = rawInner.slice(alertMatch[0].length).trim();
    const fillHex = ctx.theme.isDark ? style.darkFillHex : style.lightFillHex;
    const badgeBgHex = ctx.theme.isDark ? style.darkBadgeBgHex : style.lightBadgeBgHex;
    const titleHex = ctx.theme.isDark ? style.darkTitleHex : style.lightTitleHex;

    return [
      `#block(breakable: false, width: 100%, inset: (left: 12pt, right: 10pt, y: 9pt), radius: (right: 6pt), stroke: (left: 3.5pt + rgb("${style.accentHex}"), top: 0.4pt + rgb("${style.accentHex}").transparentize(70%), right: 0.4pt + rgb("${style.accentHex}").transparentize(70%), bottom: 0.4pt + rgb("${style.accentHex}").transparentize(70%)), fill: rgb("${fillHex}"))[`,
      `  #box(fill: rgb("${badgeBgHex}"), stroke: 0.5pt + rgb("${style.accentHex}").transparentize(55%), radius: 999pt, inset: (x: 7pt, y: 2.5pt))[#text(size: 8pt, weight: "bold", tracking: 0.6pt, fill: rgb("${titleHex}"))[${style.label}]]`,
      '  #v(4pt)',
      `  ${body}`,
      ']',
    ].join('\n');
  }

  return `#quote(block: true)[${rawInner}]`;
}

function renderDirective(node: DirectiveNode, ctx: ConverterContext): string {
  const attrs = node.attributes ?? {};
  const children = node.children ?? [];

  switch (node.name) {
    case 'columns': {
      const colCount = attrs.cols === '3' ? 3 : 2;
      const colSpec = colCount === 3 ? '(1fr, 1fr, 1fr)' : '(1fr, 1fr)';
      const items = children
        .map((child) => renderNode(child, ctx))
        .filter((s) => s.trim().length > 0);
      if (items.length === 0) return '';
      const wrapped = items.map((item) => `  [\n${item}\n  ]`).join(',\n');
      return `#grid(columns: ${colSpec}, gutter: 10pt,\n${wrapped}\n)`;
    }

    case 'metric': {
      const label = escapeTypstText(String(attrs.label ?? ''));
      const value = escapeTypstText(String(attrs.value ?? '—'));
      const deltaRaw = attrs.delta ? String(attrs.delta).trim() : '';
      const innerNotes = children
        .map((c) => renderNode(c, ctx))
        .filter((s) => s.trim().length > 0)
        .join('\n\n');

      let deltaBadge = '';
      if (deltaRaw) {
        const isPos = deltaRaw.startsWith('+');
        const isNeg = deltaRaw.startsWith('-');
        const deltaColor = isPos
          ? (ctx.theme.isDark ? '#34d399' : '#059669')
          : isNeg
          ? (ctx.theme.isDark ? '#f87171' : '#dc2626')
          : ctx.theme.mutedHex;
        const deltaBg = isPos
          ? (ctx.theme.isDark ? '#064e3b' : '#ecfdf5')
          : isNeg
          ? (ctx.theme.isDark ? '#7f1d1d' : '#fef2f2')
          : ctx.theme.surfaceBgHex;
        deltaBadge = `, [#box(fill: rgb("${deltaBg}"), radius: 999pt, inset: (x: 6pt, y: 2pt))[#text(size: 8pt, weight: "bold", fill: rgb("${deltaColor}"))[${escapeTypstText(deltaRaw)}]]]`;
      }

      const lines = [
        `#block(breakable: false, width: 100%, inset: 10pt, radius: 6pt, fill: rgb("${ctx.theme.cardBgHex}"), stroke: 0.75pt + rgb("${ctx.theme.borderHex}"))[`,
      ];
      if (label) {
        lines.push(`  #text(size: 8pt, weight: "bold", tracking: 0.5pt, fill: rgb("${ctx.theme.mutedHex}"))[${label.toUpperCase()}]`);
        lines.push('  #v(3pt)');
      }
      lines.push(
        `  #grid(columns: (1fr, auto), align: (left + horizon, right + horizon), [#text(size: 16pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[${value}]]${deltaBadge})`,
      );
      if (innerNotes) {
        lines.push('  #v(4pt)', `  #text(size: 8.5pt, fill: rgb("${ctx.theme.mutedHex}"))[${innerNotes}]`);
      }
      lines.push(']');
      return lines.join('\n');
    }

    case 'tabs': {
      const tabBlocks = children
        .map((child) => renderNode(child, ctx))
        .filter((s) => s.trim().length > 0);
      if (tabBlocks.length === 0) return '';
      return tabBlocks.join('\n\n');
    }

    case 'tab': {
      const tabLabel = escapeTypstText(String(attrs.label || 'Tab'));
      const body = children
        .map((c) => renderNode(c, ctx))
        .filter((s) => s.trim().length > 0)
        .join('\n\n');
      return [
        `#block(breakable: true, width: 100%, radius: 6pt, fill: rgb("${ctx.theme.cardBgHex}"), stroke: 0.75pt + rgb("${ctx.theme.borderHex}"))[`,
        `  #block(width: 100%, inset: (x: 10pt, y: 6pt), fill: rgb("${ctx.theme.headerBgHex}"), stroke: (bottom: 1.5pt + rgb("${ctx.theme.accentHex}")))[`,
        `    #text(size: 9pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[${tabLabel}]`,
        '  ]',
        `  #block(width: 100%, inset: 10pt)[${body || ' '}]`,
        ']',
      ].join('\n');
    }

    case 'details': {
      const summaryTitle = escapeTypstText(String(attrs.title || attrs.label || 'Details'));
      const body = children
        .map((c) => renderNode(c, ctx))
        .filter((s) => s.trim().length > 0)
        .join('\n\n');
      return [
        `#block(breakable: true, width: 100%, radius: 6pt, fill: rgb("${ctx.theme.surfaceBgHex}"), stroke: 0.75pt + rgb("${ctx.theme.borderHex}"))[`,
        `  #block(width: 100%, inset: (x: 10pt, y: 6pt), stroke: (bottom: 0.5pt + rgb("${ctx.theme.borderHex}")))[`,
        `    #text(size: 9.5pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[▸ ${summaryTitle}]`,
        '  ]',
        `  #block(width: 100%, inset: 10pt)[${body || ' '}]`,
        ']',
      ].join('\n');
    }

    case 'progress': {
      const label = escapeTypstText(String(attrs.label || 'Progress'));
      const rawPct = Number.parseFloat(String(attrs.value ?? '0'));
      const pct = Number.isFinite(rawPct) ? Math.min(100, Math.max(0, rawPct)) : 0;
      const statusText = attrs.status ? String(attrs.status).trim() : '';
      const statusBadge = statusText
        ? `#box(fill: rgb("${ctx.theme.headerBgHex}"), radius: 999pt, inset: (x: 6pt, y: 1.5pt))[#text(size: 7.5pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(statusText)}]] `
        : '';

      return [
        `#block(breakable: false, width: 100%, inset: 10pt, radius: 6pt, fill: rgb("${ctx.theme.cardBgHex}"), stroke: 0.75pt + rgb("${ctx.theme.borderHex}"))[`,
        `  #grid(columns: (1fr, auto), align: (left, right), [#text(size: 9pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[${label}]], [${statusBadge}#text(size: 9pt, weight: "bold", fill: rgb("${ctx.theme.mutedHex}"))[${pct}%]])`,
        '  #v(5pt)',
        `  #box(width: 100%, height: 6pt, radius: 3pt, fill: rgb("${ctx.theme.borderHex}"))[#box(width: ${pct}%, height: 6pt, radius: 3pt, fill: rgb("${ctx.theme.accentHex}"))]`,
        ']',
      ].join('\n');
    }

    default: {
      return children.map((c) => renderNode(c, ctx)).filter(Boolean).join('\n\n');
    }
  }
}

function renderHtmlBlock(node: Html, ctx: ConverterContext): string {
  const trimmed = node.value.trim();
  if (
    trimmed.startsWith('<!--') ||
    /^<\/?privateDetail\b/i.test(trimmed)
  ) {
    return '';
  }

  // Support <details><summary>Title</summary>Body</details> HTML blocks
  const detailsMatch = /^<details\b[^>]*>\s*(?:<summary\b[^>]*>([\s\S]*?)<\/summary>)?([\s\S]*?)<\/details>$/i.exec(trimmed);
  if (detailsMatch) {
    const summaryTitle = escapeTypstText((detailsMatch[1] || 'Details').replace(/<[^>]+>/g, '').trim());
    const innerMd = (detailsMatch[2] || '').trim();
    const innerTypst = innerMd ? convertMarkdownToTypst(innerMd, ctx.options).typstBody : '';
    return [
      `#block(breakable: true, width: 100%, radius: 6pt, fill: rgb("${ctx.theme.surfaceBgHex}"), stroke: 0.75pt + rgb("${ctx.theme.borderHex}"))[`,
      `  #block(width: 100%, inset: (x: 10pt, y: 6pt), stroke: (bottom: 0.5pt + rgb("${ctx.theme.borderHex}")))[`,
      `    #text(size: 9.5pt, weight: "bold", fill: rgb("${ctx.theme.inkHex}"))[▸ ${summaryTitle}]`,
      '  ]',
      `  #block(width: 100%, inset: 10pt)[${innerTypst || ' '}]`,
      ']',
    ].join('\n');
  }

  if (/^<hr\s*\/?>$/i.test(trimmed)) {
    return `#line(length: 100%, stroke: 0.5pt + rgb("${ctx.theme.borderHex}"))`;
  }

  ctx.warnings.push({
    type: 'unsupported-html',
    message: `Raw HTML block skipped in vector PDF: ${trimmed.slice(0, 60)}`,
    line: node.position?.start?.line,
  });
  return '';
}

function renderNode(node: RootContent, ctx: ConverterContext): string {
  switch (node.type) {
    case 'heading': {
      ctx.stats.headings += 1;
      const h = node as Heading;
      const prefix = '='.repeat(Math.min(Math.max(h.depth, 1), 6));
      const text = renderInlineNodes(h.children as RootContent[], ctx).trim();
      return `${prefix} ${text}`;
    }

    case 'paragraph': {
      const p = node as Paragraph;
      return renderInlineNodes(p.children as RootContent[], ctx);
    }

    case 'text': {
      return escapeTypstText((node as Text).value);
    }

    case 'strong': {
      const inner = renderInlineNodes((node as Strong).children as RootContent[], ctx);
      return `#strong[${inner}]`;
    }

    case 'emphasis': {
      const inner = renderInlineNodes((node as Emphasis).children as RootContent[], ctx);
      return `#emph[${inner}]`;
    }

    case 'delete': {
      const inner = renderInlineNodes((node as Delete).children as RootContent[], ctx);
      return `#strike[${inner}]`;
    }

    case 'inlineCode': {
      return renderInlineCode(node as InlineCode);
    }

    case 'code': {
      return renderCodeBlock(node as Code, ctx);
    }

    case 'blockquote': {
      return renderBlockquote(node as Blockquote, ctx);
    }

    case 'list': {
      return renderList(node as List, ctx, 0);
    }

    case 'table': {
      return renderTable(node as Table, ctx);
    }

    case 'thematicBreak': {
      return ctx.options.hrAsPageBreak
        ? '#pagebreak(weak: true)'
        : `#line(length: 100%, stroke: 0.5pt + rgb("${ctx.theme.borderHex}"))`;
    }

    case 'break': {
      return ' \\\n';
    }

    case 'link': {
      const l = node as Link;
      const label = renderInlineNodes(l.children as RootContent[], ctx);
      if (!isSafeLinkUrl(l.url)) {
        return label;
      }
      return `#link("${escapeTypstString(l.url)}")[${label}]`;
    }

    case 'image': {
      const img = node as Image;
      const id = `img-${ctx.images.length + 1}`;
      ctx.images.push({ id, url: img.url, alt: img.alt || '' });
      return `#block(breakable: false)[#text(size: 9pt, fill: rgb("${ctx.theme.mutedHex}"))[${escapeTypstText(`[Image: ${img.alt || img.url}]`)}]] // @asset:${id}`;
    }

    case 'html': {
      return renderHtmlBlock(node as Html, ctx);
    }

    default: {
      const maybeDirective = node as unknown as DirectiveNode;
      if (
        maybeDirective.type === 'containerDirective' ||
        maybeDirective.type === 'leafDirective' ||
        maybeDirective.type === 'textDirective'
      ) {
        return renderDirective(maybeDirective, ctx);
      }

      const maybeMath = node as unknown as MathNode;
      if (maybeMath.type === 'inlineMath') {
        ctx.stats.mathBlocks += 1;
        return `$${latexMathToTypst(maybeMath.value)}$`;
      }
      if (maybeMath.type === 'math') {
        ctx.stats.mathBlocks += 1;
        return `$ ${latexMathToTypst(maybeMath.value)} $`;
      }

      ctx.warnings.push({
        type: 'unsupported-node',
        message: `Unsupported Markdown node "${node.type}" skipped.`,
        line: node.position?.start?.line,
      });
      return '';
    }
  }
}

/**
 * Converts a Markdown document into structured Typst markup using the remark/mdast AST.
 */
export function convertMarkdownToTypst(
  markdown: string,
  options: MarkdownToTypstOptions = {}
): MarkdownToTypstResult {
  const cleanMarkdown = preprocessMarkdownForTypst(stripFrontmatter(markdown));
  const tree = markdownProcessor.parse(cleanMarkdown) as Root;

  const resolvedOptions: Required<MarkdownToTypstOptions> = {
    hrAsPageBreak: options.hrAsPageBreak ?? false,
    smallCodeBlockMaxLines: options.smallCodeBlockMaxLines ?? 25,
    pdfTheme: options.pdfTheme ?? 'light',
    accentColor: options.accentColor ?? '#8257F5',
  };

  const ctx: ConverterContext = {
    options: resolvedOptions,
    theme: buildThemePalette(resolvedOptions.pdfTheme, resolvedOptions.accentColor),
    warnings: [],
    diagrams: [],
    images: [],
    stats: {
      headings: 0,
      tables: 0,
      codeBlocks: 0,
      mathBlocks: 0,
    },
  };

  const blocks = tree.children
    .map((node) => renderNode(node, ctx))
    .filter((block) => block.trim().length > 0);

  return {
    typstBody: blocks.join('\n\n'),
    warnings: ctx.warnings,
    diagrams: ctx.diagrams,
    images: ctx.images,
    stats: ctx.stats,
  };
}
