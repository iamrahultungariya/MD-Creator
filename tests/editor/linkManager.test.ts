import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLinksAndReferences,
  convertInlineToReferenceLink,
  convertReferenceToInlineLink,
  renameHeadingAndUpdateLinks,
  removeUnusedReferenceDefinitions,
} from '../../src/features/editor/services/linkManager';

describe('Phase 5: linkManager service', () => {
  it('detects duplicate URLs, broken internal #heading links, unused refs, and footnotes', () => {
    const doc = [
      '# Getting Started',
      '',
      'Read [Guide](#getting-started) and [Broken](#missing-section).',
      'Visit [One](https://dup.dev) and [Two](https://dup.dev)[^1].',
      '',
      '[unused-ref]: https://unused.dev',
      '[^1]: Footnote detail',
    ].join('\n');

    const res = analyzeLinksAndReferences(doc);
    assert.equal(res.brokenInternalCount, 1);
    assert.deepEqual(res.duplicateUrls, ['https://dup.dev']);
    assert.equal(res.unusedReferenceCount, 1);
    assert.equal(res.footnotes.length, 1);
    assert.equal(res.footnotes[0].hasDefinition, true);
    assert.equal(res.footnotes[0].definitionLine, 7);
  });

  it('converts inline links <-> reference links and cleans unused definitions', () => {
    const doc = 'Check [Docs](https://docs.dev) here.';
    const analysis = analyzeLinksAndReferences(doc);
    const link = analysis.links[0];

    const asRef = convertInlineToReferenceLink(doc, link.from, link.to);
    assert.equal(asRef, 'Check [Docs][docs] here.\n\n[docs]: https://docs.dev');

    const refAnalysis = analyzeLinksAndReferences(asRef);
    const refLink = refAnalysis.links[0];
    const backToInline = convertReferenceToInlineLink(asRef, refLink.from, refLink.to);
    assert.equal(backToInline, 'Check [Docs](https://docs.dev) here.\n\n[docs]: https://docs.dev');

    const cleaned = removeUnusedReferenceDefinitions(backToInline);
    assert.equal(cleaned.trim(), 'Check [Docs](https://docs.dev) here.');
  });

  it('renames a heading and updates all internal #heading links automatically', () => {
    const doc = [
      '# Old Title',
      '',
      'Jump back to [top](#old-title).',
    ].join('\n');

    const updated = renameHeadingAndUpdateLinks(doc, 1, 'New Title');
    assert.equal(updated, '# New Title\n\nJump back to [top](#new-title).');
  });
});
