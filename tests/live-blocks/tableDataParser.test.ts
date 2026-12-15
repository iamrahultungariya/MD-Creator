import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDataTableBlock,
  serializeDataTableToCsv,
} from '../../src/features/live-blocks/tables/tableDataParser';

describe('Phase 4 Live Blocks: tableDataParser', () => {
  it('parses CSV datatable with metadata and detects numeric columns', () => {
    const raw = `
title: Project Tracker
pageSize: 25
aggregate: avg
Component, Status, Progress
Markdown Parser, Completed, 100
Live Charts, Completed, 100
Calculators, In Progress, 80
`;
    const res = parseDataTableBlock(raw);
    assert.equal(res.ok, true);
    if (!res.ok) return;

    assert.equal(res.spec.title, 'Project Tracker');
    assert.equal(res.spec.pageSize, 25);
    assert.equal(res.spec.aggregate, 'avg');
    assert.equal(res.spec.columns.length, 3);
    assert.equal(res.spec.columns[0].isNumeric, false);
    assert.equal(res.spec.columns[2].isNumeric, true);
    assert.equal(res.spec.rows.length, 3);
  });

  it('parses GFM pipe tables inside datatable blocks and exports RFC-4180 CSV', () => {
    const raw = `
| Name | Revenue |
| --- | --- |
| "Alpha, Inc" | ₹1,200 |
| Beta | ₹800 |
`;
    const res = parseDataTableBlock(raw);
    assert.equal(res.ok, true);
    if (!res.ok) return;

    assert.equal(res.spec.columns[1].isNumeric, true);
    const csv = serializeDataTableToCsv(res.spec.columns, res.spec.rows);
    assert.ok(csv.includes('"""Alpha, Inc"""'));
  });
});
