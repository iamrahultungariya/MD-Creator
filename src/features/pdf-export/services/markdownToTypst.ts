import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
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

export interface ConversionWarning {
  type: 'unsupported-html' | 'unsupported-node' | 'diagram-placeholder' | 'remote-image';
  message: string;
  line?: number;
}

export type MarkdownToTypstWarning = ConversionWarning;

export interface DiagramBlockRef {
  id: string;
  kind: 'mermaid' | 'echarts';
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

interface ConverterContext {
  options: Required<MarkdownToTypstOptions>;
  warnings: ConversionWarning[];
  diagrams: DiagramBlockRef[];
  images: ImageAssetRef[];
  stats: MarkdownToTypstResult['stats'];
}

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath);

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

  // Convert \frac{a}{b} (non-nested braces first, iteratively for simple nesting)
  for (let i = 0; i < 4; i++) {
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, 'frac($1, $2)');
  }

  // Convert \sqrt{x} -> sqrt(x)
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
  }

  // Convert \text{...} / \mathrm{...} -> "..."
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

  // Convert remaining LaTeX ^{...} / _{...} braces to parentheses for Typst grouping
  out = out.replace(/\^\{([^{}]+)\}/g, '^($1)');
  out = out.replace(/_\{([^{}]+)\}/g, '_($1)');

  return out;
}

function stripFrontmatter(markdown: string): string {
  const match = markdown.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
  return match ? markdown.slice(match[0].length) : markdown;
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

function renderInlineNodes(
  nodes: RootContent[],
  ctx: ConverterContext
): string {
  return nodes.map((node) => renderNode(node, ctx)).join('');
}

function renderInlineCode(node: InlineCode): string {
  const val = node.value;
  // Choose a backtick fence longer than any backtick run inside the code
  const matches = val.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(maxRun + 1);
  const pad = val.startsWith('`') || val.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${val}${pad}${fence}`;
}

function renderCodeBlock(node: Code, ctx: ConverterContext): string {
  const lang = (node.lang || '').trim().toLowerCase();

  if (lang === 'mermaid' || lang === 'echarts') {
    const id = `diagram-${ctx.diagrams.length + 1}`;
    ctx.diagrams.push({
      id,
      kind: lang,
      source: node.value,
      line: node.position?.start?.line,
    });
    return `#block(breakable: false, width: 100%, inset: 10pt, stroke: 0.5pt + luma(200), radius: 4pt)[#text(size: 9pt, fill: luma(100))[${escapeTypstText(`[${lang.toUpperCase()} Diagram: ${id}]`)}]] // @asset:${id}`;
  }

  ctx.stats.codeBlocks += 1;
  const lineCount = node.value.split(/\r?\n/).length;
  const breakable = lineCount > ctx.options.smallCodeBlockMaxLines;
  const langArg = lang ? `, lang: "${escapeTypstString(lang)}"` : '';
  const escapedCode = escapeTypstString(node.value);

  return `#block(breakable: ${breakable}, width: 100%, fill: luma(248), stroke: 0.5pt + luma(220), inset: 10pt, radius: 4pt)[#raw("${escapedCode}"${langArg}, block: true)]`;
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

  // Ensure at least one flexible column if all columns were short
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
    '    stroke: 0.5pt + luma(210),',
    '    fill: (_, y) => if y == 0 { luma(242) } else if calc.odd(y) { luma(252) } else { none },',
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
    const body = rawInner.slice(alertMatch[0].length).trim();
    return `#block(breakable: false, width: 100%, inset: 10pt, stroke: (left: 3pt + luma(120)), fill: luma(248))[#strong[${kind}] \\ ${body}]`;
  }

  return `#quote(block: true)[${rawInner}]`;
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
        : '#line(length: 100%, stroke: 0.5pt + luma(210))';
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
      return `#block(breakable: false)[#text(size: 9pt, fill: luma(110))[${escapeTypstText(`[Image: ${img.alt || img.url}]`)}]] // @asset:${id}`;
    }

    case 'html': {
      const h = node as Html;
      const trimmed = h.value.trim();
      if (
        trimmed.startsWith('<!--') ||
        /^<\/?privateDetail\b/i.test(trimmed)
      ) {
        return '';
      }
      ctx.warnings.push({
        type: 'unsupported-html',
        message: `Raw HTML block skipped in vector PDF: ${trimmed.slice(0, 60)}`,
        line: h.position?.start?.line,
      });
      return '';
    }

    default: {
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
  const cleanMarkdown = stripFrontmatter(markdown);
  const tree = markdownProcessor.parse(cleanMarkdown) as Root;

  const ctx: ConverterContext = {
    options: {
      hrAsPageBreak: options.hrAsPageBreak ?? false,
      smallCodeBlockMaxLines: options.smallCodeBlockMaxLines ?? 25,
    },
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
