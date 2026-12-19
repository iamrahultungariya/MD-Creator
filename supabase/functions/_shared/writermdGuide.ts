// Shared WriterMD MCP Guide & Block Validator
// Derived directly from WriterMD's live-blocks parsers:
//   - src/features/live-blocks/charts/chartParser.ts
//   - src/features/live-blocks/calculator/calculatorParser.ts
//   - src/features/live-blocks/tables/tableDataParser.ts
//   - src/features/live-blocks/layouts/remarkLiveLayouts.ts
// Keep in sync with those parsers; verified by tests/services/mcpPhase23.test.ts.

export type GuideTopic = 'overview' | 'chart' | 'calculator' | 'datatable' | 'layout' | 'mermaid' | 'editing';
export type ValidatableBlockType = 'chart' | 'calculator' | 'datatable' | 'layout' | 'mermaid';

export interface BlockValidationResult {
  valid: boolean;
  type: ValidatableBlockType;
  errors: string[];
  warnings: string[];
  summary?: Record<string, unknown>;
}

const VALID_CHART_TYPES = new Set(['line', 'area', 'pie', 'donut', 'bar', 'hbar', 'radar', 'scatter']);
const SUPPORTED_LAYOUT_DIRECTIVES = new Set(['columns', 'metric', 'tabs', 'tab', 'details', 'progress']);
const MERMAID_HEADER_RE = /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|stateDiagram-v2|erDiagram|journey|gantt|pie|gitGraph|mindmap|timeline|quadrantChart|requirementDiagram|xychart-beta)\b/;

