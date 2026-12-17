import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { profileDocument } from '../../src/features/mimo/services/astContextEngine';
import {
  clearGoals,
  clearWorkflowTransitions,
  detectAndRecordGoalFromPrompt,
  getActiveGoalForDoc,
  markGoalStepCompleted,
  resolveRoleProfile,
  recordWorkflowAction,
  predictNextWorkflowActions,
  shouldSuppressSuggestions,
  PROACTIVE_LIMITS,
} from '../../src/features/mimo/services/workflowPredictorService';

describe('Mimo 2.0 Phase 3 & 4: Document Profiling, Goals, Role Profiles, Markov Prediction & Suppression', () => {
  beforeEach(() => {
    clearGoals();
    clearWorkflowTransitions();
  });

  it('profiles study and technical documents accurately and detects incomplete sections', () => {
    const studyDoc = `# DBMS Unit 3
## Normalization
1NF, 2NF, 3NF and BCNF rules for exam revision.

## Transaction Management
TODO

$$R(A, B, C)$$`;

    const studyProfile = profileDocument('doc-study', 'DBMS Unit 3 Notes', studyDoc, 1);
    assert.strictEqual(studyProfile.category, 'study');
    assert.ok(studyProfile.formulaCount >= 1);
    assert.deepStrictEqual(studyProfile.incompleteSections, ['Transaction Management']);
    assert.strictEqual(resolveRoleProfile(studyProfile.category), 'student');

    const techDoc = `# API Architecture
\`\`\`ts
export async function handler() {}
\`\`\`
Database schema and endpoint latency metrics.`;
    const techProfile = profileDocument('doc-tech', 'Backend API', techDoc, 1);
    assert.strictEqual(techProfile.category, 'technical');
    assert.strictEqual(techProfile.codeBlockCount, 1);
    assert.strictEqual(resolveRoleProfile(techProfile.category), 'developer');
  });

  it('tracks per-document goal continuity without auto-completing unverified steps', () => {
    const goal = detectAndRecordGoalFromPrompt('Mujhe DBMS exam ki preparation karni hai', 'doc-dbms');
    assert.ok(goal);
    assert.strictEqual(goal.status, 'in_progress');
    assert.strictEqual(goal.completed.length, 0);
    assert.ok(goal.pending.length >= 2);

    const active = getActiveGoalForDoc('doc-dbms');
    assert.ok(active && active.goalId === goal.goalId);

    const updated = markGoalStepCompleted('doc-dbms', 'Summarize key concepts');
    assert.ok(updated && updated.completed.includes('Summarize key concepts'));
    assert.strictEqual(updated?.status, 'in_progress');
  });

  it('learns variable-order Markov transitions with min threshold and resets on doc switch / inactivity', () => {
    const t0 = 1_750_000_000_000;
    // Repeat sequence: chaos_to_clarity -> grammar_polish -> table_synthesis (3 times)
    for (let i = 0; i < 3; i++) {
      const base = t0 + i * 60_000;
      recordWorkflowAction('chaos_to_clarity', 'doc-a', 'technical', base);
      recordWorkflowAction('grammar_polish', 'doc-a', 'technical', base + 10_000);
      recordWorkflowAction('table_synthesis', 'doc-a', 'technical', base + 20_000);
    }

    // Now simulate user just ran chaos_to_clarity -> grammar_polish on doc-a
    recordWorkflowAction('chaos_to_clarity', 'doc-a', 'technical', t0 + 300_000);
    recordWorkflowAction('grammar_polish', 'doc-a', 'technical', t0 + 310_000);

    const preds = predictNextWorkflowActions('doc-a', 'technical', 2);
    assert.ok(preds.length > 0, 'Expected Markov prediction after repeated sequence');
    assert.strictEqual(preds[0].actionId, 'table_synthesis');
    assert.strictEqual(preds[0].level, 'second_order');

    // Switching to another document returns no stale sequence predictions
    assert.strictEqual(predictNextWorkflowActions('doc-b', 'technical', 2).length, 0);
  });

  it('enforces proactive suppression rules when typing, generating, private, or in cooldown', () => {
    assert.strictEqual(PROACTIVE_LIMITS.maxVisible, 3);
    assert.strictEqual(shouldSuppressSuggestions({ isTyping: true }).suppressed, true);
    assert.strictEqual(shouldSuppressSuggestions({ isGenerating: true }).suppressed, true);
    assert.strictEqual(shouldSuppressSuggestions({ isPrivateDoc: true }).suppressed, true);
    assert.strictEqual(shouldSuppressSuggestions({ contextLength: 10 }).suppressed, true);

    const now = 1_750_000_000_000;
    assert.strictEqual(
      shouldSuppressSuggestions({ lastProactiveShownAt: now - 30_000, nowMs: now }).suppressed,
      true
    );
    assert.strictEqual(
      shouldSuppressSuggestions({ lastProactiveShownAt: now - 130_000, nowMs: now, contextLength: 200 }).suppressed,
      false
    );
  });
});
