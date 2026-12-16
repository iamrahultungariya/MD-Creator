import type { PdfTheme } from '../types';
import {
  escapeTypstString,
  escapeTypstText,
  type ConversionWarning,
  type DiagramBlockRef,
  type ImageAssetRef,
} from './markdownToTypst';
import { getOrFetchCachedAsset } from './typstFontCache';
import type { TypstShadowFileInput } from './typstPocService';
import { parseChartBlock } from '../../live-blocks/charts/chartParser';
import { buildEChartsOption } from '../../live-blocks/charts/chartOptions';
import { resolveImageSrc } from '../../../services/imageStorageService';

export interface ResolvedTypstAssets {
  typstBody: string;
  shadowFiles: TypstShadowFileInput[];
  warnings: ConversionWarning[];
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceAssetLine(body: string, assetId: string, replacement: string): string {
  const pattern = new RegExp(`^.*// @asset:${escapeRegExp(assetId)}$`, 'm');
  return body.replace(pattern, replacement);
}

function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; ext: string } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|svg\+xml|webp)(?:;charset=[^;,]+)?;base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;

  const subtype = match[1].toLowerCase();
  const ext = subtype === 'svg+xml' ? 'svg' : subtype === 'jpeg' ? 'jpg' : subtype;
  const base64 = match[2];

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, ext };
}

function inferImageExtension(url: string): string {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.svg')) return 'svg';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'jpg';
  if (clean.endsWith('.webp')) return 'webp';
  return 'png';
}

async function renderMermaidToSvg(source: string, id: string, pdfTheme: PdfTheme): Promise<Uint8Array | null> {
  if (typeof document === 'undefined') return null;

  try {
    const mermaidMod = await import('mermaid');
    const mermaid = mermaidMod.default;
    mermaid.initialize({
      startOnLoad: false,
      theme: pdfTheme === 'dark' ? 'dark' : 'default',
      securityLevel: 'strict',
    });

    const { svg } = await mermaid.render(`typst-mermaid-${id}-${Date.now()}`, source);
    return new TextEncoder().encode(svg);
  } catch {
    return null;
  }
}

async function renderEChartsOptionToSvg(
  option: Record<string, unknown>,
  pdfTheme: PdfTheme,
  width = 660,
  height = 340,
): Promise<Uint8Array | null> {
  try {
    const [echartsCore, chartsMod, componentsMod, renderersMod] = await Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers'),
    ]);

    echartsCore.use([
      chartsMod.PieChart,
      chartsMod.BarChart,
      chartsMod.LineChart,
      chartsMod.RadarChart,
      chartsMod.ScatterChart,
      componentsMod.TitleComponent,
      componentsMod.TooltipComponent,
      componentsMod.LegendComponent,
      componentsMod.GridComponent,
      renderersMod.SVGRenderer,
    ]);

    const chart = echartsCore.init(
      null,
      pdfTheme === 'dark' ? 'dark' : undefined,
      { renderer: 'svg', ssr: true, width, height },
    );

    chart.setOption({ animation: false, ...option });
    const svg = chart.renderToSVGString();
    chart.dispose();

    if (!svg) return null;
    return new TextEncoder().encode(svg);
  } catch {
    return null;
  }
}

async function renderDiagramToSvg(diagram: DiagramBlockRef, pdfTheme: PdfTheme): Promise<Uint8Array | null> {
  if (diagram.kind === 'mermaid') {
    return renderMermaidToSvg(diagram.source, diagram.id, pdfTheme);
  }

  if (diagram.kind === 'chart') {
    const parsed = parseChartBlock(diagram.source);
    if (!parsed.ok) return null;
    const option = buildEChartsOption(parsed.spec, {
      isDark: pdfTheme === 'dark',
      includeTitle: true,
      interactiveTooltip: false,
    });
    return renderEChartsOptionToSvg(option, pdfTheme, 660, 340);
  }

  try {
    const option = JSON.parse(diagram.source) as Record<string, unknown>;
    return renderEChartsOptionToSvg(option, pdfTheme, 660, 340);
  } catch {
    return null;
  }
}

function emojiToTwemojiCode(cluster: string): string {
  const cps: string[] = [];
  for (const ch of cluster) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    // Strip variation selector-16 unless ZWJ sequence requires keeping it
    if (cp === 0xfe0f && !cluster.includes('\u200d')) continue;
    cps.push(cp.toString(16));
  }
  return cps.join('-');
}

const EMOJI_CLUSTER_REGEX = /\p{Extended_Pictographic}/u;