export const WRITERMD_GUIDES: Record<GuideTopic, string> = {
  overview: `# WriterMD MCP Guide

Available tools (18):
1. list_documents(limit?, offset?, tag?, request_id?) — Browse eligible WriterMD documents (title, doc_id, snippet, tags, updated_at). Default limit: 200 (max 500).
2. search_documents(query, request_id?) — Keyword search across eligible titles, snippets, and full local document bodies (up to 200 matches).
3. find_related_docs(doc_id?, topic?, limit?, request_id?) — Rank related eligible documents by tag, title, and snippet keyword overlap.
4. get_document_outline(doc_id, request_id?) — Headings, hierarchy, word count, section IDs, and unique interactive block IDs (blk_1, blk_2, ...) WITHOUT reading full body text.
5. search_inside_document(doc_id, query, context_lines?, request_id?) — Search inside a single document returning line numbers, enclosing heading, and surrounding context lines (±0..6).
6. read_multiple_documents(docs, request_id?) — Batch read up to 15 documents in ONE approval request with per-doc Smart Context Mode (metadata, outline, snippet, section, full).
7. request_document_read(doc_id, sections?, mode?) — Read a document or specific heading sections with Smart Context Mode (metadata, outline, snippet, section, full).
8. read_document(request_id) — Retrieve live content for an approved read request_id, including SHA-256 version_hash.
9. create_document(title, content) — Propose creating a new local document.
10. add_to_document(doc_id, position, content) — Add Markdown to the beginning (after YAML frontmatter) or end of a document.
11. insert_live_block(doc_id, type, code, position?) — One-shot validated insert for chart, calculator, datatable, layout, or mermaid blocks.
12. edit_live_block(doc_id, base_version_hash, block_id, type, code) — Update an existing interactive block by its block_id from get_document_outline. Validates syntax BEFORE notifying the user.
13. propose_document_edits(doc_id, base_version_hash, edits) — Propose heading-scoped before/after edits verified against the document's SHA-256 version_hash.
14. move_to_trash(doc_id) — Move a single document to Trash (requires allow_trash permission + explicit approval). Permanent delete is never available.
15. get_request_status(request_id) — Check pending/approved/rejected/expired/consumed/conflict status.
16. get_document_link(doc_id) — Return direct WriterMD editor URL.
17. get_writermd_guide(topic) — Syntax guide for: overview, chart, calculator, datatable, layout, mermaid, editing.
18. validate_writermd_block(type, code) — Validate a chart, calculator, datatable, layout, or mermaid block before proposing it.

Smart Context Mode (supported on request_document_read & read_multiple_documents):
- metadata: Title, ID, tags, word count, version_hash
- outline: Headings, section IDs, live block IDs, word count
- snippet: Short relevant excerpt
- section: Selected heading sections
- full: Entire document

Approval workflow:
- Every read and write request requires explicit approval inside the user's open WriterMD tab (via /mcp or the global corner toast).
- Optional "Trust reads (15m)" per connection auto-approves list, search, related, outline, in-doc search, batch read, and read requests for 15 minutes.
- Write actions (create, add, insert_live_block, edit_live_block, propose_document_edits, move_to_trash) ALWAYS require manual user approval.
- Requests expire after 10 minutes. Permanent delete is never available over MCP.`,

  editing: `# WriterMD Safe Editing Rules

1. Discover docs with list_documents, search_documents, or find_related_docs.
2. For large docs, call get_document_outline or search_inside_document first to save tokens and locate exact section/block IDs.
3. For multiple docs, use read_multiple_documents to batch up to 15 reads into a single approval.
4. Always obtain the current \`version_hash\` (SHA-256) before editing and pass it as \`base_version_hash\`.
5. To update an existing chart, calculator, datatable, layout, or mermaid block, use \`edit_live_block(doc_id, base_version_hash, block_id, type, code)\` instead of rewriting the whole section.
6. To add a new interactive block, prefer \`insert_live_block(doc_id, type, code, position)\` — it validates syntax before notifying the user.
7. When using \`add_to_document\` or \`insert_live_block\` with \`position: "beginning"\`, WriterMD automatically inserts content AFTER any YAML frontmatter (\`--- ... ---\`).`,

  chart: `# WriterMD \`\`\`chart\`\`\` Block Syntax

Supported chart types: line, area, pie, donut, bar, hbar, radar, scatter

Optional header keys (before \`data:\`):
- \`type\`: Chart type (default: line)
- \`title\`: Chart title string
- \`color\` / \`colors\`: Hex (#8257F5), rgb(...), or CSS color name(s), comma-separated
- \`thickness\` / \`width\` / \`linewidth\`: 1 to 8
- \`smooth\`: true | false
- \`area\`: true | false
- \`points\`: true | false
- \`series\`: Comma-separated series names for multi-series charts

Data section:
- Must begin with \`data:\`
- Multi-line entries: \`Label: 120\` or \`Label: 120, 95\` (comma-separated for multi-series)
- Inline entries are also supported: \`data: Dev: 45, Marketing: 25\`

Example:
\`\`\`chart
type: bar
title: Monthly Expenses
color: #8257F5
data:
  Jan: 4200
  Feb: 3800
  Mar: 5100
\`\`\``,

  calculator: `# WriterMD \`\`\`calculator\`\`\` Block Syntax

Root keys (before \`inputs:\`):
- \`title\`: Calculator title
- \`subtitle\` / \`description\`: Optional subtitle
- \`currency\`: Symbol such as ₹, $, €, £ (default: ₹; use \`none\` for plain numbers)
- \`locale\`: Intl locale (default: en-IN)
- \`layout\`: split | stacked (default: split)
- \`showReset\`: true | false
- \`showSave\`: true | false

\`inputs:\` section (identifier keys matching \`^[a-zA-Z_][a-zA-Z0-9_]*$\`):
- Plain number: \`price: 1000\`
- \`number(default, min?, max?, step?)\`
- \`percent(default, min?, max?, step?)\`
- \`slider(min, max, default, step?)\`
- \`select(Label=1, Label2=2)\` or \`select(10, 20, 30)\`
- \`toggle(true|false)\`
- Optional custom label suffix: \`| label: Display Name\`

\`outputs:\` section:
- \`key: expression | currency|percent|number | highlight | label: Display Name\`

Example:
\`\`\`calculator
title: SaaS Profit Estimator
currency: $
locale: en-US
inputs:
  users: slider(10, 1000, 100, 10) | label: Active Users
  price: number(29, 5, 500, 1) | label: Monthly Price
  churn: percent(5, 0, 50, 0.5)
outputs:
  mrr: users * price | currency | highlight | label: Monthly Revenue
  net_mrr: users * price * (1 - churn / 100) | currency | label: Retained MRR
\`\`\``,

  datatable: `# WriterMD \`\`\`datatable\`\`\` Block Syntax

Optional config keys (before table data):
- \`title\`: Table title
- \`pageSize\`: 1 to 100 (default: 10)
- \`aggregate\`: sum | avg | none (default: sum)

Data formats supported (at least 1 header row + 1 data row):
1. GFM pipe table
2. CSV (comma-separated)
3. TSV (tab-separated)

Example:
\`\`\`datatable
title: Q1 Revenue
pageSize: 10
aggregate: sum
| Month | Revenue | Growth |
| --- | --- | --- |
| Jan | 12000 | 12% |
| Feb | 15400 | 28% |
\`\`\``,

  layout: `# WriterMD Smart Layout Directives

Supported directives (remark-directive syntax):
- \`:::columns{cols="2"}\` ... \`:::\` (outer container)
- \`:::metric{label="MRR" value="$12,400" delta="+18%" status="up"}\` ... \`:::\`
- \`:::tabs\` containing \`:::tab{title="Overview"}\` ... \`:::\` (outer container)
- \`:::details{title="More info"}\` ... \`:::\`
- \`:::progress{label="Launch" value="75"}\` ... \`:::\`

Note: WriterMD automatically normalizes nested 3-colon containers (\`:::tabs\`/\`:::tab\`, \`:::columns\`/\`:::metric\`).

Example:
:::columns{cols="2"}
:::metric{label="Users" value="1,240" delta="+14%"}
:::
:::metric{label="Revenue" value="$8,900" delta="+9%"}
:::
:::`,

  mermaid: `# WriterMD \`\`\`mermaid\`\`\` Diagram Syntax

Supported diagram headers:
flowchart, graph, sequenceDiagram, classDiagram, stateDiagram, stateDiagram-v2, erDiagram, journey, gantt, pie, gitGraph, mindmap, timeline, quadrantChart, requirementDiagram, xychart-beta

Example:
\`\`\`mermaid
flowchart LR
  A[User Request] --> B[Approval in WriterMD]
  B --> C[Local IndexedDB Update]
\`\`\``,
};

