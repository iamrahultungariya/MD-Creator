/**
 * Pure-TypeScript LaTeX-to-OMML (Office Math Markup Language) compiler
 * and math delimiter normalizer for WriterMD .docx exports.
 */

export interface OmmlElement {
  type: 'element';
  name: string;
  attributes?: Record<string, string>;
  elements?: OmmlNode[];
}

export interface OmmlText {
  type: 'text';
  text: string;
}

export type OmmlNode = OmmlElement | OmmlText;

export interface OmmlCompileResult {
  ok: boolean;
  elements: OmmlElement[];
  warnings: string[];
}

const SYMBOL_MAP: Record<string, string> = {
  // Logic & quantifiers
  land: '∧',
  wedge: '∧',
  lor: '∨',
  vee: '∨',
  neg: '¬',
  lnot: '¬',
  implies: '⇒',
  iff: '⇔',
  impliedby: '⇐',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  leftrightarrow: '↔',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  Leftrightarrow: '⇔',
  mapsto: '↦',
  forall: '∀',
  exists: '∃',
  nexists: '∄',
  therefore: '∴',
  because: '∵',
  top: '⊤',
  bot: '⊥',
  vdash: '⊢',
  models: '⊨',

  // Set theory
  in: '∈',
  notin: '∉',
  ni: '∋',
  subset: '⊂',
  subseteq: '⊆',
  supset: '⊃',
  supseteq: '⊇',
  nsubseteq: '⊈',
  nsupseteq: '⊉',
  cup: '∪',
  cap: '∩',
  setminus: '∖',
  emptyset: '∅',
  varnothing: '∅',
  bigcup: '⋃',
  bigcap: '⋂',

  // Relations & operators
  equiv: '≡',
  cong: '≅',
  approx: '≈',
  sim: '∼',
  simeq: '≃',
  neq: '≠',
  ne: '≠',
  leq: '≤',
  le: '≤',
  geq: '≥',
  ge: '≥',
  ll: '≪',
  gg: '≫',
  prec: '≺',
  preceq: '⪯',
  succ: '≻',
  succeq: '⪰',
  times: '×',
  cdot: '·',
  div: '÷',
  pm: '±',
  mp: '∓',
  oplus: '⊕',
  otimes: '⊗',
  ominus: '⊖',
  circ: '∘',
  bullet: '•',
  star: '⋆',
  ast: '∗',
  propto: '∝',
  parallel: '∥',
  perp: '⊥',
  mid: '∣',
  nmid: '∤',
  infty: '∞',
  partial: '∂',
  nabla: '∇',
  prime: '′',
  angle: '∠',
  degree: '°',

  // Dots
  ldots: '…',
  cdots: '⋯',
  vdots: '⋮',
  ddots: '⋱',
  dots: '…',

  // Brackets / delimiters
  langle: '⟨',
  rangle: '⟩',
  lfloor: '⌊',
  rfloor: '⌋',
  lceil: '⌈',
  rceil: '⌉',
  lbrace: '{',
  rbrace: '}',
  Vert: '‖',

  // Greek lowercase
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ϵ',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'ϑ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  varpi: 'ϖ',
  rho: 'ρ',
  varrho: 'ϱ',
  sigma: 'σ',
  varsigma: 'ς',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'ϕ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',

  // Greek uppercase
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Upsilon: 'Υ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',

  // Spacing
  quad: '  ',
  qquad: '    ',
  ',': ' ',
  ';': ' ',
  ':': ' ',
  '!': '',
  ' ': ' ',
};

const UPRIGHT_FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh',
  'log', 'ln', 'lg', 'exp',
  'det', 'dim', 'ker', 'deg', 'gcd', 'lcm',
  'max', 'min', 'sup', 'inf', 'lim', 'limsup', 'liminf',
  'arg', 'mod', 'bmod', 'Pr', 'hom', 'rank', 'tr', 'adj',
]);

const NARY_SYMBOLS: Record<string, string> = {
  sum: '∑',
  prod: '∏',
  coprod: '∐',
  int: '∫',
  iint: '∬',
  iiint: '∭',
  oint: '∮',
  bigcup: '⋃',
  bigcap: '⋂',
  bigoplus: '⨁',
  bigotimes: '⨂',
};

