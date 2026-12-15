import { parser as baseMarkdownParser, GFM } from '@lezer/markdown';

const gfmParser = baseMarkdownParser.configure(GFM);

export type FindScope = 'all' | 'headings' | 'links' | 'code' | 'prose';

export interface FindOptions {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  useRegex: boolean;
  multiline: boolean;
  scope: FindScope;
  selectionRange?: { from: number; to: number } | null;
}

export interface FindMatch {
  start: number;
  end: number;
  matchText: string;
}

function mergeRanges(ranges: Array<{ from: number; to: number }>): Array<{ from: number; to: number }> {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) => a.from - b.from || a.to - b.to);
  const merged: Array<{ from: number; to: number }> = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.from <= prev.to) {
      prev.to = Math.max(prev.to, curr.to);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

/**
 * Returns character ranges in `doc` matching the requested Markdown AST scope.
 */
export function getScopeRanges(
  doc: string,
  scope: FindScope
): Array<{ from: number; to: number }> {
  if (scope === 'all') {
    return [{ from: 0, to: doc.length }];
  }

  const tree = gfmParser.parse(doc);
  const collected: Array<{ from: number; to: number }> = [];
  const excludedForProse: Array<{ from: number; to: number }> = [];

  tree.iterate({
    enter(node) {
      const name = node.name;
      if (scope === 'headings') {
        if (name.startsWith('ATXHeading') || name.startsWith('SetextHeading')) {
          collected.push({ from: node.from, to: node.to });
          return false;
        }
      } else if (scope === 'links') {
        if (
          name === 'Link' ||
          name === 'Image' ||
          name === 'Autolink' ||
          name === 'LinkReference' ||
          name === 'URL'
        ) {
          collected.push({ from: node.from, to: node.to });
          return false;
        }
      } else if (scope === 'code') {
        if (name === 'FencedCode' || name === 'CodeBlock' || name === 'InlineCode') {
          collected.push({ from: node.from, to: node.to });
          return false;
        }
      } else if (scope === 'prose') {
        if (
          name === 'FencedCode' ||
          name === 'CodeBlock' ||
          name === 'InlineCode' ||
          name.startsWith('ATXHeading') ||
          name.startsWith('SetextHeading') ||
          name === 'HTMLBlock'
        ) {
          excludedForProse.push({ from: node.from, to: node.to });
          return false;
        }
      }
    },
  });

  if (scope === 'prose') {
    const mergedExcl = mergeRanges(excludedForProse);
    const proseRanges: Array<{ from: number; to: number }> = [];
    let cursor = 0;
    for (const ex of mergedExcl) {
      if (ex.from > cursor) {
        proseRanges.push({ from: cursor, to: ex.from });
      }
      cursor = Math.max(cursor, ex.to);
    }
    if (cursor < doc.length) {
      proseRanges.push({ from: cursor, to: doc.length });
    }
    return proseRanges;
  }

  return mergeRanges(collected);
}

function buildRegex(options: FindOptions): { regex: RegExp | null; error: string | null } {
  if (!options.query) return { regex: null, error: null };

  let pattern = options.useRegex
    ? options.query
    : options.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  if (options.wholeWord && !options.useRegex) {
    pattern = `\\b${pattern}\\b`;
  }

  let flags = 'g';
  if (!options.caseSensitive) flags += 'i';
  if (options.multiline) flags += 'm';

  try {
    return { regex: new RegExp(pattern, flags), error: null };
  } catch (err) {
    return {
      regex: null,
      error: err instanceof Error ? err.message : 'Invalid regular expression',
    };
  }
}

export function findMatches(
  doc: string,
  options: FindOptions
): { matches: FindMatch[]; error: string | null } {
  const { regex, error } = buildRegex(options);
  if (!regex) return { matches: [], error };

  const scopeRanges = getScopeRanges(doc, options.scope);
  const sel = options.selectionRange;

  const isInsideScopeAndSelection = (start: number, end: number) => {
    if (sel && sel.to > sel.from) {
      if (start < sel.from || end > sel.to) return false;
    }
    return scopeRanges.some((r) => start >= r.from && end <= r.to);
  };

  const matches: FindMatch[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(doc)) !== null) {
    if (m[0].length === 0) {
      regex.lastIndex++;
      continue;
    }
    const start = m.index;
    const end = start + m[0].length;
    if (isInsideScopeAndSelection(start, end)) {
      matches.push({ start, end, matchText: m[0] });
    }
  }

  return { matches, error: null };
}

export function computeReplacementPreview(
  match: FindMatch,
  replaceQuery: string,
  options: FindOptions
): string {
  if (!options.useRegex) return replaceQuery;
  const { regex } = buildRegex({ ...options, query: options.query });
  if (!regex) return replaceQuery;
  // Reset lastIndex for single-match replacement
  const singleRegex = new RegExp(
    regex.source,
    regex.flags.replace('g', '')
  );
  return match.matchText.replace(singleRegex, replaceQuery);
}

export function applyReplaceAll(
  doc: string,
  matches: FindMatch[],
  replaceQuery: string,
  options: FindOptions
): string {
  if (matches.length === 0) return doc;
  let result = doc;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    const replacement = computeReplacementPreview(m, replaceQuery, options);
    result = result.slice(0, m.start) + replacement + result.slice(m.end);
  }
  return result;
}
