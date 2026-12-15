type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '^' }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

const SAFE_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  round: (x, decimals = 0) => {
    const factor = Math.pow(10, Math.max(0, Math.min(8, Math.trunc(decimals))));
    return Math.round(x * factor) / factor;
  },
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  abs: (x) => Math.abs(x),
  sqrt: (x) => (x < 0 ? Number.NaN : Math.sqrt(x)),
  pow: (a, b) => Math.pow(a, b),
};

const FORBIDDEN_IDENTS = new Set([
  'constructor',
  '__proto__',
  'prototype',
  'window',
  'globalThis',
  'process',
  'eval',
  'Function',
]);

export function tokenizeMathExpression(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount++;
        if (dotCount > 1) {
          throw new Error(`Invalid number literal near "${numStr}."`);
        }
        numStr += expr[i++];
      }
      const parsed = Number.parseFloat(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error(`Invalid number "${numStr}"`);
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i++];
      }
      if (FORBIDDEN_IDENTS.has(ident)) {
        throw new Error(`Forbidden identifier "${ident}"`);
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    throw new Error(`Unsupported character "${ch}" in formula`);
  }

  return tokens;
}

/**
 * Safely evaluates a mathematical expression against a numeric variable scope.
 * Uses a recursive-descent parser — never eval() or new Function().
 */
export function evaluateMathExpression(
  expr: string,
  variables: Record<string, number>
): number {
  const tokens = tokenizeMathExpression(expr);
  if (tokens.length === 0) {
    throw new Error('Empty formula expression');
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseTerm();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '*' || t.value === '/' || t.value === '%')) {
        consume();
        const right = parsePower();
        if (t.value === '*') left *= right;
        else if (t.value === '/') left = right === 0 ? 0 : left / right;
        else left = right === 0 ? 0 : left % right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const t = peek();
    if (t && t.type === 'op' && t.value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    const t = peek();
    if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      return t.value === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const t = consume();
    if (!t) {
      throw new Error('Unexpected end of expression');
    }

    if (t.type === 'number') {
      return t.value;
    }

    if (t.type === 'paren' && t.value === '(') {
      const val = parseExpression();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Missing closing parenthesis ")"');
      }
      return val;
    }

    if (t.type === 'ident') {
      const next = peek();
      if (next && next.type === 'paren' && next.value === '(') {
        consume(); // '('
        const fn = SAFE_FUNCTIONS[t.value.toLowerCase()];
        if (!fn) {
          throw new Error(`Unknown function "${t.value}"`);
        }
        const args: number[] = [];
        const maybeClose = peek();
        if (!(maybeClose && maybeClose.type === 'paren' && maybeClose.value === ')')) {
          while (true) {
            args.push(parseExpression());
            const sep = peek();
            if (sep && sep.type === 'comma') {
              consume();
            } else {
              break;
            }
          }
        }
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error(`Expected ")" after ${t.value}(...)`);
        }
        return fn(...args);
      }

      if (Object.prototype.hasOwnProperty.call(variables, t.value)) {
        return variables[t.value];
      }
      throw new Error(`Unknown variable "${t.value}"`);
    }

    throw new Error('Unexpected token in expression');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression');
  }
  return Number.isFinite(result) ? result : 0;
}

/**
 * Evaluates an ordered list of derived outputs sequentially so later outputs
 * can reference earlier outputs (with cycle/undefined protection).
 */
export function evaluateFormulaSet(
  outputs: Array<{ key: string; expression: string }>,
  baseInputs: Record<string, number>
): Record<string, number> {
  const scope: Record<string, number> = { ...baseInputs };
  const results: Record<string, number> = {};

  for (const out of outputs) {
    const val = evaluateMathExpression(out.expression, scope);
    scope[out.key] = val;
    results[out.key] = val;
  }

  return results;
}