const BLACKBOARD_MAP: Record<string, string> = {
  N: 'ℕ',
  Z: 'ℤ',
  Q: 'ℚ',
  R: 'ℝ',
  C: 'ℂ',
  P: 'ℙ',
  F: '𝔽',
  H: 'ℍ',
};

const MATRIX_DELIMS: Record<string, [string, string] | null> = {
  matrix: null,
  smallmatrix: null,
  pmatrix: ['(', ')'],
  bmatrix: ['[', ']'],
  Bmatrix: ['{', '}'],
  vmatrix: ['|', '|'],
  Vmatrix: ['‖', '‖'],
};

const ACCENT_MAP: Record<string, string> = {
  hat: '̂',
  widehat: '̂',
  tilde: '̃',
  widetilde: '̃',
  vec: '⃗',
  dot: '̇',
  ddot: '̈',
  acute: '́',
  grave: '̀',
};

function el(
  name: string,
  elements: OmmlNode[] = [],
  attributes?: Record<string, string>
): OmmlElement {
  const node: OmmlElement = { type: 'element', name };
  if (attributes && Object.keys(attributes).length > 0) {
    node.attributes = attributes;
  }
  if (elements.length > 0) {
    node.elements = elements;
  }
  return node;
}

function mRun(text: string, upright = false): OmmlElement {
  const tAttrs: Record<string, string> = {};
  if (/^\s|\s$/.test(text)) {
    tAttrs['xml:space'] = 'preserve';
  }
  const children: OmmlNode[] = [];
  if (upright) {
    children.push(el('m:rPr', [el('m:sty', [], { 'm:val': 'p' })]));
  }
  children.push(el('m:t', [{ type: 'text', text }], tAttrs));
  return el('m:r', children);
}

/**
 * Normalizes \( ... \) and \[ ... \] delimiters into $...$ and $$...$$
 * outside fenced code blocks and inline code spans so remark-math parses them.
 */
export function normalizeMathDelimiters(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const out: string[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen) {
        inFence = false;
      }
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    out.push(replaceDelimitersInLine(line));
  }

  return out.join('\n');
}

function replaceDelimitersInLine(line: string): string {
  let result = '';
  let i = 0;

  while (i < line.length) {
    // Skip inline code spans `...`
    if (line[i] === '`') {
      let ticks = 0;
      while (i + ticks < line.length && line[i + ticks] === '`') ticks++;
      const closeIdx = line.indexOf('`'.repeat(ticks), i + ticks);
      if (closeIdx !== -1) {
        result += line.slice(i, closeIdx + ticks);
        i = closeIdx + ticks;
        continue;
      }
    }

    // \[ ... \] display math
    if (line[i] === '\\' && line[i + 1] === '[') {
      const closeIdx = line.indexOf('\\]', i + 2);
      if (closeIdx !== -1) {
        const inner = line.slice(i + 2, closeIdx).trim();
        result += `\n$$\n${inner}\n$$\n`;
        i = closeIdx + 2;
        continue;
      }
      // Opening \[ on its own line
      result += '$$';
      i += 2;
      continue;
    }

    if (line[i] === '\\' && line[i + 1] === ']') {
      result += '$$';
      i += 2;
      continue;
    }

    // \( ... \) inline math
    if (line[i] === '\\' && line[i + 1] === '(') {
      const closeIdx = line.indexOf('\\)', i + 2);
      if (closeIdx !== -1) {
        const inner = line.slice(i + 2, closeIdx).trim();
        result += `$${inner}$`;
        i = closeIdx + 2;
        continue;
      }
    }

    result += line[i];
    i++;
  }

  return result;
}

/**
 * Converts LaTeX expressions into readable Unicode text as a safe fallback
 * when an exotic macro cannot be mapped to OMML.
 */
