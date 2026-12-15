import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { history, undo, redo } from '@codemirror/commands';
import {
  computeSmartIndentTransaction,
  computeSmartOutdentTransaction,
} from '../../src/features/editor/extensions/smartIndent';

function createState(doc: string, anchor: number, head?: number) {
  return EditorState.create({
    doc,
    selection: { anchor, head: head ?? anchor },
    extensions: [markdown(), history()],
  });
}

describe('Phase 2: smartIndent engine', () => {
  it('indents and outdents bullet list items by 2 spaces', () => {
    const state = createState('- First\n- Second', 10);
    const indentSpec = computeSmartIndentTransaction(state);
    assert.ok(indentSpec, 'Expected indent transaction');
    const indented = state.update(indentSpec).state;
    assert.equal(indented.doc.toString(), '- First\n  - Second');

    const outdentSpec = computeSmartOutdentTransaction(indented);
    assert.ok(outdentSpec, 'Expected outdent transaction');
    const outdented = indented.update(outdentSpec).state;
    assert.equal(outdented.doc.toString(), '- First\n- Second');
  });

  it('indents ordered list items by 3 spaces under "1." for CommonMark nesting', () => {
    const state = createState('1. First\n2. Second', 12);
    const indentSpec = computeSmartIndentTransaction(state);
    assert.ok(indentSpec);
    const indented = state.update(indentSpec).state;
    assert.equal(indented.doc.toString(), '1. First\n   2. Second');

    const outdentSpec = computeSmartOutdentTransaction(indented);
    assert.ok(outdentSpec);
    const outdented = indented.update(outdentSpec).state;
    assert.equal(outdented.doc.toString(), '1. First\n2. Second');
  });

  it('indents and outdents blockquotes by nesting/unnesting > levels', () => {
    const state = createState('> Quote line', 5);
    const indentSpec = computeSmartIndentTransaction(state);
    assert.ok(indentSpec);
    const nested = state.update(indentSpec).state;
    assert.equal(nested.doc.toString(), '> > Quote line');

    const outdentSpec = computeSmartOutdentTransaction(nested);
    assert.ok(outdentSpec);
    const unnested = nested.update(outdentSpec).state;
    assert.equal(unnested.doc.toString(), '> Quote line');

    const outdentRootSpec = computeSmartOutdentTransaction(unnested);
    assert.ok(outdentRootSpec);
    const plain = unnested.update(outdentRootSpec).state;
    assert.equal(plain.doc.toString(), 'Quote line');
  });

  it('indents and outdents multi-line selections atomically while skipping blank lines', () => {
    const doc = '- Alpha\n\n- Beta\n- Gamma';
    const state = createState(doc, 0, doc.length);
    const indentSpec = computeSmartIndentTransaction(state);
    assert.ok(indentSpec);
    const indented = state.update(indentSpec).state;
    assert.equal(indented.doc.toString(), '  - Alpha\n\n  - Beta\n  - Gamma');

    // Atomic undo reverts entire multi-line indent in one step
    let current = indented;
    undo({ state: current, dispatch: (tr) => { current = tr.state; } });
    assert.equal(current.doc.toString(), doc);

    redo({ state: current, dispatch: (tr) => { current = tr.state; } });
    assert.equal(current.doc.toString(), '  - Alpha\n\n  - Beta\n  - Gamma');
  });

  it('yields (returns null) when cursor is on a Markdown table line', () => {
    const doc = '| Col A | Col B |\n| --- | --- |\n| 1 | 2 |';
    const state = createState(doc, 4);
    assert.equal(computeSmartIndentTransaction(state), null);
    assert.equal(computeSmartOutdentTransaction(state), null);
  });
});
