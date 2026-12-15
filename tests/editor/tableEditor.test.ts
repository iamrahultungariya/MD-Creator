import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { history, undo } from '@codemirror/commands';
import {
  computeTableTabTransaction,
  insertTableRowCommand,
  deleteTableRowCommand,
  insertTableColumnCommand,
  deleteTableColumnCommand,
  moveTableRowCommand,
  moveTableColumnCommand,
  setTableAlignmentCommand,
} from '../../src/features/editor/extensions/tableEditor';

function createState(doc: string, anchor: number) {
  return EditorState.create({
    doc,
    selection: { anchor },
    extensions: [markdown(), history({ newGroupDelay: 0 })],
  });
}

describe('Phase 3: tableEditor engine', () => {
  it('auto-aligns columns and advances cells on Tab / Shift-Tab', () => {
    const raw = '| Name | Role |\n| --- | --- |\n| Ada | Engineer |\n| Bob | PM |';
    const state = createState(raw, 2); // inside "Name"
    const nextSpec = computeTableTabTransaction(state, 'next');
    assert.ok(nextSpec);
    const nextState = state.update(nextSpec).state;
    assert.equal(
      nextState.doc.toString(),
      '| Name | Role     |\n| ---- | -------- |\n| Ada  | Engineer |\n| Bob  | PM       |'
    );

    // Shift-Tab from first data cell jumps back to last header cell
    const firstDataOffset = nextState.doc.toString().indexOf('Ada');
    const atData = createState(nextState.doc.toString(), firstDataOffset);
    const prevSpec = computeTableTabTransaction(atData, 'prev');
    assert.ok(prevSpec);
    const prevState = atData.update(prevSpec).state;
    const cursorPos = prevState.selection.main.head;
    assert.ok(cursorPos < nextState.doc.toString().indexOf('\n'));
  });

  it('appends a new aligned row when pressing Tab on the last cell', () => {
    const raw = '| A   | B   |\n| --- | --- |\n| 1   | 2   |';
    const lastCellPos = raw.lastIndexOf('2');
    const state = createState(raw, lastCellPos);
    const spec = computeTableTabTransaction(state, 'next');
    assert.ok(spec);
    const next = state.update(spec).state;
    assert.equal(next.doc.lines, 4);
  });

  it('inserts, moves, deletes rows/columns and sets alignment atomically', () => {
    const raw = '| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |';
    const row1Pos = raw.indexOf('1');
    let state = createState(raw, row1Pos);

    // Move row 0 ("1 | 2") down
    const moveDownSpec = moveTableRowCommand(state, 'down');
    assert.ok(moveDownSpec);
    state = state.update(moveDownSpec).state;
    assert.ok(state.doc.toString().indexOf('| 3   | 4   |') < state.doc.toString().indexOf('| 1   | 2   |'));

    // Move row up restores order
    const moveUpSpec = moveTableRowCommand(state, 'up');
    assert.ok(moveUpSpec);
    state = state.update(moveUpSpec).state;
    assert.ok(state.doc.toString().indexOf('| 1   | 2   |') < state.doc.toString().indexOf('| 3   | 4   |'));

    // Insert row below, then delete it
    const insRowSpec = insertTableRowCommand(state, 'below');
    assert.ok(insRowSpec);
    state = state.update(insRowSpec).state;
    assert.equal(state.doc.lines, 5);

    const delRowSpec = deleteTableRowCommand(state);
    assert.ok(delRowSpec);
    state = state.update(delRowSpec).state;
    assert.equal(state.doc.lines, 4);

    // Move column 0 right, then set alignment center, then insert/delete col
    const moveColSpec = moveTableColumnCommand(state, 'right');
    assert.ok(moveColSpec);
    state = state.update(moveColSpec).state;
    assert.ok(state.doc.line(1).text.startsWith('| B'));

    const alignSpec = setTableAlignmentCommand(state, 'center');
    assert.ok(alignSpec);
    state = state.update(alignSpec).state;
    assert.ok(state.doc.line(2).text.includes(':-:'));

    const insColSpec = insertTableColumnCommand(state, 'right');
    assert.ok(insColSpec);
    state = state.update(insColSpec).state;
    assert.ok(state.doc.line(1).text.includes('Col 3'));

    const delColSpec = deleteTableColumnCommand(state);
    assert.ok(delColSpec);
    state = state.update(delColSpec).state;
    assert.ok(!state.doc.line(1).text.includes('Col 3'));

    // Undo works atomically
    let reverted = state;
    undo({ state: reverted, dispatch: (tr) => { reverted = tr.state; } });
    assert.ok(reverted.doc.line(1).text.includes('Col 3'));
  });
});