export function latexToUnicodeFallback(latex: string): string {
  let out = latex.trim();

  out = out.replace(/\\(?:text|textrm|mathrm|mathbf|textbf|operatorname)\{([^}]*)\}/g, '$1');
  out = out.replace(/\\pmod\{([^}]*)\}/g, ' (mod $1)');
  out = out.replace(/\\mathbb\{([A-Za-z])\}/g, (_, ch) => BLACKBOARD_MAP[ch] || ch);
  out = out.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)');
  out = out.replace(/\\sqrt\{([^}]*)\}/g, '√($1)');
  out = out.replace(/\\boxed\{([^}]*)\}/g, '[$1]');

  for (const [cmd, sym] of Object.entries(SYMBOL_MAP)) {
    if (/^[A-Za-z]+$/.test(cmd)) {
      out = out.replace(new RegExp(`\\\\${cmd}(?![A-Za-z])`, 'g'), sym);
    } else {
      out = out.split(`\\${cmd}`).join(sym);
    }
  }

  for (const [cmd, sym] of Object.entries(NARY_SYMBOLS)) {
    out = out.replace(new RegExp(`\\\\${cmd}(?![A-Za-z])`, 'g'), sym);
  }

  out = out.replace(/\\\\/g, '; ');
  out = out.replace(/[{}]/g, '');
  out = out.replace(/\s+/g, ' ').trim();
  return out;
}

/**
 * Scans rendered plain text for leftover raw LaTeX commands.
 */
