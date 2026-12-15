type MdastNode = {
  type: string;
  name?: string;
  attributes?: Record<string, string | null | undefined>;
  children?: MdastNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, string>;
  };
};

const SUPPORTED_LAYOUT_DIRECTIVES = new Set([
  'columns',
  'metric',
  'tabs',
  'tab',
  'details',
  'progress',
]);

const OUTER_CONTAINERS = new Set(['columns', 'tabs']);

/**
 * Normalizes nested 3-colon directives (e.g. `:::tabs` containing `:::tab` or
 * `:::columns` containing `:::metric`) so outer containers use `::::`, allowing
 * users to write natural `:::` syntax without remark-directive closing early.
 */
export function normalizeDirectiveNesting(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out = [...lines];

  let inCodeFence = false;
  let outerIdx: number | null = null;
  let innerDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (/^```|^~~~/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    // Match opening 3-colon container directive: `:::name` or `:::name{...}`
    const openMatch = /^:::([a-zA-Z][\w-]*)(?:\{[^}]*\})?\s*$/.exec(trimmed);
    if (openMatch) {
      const name = openMatch[1];
      if (outerIdx === null && OUTER_CONTAINERS.has(name)) {
        outerIdx = i;
        innerDepth = 0;
      } else if (outerIdx !== null) {
        innerDepth++;
      }
      continue;
    }

    // Match closing 3-colon fence `:::`
    if (trimmed === ':::' && outerIdx !== null) {
      if (innerDepth > 0) {
        innerDepth--;
      } else {
        out[outerIdx] = out[outerIdx].replace(/^(\s*):::/, '$1::::');
        out[i] = out[i].replace(/^(\s*):::/, '$1::::');
        outerIdx = null;
      }
    }
  }

  return out.join('\n');
}

function walkTree(node: MdastNode): void {
  if (
    (node.type === 'containerDirective' || node.type === 'leafDirective') &&
    node.name &&
    SUPPORTED_LAYOUT_DIRECTIVES.has(node.name)
  ) {
    const attrs = node.attributes || {};
    const hProperties: Record<string, string> = {
      'data-live-layout': node.name,
    };

    if (attrs.cols) hProperties['data-cols'] = String(attrs.cols);
    if (attrs.label) hProperties['data-label'] = String(attrs.label);
    if (attrs.value !== undefined && attrs.value !== null) {
      hProperties['data-value'] = String(attrs.value);
    }
    if (attrs.delta) hProperties['data-delta'] = String(attrs.delta);
    if (attrs.status) hProperties['data-status'] = String(attrs.status);
    if (attrs.title) hProperties['data-title'] = String(attrs.title);

    node.data = {
      ...node.data,
      hName: 'div',
      hProperties,
    };
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      walkTree(child);
    }
  }
}

/**
 * Remark plugin that converts supported remark-directive nodes
 * (:::columns, :::metric, :::tabs, :::tab, :::details, :::progress)
 * into sanitized data-live-layout div elements for React rendering.
 */
export function remarkLiveLayouts() {
  return (tree: MdastNode) => {
    walkTree(tree);
  };
}
