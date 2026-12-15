import type { ChartParseResult, ChartSeries, ChartStyleOptions, ChartType } from '../types';

const VALID_CHART_TYPES = new Set<ChartType>([
  'line',
  'area',
  'pie',
  'donut',
  'bar',
  'hbar',
  'radar',
  'scatter',
]);

export const DEFAULT_CHART_PALETTE = [
  '#8257F5',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
];

export const DEFAULT_CHART_STYLE: ChartStyleOptions = {
  color: '#8257F5',
  thickness: 2.5,
  smooth: true,
  area: false,
  points: true,
};

function parseBoolean(val: string, fallback: boolean): boolean {
  const lower = val.trim().toLowerCase();
  if (lower === 'true' || lower === 'yes' || lower === '1') return true;
  if (lower === 'false' || lower === 'no' || lower === '0') return false;
  return fallback;
}

function clampThickness(val: number): number {
  if (!Number.isFinite(val)) return DEFAULT_CHART_STYLE.thickness;
  return Math.min(8, Math.max(1, Math.round(val * 2) / 2));
}

function isValidColor(val: string): boolean {
  const trimmed = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed) ||
    /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/.test(trimmed) ||
    /^[a-zA-Z]{3,20}$/.test(trimmed);
}

/**
 * Expands single-line multi-key headers like `type: pie title: Expenses data: A: 10 B: 20`
 * into clean line-by-line `key: value` entries while leaving multi-line blocks intact.
 */
function preprocessChartLines(raw: string): string[] {
  const inputLines = raw.replace(/\r\n/g, '\n').split('\n');
  const result: string[] = [];

  for (const line of inputLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Split inline top-level keys if multiple appear on one line
    const expanded = trimmed.replace(
      /\s+(?=(?:type|title|color|colors|width|thickness|linewidth|smooth|area|points|series|data)\s*:)/gi,
      '\n'
    );
    for (const part of expanded.split('\n')) {
      if (part.trim()) result.push(part);
    }
  }

  return result;
}

/**
 * Parses a human-friendly ```chart block into a strict ChartSpec.
 * Supports multi-line indented `data:` entries, inline `data: A: 10, B: 20`,
 * and style options (`color`/`colors`, `width`/`thickness`, `smooth`, `area`, `points`).
 */
export function parseChartBlock(raw: string): ChartParseResult {
  const lines = preprocessChartLines(raw);
  let type: ChartType = 'line';
  let title: string | undefined;
  let seriesNames: string[] = [];
  let customColors: string[] = [];
  const style: ChartStyleOptions = { ...DEFAULT_CHART_STYLE };
  const labels: string[] = [];
  const rows: number[][] = [];
  let inDataSection = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!inDataSection) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx === -1) {
        return { ok: false, error: `Line ${i + 1}: expected "key: value" syntax.` };
      }

      const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
      const val = trimmed.slice(colonIdx + 1).trim();

      if (key === 'type') {
        const normalized = val.toLowerCase() as ChartType;
        if (!VALID_CHART_TYPES.has(normalized)) {
          return {
            ok: false,
            error: `Unsupported chart type "${val}". Supported: ${Array.from(VALID_CHART_TYPES).join(', ')}.`,
          };
        }
        type = normalized;
        if (type === 'area') style.area = true;
      } else if (key === 'title') {
        title = val.replace(/^["']|["']$/g, '');
      } else if (key === 'color' || key === 'colors') {
        const list = val
          .split(',')
          .map((c) => c.trim())
          .filter(isValidColor);
        if (list.length > 0) {
          style.color = list[0];
          customColors = list;
        }
      } else if (key === 'thickness' || key === 'width' || key === 'linewidth') {
        style.thickness = clampThickness(Number.parseFloat(val));
      } else if (key === 'smooth') {
        style.smooth = parseBoolean(val, style.smooth);
      } else if (key === 'area') {
        style.area = parseBoolean(val, style.area);
      } else if (key === 'points') {
        style.points = parseBoolean(val, style.points);
      } else if (key === 'series') {
        seriesNames = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (key === 'data') {
        inDataSection = true;
        if (val) {
          // Support inline `data: Dev: 45, Marketing: 25` OR `data: Dev: 45 Marketing: 25`
          const pairRegex = /([A-Za-z0-9_.\-/& ]+?)\s*:\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)*)/g;
          let match: RegExpExecArray | null;
          while ((match = pairRegex.exec(val)) !== null) {
            const label = match[1].trim().replace(/^,\s*/, '');
            const nums = match[2]
              .split(',')
              .map((n) => Number.parseFloat(n.trim()))
              .filter((n) => Number.isFinite(n));
            if (label && nums.length > 0) {
              labels.push(label);
              rows.push(nums);
            }
          }
        }
      }
      continue;
    }

    // Inside `data:` block
    const cleanEntry = trimmed.replace(/^-\s+/, '');
    const colonIdx = cleanEntry.indexOf(':');
    if (colonIdx === -1) {
      return { ok: false, error: `Line ${i + 1}: expected "Label: value" inside data block.` };
    }

    const label = cleanEntry.slice(0, colonIdx).trim().replace(/^["']|["']$/g, '');
    const valueText = cleanEntry.slice(colonIdx + 1).trim();
    const nums = valueText
      .split(',')
      .map((part) => Number.parseFloat(part.trim()));

    if (!label || nums.length === 0 || nums.some((n) => !Number.isFinite(n))) {
      return { ok: false, error: `Line ${i + 1}: invalid numeric value for "${label || 'item'}".` };
    }

    labels.push(label);
    rows.push(nums);
  }

  if (labels.length === 0) {
    return { ok: false, error: 'Chart requires at least one data point under "data:".' };
  }

  const seriesCount = Math.max(...rows.map((r) => r.length));
  const series: ChartSeries[] = Array.from({ length: seriesCount }, (_, idx) => ({
    name: seriesNames[idx] || (seriesCount === 1 ? title || 'Value' : `Series ${idx + 1}`),
    values: rows.map((r) => r[idx] ?? 0),
    color:
      customColors[idx] ||
      (idx === 0 ? style.color : DEFAULT_CHART_PALETTE[idx % DEFAULT_CHART_PALETTE.length]),
  }));

  return {
    ok: true,
    spec: {
      type,
      title,
      labels,
      series,
      style,
    },
  };
}

/**
 * Updates or inserts style keys (`color`, `thickness`, `smooth`, `area`, `points`)
 * inside a ```chart block before `data:` while preserving user data & comments.
 */
export function updateChartStyleInSource(
  raw: string,
  updates: Partial<ChartStyleOptions>
): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const styleKeys: Array<keyof ChartStyleOptions> = [
    'color',
    'thickness',
    'smooth',
    'area',
    'points',
  ];

  const remaining = new Map<string, string>();
  for (const k of styleKeys) {
    if (updates[k] !== undefined) {
      remaining.set(k, String(updates[k]));
    }
  }

  const out: string[] = [];
  let insertedBeforeData = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx !== -1) {
      const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
      if (key === 'data' && !insertedBeforeData) {
        for (const [k, v] of remaining.entries()) {
          out.push(`${k}: ${v}`);
        }
        remaining.clear();
        insertedBeforeData = true;
      } else if (remaining.has(key)) {
        out.push(`${key}: ${remaining.get(key)}`);
        remaining.delete(key);
        continue;
      }
    }
    out.push(line);
  }

  if (remaining.size > 0) {
    for (const [k, v] of remaining.entries()) {
      out.push(`${k}: ${v}`);
    }
  }

  return out.join('\n');
}
