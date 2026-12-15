import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState, Transaction } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { history, undo } from '@codemirror/commands';
import {
  computeSmartListEnterTransaction,
  computeConvertListTransaction,
  orderedListAutoRenumberFilter,
} from '../../src/features/editor/extensions/smartLists';

function createState(doc: string, anchor: number, head?: number) {
  return EditorState.create({
    doc,
    selection: { anchor, head: head ?? anchor },
    extensions: [markdown(), history(), orderedListAutoRenumberFilter],
  });
}

describe('Phase 2: smartLists engine', () => {
  it('continues bullet, task, and ordered lists on Enter', () => {
    // Bullet
    const bState = createState('- Item one', 10);
    const bSpec = computeSmartListEnterTransaction(bState);
    assert.ok(bSpec);
    assert.equal(bState.update(bSpec).state.doc.toString(), '- Item one\n- ');

    // Task (checked item continues as unchecked)
    const tState = createState('- [x] Done task', 15);
    const tSpec = computeSmartListEnterTransaction(tState);
    assert.ok(tSpec);
    assert.equal(tState.update(tSpec).state.doc.toString(), '- [x] Done task\n- [ ] ');

    // Ordered middle insertion renumbers subsequent items atomically
    const oDoc = '1. First\n2. Second\n3. Third';
    const oState = createState(oDoc, 8); // end of "1. First"
    const oSpec = computeSmartListEnterTransaction(oState);
    assert.ok(oSpec);
    const oNext = oState.update(oSpec).state;
    assert.equal(oNext.doc.toString(), '1. First\n2. \n3. Second\n4. Third');

    // Single undo reverts both insertion and renumbering
    let reverted = oNext;
    undo({ state: reverted, dispatch: (tr) => { reverted = tr.state; } });
    assert.equal(reverted.doc.toString(), oDoc);
  });

  it('outdents empty nested list item and exits empty root list item on Enter', () => {
    const nested = createState('- Parent\n  - ', 13);
    const outdentSpec = computeSmartListEnterTransaction(nested);
    assert.ok(outdentSpec);
    const atRoot = nested.update(outdentSpec).state;
    assert.equal(atRoot.doc.toString(), '- Parent\n- ');

    const exitSpec = computeSmartListEnterTransaction(atRoot);
    assert.ok(exitSpec);
    const exited = atRoot.update(exitSpec).state;
    assert.equal(exited.doc.toString(), '- Parent\n');
  });

  it('auto-renumbers ordered lists when an item is deleted via Backspace/Delete', () => {
    const doc = '1. Alpha\n2. Beta\n3. Gamma';
    const state = createState(doc, 0);
    // Simulate deleting "2. Beta\n" (chars 9..17) with userEvent 'delete'
    const tr = state.update({
      changes: { from: 9, to: 17, insert: '' },
      annotations: Transaction.userEvent.of('delete.backward'),
    });
    assert.equal(tr.state.doc.toString(), '1. Alpha\n2. Gamma');

    // Single undo restores both the deleted item and original numbering
    let reverted = tr.state;
    undo({ state: reverted, dispatch: (t) => { reverted = t.state; } });
    assert.equal(reverted.doc.toString(), doc);
  });

  it('auto-renumbers nested ordered lists independently from parent level on delete', () => {
    const doc = '1. Parent\n   1. Sub A\n   2. Sub B\n   3. Sub C\n2. Next';
    const state = createState(doc, 0);
    // Delete "   2. Sub B\n"
    const start = doc.indexOf('   2. Sub B\n');
    const end = start + '   2. Sub B\n'.length;
    const tr = state.update({
      changes: { from: start, to: end, insert: '' },
      annotations: Transaction.userEvent.of('delete'),
    });
    assert.equal(
      tr.state.doc.toString(),
      '1. Parent\n   1. Sub A\n   2. Sub C\n2. Next'
    );
  });

  it('converts between bullet, ordered, task lists and toggles back to plain text', () => {
    const doc = 'Alpha\nBeta';
    const state = createState(doc, 0, doc.length);

    const toBullet = computeConvertListTransaction(state, 'bullet');
    assert.ok(toBullet);
    const bulletState = state.update(toBullet).state;
    assert.equal(bulletState.doc.toString(), '- Alpha\n- Beta');

    const toOrdered = computeConvertListTransaction(bulletState, 'ordered');
    assert.ok(toOrdered);
    const orderedState = bulletState.update(toOrdered).state;
    assert.equal(orderedState.doc.toString(), '1. Alpha\n2. Beta');

    const toTask = computeConvertListTransaction(orderedState, 'task');
    assert.ok(toTask);
    const taskState = orderedState.update(toTask).state;
    assert.equal(taskState.doc.toString(), '- [ ] Alpha\n- [ ] Beta');

    const toggleOff = computeConvertListTransaction(taskState, 'task');
    assert.ok(toggleOff);
    const plainState = taskState.update(toggleOff).state;
    assert.equal(plainState.doc.toString(), 'Alpha\nBeta');
  });

  it('does not trigger list Enter inside fenced code blocks', () => {
    const doc = '```markdown\n- not a list\n```';
    const state = createState(doc, 24);
    assert.equal(computeSmartListEnterTransaction(state), null);
  });
});