export function scanRemainingLatexArtifacts(text: string): string[] {
  const matches = text.match(/\\(?:begin|end|boxed|frac|dfrac|operatorname|text|sqrt|bmatrix|pmatrix)\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}

class LatexParser {
  private pos = 0;
  public warnings: string[] = [];

  constructor(private readonly src: string) {}

  private skipWhitespace(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) {
      this.pos++;
    }
  }

  private peek(): string {
    return this.src[this.pos] || '';
  }

  private startsWith(s: string): boolean {
    return this.src.startsWith(s, this.pos);
  }

  private readCommandName(): string {
    // Assumes current char is '\'
    this.pos++;
    if (this.pos >= this.src.length) return '';
    const first = this.src[this.pos];
    if (!/[A-Za-z]/.test(first)) {
      this.pos++;
      return first;
    }
    const start = this.pos;
    while (this.pos < this.src.length && /[A-Za-z*]/.test(this.src[this.pos])) {
      this.pos++;
    }
    return this.src.slice(start, this.pos);
  }

  private readBracedRaw(): string {
    this.skipWhitespace();
    if (this.peek() !== '{') {
      if (this.peek() === '\\') {
        return '\\' + this.readCommandName();
      }
      const ch = this.src[this.pos] || '';
      this.pos++;
      return ch;
    }
    this.pos++; // skip '{'
    let depth = 1;
    const start = this.pos;
    while (this.pos < this.src.length && depth > 0) {
      if (this.src[this.pos] === '\\') {
        this.pos += 2;
        continue;
      }
      if (this.src[this.pos] === '{') depth++;
      else if (this.src[this.pos] === '}') depth--;
      if (depth > 0) this.pos++;
    }
    const content = this.src.slice(start, this.pos);
    if (this.peek() === '}') this.pos++;
    return content;
  }

  private readOptionalRaw(): string | null {
    this.skipWhitespace();
    if (this.peek() !== '[') return null;
    this.pos++; // skip '['
    let depth = 1;
    const start = this.pos;
    while (this.pos < this.src.length && depth > 0) {
      if (this.src[this.pos] === '\\') {
        this.pos += 2;
        continue;
      }
      if (this.src[this.pos] === '[') depth++;
      else if (this.src[this.pos] === ']') depth--;
      if (depth > 0) this.pos++;
    }
    const content = this.src.slice(start, this.pos);
    if (this.peek() === ']') this.pos++;
    return content;
  }

  private parseSubExpr(raw: string): OmmlElement[] {
    const sub = new LatexParser(raw);
    const nodes = sub.parseSequence();
    this.warnings.push(...sub.warnings);
    return nodes.length ? nodes : [mRun('')];
  }

  private parseAtom(): OmmlElement | null {
    this.skipWhitespace();
    if (this.pos >= this.src.length) return null;

    const ch = this.peek();

    if (ch === '{') {
      const inner = this.readBracedRaw();
      const nodes = this.parseSubExpr(inner);
      return nodes.length === 1 ? nodes[0] : el('m:e', nodes);
    }

    if (ch === '}') {
      return null;
    }

    if (ch === '\\') {
      return this.parseCommand();
    }

    // Number run
    if (/[0-9]/.test(ch)) {
      const start = this.pos;
      while (this.pos < this.src.length && /[0-9.]/.test(this.src[this.pos])) {
        this.pos++;
      }
      return mRun(this.src.slice(start, this.pos));
    }

    // Single character / identifier / operator
    this.pos++;
    return mRun(ch);
  }

  private parseArgNodes(): OmmlElement[] {
    this.skipWhitespace();
    if (this.peek() === '{') {
      return this.parseSubExpr(this.readBracedRaw());
    }
    const atom = this.parseAtom();
    return atom ? [atom] : [mRun('')];
  }

  private parseDelimChar(): string {
    this.skipWhitespace();
    if (this.peek() === '\\') {
      const cmd = this.readCommandName();
      if (cmd === '{') return '{';
      if (cmd === '}') return '}';
      if (cmd === '|') return '‖';
      if (SYMBOL_MAP[cmd]) return SYMBOL_MAP[cmd];
      return cmd;
    }
    const ch = this.src[this.pos] || '';
    this.pos++;
    return ch === '.' ? '' : ch;
  }

  private parseCommand(): OmmlElement | null {
    const cmd = this.readCommandName();
    if (!cmd) return null;

    // Line break / alignment handled at environment level
    if (cmd === '\\') {
      return mRun(' ');
    }

    if (cmd === 'begin') {
      const env = this.readBracedRaw().trim();
      return this.parseEnvironment(env);
    }

    if (cmd === 'left') {
      const begChr = this.parseDelimChar();
      const innerNodes = this.parseUntilRight();
      const endChr = this.parseDelimChar();
      return el('m:d', [
        el('m:dPr', [
          el('m:begChr', [], { 'm:val': begChr }),
          el('m:endChr', [], { 'm:val': endChr }),
        ]),
        el('m:e', innerNodes.length ? innerNodes : [mRun('')]),
      ]);
    }

    if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
      const num = this.parseArgNodes();
      const den = this.parseArgNodes();
      return el('m:f', [el('m:num', num), el('m:den', den)]);
    }

    if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') {
      const num = this.parseArgNodes();
      const den = this.parseArgNodes();
      const noBarFrac = el('m:f', [
        el('m:fPr', [el('m:type', [], { 'm:val': 'noBar' })]),
        el('m:num', num),
        el('m:den', den),
      ]);
      return el('m:d', [
        el('m:dPr', [
          el('m:begChr', [], { 'm:val': '(' }),
          el('m:endChr', [], { 'm:val': ')' }),
        ]),
        el('m:e', [noBarFrac]),
      ]);
    }

    if (cmd === 'sqrt') {
      const degRaw = this.readOptionalRaw();
      const base = this.parseArgNodes();
      if (degRaw !== null) {
        const deg = this.parseSubExpr(degRaw);
        return el('m:rad', [
          el('m:radPr', [el('m:degHide', [], { 'm:val': '0' })]),
          el('m:deg', deg),
          el('m:e', base),
        ]);
      }
      return el('m:rad', [
        el('m:radPr', [el('m:degHide', [], { 'm:val': '1' })]),
        el('m:deg', []),
        el('m:e', base),
      ]);
    }

    if (cmd === 'boxed') {
      const inner = this.parseArgNodes();
      return el('m:borderBox', [
        el('m:borderBoxPr', [
          el('m:hideTop', [], { 'm:val': '0' }),
          el('m:hideBot', [], { 'm:val': '0' }),
          el('m:hideLeft', [], { 'm:val': '0' }),
          el('m:hideRight', [], { 'm:val': '0' }),
        ]),
        el('m:e', inner),
      ]);
    }

    if (cmd === 'overline' || cmd === 'bar') {
      const inner = this.parseArgNodes();
      return el('m:bar', [
        el('m:barPr', [el('m:pos', [], { 'm:val': 'top' })]),
        el('m:e', inner),
      ]);
    }

    if (cmd === 'underline') {
      const inner = this.parseArgNodes();
      return el('m:bar', [
        el('m:barPr', [el('m:pos', [], { 'm:val': 'bot' })]),
        el('m:e', inner),
      ]);
    }

    if (ACCENT_MAP[cmd]) {
      const inner = this.parseArgNodes();
      return el('m:acc', [
        el('m:accPr', [el('m:chr', [], { 'm:val': ACCENT_MAP[cmd] })]),
        el('m:e', inner),
      ]);
    }

    if (
      cmd === 'text' ||
      cmd === 'textrm' ||
      cmd === 'mathrm' ||
      cmd === 'textbf' ||
      cmd === 'mathbf' ||
      cmd === 'operatorname' ||
      cmd === 'mbox'
    ) {
      const raw = this.readBracedRaw();
      return mRun(raw, true);
    }

    if (cmd === 'mathbb') {
      const raw = this.readBracedRaw().trim();
      const mapped = raw
        .split('')
        .map((c) => BLACKBOARD_MAP[c] || c)
        .join('');
      return mRun(mapped, true);
    }

    if (cmd === 'pmod') {
      const inner = this.parseArgNodes();
      return el('m:d', [
        el('m:dPr', [
          el('m:begChr', [], { 'm:val': ' (' }),
          el('m:endChr', [], { 'm:val': ')' }),
        ]),
        el('m:e', [mRun('mod ', true), ...inner]),
      ]);
    }

    if (cmd === 'not') {
      this.skipWhitespace();
      if (this.peek() === '\\') {
        const nextCmd = this.readCommandName();
        if (nextCmd === 'equiv') return mRun('≢');
        if (nextCmd === 'in') return mRun('∉');
        if (nextCmd === 'subset') return mRun('⊄');
        if (nextCmd === 'subseteq') return mRun('⊈');
        if (nextCmd === 'mid') return mRun('∤');
        return mRun('¬' + (SYMBOL_MAP[nextCmd] || nextCmd));
      }
      if (this.peek() === '=') {
        this.pos++;
        return mRun('≠');
      }
      return mRun('¬');
    }

    if (NARY_SYMBOLS[cmd]) {
      return this.parseNary(NARY_SYMBOLS[cmd]);
    }

    if (UPRIGHT_FUNCTIONS.has(cmd)) {
      return mRun(cmd, true);
    }

    if (cmd in SYMBOL_MAP) {
      return mRun(SYMBOL_MAP[cmd]);
    }

    if (cmd === '{' || cmd === '}' || cmd === '%' || cmd === '&' || cmd === '$' || cmd === '#') {
      return mRun(cmd);
    }

    // Unknown command — warn and emit readable fallback
    this.warnings.push(`\\${cmd}`);
    return mRun(cmd, true);
  }

  private parseNary(chr: string): OmmlElement {
    let subNodes: OmmlElement[] | null = null;
    let supNodes: OmmlElement[] | null = null;

    for (let k = 0; k < 2; k++) {
      this.skipWhitespace();
      if (this.peek() === '_' && !subNodes) {
        this.pos++;
        subNodes = this.parseArgNodes();
      } else if (this.peek() === '^' && !supNodes) {
        this.pos++;
        supNodes = this.parseArgNodes();
      } else {
        break;
      }
    }

    // Consume the integrand / summand expression (rest of current scope)
    const bodyNodes = this.parseSequence(true);

    const prChildren: OmmlElement[] = [
      el('m:chr', [], { 'm:val': chr }),
      el('m:limLoc', [], { 'm:val': chr === '∫' || chr === '∬' || chr === '∭' || chr === '∮' ? 'subSup' : 'undOvr' }),
    ];
    if (!subNodes) prChildren.push(el('m:subHide', [], { 'm:val': '1' }));
    if (!supNodes) prChildren.push(el('m:supHide', [], { 'm:val': '1' }));

    return el('m:nary', [
      el('m:naryPr', prChildren),
      el('m:sub', subNodes || []),
      el('m:sup', supNodes || []),
      el('m:e', bodyNodes.length ? bodyNodes : [mRun('')]),
    ]);
  }

  private parseUntilRight(): OmmlElement[] {
    const nodes: OmmlElement[] = [];
    while (this.pos < this.src.length) {
      this.skipWhitespace();
      if (this.startsWith('\\right')) {
        this.pos += '\\right'.length;
        break;
      }
      const before = this.pos;
      const item = this.parseTermWithScripts();
      if (item) {
        nodes.push(item);
      } else if (this.pos === before) {
        this.pos++;
      }
    }
    return nodes;
  }

  private parseEnvironment(env: string): OmmlElement {
    const endTag = `\\end{${env}}`;
    const endIdx = this.src.indexOf(endTag, this.pos);
    let body = '';
    if (endIdx !== -1) {
      body = this.src.slice(this.pos, endIdx);
      this.pos = endIdx + endTag.length;
    } else {
      body = this.src.slice(this.pos);
      this.pos = this.src.length;
      this.warnings.push(`Unclosed \\begin{${env}}`);
    }

    // Strip optional column specification for array environment, e.g. {c|c}
    if (env === 'array') {
      const trimmed = body.trimStart();
      if (trimmed.startsWith('{')) {
        const closeBrace = trimmed.indexOf('}');
        if (closeBrace !== -1) {
          body = trimmed.slice(closeBrace + 1);
        }
      }
    }

    const rows = splitTopLevelRows(body);

    if (env in MATRIX_DELIMS || env === 'array') {
      const mRows = rows.map((rowStr) => {
        const cells = splitTopLevelCells(rowStr);
        return el(
          'm:mr',
          cells.map((cell) => el('m:e', this.parseSubExpr(cell.trim())))
        );
      });
      const matrixNode = el('m:m', mRows);
      const delims = MATRIX_DELIMS[env];
      if (delims) {
        return el('m:d', [
          el('m:dPr', [
            el('m:begChr', [], { 'm:val': delims[0] }),
            el('m:endChr', [], { 'm:val': delims[1] }),
          ]),
          el('m:e', [matrixNode]),
        ]);
      }
      return matrixNode;
    }

    if (env === 'cases') {
      const hasAmp = rows.some((r) => r.includes('&'));
      if (hasAmp) {
        const mRows = rows.map((rowStr) => {
          const cells = splitTopLevelCells(rowStr);
          return el(
            'm:mr',
            cells.map((cell) => el('m:e', this.parseSubExpr(cell.trim())))
          );
        });
        return el('m:d', [
          el('m:dPr', [
            el('m:begChr', [], { 'm:val': '{' }),
            el('m:endChr', [], { 'm:val': '' }),
          ]),
          el('m:e', [el('m:m', mRows)]),
        ]);
      }
      const eqRows = rows.map((r) => el('m:e', this.parseSubExpr(r.trim())));
      return el('m:d', [
        el('m:dPr', [
          el('m:begChr', [], { 'm:val': '{' }),
          el('m:endChr', [], { 'm:val': '' }),
        ]),
        el('m:e', [el('m:eqArr', eqRows)]),
      ]);
    }

    if (
      env === 'aligned' ||
      env === 'align' ||
      env === 'align*' ||
      env === 'gathered' ||
      env === 'gather' ||
      env === 'gather*'
    ) {
      const eqRows = rows.map((rowStr) => {
        const cleanRow = rowStr.replace(/&/g, ' ');
        return el('m:e', this.parseSubExpr(cleanRow.trim()));
      });
      return el('m:eqArr', eqRows);
    }

    this.warnings.push(`\\begin{${env}}`);
    return mRun(latexToUnicodeFallback(body), true);
  }

  private parseTermWithScripts(): OmmlElement | null {
    const base = this.parseAtom();
    if (!base) return null;

    let subNodes: OmmlElement[] | null = null;
    let supNodes: OmmlElement[] | null = null;

    for (let k = 0; k < 2; k++) {
      this.skipWhitespace();
      if (this.peek() === '_' && !subNodes) {
        this.pos++;
        subNodes = this.parseArgNodes();
      } else if (this.peek() === '^' && !supNodes) {
        this.pos++;
        supNodes = this.parseArgNodes();
      } else {
        break;
      }
    }

    const baseList =
      base.name === 'm:e' && base.elements
        ? base.elements.filter((c): c is OmmlElement => c.type === 'element')
        : [base];

    if (subNodes && supNodes) {
      return el('m:sSubSup', [
        el('m:e', baseList),
        el('m:sub', subNodes),
        el('m:sup', supNodes),
      ]);
    }
    if (subNodes) {
      return el('m:sSub', [el('m:e', baseList), el('m:sub', subNodes)]);
    }
    if (supNodes) {
      return el('m:sSup', [el('m:e', baseList), el('m:sup', supNodes)]);
    }
    return base;
  }

  public parseSequence(stopAtEnd = false): OmmlElement[] {
    const nodes: OmmlElement[] = [];
    while (this.pos < this.src.length) {
      this.skipWhitespace();
      if (this.pos >= this.src.length) break;
      if (this.peek() === '}') break;
      if (stopAtEnd && this.startsWith('\\end{')) break;

      const before = this.pos;
      const item = this.parseTermWithScripts();
      if (item) {
        if (item.name === 'm:e' && item.elements) {
          nodes.push(...item.elements.filter((c): c is OmmlElement => c.type === 'element'));
        } else {
          nodes.push(item);
        }
      } else if (this.pos === before) {
        this.pos++;
      }
    }
    return nodes;
  }
}

