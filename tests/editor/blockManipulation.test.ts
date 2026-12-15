import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { GFM } from '@lezer/markdown';
import {
  moveBlockOrSectionCommand,
  duplicateBlockCommand,
  deleteBlockCommand,
  selectBlockCommand,
  mergeParagraphsCommand,
  splitParagraphCommand,
  promoteOrDemoteHeadingCommand,
} from '../../src/features/editor/extensions/blockManipulation';

function makeState(doc: string, anchor: number, head?: number) {
  return EditorState.create({
    doc,
    selection: { anchor, head: head ?? anchor },
    extensions: [markdown({ extensions: GFM })],
  });
}

describe('Phase 5: blockManipulation engine', () => {
  it('moves heading sections and blocks up and down atomically', () => {
    const doc = '# First\n\nAlpha\n\n# Second\n\nBeta';
    const secondPos = doc.indexOf('# Second');
    const state = makeState(doc, secondPos);

    const upSpec = moveBlockOrSectionCommand(state, 'up');
    assert.ok(upSpec);
    const movedUp = state.update(upSpec).state;
    assert.equal(movedUp.doc.toString(), '# Second\n\nBeta\n\n# First\n\nAlpha');

    const downSpec = moveBlockOrSectionCommand(movedUp, 'down');
    assert.ok(downSpec);
    const movedDown = movedUp.update(downSpec).state;
    assert.equal(movedDown.doc.toString(), doc);
  });

  it('duplicates, selects, and deletes blocks cleanly', () => {
    const doc = 'First block.\n\nSecond block.';
    const state = makeState(doc, 2);

    const selSpec = selectBlockCommand(state);
    assert.ok(selSpec);
    const selState = state.update(selSpec).state;
    assert.equal(
      selState.sliceDoc(selState.selection.main.from, selState.selection.main.to),
      'First block.'
    );

    const dupSpec = duplicateBlockCommand(state);
    assert.ok(dupSpec);
    const dupDoc = state.update(dupSpec).state.doc.toString();
    assert.equal(dupDoc, 'First block.\n\nFirst block.\n\nSecond block.');

    const delSpec = deleteBlockCommand(state);
    assert.ok(delSpec);
    assert.equal(state.update(delSpec).state.doc.toString(), 'Second block.');
  });

  it('merges/splits paragraphs and promotes/demotes headings', () => {
    const doc = 'Para one.\n\nPara two.';
    const state = makeState(doc, 2);
    const merged = state.update(mergeParagraphsCommand(state)!).state;
    assert.equal(merged.doc.toString(), 'Para one. Para two.');

    const splitState = makeState('Hello world', 5);
    const split = splitState.update(splitParagraphCommand(splitState)!).state;
    assert.equal(split.doc.toString(), 'Hello\n\n world');

    const hState = makeState('### Subheading', 4);
    const promoted = hState.update(promoteOrDemoteHeadingCommand(hState, 'promote')!).state;
    assert.equal(promoted.doc.toString(), '## Subheading');
    const demoted = promoted.update(promoteOrDemoteHeadingCommand(promoted, 'demote')!).state;
    assert.equal(demoted.doc.toString(), '### Subheading');
  });
});
