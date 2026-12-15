import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { remarkLiveLayouts } from '../../src/features/live-blocks/layouts/remarkLiveLayouts';

describe('Phase 2 Live Blocks: remarkLiveLayouts', () => {
  it('transforms supported container and leaf directives into data-live-layout divs', () => {
    const fakeTree = {
      type: 'root',
      children: [
        {
          type: 'containerDirective',
          name: 'columns',
          attributes: { cols: '2' },
          children: [
            {
              type: 'containerDirective',
              name: 'metric',
              attributes: { label: 'Uptime', value: '99.9%', delta: '+0.2%' },
              children: [],
            },
            {
              type: 'leafDirective',
              name: 'progress',
              attributes: { label: 'Phase 2', value: '100', status: 'Done' },
              children: [],
            },
          ],
        },
        {
          type: 'containerDirective',
          name: 'private-detail',
          attributes: {},
          children: [],
        },
      ],
    };

    const plugin = remarkLiveLayouts();
    plugin(fakeTree);

    const colsNode = fakeTree.children[0] as any;
    assert.equal(colsNode.data?.hName, 'div');
    assert.equal(colsNode.data?.hProperties['data-live-layout'], 'columns');
    assert.equal(colsNode.data?.hProperties['data-cols'], '2');

    const metricNode = colsNode.children[0];
    assert.equal(metricNode.data?.hName, 'div');
    assert.equal(metricNode.data?.hProperties['data-live-layout'], 'metric');
    assert.equal(metricNode.data?.hProperties['data-label'], 'Uptime');
    assert.equal(metricNode.data?.hProperties['data-value'], '99.9%');
    assert.equal(metricNode.data?.hProperties['data-delta'], '+0.2%');

    const progressNode = colsNode.children[1];
    assert.equal(progressNode.data?.hProperties['data-live-layout'], 'progress');
    assert.equal(progressNode.data?.hProperties['data-status'], 'Done');

    // Existing private-detail directive must remain untouched
    const privateNode = fakeTree.children[1] as any;
    assert.equal(privateNode.data, undefined);
  });
});