function isValidColor(val: string): boolean {
  const trimmed = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed) ||
    /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/.test(trimmed) ||
    /^[a-zA-Z]{3,20}$/.test(trimmed);
}

function validateChart(raw: string): BlockValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const inputLines = raw.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];
  for (const line of inputLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const expanded = trimmed.replace(
      /\s+(?=(?:type|title|color|colors|width|thickness|linewidth|smooth|area|points|series|data)\s*:)/gi,
      '\n',
    );
    for (const part of expanded.split('\n')) {
      if (part.trim()) lines.push(part);
    }
  }

  let type = 'line';
  let inData = false;
  let dataCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!inData) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx === -1) {
        errors.push(`Line ${i + 1}: expected "key: value" syntax.`);
        continue;
      }
      const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
      const val = trimmed.slice(colonIdx + 1).trim();

      if (key === 'type') {
        const normalized = val.toLowerCase();
        if (!VALID_CHART_TYPES.has(normalized)) {
          errors.push(`Unsupported chart type "${val}". Supported: ${Array.from(VALID_CHART_TYPES).join(', ')}.`);
        } else {
          type = normalized;
        }
      } else if (key === 'color' || key === 'colors') {
        const invalid = val.split(',').map((c) => c.trim()).filter((c) => c && !isValidColor(c));
        if (invalid.length > 0) {
          warnings.push(`Ignored invalid color value(s): ${invalid.join(', ')}.`);
        }
      } else if (key === 'data') {
        inData = true;
        if (val) {
          const pairRegex = /([A-Za-z0-9_.\-/& ]+?)\s*:\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)*)/g;
          while (pairRegex.exec(val) !== null) {
            dataCount++;
          }
        }
      }
      continue;
    }

    const cleanEntry = trimmed.replace(/^-\s+/, '');
    const colonIdx = cleanEntry.indexOf(':');
    if (colonIdx === -1) {
      errors.push(`Line ${i + 1}: expected "Label: value" inside data block.`);
      continue;
    }
    const label = cleanEntry.slice(0, colonIdx).trim().replace(/^["']|["']$/g, '');
    const valueText = cleanEntry.slice(colonIdx + 1).trim();
    const nums = valueText.split(',').map((part) => Number.parseFloat(part.trim()));
    if (!label || nums.length === 0 || nums.some((n) => !Number.isFinite(n))) {
      errors.push(`Line ${i + 1}: invalid numeric value for "${label || 'item'}".`);
      continue;
    }
    dataCount++;
  }

  if (dataCount === 0) {
    errors.push('Chart requires at least one data point under "data:".');
  }

  return {
    valid: errors.length === 0,
    type: 'chart',
    errors,
    warnings,
    summary: errors.length === 0 ? { chartType: type, dataPoints: dataCount } : undefined,
  };
}