function splitTopLevelRows(body: string): string[] {
  const rows: string[] = [];
  let depth = 0;
  let envDepth = 0;
  let start = 0;

  for (let i = 0; i < body.length; i++) {
    if (body.startsWith('\\begin{', i)) {
      envDepth++;
    } else if (body.startsWith('\\end{', i)) {
      envDepth = Math.max(0, envDepth - 1);
    } else if (body[i] === '{' && body[i - 1] !== '\\') {
      depth++;
    } else if (body[i] === '}' && body[i - 1] !== '\\') {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && envDepth === 0 && body[i] === '\\' && body[i + 1] === '\\') {
      rows.push(body.slice(start, i));
      // Skip optional [spacing] like \\[4pt]
      i += 2;
      if (body[i] === '[') {
        const close = body.indexOf(']', i);
        if (close !== -1) i = close;
      }
      start = i + 1;
    }
  }
  const tail = body.slice(start);
  if (tail.trim().length > 0 || rows.length === 0) {
    rows.push(tail);
  }
  return rows.filter((r) => r.trim().length > 0);
}

function splitTopLevelCells(row: string): string[] {
  const cells: string[] = [];
  let depth = 0;
  let envDepth = 0;
  let start = 0;

  for (let i = 0; i < row.length; i++) {
    if (row.startsWith('\\begin{', i)) {
      envDepth++;
    } else if (row.startsWith('\\end{', i)) {
      envDepth = Math.max(0, envDepth - 1);
    } else if (row[i] === '{' && row[i - 1] !== '\\') {
      depth++;
    } else if (row[i] === '}' && row[i - 1] !== '\\') {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && envDepth === 0 && row[i] === '&' && row[i - 1] !== '\\') {
      cells.push(row.slice(start, i));
      start = i + 1;
    }
  }
  cells.push(row.slice(start));
  return cells;
}