async function resolveInlineTwemojiSvgs(
  typstBody: string,
  shadowFiles: TypstShadowFileInput[],
): Promise<string> {
  if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) {
    return typstBody;
  }

  const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
  const uniqueEmojis = new Map<string, string>();

  for (const seg of segmenter.segment(typstBody)) {
    if (EMOJI_CLUSTER_REGEX.test(seg.segment) && !uniqueEmojis.has(seg.segment)) {
      const code = emojiToTwemojiCode(seg.segment);
      if (code) {
        uniqueEmojis.set(seg.segment, code);
      }
    }
  }

  if (uniqueEmojis.size === 0) {
    return typstBody;
  }

  const resolvedMap = new Map<string, string>();

  await Promise.all(
    Array.from(uniqueEmojis.entries()).map(async ([cluster, code]) => {
      const url = `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/${code}.svg`;
      const bytes = await getOrFetchCachedAsset(`twemoji:${code}`, url, 'image/svg+xml');
      if (bytes) {
        const vfsPath = `/assets/emoji/${code}.svg`;
        shadowFiles.push({ path: vfsPath, bytes });
        resolvedMap.set(cluster, `#box(height: 1.05em, baseline: 0.18em, image("${vfsPath}"))`);
      }
    }),
  );

  if (resolvedMap.size === 0) {
    return typstBody;
  }

  // Replace emoji clusters only outside Typst string literals ("...") and raw blocks (`...`)
  const parts = typstBody.split(/("(?:\\.|[^"\\])*"|`[^`]+`)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      let out = '';
      for (const seg of segmenter.segment(part)) {
        out += resolvedMap.get(seg.segment) ?? seg.segment;
      }
      return out;
    })
    .join('');
}

/**
 * Resolves Mermaid/ECharts/Chart diagrams to vector SVGs, fetches/decodes images
 * (including IndexedDB `image://` assets), and caches Twemoji SVG clusters into Typst VFS.
 */
export async function resolveTypstAssets(
  typstBody: string,
  diagrams: DiagramBlockRef[],
  images: ImageAssetRef[],
  pdfTheme: PdfTheme,
): Promise<ResolvedTypstAssets> {
  let updatedBody = typstBody;
  const shadowFiles: TypstShadowFileInput[] = [];
  const warnings: ConversionWarning[] = [];

  const cardBgHex = pdfTheme === 'dark' ? '#162032' : '#ffffff';
  const cardBorderHex = pdfTheme === 'dark' ? '#334155' : '#e2e8f0';

  await Promise.all(
    diagrams.map(async (diagram) => {
      const svgBytes = await renderDiagramToSvg(diagram, pdfTheme);
      if (svgBytes) {
        const vfsPath = `/assets/diagrams/${diagram.id}.svg`;
        shadowFiles.push({ path: vfsPath, bytes: svgBytes });
        updatedBody = replaceAssetLine(
          updatedBody,
          diagram.id,
          `#block(breakable: false, width: 100%, inset: 8pt, radius: 6pt, fill: rgb("${cardBgHex}"), stroke: 0.75pt + rgb("${cardBorderHex}"))[#align(center, image("${vfsPath}", width: 96%))]`,
        );
      } else {
        warnings.push({
          type: 'diagram-placeholder',
          message: `Could not render ${diagram.kind.toUpperCase()} diagram (${diagram.id}) to SVG; kept fallback placeholder.`,
          line: diagram.line,
        });
      }
    }),
  );

  for (const img of images) {
    let resolvedUrl = img.url;
    if (resolvedUrl.startsWith('image://') || resolvedUrl.startsWith('img_')) {
      try {
        resolvedUrl = await resolveImageSrc(resolvedUrl);
      } catch {
        // Keep original URL on lookup failure
      }
    } else if (resolvedUrl.startsWith('/') && typeof window !== 'undefined') {
      resolvedUrl = `${window.location.origin}${resolvedUrl}`;
    }

    const decoded = resolvedUrl.startsWith('data:image/') ? decodeDataUrl(resolvedUrl) : null;
    if (decoded) {
      const vfsPath = `/assets/images/${img.id}.${decoded.ext}`;
      shadowFiles.push({ path: vfsPath, bytes: decoded.bytes });
      const captionArg = img.alt ? `, caption: [${escapeTypstText(img.alt)}]` : '';
      updatedBody = replaceAssetLine(
        updatedBody,
        img.id,
        `#figure(image("${escapeTypstString(vfsPath)}", width: 92%)${captionArg})`,
      );
      continue;
    }

    if (resolvedUrl.startsWith('http://') || resolvedUrl.startsWith('https://')) {
      const ext = inferImageExtension(resolvedUrl);
      const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
      const fetched = await getOrFetchCachedAsset(`img:${resolvedUrl}`, resolvedUrl, mime);
      if (fetched) {
        const vfsPath = `/assets/images/${img.id}.${ext}`;
        shadowFiles.push({ path: vfsPath, bytes: fetched });
        const captionArg = img.alt ? `, caption: [${escapeTypstText(img.alt)}]` : '';
        updatedBody = replaceAssetLine(
          updatedBody,
          img.id,
          `#figure(image("${escapeTypstString(vfsPath)}", width: 92%)${captionArg})`,
        );
      } else {
        warnings.push({
          type: 'remote-image',
          message: `Image "${img.alt || img.url}" could not be fetched for offline PDF.`,
        });
      }
    } else {
      warnings.push({
        type: 'remote-image',
        message: `Local image "${img.alt || img.url}" could not be resolved for PDF.`,
      });
    }
  }

  updatedBody = await resolveInlineTwemojiSvgs(updatedBody, shadowFiles);

  return {
    typstBody: updatedBody,
    shadowFiles,
    warnings,
  };
}