function validateCalculator(raw: string): BlockValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let section: 'root' | 'inputs' | 'outputs' = 'root';
  let inputCount = 0;
  let outputCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      errors.push(`Line ${i + 1}: expected "key: value" syntax.`);
      continue;
    }
    const key = trimmed.slice(0, colonIdx).trim();
    const lowerKey = key.toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();

    if (lowerKey === 'inputs' && !val) {
      section = 'inputs';
      continue;
    }
    if (lowerKey === 'outputs' && !val) {
      section = 'outputs';
      continue;
    }
    if (section === 'root') continue;

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
      errors.push(`Line ${i + 1}: invalid identifier "${key}".`);
      continue;
    }

    if (section === 'inputs') {
      const mainExpr = val.split('|')[0].trim();
      const validInput =
        /^toggle\(\s*(true|false|yes|no|1|0)\s*\)$/i.test(mainExpr) ||
        /^percent\(\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)?)?\s*\)$/i.test(mainExpr) ||
        /^number\(\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)?)?\s*\)$/i.test(mainExpr) ||
        /^slider\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)$/i.test(mainExpr) ||
        /^select\(.+\)$/i.test(mainExpr) ||
        Number.isFinite(Number.parseFloat(mainExpr));
      if (!validInput) {
        errors.push(`Line ${i + 1}: invalid input definition for "${key}".`);
        continue;
      }
      inputCount++;
    } else if (section === 'outputs') {
      const expr = val.split('|')[0].trim();
      if (!expr) {
        errors.push(`Line ${i + 1}: missing formula for "${key}".`);
        continue;
      }
      outputCount++;
    }
  }

  if (inputCount === 0) errors.push('Calculator requires at least one entry under "inputs:".');
  if (outputCount === 0) errors.push('Calculator requires at least one formula under "outputs:".');

  return {
    valid: errors.length === 0,
    type: 'calculator',
    errors,
    warnings,
    summary: errors.length === 0 ? { inputs: inputCount, outputs: outputCount } : undefined,
  };
}

function validateDataTable(raw: string): BlockValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const dataLines: string[] = [];
  let inData = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (!inData) {
      const metaMatch = /^(title|pageSize|aggregate)\s*:\s*(.+)$/i.exec(trimmed);
      if (metaMatch) {
        const key = metaMatch[1].toLowerCase();
        const val = metaMatch[2].trim().replace(/^["']|["']$/g, '');
        if (key === 'pagesize') {
          const n = Number.parseInt(val, 10);
          if (!Number.isFinite(n) || n < 1 || n > 100) {
            warnings.push('pageSize should be between 1 and 100.');
          }
        } else if (key === 'aggregate' && !['sum', 'avg', 'none'].includes(val.toLowerCase())) {
          warnings.push('aggregate should be "sum", "avg", or "none".');
        }
        continue;
      }
      if (/^data\s*:$/i.test(trimmed)) {
        inData = true;
        continue;
      }
    }
    inData = true;
    dataLines.push(line);
  }

  if (dataLines.length < 2) {
    errors.push('DataTable requires a header row and at least one data row (GFM pipe table, CSV, or TSV).');
  } else {
    const isPipe = dataLines[0].includes('|');
    const bodyRows = isPipe
      ? dataLines.slice(1).filter((l, idx) => !(idx === 0 && /^\|?[\s:|-]+\|?$/.test(l.trim())))
      : dataLines.slice(1);
    if (bodyRows.length === 0) {
      errors.push('Could not extract table body rows.');
    }
  }

  return {
    valid: errors.length === 0,
    type: 'datatable',
    errors,
    warnings,
  };
}

