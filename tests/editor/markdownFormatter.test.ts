import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { history, undo } from '@codemirror/commands';
import {
  formatMarkdown,
  computeFormatMarkdownTransaction,
} from '../../src/features/editor/services/markdownFormatter';

describe('Phase 3: markdownFormatter service', () => {
  it('normalizes headings, collapses blank lines, standardizes bullets, and aligns tables', () => {
    const messy = [
      '##   Overview',
      'Intro paragraph.',
      '',
      '',
      '',
      '*   Item one',
      '+  Item two',
      '* [X] Done task',
      '',
      '| Name | Age |',
      '| --- | --- |',
      '| Alice | 30 |',
      '| Bob | 7 |',
    ].join('\n');

    const expected = [
      '## Overview',
      '',
      'Intro paragraph.',
      '',
      '- Item one',
      '- Item two',
      '- [x] Done task',
      '',
      '| Name  | Age |',
      '| ----- | --- |',
      '| Alice | 30  |',
      '| Bob   | 7   |',
    ].join('\n');

    assert.equal(formatMarkdown(messy), expected);
  });

  it('preserves fenced code blocks, frontmatter, <privateDetail>, and prose untouched', () => {
    const doc = [
      '---',
      'title:   My Note',
      'tags: [a, b]',
      '---',
      '',
      '```ts',
      '##   not a heading',
      '*   not a list',
      '',
      '',
      'const x = 1;',
      '```',
      '',
      '<privateDetail>',
      '*  keep raw inside privateDetail',
      '',
      '',
      '</privateDetail>',
      '',
      'Regular prose with **bold** and $x^2 + y^2$.',
    ].join('\n');

    assert.equal(formatMarkdown(doc), doc);
  });

  it('formats selection or entire document as a single atomic undoable transaction', () => {
    const doc = '##   Title\nText\n\n\n*   Bullet';
    const state = EditorState.create({
      doc,
      selection: { anchor: 0 },
      extensions: [markdown(), history()],
    });

    const spec = computeFormatMarkdownTransaction(state);
    assert.ok(spec);
    const formattedState = state.update(spec).state;
    assert.equal(formattedState.doc.toString(), '## Title\n\nText\n\n- Bullet');

    // Single undo reverts entire document format
    let reverted = formattedState;
    undo({ state: reverted, dispatch: (tr) => { reverted = tr.state; } });
    assert.equal(reverted.doc.toString(), doc);

    // Already-formatted document returns null (no-op)
    assert.equal(computeFormatMarkdownTransaction(formattedState), null);
  });
});
