import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Studio Workspace Demo', () => {
  it('removes KaTeX Math, Mimo AI Diff, and AI buzzwords, keeping clean Specs preview', () => {
    const code = fs.readFileSync('src/components/home/StudioWorkspaceDemo.tsx', 'utf-8');

    assert.ok(!code.includes('KaTeX Math'), 'KaTeX Math tab must be removed');
    assert.ok(!code.includes('Mimo AI Diff'), 'Mimo AI Diff tab must be removed');
    assert.ok(!code.includes('Live Engine Output'), 'Live Engine Output buzzword must be removed');
    assert.ok(!code.includes('0ms Latency'), '0ms Latency claim must be removed');
    assert.ok(code.includes('Rendered Preview'), 'Preview header must use Rendered Preview');
  });

  it('uses macOS traffic light colors and neutral markdown syntax colors', () => {
    const code = fs.readFileSync('src/components/home/StudioWorkspaceDemo.tsx', 'utf-8');

    assert.ok(
      code.includes('#FF5F56') && code.includes('#FFBD2E') && code.includes('#27C93F'),
      'Header must render colored macOS traffic light dots'
    );
    assert.ok(!code.includes('text-violet-600'), 'Raw MD must not use arbitrary violet syntax color');
    assert.ok(!code.includes('text-emerald-600'), 'Preview table and raw MD must not use arbitrary emerald color');
  });

  it('maintains 1:1 checkbox parity (all 4 tasks) between raw markdown and preview', () => {
    const code = fs.readFileSync('src/components/home/StudioWorkspaceDemo.tsx', 'utf-8');

    assert.ok(code.includes('Schema migration v2.3'));
    assert.ok(code.includes('Offline write-ahead log'));
    assert.ok(code.includes('WebWorker diff engine'));
    assert.ok(code.includes('KaTeX pre-compilation'));
    assert.ok(code.includes('SPEC_TASKS.map'), 'Both panes must derive tasks from SPEC_TASKS');
  });
});
