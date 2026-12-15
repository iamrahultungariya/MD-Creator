import type { ParsedTable } from '../../../utils/markdownTable';

export type TableAggregateMode = 'sum' | 'avg' | 'none';

export interface DataTableColumn {
  id: string;
  header: string;
  isNumeric: boolean;
}

export interface DataTableSpec {
  title?: string;
  pageSize: number;
  aggregate: TableAggregateMode;
  columns: DataTableColumn[];
  rows: Array<Record<string, string>>;
}

export type DataTableParseResult =
  | { ok: true; spec: DataTableSpec }
  | { ok: false; error: string };

function parseCsvLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((c) => c.trim());
  }

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parsePipeRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((c) => c.trim());
}

function isGfmSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  return /^\|?[\s:|-]+\|?$/.test(trimmed);
}

export function extractNumericValue(cell: string): number | null {
  const cleaned = cell.trim().replace(/^[₹$€£]\s*/, '').replace(/,/g, '').replace(/%$/, '');
  if (!cleaned || !/^-?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function buildColumnsAndRows(
  headers: string[],
  rawRows: string[][],
  title?: string,
  pageSize = 10,
  aggregate: TableAggregateMode = 'sum'
): DataTableSpec {
  const colIds = headers.map((h, idx) => h.trim() || `Column ${idx + 1}`);

  const rows = rawRows.map((cells) => {
    const row: Record<string, string> = {};
    for (let i = 0; i < colIds.length; i++) {
      row[`col_${i}`] = cells[i] ?? '';
    }
    return row;
  });

  const columns: DataTableColumn[] = colIds.map((header, idx) => {
    const key = `col_${idx}`;
    const nonEmpty = rows.map((r) => r[key]).filter((v) => v.trim() !== '');
    const isNumeric =
      nonEmpty.length > 0 && nonEmpty.every((v) => extractNumericValue(v) !== null);
    return { id: key, header, isNumeric };
  });

  return {
    title,
    pageSize,
    aggregate,
    columns,
    rows,
  };
}

/**
 * Parses a ```datatable fenced code block supporting optional config lines
 * (`title:`, `pageSize:`, `aggregate:`) followed by GFM pipe table, CSV, or TSV data.
 */
export function parseDataTableBlock(raw: string): DataTableParseResult {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let title: string | undefined;
  let pageSize = 10;
  let aggregate: TableAggregateMode = 'sum';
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
        if (key === 'title') title = val;
        else if (key === 'pagesize') {
          const n = Number.parseInt(val, 10);
          if (Number.isFinite(n) && n >= 1 && n <= 100) pageSize = n;
        } else if (key === 'aggregate') {
          const lower = val.toLowerCase();
          if (lower === 'sum' || lower === 'avg' || lower === 'none') {
            aggregate = lower;
          }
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
    return {
      ok: false,
      error: 'DataTable requires a header row and at least one data row (GFM pipe table, CSV, or TSV).',
    };
  }

  const isPipeTable = dataLines[0].includes('|');
  let headers: string[] = [];
  const bodyRows: string[][] = [];

  if (isPipeTable) {
    headers = parsePipeRow(dataLines[0]);
    for (let i = 1; i < dataLines.length; i++) {
      if (i === 1 && isGfmSeparatorLine(dataLines[i])) continue;
      bodyRows.push(parsePipeRow(dataLines[i]));
    }
  } else {
    const delimiter = dataLines[0].includes('\t') ? '\t' : ',';
    headers = parseCsvLine(dataLines[0], delimiter);
    for (let i = 1; i < dataLines.length; i++) {
      bodyRows.push(parseCsvLine(dataLines[i], delimiter));
    }
  }

  if (headers.length === 0 || bodyRows.length === 0) {
    return { ok: false, error: 'Could not extract table headers and rows.' };
  }

  return {
    ok: true,
    spec: buildColumnsAndRows(headers, bodyRows, title, pageSize, aggregate),
  };
}

export function parsedTableToDataTableSpec(
  table: ParsedTable,
  title?: string
): DataTableSpec {
  return buildColumnsAndRows(table.headers, table.rows, title, 10, 'sum');
}

export function serializeDataTableToCsv(
  columns: DataTableColumn[],
  rows: Array<Record<string, string>>
): string {
  const escape = (val: string) => {
    if (/[",\n\r]/.test(val)) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const headerLine = columns.map((c) => escape(c.header)).join(',');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escape(row[c.id] ?? '')).join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
}
