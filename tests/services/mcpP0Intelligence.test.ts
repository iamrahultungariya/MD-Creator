import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSmartContextPayload,
  extractDocumentOutline,
  extractLiveBlockById,
  searchInsideMarkdown,
} from '../../src/services/mcpBridgeService';

const SAMPLE_DOC = [
  '# Product Roadmap',
  'Quarterly goals and metrics.',
  '',
  '## Metrics',
  'Tracking revenue and retention.',
  '```chart',
  'type: bar',
  'title: Q1 Revenue',
  'data:',
  '  Jan: 100',
  '  Feb: 200',
  '```',
  '',
  '## Pricing Model',
  'Monthly plan is $29 per user.',
  '```calculator',
  'title: MRR Estimator',
  'inputs:',
  '  users: number(50, 1, 1000, 1)',
  'outputs:',
  '  mrr: users * 29 | currency',
  '```',
  '',
  '## Notes',
  'Verify revenue forecast before launch.',
].join('\n');

describe('MCP P0 — Document Intelligence & Smart Context Mode', () => {
  it('extracts outline with headings, section IDs, word count, and live block IDs', () => {
    const outline = extractDocumentOutline(SAMPLE_DOC);
    assert.ok(outline.word_count > 10);
    assert.equal(outline.headings.length, 4);
    assert.deepEqual(
      outline.headings.map((h) => h.id),
      ['product-roadmap', 'metrics', 'pricing-model', 'notes'],
    );
    assert.equal(outline.live_blocks.length, 2);
    assert.equal(outline.live_blocks[0].id, 'blk_1');
    assert.equal(outline.live_blocks[0].type, 'chart');
    assert.equal(outline.live_blocks[0].title, 'Q1 Revenue');
    assert.equal(outline.live_blocks[1].id, 'blk_2');
    assert.equal(outline.live_blocks[1].type, 'calculator');
  });

  it('finds a live block by unique ID with accurate line boundaries', () => {
    const blk = extractLiveBlockById(SAMPLE_DOC, 'blk_1');
    assert.ok(blk);
    assert.equal(blk.type, 'chart');
    assert.equal(blk.start_line, 6);
    assert.equal(blk.end_line, 12);
    assert.match(blk.raw, /Q1 Revenue/);
    assert.equal(extractLiveBlockById(SAMPLE_DOC, 'blk_99'), null);
  });

  it('searches inside a document returning line numbers, headings, and surrounding context', () => {
    const res = searchInsideMarkdown(SAMPLE_DOC, 'revenue', 1);
    assert.equal(res.total_matches, 3);
    assert.equal(res.matches[0].heading, 'Metrics');
    assert.equal(res.matches[1].heading, 'Metrics');
    assert.equal(res.matches[2].heading, 'Notes');
    assert.match(res.matches[2].excerpt, /Verify revenue forecast/);
  });

  it('supports all Smart Context Mode depths', () => {
    const metaDoc = {
      id: 'doc_1',
      title: 'Product Roadmap',
      snippet: 'Quarterly goals',
      tags: ['roadmap'],
      updatedAt: 123456,
    };

    const m = buildSmartContextPayload(metaDoc, SAMPLE_DOC, 'abc123', 'metadata') as Record<string, unknown>;
    assert.equal(m.mode, 'metadata');
    assert.ok(typeof m.word_count === 'number');
    assert.equal('content' in m, false);

    const o = buildSmartContextPayload(metaDoc, SAMPLE_DOC, 'abc123', 'outline') as Record<string, unknown>;
    assert.equal(o.mode, 'outline');
    assert.ok(Array.isArray(o.headings));
    assert.equal('content' in o, false);

    const s = buildSmartContextPayload(metaDoc, SAMPLE_DOC, 'abc123', 'snippet') as Record<string, unknown>;
    assert.equal(s.mode, 'snippet');
    assert.equal(s.snippet, 'Quarterly goals');

    const sec = buildSmartContextPayload(metaDoc, SAMPLE_DOC, 'abc123', 'section', ['Notes']) as Record<string, unknown>;
    assert.equal(sec.mode, 'section');
    assert.ok(Array.isArray(sec.sections));

    const f = buildSmartContextPayload(metaDoc, SAMPLE_DOC, 'abc123', 'full') as Record<string, unknown>;
    assert.equal(f.mode, 'full');
    assert.equal(f.content, SAMPLE_DOC);
  });
});
