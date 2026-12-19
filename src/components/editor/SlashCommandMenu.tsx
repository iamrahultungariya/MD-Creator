import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { FEATURE_FLAGS } from '../../config/features';

export interface CommandItem {
  id: string;
  title: string;
  description: string;
  icon?: React.ElementType;
  iconName?: string;
  shortcut: string;
  insertSnippet: string;
  cursorOffset?: number;
  category: 'Structure' | 'Rich Blocks' | 'Callouts' | 'Media & Tools';
}

const ALL_COMMANDS: CommandItem[] = [
  // 1. Structure
  {
    id: 'h1',
    title: 'Heading 1',
    description: 'Top-level document heading',
    iconName: 'heading-1',
    shortcut: '#',
    insertSnippet: '# Heading 1\n',
    category: 'Structure',
  },
  {
    id: 'h2',
    title: 'Heading 2',
    description: 'Sub-section heading',
    iconName: 'heading-2',
    shortcut: '##',
    insertSnippet: '## Heading 2\n',
    category: 'Structure',
  },
  {
    id: 'h3',
    title: 'Heading 3',
    description: 'Small sub-heading',
    iconName: 'heading-3',
    shortcut: '###',
    insertSnippet: '### Heading 3\n',
    category: 'Structure',
  },
  {
    id: 'h4',
    title: 'Heading 4',
    description: 'Deep section heading',
    iconName: 'heading-4',
    shortcut: '####',
    insertSnippet: '#### Heading 4\n',
    category: 'Structure',
  },
  {
    id: 'details',
    title: 'Collapsible Section',
    description: 'Expandable details & disclosure',
    iconName: 'chevron-down',
    shortcut: '/details',
    insertSnippet: '<details>\n<summary>Toggle details</summary>\n\nHidden details and additional notes.\n</details>\n',
    category: 'Structure',
  },
  {
    id: 'privateDetail',
    title: 'Private Detail Block',
    description: 'Exclude sensitive text from AI scans',
    iconName: 'lock',
    shortcut: '/privateDetail',
    insertSnippet: '<privateDetail>\nConfidential details here (excluded from AI scans)\n</privateDetail>\n',
    category: 'Rich Blocks',
  },
  {
    id: 'checklist',
    title: 'Task Checklist',
    description: 'Interactive todo checkboxes',
    iconName: 'check-square',
    shortcut: '- [ ]',
    insertSnippet: '- [ ] Action item 1\n- [ ] Action item 2\n',
    category: 'Structure',
  },
  {
    id: 'bullet-list',
    title: 'Bullet List',
    description: 'Standard unordered bullet points',
    iconName: 'list',
    shortcut: '-',
    insertSnippet: '- Bullet point 1\n- Bullet point 2\n- Bullet point 3\n',
    category: 'Structure',
  },
  {
    id: 'numbered-list',
    title: 'Numbered List',
    description: 'Sequential ordered steps',
    iconName: 'list-ordered',
    shortcut: '1.',
    insertSnippet: '1. Step one\n2. Step two\n3. Step three\n',
    category: 'Structure',
  },
  {
    id: 'convert-bullet-list',
    title: 'Convert to Bullet List',
    description: 'Convert current line or selection to bullets',
    iconName: 'list',
    shortcut: '/to-bullet',
    insertSnippet: '__ACTION_CONVERT_LIST_BULLET__',
    category: 'Structure',
  },
  {
    id: 'convert-numbered-list',
    title: 'Convert to Numbered List',
    description: 'Convert current line or selection to numbered list',
    iconName: 'list-ordered',
    shortcut: '/to-numbered',
    insertSnippet: '__ACTION_CONVERT_LIST_ORDERED__',
    category: 'Structure',
  },
  {
    id: 'convert-task-list',
    title: 'Convert to Task Checklist',
    description: 'Convert current line or selection to tasks',
    iconName: 'check-square',
    shortcut: '/to-task',
    insertSnippet: '__ACTION_CONVERT_LIST_TASK__',
    category: 'Structure',
  },
  {
    id: 'quote',
    title: 'Blockquote',
    description: 'Indented quotation block',
    iconName: 'quote',
    shortcut: '>',
    insertSnippet: '> Write your quotation or insight here.\n',
    category: 'Structure',
  },
  {
    id: 'divider',
    title: 'Divider',
    description: 'Horizontal rule line',
    iconName: 'minus',
    shortcut: '---',
    insertSnippet: '\n---\n\n',
    category: 'Structure',
  },

  // 2. Rich Blocks
  {
    id: 'code-block',
    title: 'Code Block',
    description: 'Fenced code with syntax highlight',
    iconName: 'code-2',
    shortcut: '```',
    insertSnippet: '```typescript\n// Write your code here\nconst greeting = "Hello, WriterMD!";\nconsole.log(greeting);\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'datatable',
    title: 'Interactive Data Table',
    description: 'Sortable, filterable, paginated CSV/Markdown table',
    iconName: 'table-2',
    shortcut: '/datatable',
    insertSnippet: '```datatable\ntitle: Project Tracker\npageSize: 10\naggregate: sum\nComponent, Status, Progress\nMarkdown Parser, Completed, 100\nLive Charts, Completed, 100\nCalculators, In Progress, 85\nData Tables, Pending, 40\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'table-builder',
    title: 'Visual Table Builder',
    description: 'Interactive modal table designer',
    iconName: 'table-2',
    shortcut: '/table',
    insertSnippet: '__ACTION_OPEN_TABLE_BUILDER__',
    category: 'Rich Blocks',
  },
  {
    id: 'math-studio',
    title: 'Formula Studio',
    description: 'Interactive KaTeX equation builder',
    iconName: 'sigma',
    shortcut: '/math',
    insertSnippet: '__ACTION_OPEN_MATH_STUDIO__',
    category: 'Rich Blocks',
  },
  {
    id: 'chart',
    title: 'Interactive Chart',
    description: 'Line, pie, bar, radar, or scatter chart',
    iconName: 'bar-chart-2',
    shortcut: '/chart',
    insertSnippet: '```chart\ntype: line\ntitle: Monthly Growth\ncolor: #8257F5\nwidth: 2.5\nsmooth: true\narea: false\npoints: true\ndata:\n  Jan: 120\n  Feb: 185\n  Mar: 240\n  Apr: 310\n  May: 390\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'mermaid',
    title: 'Diagram / Flowchart',
    description: 'Mermaid flowchart, sequence, mindmap & Gantt',
    iconName: 'git-branch',
    shortcut: '/diagram',
    insertSnippet: '```mermaid\ngraph TD\n    A[Start] --> B{Decision}\n    B -->|Yes| C[Result 1]\n    B -->|No| D[Result 2]\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'calculator',
    title: 'Interactive Calculator',
    description: 'Sliders, inputs, and live safe math formulas',
    iconName: 'activity',
    shortcut: '/calculator',
    insertSnippet: '```calculator\ntitle: Startup Revenue Calculator\ncurrency: ₹\nlocale: en-IN\ninputs:\n  price: 499\n  customers: slider(0, 1000, 180, 10)\n  expenses: 5000\noutputs:\n  revenue: price * customers\n  profit: revenue - expenses\n  annual: revenue * 12\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'columns',
    title: 'Two-Column Layout',
    description: 'Side-by-side comparison or report columns',
    iconName: 'columns',
    shortcut: '/columns',
    insertSnippet: '::::columns{cols=2}\n:::metric{label="Load time" value="0.8s" delta="+12%"}\n:::\n:::metric{label="Offline support" value="100%"}\n:::\n::::\n',
    category: 'Rich Blocks',
  },
  {
    id: 'metric',
    title: 'Metric KPI Card',
    description: 'Highlight a key number and delta badge',
    iconName: 'activity',
    shortcut: '/metric',
    insertSnippet: ':::metric{label="Active Users" value="12,480" delta="+18%"}\n:::\n',
    category: 'Rich Blocks',
  },
  {
    id: 'tabs',
    title: 'Tabbed Content Block',
    description: 'Interactive multi-tab container',
    iconName: 'folder',
    shortcut: '/tabs',
    insertSnippet: '::::tabs\n:::tab{label="Overview"}\nSummary content goes here.\n:::\n:::tab{label="Details"}\nDetailed notes go here.\n:::\n::::\n',
    category: 'Rich Blocks',
  },
  {
    id: 'callout',
    title: 'Callout Block',
    description: 'GitHub-style note/tip callout',
    iconName: 'info',
    shortcut: '/callout',
    insertSnippet: '> [!NOTE]\n> Key highlight or contextual note.\n',
    category: 'Callouts',
  },
  {
    id: 'highlight',
    title: 'Text Highlight',
    description: 'Mark passage (==text==)',
    iconName: 'highlighter',
    shortcut: '/hl',
    insertSnippet: '====',
    cursorOffset: 2,
    category: 'Rich Blocks',
  },
  {
    id: 'yaml',
    title: 'YAML Front Matter',
    description: 'Document metadata header block',
    iconName: 'file-text',
    shortcut: '/yaml',
    insertSnippet: '---\ntitle: Document Title\ndate: ' + new Date().toISOString().slice(0, 10) + '\ntags: [Draft]\n---\n\n',
    category: 'Rich Blocks',
  },
  {
    id: 'api-json',
    title: 'API / JSON Mock',
    description: 'REST API mock JSON payload',
    iconName: 'code-2',
    shortcut: '/api',
    insertSnippet: '```json\n{\n  "status": 200,\n  "data": {\n    "message": "Success"\n  }\n}\n```\n',
    category: 'Rich Blocks',
  },
  {
    id: 'footnote',
    title: 'Footnote Reference',
    description: 'Numbered citation or note ([^1])',
    iconName: 'bookmark',
    shortcut: '/footnote',
    insertSnippet: '[^1]\n\n[^1]: Footnote description\n',
    category: 'Rich Blocks',
  },
  {
    id: 'bold',
    title: 'Bold Text',
    description: 'Strong text emphasis (**text**)',
    iconName: 'bold',
    shortcut: '/bold',
    insertSnippet: '****',
    cursorOffset: 2,
    category: 'Rich Blocks',
  },
  {
    id: 'italic',
    title: 'Italic Text',
    description: 'Slanted text emphasis (*text*)',
    iconName: 'italic',
    shortcut: '/italic',
    insertSnippet: '**',
    cursorOffset: 1,
    category: 'Rich Blocks',
  },
  {
    id: 'strike',
    title: 'Strikethrough',
    description: 'Strikethrough text (~~text~~)',
    iconName: 'strikethrough',
    shortcut: '/strike',
    insertSnippet: '~~~~',
    cursorOffset: 2,
    category: 'Rich Blocks',
  },
  {
    id: 'inline-code',
    title: 'Inline Code',
    description: 'Monospace code span (`code`)',
    iconName: 'code',
    shortcut: '/code',
    insertSnippet: '``',
    cursorOffset: 1,
    category: 'Rich Blocks',
  },
  {
    id: 'link',
    title: 'Web Link',
    description: 'Clickable hyperlink [text](url)',
    iconName: 'link',
    shortcut: '/link',
    insertSnippet: '[](https://)',
    cursorOffset: 1,
    category: 'Rich Blocks',
  },
  {
    id: 'private-inline',
    title: 'Private Shield Mask',
    description: 'Shield inline secrets, passwords, or PII from AI scans',
    iconName: 'shield',
    shortcut: '/private',
    insertSnippet: '<private></private>',
    cursorOffset: 9,
    category: 'Rich Blocks',
  },

  // 3. GitHub Callouts
  {
    id: 'callout-note',
    title: 'Note Callout',
    description: 'GitHub-style blue note box',
    iconName: 'info',
    shortcut: '/note',
    insertSnippet: '> [!NOTE]\n> Key context or background information.\n',
    category: 'Callouts',
  },
  {
    id: 'callout-tip',
    title: 'Tip Callout',
    description: 'Helpful advice or optimization tip',
    iconName: 'lightbulb',
    shortcut: '/tip',
    insertSnippet: '> [!TIP]\n> Pro-tip or best practice recommendation.\n',
    category: 'Callouts',
  },
  {
    id: 'callout-important',
    title: 'Important Callout',
    description: 'Essential requirement or must-read notice',
    iconName: 'alert-circle',
    shortcut: '/important',
    insertSnippet: '> [!IMPORTANT]\n> Crucial information to remember.\n',
    category: 'Callouts',
  },
  {
    id: 'callout-warning',
    title: 'Warning Callout',
    description: 'Cautionary advisory or breaking change',
    iconName: 'alert-triangle',
    shortcut: '/warning',
    insertSnippet: '> [!WARNING]\n> Breaking changes or potential hazards.\n',
    category: 'Callouts',
  },
  {
    id: 'callout-caution',
    title: 'Caution Callout',
    description: 'High-risk action warning',
    iconName: 'shield-alert',
    shortcut: '/caution',
    insertSnippet: '> [!CAUTION]\n> Danger of data loss or security risk.\n',
    category: 'Callouts',
  },

  // 4. Media & Tools
  {
    id: 'mimo',
    title: 'Mimo AI Companion',
    description: 'Ask Mimo, generate outlines or propose non-destructive diffs',
    iconName: 'sparkles',
    shortcut: '/mimo',
    insertSnippet: '__ACTION_OPEN_MIMO__',
    category: 'Media & Tools',
  },
  {
    id: 'image',
    title: 'Embed Image',
    description: 'Upload local image or embed URL',
    iconName: 'image',
    shortcut: '/image',
    insertSnippet: '__ACTION_OPEN_IMAGE_MODAL__',
    category: 'Media & Tools',
  },
  {
    id: 'date',
    title: 'Current Date',
    description: "Insert today's date formatted",
    iconName: 'calendar',
    shortcut: '/date',
    insertSnippet: '__ACTION_INSERT_DATE__',
    category: 'Media & Tools',
  },
  {
    id: 'time',
    title: 'Current Time',
    description: 'Insert current local timestamp',
    iconName: 'clock',
    shortcut: '/time',
    insertSnippet: '__ACTION_INSERT_TIME__',
    category: 'Media & Tools',
  },
  {
    id: 'format-markdown',
    title: 'Format Document',
    description: 'Normalize headings, lists, and align tables',
    iconName: 'sparkles',
    shortcut: '/format',
    insertSnippet: '__ACTION_FORMAT_DOCUMENT__',
    category: 'Media & Tools',
  },
];

