import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  classifyPromptIntent,
  classifyIntentDetail,
  computeDecayedScore,
  computeMultiFactorScore,
  deduplicateSuggestions,
  FEEDBACK_REWARDS,
} from '../../src/features/mimo/services/mimoScoreboardService';

describe('Mimo 2.0 Phase 1: Intent Taxonomy, Decay, Multi-Factor Scoring & Feedback', () => {
  it('classifies English, Hinglish, slash commands, and minor typos into canonical intents', () => {
    assert.strictEqual(classifyPromptIntent('Summarize this document'), 'summarization');
    assert.strictEqual(classifyPromptIntent('Isko short kar de'), 'summarization');
    assert.strictEqual(classifyPromptIntent('Give me a TL;DR'), 'summarization');
    assert.strictEqual(classifyPromptIntent('sumarize this note'), 'summarization');

    const simplify = classifyIntentDetail('Explain this in aasan bhasha');
    assert.strictEqual(simplify.task, 'simplify');
    assert.strictEqual(simplify.category, 'Understanding');

    const learning = classifyIntentDetail('Create practice questions for my exam');
    assert.strictEqual(learning.task, 'learning_practice');
    assert.strictEqual(learning.category, 'Learning');

    const review = classifyIntentDetail('/review');
    assert.strictEqual(review.task, 'deep_review');
    assert.strictEqual(review.category, 'Analysis');
  });

  it('computes lazy exponential time decay S_t = S_0 * 2^(-t/H)', () => {
    const now = 1_750_000_000_000;
    const dayMs = 24 * 60 * 60 * 1000;

    assert.strictEqual(computeDecayedScore(10, now, 14, now), 10);

    const half = computeDecayedScore(10, now - 14 * dayMs, 14, now);
    assert.ok(Math.abs(half - 5) < 1e-6, `Expected 5 at 1 half-life, got ${half}`);

    const day7 = computeDecayedScore(100, now - 7 * dayMs, 14, now);
    assert.ok(Math.abs(day7 - 70.710678) < 0.01, `Expected ~70.71 at day 7, got ${day7}`);
  });

  it('computes multi-factor score with weighted signals and rejection penalty', () => {
    const score = computeMultiFactorScore({
      documentRelevance: 0.95,
      recentBehavior: 0.80,
      historicalFrequency: 0.65,
      acceptanceHistory: 0.90,
      workflowPrediction: 0.70,
      preferenceAlignment: 0.85,
      recentRejections: 0,
    });
    // 0.30*0.95 + 0.20*0.80 + 0.15*0.65 + 0.15*0.90 + 0.10*0.70 + 0.10*0.85 = 0.8325
    assert.ok(Math.abs(score - 0.8325) < 1e-6, `Expected 0.8325, got ${score}`);

    const penalized = computeMultiFactorScore({
      documentRelevance: 0.95,
      recentBehavior: 0.80,
      historicalFrequency: 0.65,
      acceptanceHistory: 0.90,
      workflowPrediction: 0.70,
      preferenceAlignment: 0.85,
      recentRejections: 2,
    });
    assert.ok(penalized < score, 'Recent rejections must lower the multi-factor score');
  });

  it('deduplicates suggestions by id, normalized label, and canonical task', () => {
    const deduped = deduplicateSuggestions([
      { id: 'a', label: 'Summarize Key Takeaways', task: 'summarization' },
      { id: 'b', label: 'TL;DR Summary', task: 'summarization' },
      { id: 'c', label: 'summarize key takeaways ', task: 'other' },
      { id: 'd', label: 'Polish Flow & Grammar', task: 'grammar_polish' },
    ]);
    assert.strictEqual(deduped.length, 2);
    assert.deepStrictEqual(
      deduped.map((d) => d.id),
      ['a', 'd']
    );
  });

  it('defines positive, neutral, and negative feedback rewards', () => {
    assert.strictEqual(FEEDBACK_REWARDS.suggestion_clicked, 0.5);
    assert.strictEqual(FEEDBACK_REWARDS.operation_completed, 2);
    assert.strictEqual(FEEDBACK_REWARDS.edit_accepted, 3);
    assert.strictEqual(FEEDBACK_REWARDS.suggestion_ignored, 0);
    assert.strictEqual(FEEDBACK_REWARDS.edit_rejected, -2);
    assert.strictEqual(FEEDBACK_REWARDS.edit_undone, -3);
    assert.strictEqual(FEEDBACK_REWARDS.explicit_irrelevant, -4);
  });
});
