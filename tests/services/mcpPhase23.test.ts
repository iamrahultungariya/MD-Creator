import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applySectionEditsWithVerification,
  computeContentHash,
  hasYamlFrontmatter,
  insertWithFrontmatterSafety,
} from '../../src/services/mcpBridgeService';
import { getWriterMdGuide, validateWriterMdBlock } from '../../supabase/functions/_shared/writermdGuide';
import { parseChartBlock } from '../../src/features/live-blocks/charts/chartParser';
import { parseCalculatorBlock } from '../../src/features/live-blocks/calculator/calculatorParser';
import { parseDataTableBlock } from '../../src/features/live-blocks/tables/tableDataParser';

describe('MCP Phase 2 — Safe Local Changes', () => {
  it('detects YAML frontmatter and inserts beginning content AFTER it', () => {
    const doc = `---\ntitle: Project Plan\nauthor: Shree\n---\n\n# Overview\n\nExisting body.`;
    assert.equal(hasYamlFrontmatter(doc), true);

    const res = insertWithFrontmatterSafety(doc, '## Executive Summary\n\nShort intro.', 'beginning');
    assert.equal(res.preservedFrontmatter, true);
    assert.ok(res.content.startsWith('---\ntitle: Project Plan\nauthor: Shree\n---\n'));
    assert.ok(res.content.indexOf('## Executive Summary') > res.content.indexOf('---', 4));
    assert.ok(res.content.indexOf('## Executive Summary') < res.content.indexOf('# Overview'));
  });

  it('appends content cleanly to end of document', () => {
    const doc = '# Notes\nFirst paragraph.';
    const res = insertWithFrontmatterSafety(doc, '## Next Steps\n- Ship Phase 2', 'end');
    assert.equal(res.preservedFrontmatter, false);
    assert.equal(res.content, '# Notes\nFirst paragraph.\n\n## Next Steps\n- Ship Phase 2');
  });

  it('rejects edits when SHA-256 base version hash does not match', async () => {
    const doc = '# Plan\n\nCash on delivery only.';
    const staleHash = await computeContentHash('# Plan\n\nOlder text.');
    const res = await applySectionEditsWithVerification(doc, staleHash, [
      { id: 'e1', heading: 'Plan', original: 'Cash on delivery only.', replacement: 'Online & COD.' },
    ]);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.reason, 'version_conflict');
  });

  it('rejects edits when exact original substring is not found', async () => {
    const doc = '# Plan\n\nCash on delivery only.';
    const hash = await computeContentHash(doc);
    const res = await applySectionEditsWithVerification(doc, hash, [
      { id: 'e1', heading: 'Plan', original: 'Nonexistent text', replacement: 'Updated' },
    ]);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.reason, 'substring_mismatch');
  });

  it('applies only selected sections when user reviews individually', async () => {
    const doc = `# Payment\nCash only.\n\n# Delivery\nLocal only.`;
    const hash = await computeContentHash(doc);
    const edits = [
      { id: 'e1', heading: 'Payment', original: 'Cash only.', replacement: 'Online and cash.' },
      { id: 'e2', heading: 'Delivery', original: 'Local only.', replacement: 'Local and pickup.' },
    ];
    const res = await applySectionEditsWithVerification(doc, hash, edits, new Set(['e2']));
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.appliedCount, 1);
      assert.ok(res.content.includes('Cash only.'));
      assert.ok(res.content.includes('Local and pickup.'));
    }
  });
});

describe('MCP Phase 3 — Guide & Block Validator', () => {
  it('returns guides for all supported topics and rejects unknown topics', () => {
    for (const topic of ['overview', 'chart', 'calculator', 'datatable', 'layout', 'mermaid', 'editing']) {
      const res = getWriterMdGuide(topic);
      assert.equal(res.ok, true, `Expected guide for ${topic}`);
    }
    const invalid = getWriterMdGuide('nonexistent');
    assert.equal(invalid.ok, false);
  });

  it('agrees with real parseChartBlock for valid and invalid charts', () => {
    const validChart = `type: bar\ntitle: Monthly Expenses\ncolor: #8257F5\ndata:\n  Jan: 4200\n  Feb: 3800`;
    assert.equal(parseChartBlock(validChart).ok, true);
    assert.equal(validateWriterMdBlock('chart', validChart).valid, true);

    const invalidChart = `type: volcano\ndata:\n  Jan: 100`;
    assert.equal(parseChartBlock(invalidChart).ok, false);
    assert.equal(validateWriterMdBlock('chart', invalidChart).valid, false);
  });

  it('agrees with real parseCalculatorBlock for valid and invalid calculators', () => {
    const validCalc = `title: ROI\ninputs:\n  users: slider(10, 100, 50, 5)\noutputs:\n  rev: users * 29 | currency | highlight`;
    assert.equal(parseCalculatorBlock(validCalc).ok, true);
    assert.equal(validateWriterMdBlock('calculator', validCalc).valid, true);

    const invalidCalc = `title: Broken\ninputs:\n  users: 10`;
    assert.equal(parseCalculatorBlock(invalidCalc).ok, false);
    assert.equal(validateWriterMdBlock('calculator', invalidCalc).valid, false);
  });

  it('agrees with real parseDataTableBlock for valid and invalid tables', () => {
    const validTable = `title: Q1\n| Month | Revenue |\n| --- | --- |\n| Jan | 12000 |`;
    assert.equal(parseDataTableBlock(validTable).ok, true);
    assert.equal(validateWriterMdBlock('datatable', validTable).valid, true);

    const invalidTable = `| Only Header |`;
    assert.equal(parseDataTableBlock(invalidTable).ok, false);
    assert.equal(validateWriterMdBlock('datatable', invalidTable).valid, false);
  });

  it('validates layout directives and mermaid headers', () => {
    const validLayout = `:::columns{cols="2"}\n:::metric{label="Users" value="100"}\n:::\n:::`;
    assert.equal(validateWriterMdBlock('layout', validLayout).valid, true);
    assert.equal(validateWriterMdBlock('layout', `:::unknown\n:::`).valid, false);

    assert.equal(validateWriterMdBlock('mermaid', `flowchart LR\n  A --> B`).valid, true);
    assert.equal(validateWriterMdBlock('mermaid', `notadiagram\n  A --> B`).valid, false);
  });
});