export interface CaretCoords {
  left: number;
  top: number;
  bottom: number;
}

interface SlashCommandMenuProps {
  isOpen: boolean;
  selectedIndex: number;
  searchQuery: string;
  onSelect: (snippet: string) => void;
  onClose?: () => void;
  caretCoords?: CaretCoords | null;
}

export const SlashCommandMenu: React.FC<SlashCommandMenuProps> = React.memo(({
  isOpen,
  selectedIndex,
  searchQuery,
  onSelect,
  onClose,
  caretCoords,
}) => {
  const activeItemRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  const filteredCommands = COMMANDS.filter(cmd => 
    cmd.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cmd.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cmd.shortcut.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cmd.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Auto-scroll the selected item into view instantaneously (avoids queued smooth-scroll jank on key hold)
  useEffect(() => {
    const item = activeItemRef.current;
    const container = listContainerRef.current;
    if (!item || !container) return;

    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    const viewTop = container.scrollTop;
    const viewBottom = viewTop + container.clientHeight;

    if (itemTop < viewTop) {
      container.scrollTop = itemTop;
    } else if (itemBottom > viewBottom) {
      container.scrollTop = itemBottom - container.clientHeight;
    }
  }, [selectedIndex, filteredCommands.length]);

  if (!isOpen) return null;

  const normalizedSelectedIndex =
    filteredCommands.length > 0
      ? ((selectedIndex % filteredCommands.length) + filteredCommands.length) % filteredCommands.length
      : 0;

  // Compute cursor-anchored position
  const menuWidth = 300;
  const menuHeight = 280;

  let positionStyle: React.CSSProperties = {};
  if (caretCoords) {
    const isTopPlacement = (caretCoords.top - menuHeight) > 55;
    const top = isTopPlacement ? caretCoords.top - 8 : caretCoords.bottom + 8;
    const transform = isTopPlacement ? 'translateY(-100%)' : 'translateY(0)';
    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1000;
    const clampedLeft = Math.max(12, Math.min(windowWidth - menuWidth - 12, caretCoords.left));

    positionStyle = {
      position: 'fixed',
      left: `${clampedLeft}px`,
      top: `${top}px`,
      transform,
      width: `${menuWidth}px`,
    };
  }

  let lastCategory = '';

  return (
    <div 
      data-slash-menu="true" 
      style={caretCoords ? positionStyle : undefined}
      className={`z-50 select-none overflow-hidden rounded-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl flex flex-col p-1.5 animate-in fade-in zoom-in-95 duration-100 ${
        !caretCoords
          ? 'fixed bottom-14 left-4 right-4 sm:left-auto sm:right-auto sm:w-[300px] sm:bottom-16 sm:left-6'
          : ''
      }`}
    >
      {/* Sleek Minimal Header with Traffic Lights & Search Query */}
      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-neutral-100 dark:border-neutral-800/80 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 truncate">
            {searchQuery ? `"${searchQuery}"` : 'Insert Block'}
          </span>
          <span className="text-[10px] font-mono text-neutral-400 shrink-0">
            ({filteredCommands.length})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <kbd className="text-[9px] font-mono text-neutral-400 dark:text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded border border-neutral-200/60 dark:border-neutral-700/60">
            ESC
          </kbd>
          {onClose && (
            <button
              onClick={onClose}
              className="p-0.5 rounded text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Commands List - Categorized, Subtle Squarish Items */}
      <div 
        ref={listContainerRef} 
        className="max-h-60 overflow-y-auto overflow-x-hidden space-y-0.5 pr-0.5"
      >
        {filteredCommands.length === 0 ? (
          <div className="py-6 text-center text-xs text-neutral-400 dark:text-neutral-500">
            No matching blocks for "{searchQuery}"
          </div>
        ) : (
          filteredCommands.map((cmd, idx) => {
            const isSelected = idx === normalizedSelectedIndex;
            const showCategoryHeader = !searchQuery && cmd.category !== lastCategory;
            if (showCategoryHeader) {
              lastCategory = cmd.category;
            }

            return (
              <React.Fragment key={cmd.id}>
                {showCategoryHeader && (
                  <div className="px-2 pt-2 pb-0.5 text-[9px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500 font-semibold select-none">
                    {cmd.category}
                  </div>
                )}
                <div
                  data-slash-item="true"
                  data-selected={isSelected ? 'true' : 'false'}
                  ref={isSelected ? activeItemRef : undefined}
                  onClick={() => onSelect(cmd.insertSnippet)}
                  className={`w-full px-2 py-1.5 rounded-md flex items-center justify-between transition-colors cursor-pointer gap-2 ${
                    isSelected
                      ? 'bg-brand-500/15 dark:bg-brand-500/20 text-brand-600 dark:text-brand-300 ring-1 ring-brand-500/30 font-medium'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                  }`}
                >
                  <div className="flex items-center min-w-0 flex-1">
                    <div className="min-w-0 flex-1 pl-1">
                      <p className="text-xs truncate leading-tight font-medium">{cmd.title}</p>
                      <p className={`text-[10px] truncate leading-tight ${isSelected ? 'text-brand-600/80 dark:text-brand-300/80' : 'text-neutral-400 dark:text-neutral-500'}`}>
                        {cmd.description}
                      </p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 border ${
                    isSelected 
                      ? 'bg-brand-500/10 border-brand-500/30 text-brand-600 dark:text-brand-300 font-semibold' 
                      : 'bg-neutral-100 dark:bg-neutral-800/80 border-neutral-200/50 dark:border-neutral-700/50 text-neutral-500 dark:text-neutral-400'
                  }`}>
                    {cmd.shortcut}
                  </span>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>
    </div>
  );
});

SlashCommandMenu.displayName = 'SlashCommandMenu';

export const COMMANDS: CommandItem[] = FEATURE_FLAGS.mimo ? ALL_COMMANDS : ALL_COMMANDS.filter(c => c.id !== 'mimo');
