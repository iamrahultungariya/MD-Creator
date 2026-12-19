import React, { useState, useEffect, useMemo, useDeferredValue, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import remarkDirective from 'remark-directive';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import { sanitizeMarkdownForPreview, isSafeUrl, markdownSanitizeSchema } from '../../utils/markdownSanitizer';
import { Copy, Check, X, ChevronRight } from 'lucide-react';
import { replaceRichIconsInReactNode } from '../../utils/richIcons';
import { FrontmatterCard } from './FrontmatterCard';
import { extractTextFromReactNode, toHeadingSlug, extractAlertInfo, getAlertThemeClasses } from './markdownAlerts';
import { MarkdownImage } from './MarkdownImage';
import { findAllTablesInDocument, replaceTableInDocument, ParsedTable } from '../../utils/markdownTable';
import { InteractiveTableOverlay } from './InteractiveTableOverlay';
import { LinkHoverCard } from './LinkHoverCard';
import { formatAndDetectCodeBlock } from '../../utils/codeBlockFormatter';
import { LiveBlockProvider } from '../../features/live-blocks/LiveBlockContext';
import { ChartBlock } from '../../features/live-blocks/charts/ChartBlock';
import { CalculatorBlock } from '../../features/live-blocks/calculator/CalculatorBlock';
import { parsedTableToDataTableSpec } from '../../features/live-blocks/tables/tableDataParser';
import { remarkLiveLayouts, normalizeDirectiveNesting } from '../../features/live-blocks/layouts/remarkLiveLayouts';
import { LiveLayoutRenderer } from '../../features/live-blocks/layouts/LayoutBlocks';
import { useThemeStore } from '../../stores/useThemeStore';

// Lazy-load heavy 3.44 MB Mermaid engine only on-demand when a diagram exists
const MermaidBlock = React.lazy(() =>
  import('./MermaidBlock').then((m) => ({ default: m.MermaidBlock }))
);
const LazyDataTableBlock = React.lazy(() =>
  import('../../features/live-blocks/tables/DataTableBlock').then((m) => ({ default: m.DataTableBlock }))
);

// Context to unambiguously distinguish fenced code blocks (<pre><code>) from inline code (<code>)
const PreCodeBlockContext = React.createContext<boolean>(false);

// Stamps 1-based source line numbers onto top-level block nodes AFTER sanitization for accurate sync scroll
const SYNC_SCROLL_BLOCK_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'table', 'pre', 'ul', 'ol', 'blockquote', 'hr', 'details', 'div'
]);