/**
 * Compiles a LaTeX math expression into OMML child elements for docx.Math.
 */
export function compileLatexToOmmlNodes(latex: string): OmmlCompileResult {
  const trimmed = (latex || '').trim();
  if (!trimmed) {
    return { ok: true, elements: [mRun('')], warnings: [] };
  }

  try {
    const parser = new LatexParser(trimmed);
    const elements = parser.parseSequence();
    if (elements.length === 0) {
      return {
        ok: false,
        elements: [mRun(latexToUnicodeFallback(trimmed), true)],
        warnings: [...parser.warnings, 'Empty OMML output'],
      };
    }
    return {
      ok: parser.warnings.length === 0,
      elements,
      warnings: parser.warnings,
    };
  } catch {
    return {
      ok: false,
      elements: [mRun(latexToUnicodeFallback(trimmed), true)],
      warnings: ['LaTeX parse exception'],
    };
  }
}

/**
 * Creates a docx.Math component from a LaTeX expression.
 * Falls back to Unicode inside MathRun if any construct fails.
 */
export function createDocxMathNode(
  docxMod: { Math: any; convertToXmlComponent: (el: OmmlElement) => any },
  latex: string
): { node: any; warnings: string[] } {
  const compiled = compileLatexToOmmlNodes(latex);
  const children = compiled.elements.map((elNode) => docxMod.convertToXmlComponent(elNode));
  return {
    node: new docxMod.Math({ children }),
    warnings: compiled.warnings,
  };
}
