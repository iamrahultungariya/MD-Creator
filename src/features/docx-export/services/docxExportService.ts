/**
 * AST-Based Professional Word (.docx) Export Service
 * Lazy-loads unified/remark + docx + katex + mermaid on demand (0 kB initial bundle overhead).
 */
import { resolveImageSrc } from '../../../services/imageStorageService';
import {
  createDocxMathNode,
  normalizeMathDelimiters,
  scanRemainingLatexArtifacts,
} from './latexToOmml';

export interface DocxExportOptions {
  title: string;
  markdownContent: string;
  authorName?: string;
}

export interface DocxExportResult {
  warnings: string[];
}

interface InlineStyleFlags {
  bold?: boolean;
  italics?: boolean;
  strike?: boolean;
  underline?: boolean;
  color?: string;
  size?: number;
}

interface CalloutTheme {
  label: string;
  borderColor: string;
  fillColor: string;
  titleColor: string;
}

const CALLOUT_THEMES: Record<string, CalloutTheme> = {
  NOTE: { label: 'Note', borderColor: '8257F5', fillColor: 'F6F3FF', titleColor: '5A2FBF' },
  TIP: { label: 'Tip', borderColor: '10B981', fillColor: 'ECFDF5', titleColor: '047857' },
  IMPORTANT: { label: 'Important', borderColor: '8257F5', fillColor: 'F6F3FF', titleColor: '5A2FBF' },
  WARNING: { label: 'Warning', borderColor: 'F59E0B', fillColor: 'FFFBEB', titleColor: 'B45309' },
  CAUTION: { label: 'Caution', borderColor: 'EF4444', fillColor: 'FEF2F2', titleColor: 'B91C1C' },
};

const MAX_IMAGE_WIDTH_PX = 560;
const MAX_IMAGE_HEIGHT_PX = 680;

function stripFrontmatter(md: string): string {
  const match = md.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return match ? md.slice(match[0].length) : md;
}

