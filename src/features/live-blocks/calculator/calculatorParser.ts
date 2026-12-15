export interface CalculatorSelectOption {
  label: string;
  value: number;
}

export type CalculatorInputField =
  | {
      kind: 'number';
      key: string;
      label: string;
      defaultValue: number;
      min?: number;
      max?: number;
      step?: number;
    }
  | {
      kind: 'percent';
      key: string;
      label: string;
      defaultValue: number;
      min: number;
      max: number;
      step: number;
    }
  | {
      kind: 'slider';
      key: string;
      label: string;
      min: number;
      max: number;
      defaultValue: number;
      step: number;
    }
  | {
      kind: 'select';
      key: string;
      label: string;
      options: CalculatorSelectOption[];
      defaultValue: number;
    }
  | {
      kind: 'toggle';
      key: string;
      label: string;
      defaultValue: number; // 1 = true, 0 = false
    };

export type CalculatorOutputFormat = 'currency' | 'percent' | 'number';

export interface CalculatorOutputField {
  key: string;
  label: string;
  expression: string;
  format: CalculatorOutputFormat;
  highlight?: boolean;
}

export interface CalculatorSpec {
  title?: string;
  subtitle?: string;
  currency: string;
  locale: string;
  layout: 'split' | 'stacked';
  showReset: boolean;
  showSave: boolean;
  inputs: CalculatorInputField[];
  outputs: CalculatorOutputField[];
}

export type CalculatorParseResult =
  | { ok: true; spec: CalculatorSpec }
  | { ok: false; error: string };

function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseBool(val: string, fallback: boolean): boolean {
  const lower = val.trim().toLowerCase();
  if (lower === 'true' || lower === 'yes' || lower === '1') return true;
  if (lower === 'false' || lower === 'no' || lower === '0') return false;
  return fallback;
}

function parseInputDefinition(key: string, rawVal: string): CalculatorInputField | null {
  const trimmed = rawVal.trim();

  // Optional custom label suffix: `slider(0, 100, 50) | label: Active Users`
  let mainExpr = trimmed;
  let customLabel: string | undefined;
  const pipeIdx = trimmed.indexOf('|');
  if (pipeIdx !== -1) {
    mainExpr = trimmed.slice(0, pipeIdx).trim();
    const metaPart = trimmed.slice(pipeIdx + 1).trim();
    const labelMatch = /^label\s*:\s*(.+)$/i.exec(metaPart);
    if (labelMatch) {
      customLabel = labelMatch[1].trim().replace(/^["']|["']$/g, '');
    }
  }

  const label = customLabel || humanizeKey(key);

  // toggle(true|false)
  const toggleMatch = /^toggle\(\s*(true|false|yes|no|1|0)\s*\)$/i.exec(mainExpr);
  if (toggleMatch) {
    const isOn = parseBool(toggleMatch[1], false);
    return {
      kind: 'toggle',
      key,
      label,
      defaultValue: isOn ? 1 : 0,
    };
  }

  // percent(default, min?, max?, step?)
  const percentMatch = /^percent\(\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?)?\s*\)$/i.exec(
    mainExpr
  );
  if (percentMatch) {
    const def = Number.parseFloat(percentMatch[1]);
    const min = percentMatch[2] ? Number.parseFloat(percentMatch[2]) : 0;
    const max = percentMatch[3] ? Number.parseFloat(percentMatch[3]) : 100;
    const step = percentMatch[4] ? Math.max(0.01, Number.parseFloat(percentMatch[4])) : 1;
    return {
      kind: 'percent',
      key,
      label,
      min: Math.min(min, max),
      max: Math.max(min, max),
      defaultValue: def,
      step,
    };
  }

  // number(default, min?, max?, step?)
  const numberFnMatch = /^number\(\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?)?\s*\)$/i.exec(
    mainExpr
  );
  if (numberFnMatch) {
    return {
      kind: 'number',
      key,
      label,
      defaultValue: Number.parseFloat(numberFnMatch[1]),
      min: numberFnMatch[2] ? Number.parseFloat(numberFnMatch[2]) : undefined,
      max: numberFnMatch[3] ? Number.parseFloat(numberFnMatch[3]) : undefined,
      step: numberFnMatch[4] ? Number.parseFloat(numberFnMatch[4]) : undefined,
    };
  }

  // slider(min, max, default, step?)
  const sliderMatch = /^slider\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?\s*\)$/i.exec(
    mainExpr
  );
  if (sliderMatch) {
    const min = Number.parseFloat(sliderMatch[1]);
    const max = Number.parseFloat(sliderMatch[2]);
    const def = Number.parseFloat(sliderMatch[3]);
    const step = sliderMatch[4]
      ? Math.max(0.0001, Number.parseFloat(sliderMatch[4]))
      : Math.max(1, Math.round(((max - min) / 100) * 100) / 100 || 1);
    return {
      kind: 'slider',
      key,
      label,
      min: Math.min(min, max),
      max: Math.max(min, max),
      defaultValue: Math.min(Math.max(def, Math.min(min, max)), Math.max(min, max)),
      step,
    };
  }

  // select(Label=1, Label2=2) or select(10, 20, 30)
  const selectMatch = /^select\((.+)\)$/i.exec(mainExpr);
  if (selectMatch) {
    const options: CalculatorSelectOption[] = selectMatch[1]
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const eq = item.indexOf('=');
        if (eq !== -1) {
          const optLabel = item.slice(0, eq).trim();
          const value = Number.parseFloat(item.slice(eq + 1).trim());
          return Number.isFinite(value) ? { label: optLabel, value } : null;
        }
        const value = Number.parseFloat(item);
        return Number.isFinite(value) ? { label: item, value } : null;
      })
      .filter((x): x is CalculatorSelectOption => x !== null);

    if (options.length === 0) return null;
    return {
      kind: 'select',
      key,
      label,
      options,
      defaultValue: options[0].value,
    };
  }

  // Plain numeric value
  const num = Number.parseFloat(mainExpr);
  if (!Number.isFinite(num)) return null;
  return {
    kind: 'number',
    key,
    label,
    defaultValue: num,
  };
}