function rehypeSourceLine() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (!node || !Array.isArray(node.children)) return;
      for (const child of node.children) {
        if (
          child &&
          child.type === 'element' &&
          SYNC_SCROLL_BLOCK_TAGS.has(child.tagName) &&
          child.position?.start?.line
        ) {
          child.properties = child.properties || {};
          child.properties['data-source-line'] = String(child.position.start.line);
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

// Static plugin arrays to avoid re-constructing the unified AST processor pipeline on every render/keystroke
const STATIC_REMARK_PLUGINS: any[] = [remarkGfm, remarkMath, remarkBreaks, remarkDirective, remarkLiveLayouts];
const STATIC_REHYPE_PLUGINS: any[] = [
  rehypeRaw,
  [rehypeSanitize, markdownSanitizeSchema],
  rehypeSourceLine,
  [rehypeKatex, { output: 'htmlAndMathml', strict: false, throwOnError: false }],
  [rehypeHighlight, { detect: true, ignoreMissing: true }]
];

interface MarkdownPreviewProps {
  content: string;
  onToggleTask?: (taskIndex: number, currentChecked: boolean) => void;
  onUpdateContent?: (newContent: string) => void;
  className?: string;
  forceTheme?: 'light' | 'dark';
}

const LazyDataTableExplore: React.FC<{
  table: ParsedTable;
  onTableChange: (updatedTable: ParsedTable) => void;
}> = ({ table, onTableChange }) => {
  const [exploreMode, setExploreMode] = useState(false);

  if (exploreMode) {
    const spec = parsedTableToDataTableSpec(table);
    return (
      <React.Suspense
        fallback={
          <div className="my-4 p-4 rounded-md border border-current/15 bg-current/[0.03] text-xs font-mono">
            Loading interactive table...
          </div>
        }
      >
        <LazyDataTableBlock
          specOverride={spec}
          headerAction={
            <button
              type="button"
              onClick={() => setExploreMode(false)}
              className="px-2 py-1 rounded-md border border-current/20 text-[11px] font-medium hover:bg-current/[0.06] cursor-pointer"
            >
              Edit Table
            </button>
          }
        />
      </React.Suspense>
    );
  }

  return (
    <div className="relative group/explore">
      <button
        type="button"
        onClick={() => setExploreMode(true)}
        className="no-print absolute top-2 right-2 z-10 opacity-0 group-hover/explore:opacity-100 focus:opacity-100 transition-opacity px-2 py-0.5 rounded border border-current/20 bg-white/90 dark:bg-neutral-900/90 text-[10px] font-medium cursor-pointer shadow-xs"
        title="Switch to interactive sort/filter/CSV table"
      >
        Explore
      </button>
      <InteractiveTableOverlay
        table={table}
        isEditable={true}
        onTableChange={onTableChange}
      />
    </div>
  );
};

export const MarkdownPreview: React.FC<MarkdownPreviewProps> = React.memo(({ content, onToggleTask, onUpdateContent, className, forceTheme }) => {
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [activeLightboxImage, setActiveLightboxImage] = useState<{ src: string; alt?: string; title?: string } | null>(null);
  const [hoveredLink, setHoveredLink] = useState<{ url: string; rect: DOMRect } | null>(null);

  const linkHoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (linkHoverTimeoutRef.current) clearTimeout(linkHoverTimeoutRef.current);
      if (linkCloseTimeoutRef.current) clearTimeout(linkCloseTimeoutRef.current);
    };
  }, []);

  const handleLinkMouseEnter = (href: string, e: React.MouseEvent<HTMLAnchorElement>) => {
    if (linkCloseTimeoutRef.current) clearTimeout(linkCloseTimeoutRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    if (linkHoverTimeoutRef.current) clearTimeout(linkHoverTimeoutRef.current);
    linkHoverTimeoutRef.current = setTimeout(() => {
      setHoveredLink({ url: href, rect });
    }, 180);
  };

  const handleLinkMouseLeave = () => {
    if (linkHoverTimeoutRef.current) clearTimeout(linkHoverTimeoutRef.current);
    linkCloseTimeoutRef.current = setTimeout(() => {
      setHoveredLink(null);
    }, 200);
  };

  const handleCardMouseEnter = () => {
    if (linkCloseTimeoutRef.current) clearTimeout(linkCloseTimeoutRef.current);
  };

  const handleCardMouseLeave = () => {
    linkCloseTimeoutRef.current = setTimeout(() => {
      setHoveredLink(null);
    }, 150);
  };

  // React 18/19 interruptible deferred value: markdown AST & KaTeX processing runs in background transitions
  // and will yield immediately to keystrokes and typing
  const deferredContent = useDeferredValue(content);

  // Parse opening YAML front matter if present
  const frontmatterMatch = deferredContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const rawFrontmatter = frontmatterMatch ? frontmatterMatch[1] : null;
  const frontmatterLineOffset = frontmatterMatch ? frontmatterMatch[0].split('\n').length - 1 : 0;
  const rawMarkdownBody = frontmatterMatch ? deferredContent.slice(frontmatterMatch[0].length) : deferredContent;

  // Sanitize math comparisons & unescaped tokens for rehype-raw, then normalize nested directives
  const sanitizedMarkdownBody = useMemo(() => {
    return normalizeDirectiveNesting(sanitizeMarkdownForPreview(rawMarkdownBody));
  }, [rawMarkdownBody]);

  // Locate Markdown tables for interactive inline editing
  const locatedTables = useMemo(() => {
    return findAllTablesInDocument(rawMarkdownBody);
  }, [rawMarkdownBody]);

  const tableRenderCounterRef = useRef(0);
  tableRenderCounterRef.current = 0;

  const handleCopyCode = (codeText: string, id: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const isDarkTheme = useThemeStore((s) => s.isDark);
  const resolvedLiveTheme = forceTheme ?? (isDarkTheme ? 'dark' : 'light');

  const handleUpdateFenceSource = useMemo(() => {
    if (!onUpdateContent) return undefined;
    return (language: string, previousRaw: string, nextRaw: string) => {
      const normalizedPrev = previousRaw.replace(/\r\n/g, '\n');
      const normalizedDoc = content.replace(/\r\n/g, '\n');
      const targetFence = `\`\`\`${language}\n${normalizedPrev}\n\`\`\``;
      const idx = normalizedDoc.indexOf(targetFence);
      if (idx === -1) return;
      const replacement = `\`\`\`${language}\n${nextRaw}\n\`\`\``;
      const updated = normalizedDoc.slice(0, idx) + replacement + normalizedDoc.slice(idx + targetFence.length);
      onUpdateContent(updated);
    };
  }, [content, onUpdateContent]);

  return (
    <LiveBlockProvider theme={resolvedLiveTheme} onUpdateFenceSource={handleUpdateFenceSource}>
    <div 
      data-markdown-preview="true" 
      data-frontmatter-lines={frontmatterLineOffset}
      className={`w-full max-w-full leading-relaxed select-text break-words prose-container ${className || 'text-neutral-800 dark:text-neutral-200 text-sm'}`}
    >
      {rawFrontmatter && <FrontmatterCard rawYaml={rawFrontmatter} />}
      <ReactMarkdown
        remarkPlugins={STATIC_REMARK_PLUGINS}
        rehypePlugins={STATIC_REHYPE_PLUGINS}
        components={{
          div: ({ node: _node, children, ...props }: any) => {
            const layoutType = props['data-live-layout'];
            if (layoutType) {
              return (
                <LiveLayoutRenderer
                  layoutType={String(layoutType)}
                  cols={props['data-cols'] ? String(props['data-cols']) : undefined}
                  label={props['data-label'] ? String(props['data-label']) : undefined}
                  value={props['data-value'] ? String(props['data-value']) : undefined}
                  delta={props['data-delta'] ? String(props['data-delta']) : undefined}
                  status={props['data-status'] ? String(props['data-status']) : undefined}
                  title={props['data-title'] ? String(props['data-title']) : undefined}
                >
                  {children}
                </LiveLayoutRenderer>
              );
            }
            return <div {...props}>{children}</div>;
          },

          // Headings with stable IDs and scroll-margin for outline synchronization
          h1: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h1 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-2xl sm:text-3xl font-black text-inherit mt-6 mb-3 tracking-tight pb-1.5 border-b border-current/15 scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h1>
            );
          },
          h2: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h2 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-xl sm:text-2xl font-bold text-inherit mt-5 mb-2.5 tracking-tight scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h2>
            );
          },
          h3: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h3 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-lg font-bold text-inherit mt-4 mb-2 scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h3>
            );
          },
          h4: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h4 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-base font-semibold text-inherit mt-3 mb-1.5 scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h4>
            );
          },
          h5: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h5 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-sm font-semibold text-inherit mt-2.5 mb-1 scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h5>
            );
          },
          h6: ({ children, ...props }: any) => {
            const plainText = extractTextFromReactNode(children);
            const id = toHeadingSlug(plainText);
            return (
              <h6 id={id} data-heading="true" data-heading-text={plainText} data-source-line={props['data-source-line']} className="text-xs font-semibold text-inherit opacity-75 uppercase tracking-wider mt-2 mb-1 scroll-mt-6">
                {replaceRichIconsInReactNode(children)}
              </h6>
            );
          },

          // Paragraphs: Balanced vertical rhythm with first/last constraints
          p: ({ children, ...props }: any) => (
            <p data-source-line={props['data-source-line']} className="my-2.5 leading-relaxed text-inherit opacity-95 first:mt-0 last:mb-0">
              {replaceRichIconsInReactNode(children)}
            </p>
          ),

          // Unordered Lists: Clean marker alignment, proportional nesting
          ul: ({ children, ...props }: any) => (
            <ul data-source-line={props['data-source-line']} className="my-2.5 pl-6 space-y-1.5 list-disc marker:text-current marker:opacity-50 [&_ul]:my-1 [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:pl-5">
              {children}
            </ul>
          ),

          // Ordered Lists: Precise tabular mono numbers, aligned baseline
          ol: ({ children, ...props }: any) => (
            <ol data-source-line={props['data-source-line']} className="my-2.5 pl-6 space-y-1.5 list-decimal marker:text-current marker:opacity-60 marker:font-mono marker:text-xs marker:font-semibold [&_ol]:my-1 [&_ol]:pl-5 [&_ul]:my-1 [&_ul]:pl-5">
              {children}
            </ol>
          ),

          // List Items: Prevents awkward paragraph margins inside <li>, clean hierarchy
          li: ({ children }) => (
            <li className="leading-relaxed text-inherit opacity-95 pl-1 marker:leading-relaxed [&>p]:inline [&>p]:m-0 [&>p+p]:block [&>p+p]:mt-1.5 [&>ul]:mt-1.5 [&>ol]:mt-1.5">
              {replaceRichIconsInReactNode(children)}
            </li>
          ),

          // Interactive Checkboxes
          input: ({ type, checked, disabled: _disabled, node: _node, ...props }: any) => {
            if (type === 'checkbox') {
              return (
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  onChange={(e) => {
                    if (onToggleTask) {
                      const root = e.currentTarget.closest('[data-markdown-preview="true"]') || e.currentTarget.closest('.preview-pane-container');
                      const allCheckboxes = root ? Array.from(root.querySelectorAll('input[type="checkbox"]')) : [];
                      const taskIndex = allCheckboxes.indexOf(e.currentTarget);
                      if (taskIndex !== -1) {
                        onToggleTask(taskIndex, Boolean(checked));
                        requestAnimationFrame(() => {
                          const refreshedRoot = root?.isConnected ? root : document.querySelector('[data-markdown-preview="true"]');
                          if (refreshedRoot) {
                            const refreshedCheckboxes = Array.from(refreshedRoot.querySelectorAll('input[type="checkbox"]'));
                            const target = refreshedCheckboxes[taskIndex] as HTMLInputElement | undefined;
                            target?.focus({ preventScroll: true });
                          }
                        });
                      }
                    }
                  }}
                  className="w-4 h-4 rounded text-brand-600 focus:ring-0 mr-2 align-middle cursor-pointer accent-neutral-900 dark:accent-white"
                  {...props}
                />
              );
            }
            return <input type={type} {...props} />;
          },

          // Blockquotes & Callout Alerts
          blockquote: ({ children, ...props }: any) => {
            const alertData = extractAlertInfo(children);

            if (alertData) {
              const { config, content: alertContent } = alertData;
              const IconComp = config.icon;
              const themeStyles = getAlertThemeClasses(config, forceTheme);

              return (
                <div 
                  data-source-line={props['data-source-line']}
                  className={`my-4 p-4 rounded-r-2xl shadow-xs transition-colors duration-150 ${themeStyles.container}`}
                >
                  <div className="flex items-center gap-2 mb-2 select-none">
                    <div 
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono tracking-wider uppercase shadow-2xs ${themeStyles.badge}`}
                    >
                      <IconComp className={`w-3.5 h-3.5 shrink-0 ${themeStyles.icon}`} />
                      <span>{config.title}</span>
                    </div>
                  </div>
                  <div className="text-xs sm:text-sm leading-relaxed font-normal opacity-95">
                    {replaceRichIconsInReactNode(alertContent)}
                  </div>
                </div>
              );
            }

            // Standard Quote
            return (
              <blockquote data-source-line={props['data-source-line']} className={`border-l-4 border-current/25 ${
                forceTheme === 'light'
                  ? 'bg-neutral-100 text-neutral-800'
                  : forceTheme === 'dark'
                  ? 'bg-neutral-800/40 text-neutral-200'
                  : 'bg-current/5 text-inherit'
              } p-4 my-3.5 rounded-r-2xl italic shadow-2xs`}>
                {replaceRichIconsInReactNode(children)}
              </blockquote>
            );
          },

          // Strong & Bold Emphasis
          strong: ({ children }) => (
            <strong className="font-bold text-inherit">{children}</strong>
          ),
          b: ({ children }) => (
            <b className="font-bold text-inherit">{children}</b>
          ),

          // Emphasis & Italic
          em: ({ children }) => (
            <em className="italic text-inherit">{children}</em>
          ),
          i: ({ children }) => (
            <i className="italic text-inherit">{children}</i>
          ),

          // Collapsible Accordion (details & summary)
          details: ({ children, ...props }: any) => (
            <details 
              className="my-3.5 rounded-md border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-900/40 overflow-hidden transition-colors duration-150 group open:bg-white dark:open:bg-neutral-900 shadow-2xs"
              {...props}
            >
              {children}
            </details>
          ),
          summary: ({ children, ...props }: any) => (
            <summary 
              className="px-4 py-3 font-semibold text-xs sm:text-sm text-neutral-900 dark:text-white cursor-pointer select-none hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition-colors flex items-center gap-2 list-none marker:hidden"
              {...props}
            >
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-open:rotate-90 transition-transform duration-150 shrink-0" />
              <span className="flex-1">{children}</span>
            </summary>
          ),

          // Keyboard Badges (<kbd>)
          kbd: ({ children, ...props }: any) => (
            <kbd 
              className="px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 font-mono text-[11px] text-neutral-800 dark:text-neutral-200 shadow-2xs font-semibold inline-block align-middle"
              {...props}
            >
              {children}
            </kbd>
          ),

          // Text Highlighting (==highlight== and <mark>)
          mark: ({ children, ...props }: any) => (
            <mark 
              className="bg-amber-200/95 dark:bg-amber-400/35 text-neutral-900 dark:text-amber-100 font-semibold px-1.5 py-0.5 rounded-md shadow-2xs border border-amber-300/50 dark:border-amber-500/30 selection:bg-amber-300"
              {...props}
            >
              {replaceRichIconsInReactNode(children)}
            </mark>
          ),

          // Tables (with Interactive Live Table Studio overlay if editable)
          table: ({ children, ...props }: any) => {
            const currentTableIndex = tableRenderCounterRef.current++;
            const located = locatedTables[currentTableIndex];
            const sourceLine = props['data-source-line'];

            if (onUpdateContent && located) {
              return (
                <div data-source-line={sourceLine}>
                  <LazyDataTableExplore
                    table={located.table}
                    onTableChange={(updatedTable: ParsedTable) => {
                      const newBody = replaceTableInDocument(rawMarkdownBody, currentTableIndex, updatedTable);
                      const finalDoc = frontmatterMatch ? `${frontmatterMatch[0]}${newBody}` : newBody;
                      onUpdateContent(finalDoc);
                    }}
                  />
                </div>
              );
            }

            return (
              <div data-source-line={sourceLine} className="table-wrapper-responsive overflow-x-auto my-5 rounded-md border border-current/20 shadow-2xs max-w-full">
                <table className="min-w-full w-full text-left text-xs divide-y divide-current/15">
                  {children}
                </table>
              </div>
            );
          },
          thead: ({ children }) => (
            <thead className="bg-current/[0.04] text-inherit font-semibold uppercase tracking-wider text-[10px]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2.5 font-bold border-b border-current/20 text-inherit">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2.5 text-inherit/90 border-t border-current/10">
              {children}
            </td>
          ),

          // Distinguish fenced code blocks from inline code without outer box duplication
          pre: ({ children }: any) => (
            <PreCodeBlockContext.Provider value={true}>
              {children}
            </PreCodeBlockContext.Provider>
          ),

          // Code blocks, Inline Code & Mermaid Diagrams
          code: ({ className, children, ...props }) => {
            const isInsidePre = React.useContext(PreCodeBlockContext);
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !isInsidePre;
            const rawCode = extractTextFromReactNode(children).replace(/\n$/, '');
            const codeId = `code_${Math.random().toString(36).substr(2, 6)}`;

            if (isInline) {
              return (
                <code
                  className="px-1.5 py-0.5 rounded bg-current/[0.07] text-inherit font-mono-code text-[12px] border border-current/15"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            // Smart code block formatting & language detection (prevents false RUBY badge on Python)
            const { formattedCode, detectedLanguage } = formatAndDetectCodeBlock(
              rawCode,
              match ? match[1] : undefined
            );

            // Interactive Chart Live Block (Custom Line Chart + Lazy ECharts)
            if (match && match[1]?.toLowerCase() === 'chart') {
              return <ChartBlock rawSource={rawCode} />;
            }

            // Interactive Calculator Live Block (Safe Math AST + Isolated State)
            if (match && match[1]?.toLowerCase() === 'calculator') {
              return <CalculatorBlock rawSource={rawCode} />;
            }

            // Interactive DataTable Live Block (TanStack Table)
            if (match && match[1]?.toLowerCase() === 'datatable') {
              return (
                <React.Suspense
                  fallback={
                    <div className="my-4 p-4 rounded-md border border-current/15 bg-current/[0.03] text-xs font-mono">
                      Loading interactive table...
                    </div>
                  }
                >
                  <LazyDataTableBlock rawSource={rawCode} />
                </React.Suspense>
              );
            }

            // Interactive Mermaid Diagram (Lazy-loaded on demand)
            if (detectedLanguage === 'mermaid' || (match && match[1] === 'mermaid')) {
              return (
                <React.Suspense
                  fallback={
                    <div className="my-4 p-5 rounded-md border border-current/15 bg-current/[0.03] text-inherit flex items-center justify-center gap-2 text-xs font-mono">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                      <span>Loading diagram engine...</span>
                    </div>
                  }
                >
                  <MermaidBlock chart={rawCode} forceTheme={forceTheme} />
                </React.Suspense>
              );
            }

            const codeContainerClass = forceTheme === 'light'
              ? 'border-neutral-200 bg-neutral-50/80'
              : forceTheme === 'dark'
              ? 'border-neutral-800 bg-[#121215]'
              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-[#121215]';

            const codeHeaderClass = forceTheme === 'light'
              ? 'bg-neutral-100/90 border-b border-neutral-200 text-neutral-500'
              : forceTheme === 'dark'
              ? 'bg-[#1a1a1f] border-b border-neutral-800 text-neutral-400'
              : 'bg-neutral-100/90 dark:bg-[#1a1a1f] border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400';

            const preTextClass = forceTheme === 'light'
              ? 'text-neutral-800'
              : forceTheme === 'dark'
              ? 'text-neutral-200'
              : 'text-neutral-800 dark:text-neutral-200';

            const displayLanguage = detectedLanguage ? detectedLanguage.toUpperCase() : 'CODE';
            const shouldRenderFormatted = formattedCode !== rawCode;
            const codeToCopy = shouldRenderFormatted ? formattedCode : rawCode;

            return (
              <div className={`relative my-4 rounded-md overflow-hidden border ${codeContainerClass} shadow-2xs group transition-colors`}>
                {/* Code Header Bar */}
                <div className={`flex items-center justify-between px-3.5 py-1.5 ${codeHeaderClass} text-[11px] font-mono select-none transition-colors`}>
                  <span className="uppercase tracking-wider text-[10px] font-semibold">
                    {displayLanguage}
                  </span>
                  <button
                    onClick={() => handleCopyCode(codeToCopy, codeId)}
                    className="no-print flex items-center gap-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    {copiedCodeId === codeId ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span className="text-[10px]">Copy</span>
                      </>
                    )}
                  </button>
                </div>
                {/* Code Body - whitespace-pre-wrap ensures code blocks wrap cleanly and NEVER stretch into single horizontal rows */}
                <pre className={`p-4 overflow-x-auto whitespace-pre-wrap break-words max-w-full text-[12px] font-mono-code leading-relaxed ${preTextClass}`}>
                  <code className={className} {...props}>
                    {shouldRenderFormatted ? formattedCode : children}
                  </code>
                </pre>
              </div>
            );
          },

          // Links (Strictly sanitized + Adaptive Multi-Tier Hover Link Preview)
          a: ({ href, children }) => {
            const safe = isSafeUrl(href);
            if (!safe) {
              return (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-[0.85em] font-mono cursor-not-allowed select-none"
                  title="Blocked unsafe link"
                >
                  <span>[Blocked link:</span>
                  <span>{children}]</span>
                </span>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                onMouseEnter={(e) => href && handleLinkMouseEnter(href, e)}
                onMouseLeave={handleLinkMouseLeave}
                className="text-brand-600 dark:text-brand-400 hover:underline font-medium inline transition-colors"
              >
                {children}
              </a>
            );
          },

          // Custom High-Quality Images & Captions (supports short image:// IndexedDB URLs)
          img: (imgProps: any) => (
            <MarkdownImage {...imgProps} onOpenLightbox={setActiveLightboxImage} />
          ),

          // Horizontal rule
          hr: () => (
            <hr className="my-6 border-neutral-200 dark:border-neutral-800" />
          )
        }}
      >
        {sanitizedMarkdownBody}
      </ReactMarkdown>

      {/* Lightbox Zoom Modal */}
      {activeLightboxImage && (
        <div
          onClick={() => setActiveLightboxImage(null)}
          className="fixed inset-0 z-50 bg-neutral-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 cursor-zoom-out animate-in fade-in duration-150"
        >
          <button
            onClick={() => setActiveLightboxImage(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-neutral-800/80 text-white hover:bg-neutral-700 transition-colors cursor-pointer"
            title="Close image view (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-5xl max-h-[90vh] flex flex-col items-center">
            <img
              src={activeLightboxImage.src}
              alt={activeLightboxImage.alt || 'Full size preview'}
              className="max-w-full max-h-[80vh] object-contain rounded-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            {activeLightboxImage.title && (
              <p className="text-sm text-neutral-300 mt-3 font-medium bg-neutral-900/80 px-4 py-1.5 rounded-full">
                {activeLightboxImage.title}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Adaptive Multi-Tier Hover Link Preview Card */}
      {hoveredLink && (
        <LinkHoverCard
          url={hoveredLink.url}
          targetRect={hoveredLink.rect}
          isOpen={Boolean(hoveredLink)}
          onMouseEnter={handleCardMouseEnter}
          onMouseLeave={handleCardMouseLeave}
          onClose={() => setHoveredLink(null)}
        />
      )}
    </div>
    </LiveBlockProvider>
  );
});

MarkdownPreview.displayName = 'MarkdownPreview';