function validateLayout(raw: string): BlockValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let openCount = 0;
  let closeCount = 0;
  const usedDirectives: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const openMatch = /^:{3,4}([a-zA-Z][\w-]*)(?:\{[^}]*\})?\s*$/.exec(trimmed);
    if (openMatch) {
      const name = openMatch[1];
      if (!SUPPORTED_LAYOUT_DIRECTIVES.has(name)) {
        errors.push(`Line ${i + 1}: unsupported layout directive "${name}". Supported: ${Array.from(SUPPORTED_LAYOUT_DIRECTIVES).join(', ')}.`);
      } else {
        usedDirectives.push(name);
      }
      openCount++;
      continue;
    }
    if (/^:{3,4}\s*$/.test(trimmed)) {
      closeCount++;
    }
  }

  if (openCount === 0) {
    errors.push('No supported layout directives found (e.g. :::columns, :::metric, :::tabs, :::tab, :::details, :::progress).');
  }
  if (openCount !== closeCount) {
    errors.push(`Unbalanced directive fences: ${openCount} opened, ${closeCount} closed.`);
  }

  return {
    valid: errors.length === 0,
    type: 'layout',
    errors,
    warnings,
    summary: errors.length === 0 ? { directives: usedDirectives } : undefined,
  };
}

function validateMermaid(raw: string): BlockValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%'));

  if (lines.length === 0) {
    errors.push('Mermaid diagram is empty.');
    return { valid: false, type: 'mermaid', errors, warnings };
  }

  if (!MERMAID_HEADER_RE.test(lines[0])) {
    errors.push(
      `Unsupported or missing Mermaid diagram header "${lines[0]}". Expected flowchart, graph, sequenceDiagram, classDiagram, stateDiagram-v2, erDiagram, pie, gantt, mindmap, timeline, etc.`,
    );
  }
  if (lines.length < 2) {
    warnings.push('Diagram has only a header line and no body statements yet.');
  }

  return {
    valid: errors.length === 0,
    type: 'mermaid',
    errors,
    warnings,
  };
}

export function getWriterMdGuide(topic: string): { ok: true; topic: GuideTopic; content: string } | { ok: false; error: string } {
  const normalized = (topic || 'overview').trim().toLowerCase() as GuideTopic;
  if (!(normalized in WRITERMD_GUIDES)) {
    return {
      ok: false,
      error: `Unknown guide topic "${topic}". Valid topics: ${Object.keys(WRITERMD_GUIDES).join(', ')}.`,
    };
  }
  return { ok: true, topic: normalized, content: WRITERMD_GUIDES[normalized] };
}

export function validateWriterMdBlock(type: string, code: string): BlockValidationResult {
  const normalized = (type || '').trim().toLowerCase() as ValidatableBlockType;
  const cleaned = String(code ?? '')
    .replace(/^```[a-zA-Z0-9_-]*\s*\r?\n/, '')
    .replace(/\r?\n```\s*$/, '');

  switch (normalized) {
    case 'chart':
      return validateChart(cleaned);
    case 'calculator':
      return validateCalculator(cleaned);
    case 'datatable':
      return validateDataTable(cleaned);
    case 'layout':
      return validateLayout(cleaned);
    case 'mermaid':
      return validateMermaid(cleaned);
    default:
      return {
        valid: false,
        type: 'chart',
        errors: [`Unsupported block type "${type}". Supported: chart, calculator, datatable, layout, mermaid.`],
        warnings: [],
      };
  }
}