function decodeHtmlEntities(text: string): string {
  if (!text.includes('&')) return text;
  if (typeof document !== 'undefined') {
    const el = document.createElement('textarea');
    el.innerHTML = text;
    return el.value;
  }
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function scaleDimensions(width: number, height: number): { width: number; height: number } {
  if (!width || !height) return { width: 480, height: 270 };
  let w = width;
  let h = height;
  if (w > MAX_IMAGE_WIDTH_PX) {
    const ratio = MAX_IMAGE_WIDTH_PX / w;
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  if (h > MAX_IMAGE_HEIGHT_PX) {
    const ratio = MAX_IMAGE_HEIGHT_PX / h;
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  return { width: Math.max(24, w), height: Math.max(16, h) };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function rasterizeImageUrlToPng(
  src: string
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width || 480;
        const natH = img.naturalHeight || img.height || 270;
        const canvas = document.createElement('canvas');
        canvas.width = natW;
        canvas.height = natH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, natW, natH);
        const pngDataUrl = canvas.toDataURL('image/png');
        const scaled = scaleDimensions(natW, natH);
        resolve({
          data: dataUrlToUint8Array(pngDataUrl),
          width: scaled.width,
          height: scaled.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadImageForDocx(
  rawUrl: string
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  try {
    const resolved = await resolveImageSrc(rawUrl);
    if (!resolved) return null;

    if (resolved.startsWith('data:image/svg+xml')) {
      return await rasterizeImageUrlToPng(resolved);
    }

    if (resolved.startsWith('data:image/png') || resolved.startsWith('data:image/jpeg')) {
      const rasterized = await rasterizeImageUrlToPng(resolved);
      if (rasterized) return rasterized;
      return {
        data: dataUrlToUint8Array(resolved),
        width: 480,
        height: 270,
      };
    }

    return await rasterizeImageUrlToPng(resolved);
  } catch {
    return null;
  }
}

async function rasterizeMermaidToPng(
  code: string
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;
  try {
    const mermaidMod = await import('mermaid');
    const mermaid = mermaidMod.default;
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
    });

    const id = `docx_mermaid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const { svg } = await mermaid.render(id, code);
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    try {
      return await rasterizeImageUrlToPng(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

function extractPlainText(node: any): string {
  if (!node) return '';
  if (typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) {
    return node.children.map(extractPlainText).join('');
  }
  return '';
}

/**
 * Exports markdown text to a professional Microsoft Word (.docx) document using AST parsing.
 */
export async function buildDocxDocument(
  options: DocxExportOptions
): Promise<{ doc: any; warnings: string[] }> {
  const { title, markdownContent, authorName = 'WriterMD' } = options;

  const [
    docxMod,
    { unified },
    remarkParseMod,
    remarkGfmMod,
    remarkMathMod,
  ] = await Promise.all([
    import('docx'),
    import('unified'),
    import('remark-parse'),
    import('remark-gfm'),
    import('remark-math'),
  ]);

  const {
    Document,
    Paragraph,
    TextRun,
    HeadingLevel,
    Table,
    TableRow,
    TableCell,
    BorderStyle,
    WidthType,
    ImageRun,
    ExternalHyperlink,
    AlignmentType,
    LevelFormat,
    Header,
    Footer,
    PageNumber,
    Math: DocxMath,
    convertToXmlComponent,
  } = docxMod;

  const remarkParse = remarkParseMod.default;
  const remarkGfm = remarkGfmMod.default;
  const remarkMath = remarkMathMod.default;

  const cleanMarkdown = normalizeMathDelimiters(stripFrontmatter(markdownContent));
  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .parse(cleanMarkdown);

  const cleanTitle = title.replace(/\.md$/i, '').trim() || 'Untitled Document';
  const mathWarnings: string[] = [];
  const plainTextChunks: string[] = [];
  let orderedListInstance = 0;
  let seenFirstH1 = false;
  const MAJOR_SECTION_RE = /^(unit\s+\d+|chapter\s+\d+|final\s+revision|formula\s+sheet|appendix)\b/i;
  const LEADING_EMOJI_RE = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u;

  async function buildInlineRuns(nodes: any[], flags: InlineStyleFlags = {}): Promise<any[]> {
    const runs: any[] = [];

    for (const node of nodes || []) {
      switch (node.type) {
        case 'text': {
          const decoded = decodeHtmlEntities(node.value || '');
          plainTextChunks.push(decoded);
          runs.push(
            new TextRun({
              text: decoded,
              bold: flags.bold,
              italics: flags.italics,
              strike: flags.strike,
              underline: flags.underline ? {} : undefined,
              color: flags.color,
              font: 'Calibri',
              size: flags.size ?? 22,
            })
          );
          break;
        }
        case 'strong': {
          runs.push(...(await buildInlineRuns(node.children, { ...flags, bold: true })));
          break;
        }
        case 'emphasis': {
          runs.push(...(await buildInlineRuns(node.children, { ...flags, italics: true })));
          break;
        }
        case 'delete': {
          runs.push(...(await buildInlineRuns(node.children, { ...flags, strike: true })));
          break;
        }
        case 'inlineCode': {
          runs.push(
            new TextRun({
              text: node.value || '',
              font: 'Consolas',
              size: flags.size ? Math.max(18, flags.size - 2) : 20,
              color: flags.color || '334155',
              shading: { fill: 'F1F5F9' },
              bold: flags.bold,
              italics: flags.italics,
              underline: flags.underline ? {} : undefined,
            })
          );
          break;
        }
        case 'inlineMath': {
          const { node: mathNode, warnings } = createDocxMathNode(
            { Math: DocxMath, convertToXmlComponent },
            node.value || ''
          );
          mathWarnings.push(...warnings);
          runs.push(mathNode);
          break;
        }
        case 'link': {
          const linkRuns = await buildInlineRuns(node.children, {
            ...flags,
            color: '6D3FE0',
            underline: true,
          });
          runs.push(
            new ExternalHyperlink({
              link: node.url || '',
              children: linkRuns.length
                ? linkRuns
                : [
                    new TextRun({
                      text: node.url || '',
                      color: '6D3FE0',
                      underline: {},
                      font: 'Calibri',
                      size: flags.size ?? 22,
                    }),
                  ],
            })
          );
          break;
        }
        case 'break': {
          runs.push(new TextRun({ break: 1 }));
          break;
        }
        case 'image': {
          const img = await loadImageForDocx(node.url || '');
          if (img) {
            runs.push(
              new ImageRun({
                data: img.data,
                type: 'png',
                transformation: { width: img.width, height: img.height },
              })
            );
          } else {
            runs.push(
              new TextRun({
                text: `[Image: ${node.alt || node.url || 'Embedded'}]`,
                italics: true,
                color: '64748B',
                font: 'Calibri',
                size: 20,
              })
            );
          }
          break;
        }
        case 'html': {
          const textOnly = decodeHtmlEntities((node.value || '').replace(/<[^>]+>/g, ''));
          if (textOnly.trim()) {
            runs.push(
              new TextRun({
                text: textOnly,
                font: 'Calibri',
                size: 22,
              })
            );
          }
          break;
        }
        default: {
          if (Array.isArray(node.children)) {
            runs.push(...(await buildInlineRuns(node.children, flags)));
          }
          break;
        }
      }
    }

    return runs;
  }

  async function renderParagraphNode(node: any, spacingAfter = 140): Promise<any[]> {
    const children = node.children || [];
    // If paragraph is just a single image, center it nicely
    if (children.length === 1 && children[0].type === 'image') {
      const img = await loadImageForDocx(children[0].url || '');
      if (img) {
        const blocks: any[] = [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: children[0].alt ? 60 : 180 },
            children: [
              new ImageRun({
                data: img.data,
                type: 'png',
                transformation: { width: img.width, height: img.height },
              }),
            ],
          }),
        ];
        if (children[0].alt) {
          blocks.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 180 },
              children: [
                new TextRun({
                  text: children[0].alt,
                  italics: true,
                  color: '64748B',
                  font: 'Calibri',
                  size: 18,
                }),
              ],
            })
          );
        }
        return blocks;
      }
    }

    const runs = await buildInlineRuns(children);
    return [
      new Paragraph({
        spacing: { after: spacingAfter, line: 276 },
        children: runs.length ? runs : [new TextRun({ text: '' })],
      }),
    ];
  }

  async function renderListNode(node: any, depth = 0): Promise<any[]> {
    const blocks: any[] = [];
    const reference = node.ordered ? 'ordered-list' : 'bullet-list';
    const level = Math.min(depth, 3);
    const listInstance = node.ordered ? ++orderedListInstance : undefined;

    for (const item of node.children || []) {
      const itemChildren = item.children || [];
      let isFirstParagraph = true;

      for (const child of itemChildren) {
        if (child.type === 'paragraph') {
          const runs = await buildInlineRuns(child.children || []);
          const itemLeadText = extractPlainText(child).trim();
          const hasLeadingEmoji = !node.ordered && LEADING_EMOJI_RE.test(itemLeadText);
          const isTaskItem = typeof item.checked === 'boolean';

          if (isFirstParagraph && isTaskItem) {
            runs.unshift(
              new TextRun({
                text: item.checked ? '☑ ' : '☐ ',
                font: 'Segoe UI Symbol',
                size: 22,
                color: item.checked ? '8257F5' : '64748B',
              })
            );
          }

          const useBulletOrNumber = isFirstParagraph && !hasLeadingEmoji && !isTaskItem;

          blocks.push(
            new Paragraph({
              numbering: useBulletOrNumber
                ? {
                    reference,
                    level,
                    ...(listInstance !== undefined ? { instance: listInstance } : {}),
                  }
                : undefined,
              indent: !useBulletOrNumber
                ? { left: 720 * (level + 1) - (hasLeadingEmoji || isTaskItem ? 180 : 0) }
                : undefined,
              spacing: { after: 100, line: 276 },
              children: runs,
            })
          );
          isFirstParagraph = false;
        } else if (child.type === 'list') {
          blocks.push(...(await renderListNode(child, depth + 1)));
        } else {
          blocks.push(...(await renderBlockNode(child)));
        }
      }
    }

    return blocks;
  }

  async function renderBlockquoteNode(node: any): Promise<any[]> {
    const rawChildren = node.children || [];
    let calloutTheme: CalloutTheme | null = null;

    if (rawChildren[0]?.type === 'paragraph') {
      const firstText = extractPlainText(rawChildren[0]).trim();
      const calloutMatch = firstText.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
      if (calloutMatch) {
        const key = calloutMatch[1].toUpperCase();
        calloutTheme = CALLOUT_THEMES[key] || CALLOUT_THEMES.NOTE;
        // Strip the [!TYPE] marker from the first text node
        const pChildren = rawChildren[0].children || [];
        if (pChildren[0]?.type === 'text') {
          pChildren[0] = {
            ...pChildren[0],
            value: pChildren[0].value.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i, ''),
          };
        }
      }
    }

    const theme = calloutTheme || {
      label: '',
      borderColor: '8257F5',
      fillColor: 'F8FAFC',
      titleColor: '475569',
    };

    const innerParagraphs: any[] = [];
    if (calloutTheme) {
      innerParagraphs.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: calloutTheme.label.toUpperCase(),
              bold: true,
              font: 'Calibri',
              size: 19,
              color: theme.titleColor,
            }),
          ],
        })
      );
    }

    for (const child of rawChildren) {
      if (child.type === 'paragraph') {
        const runs = await buildInlineRuns(child.children || [], {
          color: calloutTheme ? '1E293B' : '475569',
          italics: !calloutTheme,
        });
        innerParagraphs.push(
          new Paragraph({
            spacing: { after: 80, line: 264 },
            children: runs,
          })
        );
      } else {
        innerParagraphs.push(...(await renderBlockNode(child)));
      }
    }

    if (innerParagraphs.length === 0) {
      innerParagraphs.push(new Paragraph({ children: [new TextRun({ text: '' })] }));
    }

    const container = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              shading: { fill: theme.fillColor },
              margins: { top: 140, bottom: 140, left: 220, right: 180 },
              borders: {
                left: { style: BorderStyle.SINGLE, size: 24, color: theme.borderColor },
                top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
              },
              children: innerParagraphs,
            }),
          ],
        }),
      ],
    });

    return [container, new Paragraph({ spacing: { after: 140 }, children: [] })];
  }

  async function renderTableNode(node: any): Promise<any[]> {
    const astRows = node.children || [];
    if (astRows.length === 0) return [];

    const colCount = Math.max(1, astRows[0]?.children?.length || 1);
    const TOTAL_WIDTH_TWIPS = 9360;
    const aligns: Array<'left' | 'center' | 'right' | null> = node.align || [];

    // Compute proportional column widths and detect short/boolean columns for auto-centering
    const maxColLens = Array(colCount).fill(4);
    const isShortCol = Array(colCount).fill(true);

    for (let rIdx = 0; rIdx < astRows.length; rIdx++) {
      const astCells = astRows[rIdx].children || [];
      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        const raw = extractPlainText(astCells[cIdx]).trim();
        const len = Math.max(1, raw.length);
        if (len > maxColLens[cIdx]) maxColLens[cIdx] = len;
        if (rIdx > 0 && raw.length > 6) {
          isShortCol[cIdx] = false;
        }
      }
    }

    const weights = maxColLens.map((len) => Math.min(60, Math.max(4, len)));
    const weightSum = weights.reduce((acc, w) => acc + w, 0) || colCount;
    const minColWidth = Math.min(900, Math.floor(TOTAL_WIDTH_TWIPS / colCount));
    let colWidths = weights.map((w) =>
      Math.max(minColWidth, Math.floor((w / weightSum) * TOTAL_WIDTH_TWIPS))
    );
    const actualSum = colWidths.reduce((acc, w) => acc + w, 0);
    if (actualSum !== TOTAL_WIDTH_TWIPS && actualSum > 0) {
      const scale = TOTAL_WIDTH_TWIPS / actualSum;
      colWidths = colWidths.map((w) => Math.floor(w * scale));
      const diff = TOTAL_WIDTH_TWIPS - colWidths.reduce((acc, w) => acc + w, 0);
      colWidths[colWidths.length - 1] += diff;
    }

    const alignMap = {
      left: AlignmentType.LEFT,
      center: AlignmentType.CENTER,
      right: AlignmentType.RIGHT,
    };

    const keepTableTogether = astRows.length <= 12;
    const tableRows: any[] = [];

    for (let rIdx = 0; rIdx < astRows.length; rIdx++) {
      const isHeader = rIdx === 0;
      const keepRowWithNext = keepTableTogether && rIdx < astRows.length - 1;
      const astCells = astRows[rIdx].children || [];
      const rowCells: any[] = [];

      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        const cellNode = astCells[cIdx];
        const runs = await buildInlineRuns(cellNode?.children || [], {
          bold: isHeader,
          color: isHeader ? '0F172A' : '334155',
        });
        const alignKey = aligns[cIdx];
        const effectiveAlign = alignKey
          ? alignMap[alignKey]
          : isShortCol[cIdx]
            ? AlignmentType.CENTER
            : AlignmentType.LEFT;

        rowCells.push(
          new TableCell({
            width: { size: colWidths[cIdx], type: WidthType.DXA },
            shading: {
              fill: isHeader ? 'F1F5F9' : rIdx % 2 === 0 ? 'F8FAFC' : 'FFFFFF',
            },
            margins: { top: 100, bottom: 100, left: 140, right: 140 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
              bottom: {
                style: BorderStyle.SINGLE,
                size: isHeader ? 8 : 4,
                color: isHeader ? 'CBD5E1' : 'E2E8F0',
              },
              left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
            },
            children: [
              new Paragraph({
                alignment: effectiveAlign,
                keepNext: keepRowWithNext,
                spacing: { after: 0, line: 240 },
                children: runs.length ? runs : [new TextRun({ text: '' })],
              }),
            ],
          })
        );
      }

      tableRows.push(
        new TableRow({
          tableHeader: isHeader,
          cantSplit: true,
          children: rowCells,
        })
      );
    }

    const table = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: colWidths,
      rows: tableRows,
    });

    return [table, new Paragraph({ spacing: { after: 160 }, children: [] })];
  }

  async function renderCodeNode(node: any): Promise<any[]> {
    const lang = (node.lang || '').trim().toLowerCase();
    const code = node.value || '';

    if (lang === 'mermaid') {
      const png = await rasterizeMermaidToPng(code);
      if (png) {
        return [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 180 },
            children: [
              new ImageRun({
                data: png.data,
                type: 'png',
                transformation: { width: png.width, height: png.height },
              }),
            ],
          }),
        ];
      }
    }

    const lines = code.split('\n');
    const codeParagraphs: any[] = [];
    if (lang) {
      codeParagraphs.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: lang.toUpperCase(),
              font: 'Consolas',
              size: 16,
              bold: true,
              color: '64748B',
            }),
          ],
        })
      );
    }

    for (const line of lines) {
      codeParagraphs.push(
        new Paragraph({
          spacing: { after: 40, line: 240 },
          children: [
            new TextRun({
              text: line || ' ',
              font: 'Consolas',
              size: 19,
              color: '1E293B',
            }),
          ],
        })
      );
    }

    const codeBox = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              shading: { fill: 'F8FAFC' },
              margins: { top: 140, bottom: 140, left: 180, right: 180 },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
              },
              children: codeParagraphs,
            }),
          ],
        }),
      ],
    });

    return [codeBox, new Paragraph({ spacing: { after: 140 }, children: [] })];
  }

  async function renderMathBlockNode(node: any): Promise<any[]> {
    const latex = (node.value || '').trim();
    const { node: mathNode, warnings } = createDocxMathNode(
      { Math: DocxMath, convertToXmlComponent },
      latex
    );
    mathWarnings.push(...warnings);

    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        keepLines: true,
        spacing: { before: 140, after: 180 },
        children: [mathNode],
      }),
    ];
  }

  async function renderBlockNode(node: any): Promise<any[]> {
    switch (node.type) {
      case 'heading': {
        const depth = Math.min(Math.max(node.depth || 1, 1), 6);
        const headingMap: Record<number, any> = {
          1: HeadingLevel.HEADING_1,
          2: HeadingLevel.HEADING_2,
          3: HeadingLevel.HEADING_3,
          4: HeadingLevel.HEADING_4,
          5: HeadingLevel.HEADING_5,
          6: HeadingLevel.HEADING_6,
        };
        const sizeMap: Record<number, number> = {
          1: 36,
          2: 30,
          3: 26,
          4: 24,
          5: 22,
          6: 22,
        };
        const headingText = extractPlainText(node).trim();
        const isMajorSection =
          (depth === 1 && seenFirstH1) ||
          (depth <= 2 && seenFirstH1 && MAJOR_SECTION_RE.test(headingText));
        if (depth === 1) seenFirstH1 = true;

        const runs = await buildInlineRuns(node.children || [], {
          bold: true,
          size: sizeMap[depth] || 24,
          color: depth === 1 ? '0F172A' : '1E293B',
        });

        return [
          new Paragraph({
            heading: headingMap[depth],
            keepNext: true,
            keepLines: true,
            pageBreakBefore: isMajorSection,
            spacing: { before: depth === 1 ? 300 : 220, after: 100 },
            children: runs,
          }),
        ];
      }
      case 'paragraph':
        return renderParagraphNode(node);
      case 'list':
        return renderListNode(node, 0);
      case 'blockquote':
        return renderBlockquoteNode(node);
      case 'table':
        return renderTableNode(node);
      case 'code':
        return renderCodeNode(node);
      case 'math':
        return renderMathBlockNode(node);
      case 'thematicBreak':
        return [
          new Paragraph({
            spacing: { before: 160, after: 160 },
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E2E8F0', space: 1 },
            },
            children: [],
          }),
        ];
      default:
        return [];
    }
  }

  const children: any[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      keepNext: true,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: cleanTitle,
          bold: true,
          font: 'Calibri',
          size: 48,
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 320 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E2E8F0', space: 8 },
      },
      children: [
        new TextRun({
          text: `${authorName}  ·  ${new Date().toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}`,
          italics: true,
          font: 'Calibri',
          size: 20,
          color: '64748B',
        }),
      ],
    }),
  ];

  for (const node of (tree as any).children || []) {
    const rendered = await renderBlockNode(node);
    children.push(...rendered);
  }

  const doc = new Document({
    creator: authorName,
    title: cleanTitle,
    description: 'Exported from WriterMD',
    styles: {
      default: {
        document: {
          run: {
            font: 'Calibri',
            size: 22,
            color: '1E293B',
          },
          paragraph: {
            spacing: { line: 276, after: 140 },
          },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: 'bullet-list',
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: LevelFormat.BULLET,
            text: level % 2 === 0 ? '•' : '◦',
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: { left: 720 * (level + 1), hanging: 360 },
              },
            },
          })),
        },
        {
          reference: 'ordered-list',
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: { left: 720 * (level + 1), hanging: 360 },
              },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: cleanTitle,
                    font: 'Calibri',
                    size: 18,
                    color: '94A3B8',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'WriterMD  ·  Page ',
                    font: 'Calibri',
                    size: 18,
                    color: '94A3B8',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: 'Calibri',
                    size: 18,
                    color: '94A3B8',
                  }),
                  new TextRun({
                    text: ' of ',
                    font: 'Calibri',
                    size: 18,
                    color: '94A3B8',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: 'Calibri',
                    size: 18,
                    color: '94A3B8',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const rawArtifacts = scanRemainingLatexArtifacts(plainTextChunks.join('\n'));
  const allWarnings = Array.from(new Set([...mathWarnings, ...rawArtifacts]));
  if (allWarnings.length > 0) {
    console.warn('[WriterMD DOCX Export] Unconverted LaTeX warnings:', allWarnings);
  }

  return { doc, warnings: allWarnings };
}

/**
 * Exports markdown text to a professional Microsoft Word (.docx) document using AST parsing.
 */
export async function exportMarkdownToDocx(options: DocxExportOptions): Promise<DocxExportResult> {
  const { Packer } = await import('docx');
  const { doc, warnings } = await buildDocxDocument(options);
  const cleanTitle = options.title.replace(/\.md$/i, '').trim() || 'Untitled Document';

  const blob = await Packer.toBlob(doc);
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `${cleanTitle}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    URL.revokeObjectURL(downloadUrl);
  }, 1000);

  return { warnings };
}

/**
 * Shorthand helper for exportMarkdownToDocx.
 */
export async function exportToDocx(
  title: string,
  markdownContent: string,
  authorName?: string
): Promise<DocxExportResult> {
  return exportMarkdownToDocx({ title, markdownContent, authorName });
}
