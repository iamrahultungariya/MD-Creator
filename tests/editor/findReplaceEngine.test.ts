import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findMatches,
  applyReplaceAll,
  computeReplacementPreview,
  FindOptions,
} from '../../src/features/editor/services/findReplaceEngine';

const SAMPLE = [
  '# Alpha Guide',
  '',
  'Alpha in prose with [Alpha link](https://alpha.dev).',
  '',
  '```ts',
  'const alpha = "Alpha";',
  '```',
].join('\n');

describe('Phase 5: findReplaceEngine', () => {
  it('filters matches by Markdown AST scope (headings, links, code, prose)', () => {
    const base: FindOptions = {
      query: 'Alpha',
      caseSensitive: false,
      wholeWord: false,
      useRegex: false,
      multiline: false,
      scope: 'all',
    };

    assert.equal(findMatches(SAMPLE, { ...base, scope: 'all' }).matches.length, 6);
    assert.equal(findMatches(SAMPLE, { ...base, scope: 'headings' }).matches.length, 1);
    assert.equal(findMatches(SAMPLE, { ...base, scope: 'links' }).matches.length, 2);
    assert.equal(findMatches(SAMPLE, { ...base, scope: 'code' }).matches.length, 2);
    assert.equal(findMatches(SAMPLE, { ...base, scope: 'prose' }).matches.length, 3);
  });

  it('supports regex capture groups, preview, and selection-scoped replace all', () => {
    const doc = 'item-12 and item-34 and item-56';
    const opts: FindOptions = {
      query: 'item-(\\d+)',
      caseSensitive: true,
      wholeWord: false,
      useRegex: true,
      multiline: false,
      scope: 'all',
      selectionRange: { from: 0, to: 19 }, // covers item-12 and item-34 only
    };

    const { matches, error } = findMatches(doc, opts);
    assert.equal(error, null);
    assert.equal(matches.length, 2);
    assert.equal(computeReplacementPreview(matches[0], '#$1', opts), '#12');

    const replaced = applyReplaceAll(doc, matches, '#$1', opts);
    assert.equal(replaced, '#12 and #34 and item-56');
  });
});
