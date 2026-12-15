import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseChartBlock, updateChartStyleInSource, syncChartFieldsForTypeInSource } from '../../src/features/live-blocks/charts/chartParser';

describe('Phase 1 Live Blocks: chartParser', () => {
  it('parses an interactive line chart with custom style properties', () => {
    const raw = `
type: line
title: Monthly Revenue
color: #0EA5E9
thickness: 3.5
smooth: true
area: true
points: false
data:
  Jan: 120
  Feb: 185
  Mar: 240
`;
    const result = parseChartBlock(raw);
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.spec.type, 'line');
    assert.equal(result.spec.title, 'Monthly Revenue');
    assert.equal(result.spec.style.color, '#0EA5E9');
    assert.equal(result.spec.style.thickness, 3.5);
    assert.equal(result.spec.style.smooth, true);
    assert.equal(result.spec.style.area, true);
    assert.equal(result.spec.style.points, false);
    assert.deepEqual(result.spec.labels, ['Jan', 'Feb', 'Mar']);
    assert.deepEqual(result.spec.series[0].values, [120, 185, 240]);
  });

  it('parses inline pie chart data and multi-series bar chart data', () => {
    const inlinePie = `type: pie title: Project Expenses`;
    const inlinePie2 = `
type: pie
title: Project Expenses
data: Development: 45, Marketing: 25, Infrastructure: 20, Others: 10
`;
    const pieRes = parseChartBlock(inlinePie2);
    assert.equal(pieRes.ok, true);
    if (pieRes.ok) {
      assert.equal(pieRes.spec.type, 'pie');
      assert.deepEqual(pieRes.spec.labels, ['Development', 'Marketing', 'Infrastructure', 'Others']);
      assert.deepEqual(pieRes.spec.series[0].values, [45, 25, 20, 10]);
    }

    const multiBar = `
type: bar
title: Revenue vs Cost
series: Revenue, Cost
data:
  Q1: 100, 60
  Q2: 140, 75
`;
    const barRes = parseChartBlock(multiBar);
    assert.equal(barRes.ok, true);
    if (barRes.ok) {
      assert.equal(barRes.spec.series.length, 2);
      assert.equal(barRes.spec.series[0].name, 'Revenue');
      assert.equal(barRes.spec.series[1].name, 'Cost');
      assert.deepEqual(barRes.spec.series[1].values, [60, 75]);
    }

    // Ensure unsupported single-line syntax returns a clear error instead of throwing
    const badRes = parseChartBlock(inlinePie);
    assert.equal(badRes.ok, false);
  });

  it('rejects unsupported chart types and updates style keys without corrupting data', () => {
    const bad = parseChartBlock('type: 3d-globe\ndata:\n  A: 10');
    assert.equal(bad.ok, false);

    const original = `type: line\ntitle: Growth\ncolor: #8257F5\ndata:\n  Jan: 10\n  Feb: 20`;
    const updated = updateChartStyleInSource(original, {
      color: '#10B981',
      thickness: 3.5,
      smooth: false,
      area: true,
      points: true,
    });
    const reparsed = parseChartBlock(updated);
    assert.equal(reparsed.ok, true);
    if (reparsed.ok) {
      assert.equal(reparsed.spec.style.color, '#10B981');
      assert.equal(reparsed.spec.style.thickness, 3.5);
      assert.equal(reparsed.spec.style.smooth, false);
      assert.equal(reparsed.spec.style.area, true);
      assert.deepEqual(reparsed.spec.labels, ['Jan', 'Feb']);
      assert.deepEqual(reparsed.spec.series[0].values, [10, 20]);
    }
  });

  it('syncs chart fields by type while keeping line options line-only and preserving data', () => {
    const lineSource = [
      'type: line',
      'title: Monthly Growth',
      'color: #8257F5',
      'width: 2.5',
      'smooth: true',
      'area: false',
      'points: true',
      'data:',
      '  Jan: 120',
      '  Feb: 185',
    ].join('\n');

    const barSource = syncChartFieldsForTypeInSource(lineSource, 'bar');
    assert.equal(barSource.includes('width:'), false);
    assert.equal(barSource.includes('smooth:'), false);
    assert.equal(barSource.includes('area:'), false);
    assert.equal(barSource.includes('points:'), false);
    assert.equal(barSource.includes('color: #8257F5'), true);
    assert.equal(barSource.endsWith('data:\n  Jan: 120\n  Feb: 185'), true);

    const pieSource = syncChartFieldsForTypeInSource(barSource, 'pie');
    assert.equal(pieSource.includes('colors: '), true);
    assert.equal(pieSource.includes('width:'), false);
    assert.equal(pieSource.endsWith('data:\n  Jan: 120\n  Feb: 185'), true);

    // Adding more data items to pie/donut auto-expands colors: to match item count
    const pieMoreData = `${pieSource}\n  Mar: 240\n  Apr: 310\n  May: 390`;
    const pieExpanded = syncChartFieldsForTypeInSource(pieMoreData, 'donut');
    const colorsLine = pieExpanded.split('\n').find((l) => l.startsWith('colors:')) || '';
    assert.equal(colorsLine.replace('colors:', '').split(',').length, 5);
    const reparsedPie = parseChartBlock(pieExpanded);
    assert.equal(reparsedPie.ok, true);
    if (reparsedPie.ok) {
      assert.equal(reparsedPie.spec.colors?.length, 5);
    }

    const backToLine = syncChartFieldsForTypeInSource(pieSource, 'line');
    assert.equal(backToLine.includes('width: 2.5'), true);
    assert.equal(backToLine.includes('smooth: true'), true);
    assert.equal(backToLine.includes('area: false'), true);
    assert.equal(backToLine.includes('points: true'), true);
    assert.equal(backToLine.endsWith('data:\n  Jan: 120\n  Feb: 185'), true);
  });
});
