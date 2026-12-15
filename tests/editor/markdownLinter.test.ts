import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { GFM } from '@lezer/markdown';
import { history, undo } from '@codemirror/commands';
import {
  analyzeMarkdownLint,
  computeFixAllLintTransaction,
} from '../../src/features/editor/extensions/markdownLinter';

function makeState(doc: string) {
  return EditorState.create({
    doc,
    extensions: [markdown({ extensions: GFM }), history({ newGroupDelay: 0 })],
  });
}

describe('Real-time Markdown Linter', () => {
  it('detects skipped heading levels and fixes them atomically', () => {
    const state = makeState('# Title\n\n#### Deep Section');
    const issues = analyzeMarkdownLint(state);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].ruleId, 'skipped-heading-level');
    assert.ok(issues[0].quickFix);

    const fixSpec = issues[0].quickFix.apply(state);
    assert.ok(fixSpec);
    const fixedState = state.update(fixSpec).state;
    assert.equal(fixedState.doc.toString(), '# Title\n\n## Deep Section');
  });

  it('detects inconsistent list indentation and normalizes it', () => {
    const state = makeState('- Parent\n   - Odd child');
    const issues = analyzeMarkdownLint(state);
    const indentIssue = issues.find((i) => i.ruleId === 'inconsistent-list-indentation');
    assert.ok(indentIssue);
    assert.ok(indentIssue.quickFix);

    const fixed = state.update(indentIssue.quickFix.apply(state)!).state.doc.toString();
    assert.equal(fixed, '- Parent\n  - Odd child');
  });

  it('detects unclosed code fence and appends closing fence', () => {
    const state = makeState('```js\nconst x = 1;');
    const issues = analyzeMarkdownLint(state);
    const fenceIssue = issues.find((i) => i.ruleId === 'unclosed-code-fence');
    assert.ok(fenceIssue);
    assert.equal(fenceIssue.severity, 'error');
    assert.ok(fenceIssue.quickFix);

    const fixed = state.update(fenceIssue.quickFix.apply(state)!).state.doc.toString();
    assert.equal(fixed, '```js\nconst x = 1;\n```');
  });

  it('detects undefined link references and empty link targets, ignoring code blocks', () => {
    const doc = [
      'See [docs][missing-ref] and [broken]().',
      '',
      '```md',
      '[ignored][also-missing] and [also-empty]()',
      '```',
    ].join('\n');

    const state = makeState(doc);
    const issues = analyzeMarkdownLint(state);
    assert.equal(issues.length, 2);
    assert.ok(issues.some((i) => i.ruleId === 'undefined-link-reference'));
    assert.ok(issues.some((i) => i.ruleId === 'empty-link-target'));
  });

  it('respects per-rule toggles and applies Fix All in a single undoable transaction', () => {
    const doc = '# H1\n\n### H3\n\n[empty]()';
    const state = makeState(doc);

    const onlyEmpty = analyzeMarkdownLint(state, {
      'skipped-heading-level': false,
      'empty-link-target': true,
    });
    assert.equal(onlyEmpty.length, 1);
    assert.equal(onlyEmpty[0].ruleId, 'empty-link-target');

    const fixAllSpec = computeFixAllLintTransaction(state);
    assert.ok(fixAllSpec);
    let viewState = state.update(fixAllSpec).state;
    assert.equal(viewState.doc.toString(), '# H1\n\n## H3\n\nempty');
    assert.equal(analyzeMarkdownLint(viewState).length, 0);

    // Single undo reverts all fixes together
    undo({ state: viewState, dispatch: (tr) => { viewState = tr.state; } });
    assert.equal(viewState.doc.toString(), doc);
  });
});
