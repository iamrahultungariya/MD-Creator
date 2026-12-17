import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { HYDROGEN, routeSlashCommandTask } from '../../src/features/mimo/core/model-registry';
import { validateEditProposal } from '../../src/features/mimo/editing/edit-validator';

describe('Plan D: Gemini 4 Hydrogen Integration', () => {
  it('registers Gemini 4 Hydrogen with 1M context and MEDIUM default thinking', () => {
    assert.strictEqual(HYDROGEN.id, 'gemini-4-hydrogen');
    assert.strictEqual(HYDROGEN.contextWindow, 1_048_576);
    assert.strictEqual(HYDROGEN.maxOutputTokens, 65_536);
    assert.strictEqual(HYDROGEN.defaultThinking, 'MEDIUM');
    assert.deepStrictEqual(HYDROGEN.thinkingLevels, ['LOW', 'MEDIUM', 'HIGH', 'XHIGH']);
    assert.strictEqual(HYDROGEN.capabilities.explicitCaching, false);
  });

  it('routes slash commands to the optimal model and thinking level', () => {
    assert.deepStrictEqual(routeSlashCommandTask('/summarize'), {
      model: 'gemini-3.5-flash-lite',
      thinking: 'MINIMAL',
    });
    assert.deepStrictEqual(routeSlashCommandTask('/review'), {
      model: 'gemini-4-hydrogen',
      thinking: 'HIGH',
    });
    assert.deepStrictEqual(routeSlashCommandTask('/deep'), {
      model: 'gemini-4-hydrogen',
      thinking: 'XHIGH',
    });
  });

  it('validates structured edit proposals and rejects stale revisions or missing anchors', () => {
    const docContent = '# Architecture\n\nDatabase stores user things.\n\n## Notes\nKeep this intact.';

    const valid = validateEditProposal(
      {
        type: 'edit_proposal',
        documentId: 'doc_1',
        baseRevision: 4,
        summary: 'Clarify storage wording',
        operations: [
          {
            id: 'op_1',
            type: 'replace',
            target: {
              sectionId: 'architecture',
              originalText: 'Database stores user things.',
            },
            replacement: 'The database stores user records.',
            reason: 'Improves technical precision.',
          },
        ],
      },
      'doc_1',
      docContent,
      4
    );
    assert.strictEqual(valid.valid, true);

    const stale = validateEditProposal(
      {
        type: 'edit_proposal',
        documentId: 'doc_1',
        baseRevision: 3,
        summary: 'Stale edit',
        operations: [
          {
            id: 'op_1',
            type: 'replace',
            target: { sectionId: 'architecture', originalText: 'Database stores user things.' },
            replacement: 'Updated',
            reason: 'Test',
          },
        ],
      },
      'doc_1',
      docContent,
      4
    );
    assert.strictEqual(stale.valid, false);
    assert.ok(stale.errors.some((e) => e.includes('Stale revision')));

    const missingAnchor = validateEditProposal(
      {
        type: 'edit_proposal',
        documentId: 'doc_1',
        baseRevision: 4,
        summary: 'Missing anchor',
        operations: [
          {
            id: 'op_1',
            type: 'replace',
            target: { sectionId: 'architecture', originalText: 'Nonexistent line.' },
            replacement: 'Updated',
            reason: 'Test',
          },
        ],
      },
      'doc_1',
      docContent,
      4
    );
    assert.strictEqual(missingAnchor.valid, false);
    assert.ok(missingAnchor.errors.some((e) => e.includes('not found')));
  });

  it('intercepts Ctrl+Shift+G in capture phase to prevent browser Find Previous', () => {
    const editorCode = fs.readFileSync('src/pages/EditorPage.tsx', 'utf-8');
    assert.ok(editorCode.includes('{ capture: true }'), 'Global keydown listener must use capture: true');
    assert.ok(editorCode.includes('e.stopPropagation()'), 'Ctrl+Shift+G handler must call stopPropagation()');
  });
});