function parseOutputDefinition(key: string, rawVal: string): CalculatorOutputField | null {
  const parts = rawVal.split('|').map((p) => p.trim());
  const expression = parts[0];
  if (!expression) return null;

  const lowerKey = key.toLowerCase();
  let format: CalculatorOutputFormat =
    lowerKey.includes('margin') || lowerKey.includes('rate') || lowerKey.includes('percent')
      ? 'percent'
      : lowerKey.includes('count') || lowerKey.includes('ratio') || lowerKey.includes('months')
      ? 'number'
      : 'currency';
  let highlight = false;
  let label = humanizeKey(key);

  for (let i = 1; i < parts.length; i++) {
    const flag = parts[i].toLowerCase();
    if (flag === 'currency' || flag === 'percent' || flag === 'number') {
      format = flag;
    } else if (flag === 'highlight' || flag === 'primary') {
      highlight = true;
    } else if (flag.startsWith('label:')) {
      label = parts[i].slice(parts[i].indexOf(':') + 1).trim().replace(/^["']|["']$/g, '') || label;
    }
  }

  return { key, label, expression, format, highlight };
}

export function parseCalculatorBlock(raw: string): CalculatorParseResult {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let title: string | undefined;
  let subtitle: string | undefined;
  let currency = '₹';
  let locale = 'en-IN';
  let layout: 'split' | 'stacked' = 'split';
  let showReset = true;
  let showSave = true;
  const inputs: CalculatorInputField[] = [];
  const outputs: CalculatorOutputField[] = [];
  let section: 'root' | 'inputs' | 'outputs' = 'root';

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      return { ok: false, error: `Line ${i + 1}: expected "key: value" syntax.` };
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

    if (section === 'root') {
      if (lowerKey === 'title') {
        title = val.replace(/^["']|["']$/g, '');
      } else if (lowerKey === 'subtitle' || lowerKey === 'description') {
        subtitle = val.replace(/^["']|["']$/g, '');
      } else if (lowerKey === 'currency') {
        const clean = val.replace(/^["']|["']$/g, '');
        currency = clean.toLowerCase() === 'none' ? '' : clean;
      } else if (lowerKey === 'locale') {
        locale = val.replace(/^["']|["']$/g, '') || 'en-IN';
      } else if (lowerKey === 'layout') {
        layout = val.toLowerCase() === 'stacked' ? 'stacked' : 'split';
      } else if (lowerKey === 'showreset') {
        showReset = parseBool(val, true);
      } else if (lowerKey === 'showsave') {
        showSave = parseBool(val, true);
      }
      continue;
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
      return { ok: false, error: `Line ${i + 1}: invalid identifier "${key}".` };
    }

    if (section === 'inputs') {
      const parsedField = parseInputDefinition(key, val);
      if (!parsedField) {
        return { ok: false, error: `Line ${i + 1}: invalid input definition for "${key}".` };
      }
      inputs.push(parsedField);
      continue;
    }

    if (section === 'outputs') {
      const parsedOut = parseOutputDefinition(key, val);
      if (!parsedOut) {
        return { ok: false, error: `Line ${i + 1}: missing formula for "${key}".` };
      }
      outputs.push(parsedOut);
    }
  }

  if (inputs.length === 0) {
    return { ok: false, error: 'Calculator requires at least one entry under "inputs:".' };
  }
  if (outputs.length === 0) {
    return { ok: false, error: 'Calculator requires at least one formula under "outputs:".' };
  }

  return {
    ok: true,
    spec: {
      title,
      subtitle,
      currency,
      locale,
      layout,
      showReset,
      showSave,
      inputs,
      outputs,
    },
  };
}

/**
 * Updates default input values inside a ```calculator block when the user clicks "Save defaults".
 */
export function updateCalculatorInputsInSource(
  raw: string,
  values: Record<string, number>
): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let inInputs = false;

  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (/^inputs\s*:$/i.test(trimmed)) {
        inInputs = true;
        return line;
      }
      if (/^outputs\s*:$/i.test(trimmed)) {
        inInputs = false;
        return line;
      }
      if (!inInputs) return line;

      const colonIdx = trimmed.indexOf(':');
      if (colonIdx === -1) return line;
      const key = trimmed.slice(0, colonIdx).trim();
      if (!Object.prototype.hasOwnProperty.call(values, key)) return line;

      const newVal = values[key];
      const rhsFull = trimmed.slice(colonIdx + 1).trim();
      const pipeIdx = rhsFull.indexOf('|');
      const rhs = pipeIdx !== -1 ? rhsFull.slice(0, pipeIdx).trim() : rhsFull;
      const suffix = pipeIdx !== -1 ? ` ${rhsFull.slice(pipeIdx).trim()}` : '';
      const indent = line.slice(0, line.indexOf(trimmed));

      const sliderMatch = /^slider\(\s*([^,]+),\s*([^,]+),\s*([^,)]+)(\s*,\s*[^)]+)?\)$/i.exec(rhs);
      if (sliderMatch) {
        const stepPart = sliderMatch[4] || '';
        return `${indent}${key}: slider(${sliderMatch[1].trim()}, ${sliderMatch[2].trim()}, ${newVal}${stepPart})${suffix}`;
      }

      const toggleMatch = /^toggle\(/i.test(rhs);
      if (toggleMatch) {
        return `${indent}${key}: toggle(${newVal ? 'true' : 'false'})${suffix}`;
      }

      const percentMatch = /^percent\(\s*([^,)]+)(\s*,[^)]+)?\)$/i.exec(rhs);
      if (percentMatch) {
        const rest = percentMatch[2] || '';
        return `${indent}${key}: percent(${newVal}${rest})${suffix}`;
      }

      const numberFnMatch = /^number\(\s*([^,)]+)(\s*,[^)]+)?\)$/i.exec(rhs);
      if (numberFnMatch) {
        const rest = numberFnMatch[2] || '';
        return `${indent}${key}: number(${newVal}${rest})${suffix}`;
      }

      if (/^-?\d+(?:\.\d+)?$/.test(rhs)) {
        return `${indent}${key}: ${newVal}${suffix}`;
      }

      return line;
    })
    .join('\n');
}
