import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import {
  clearLearnedPreferences,
  setExplicitPreference,
  inferPreferenceObservation,
  observePreferenceSignalsFromPrompt,
  resolveEffectivePreferences,
  buildPersonalizationPacket,
  formatPersonalizationPacketPromptLayer,
} from '../../src/features/mimo/services/preferenceMemoryService';

describe('Mimo 2.0 Phase 2: Persistent Preference Memory & Personalization Packet', () => {
  beforeEach(() => {
    clearLearnedPreferences();
  });

  it('grows confidence with repeated observations and respects locked explicit preferences', () => {
    const first = inferPreferenceObservation('language', 'hinglish', 'global');
    assert.ok(first && first.confidence >= 0.45 && first.confidence < 0.7);

    const second = inferPreferenceObservation('language', 'hinglish', 'global');
    assert.ok(second && second.confidence > first.confidence);

    // Lock explicit preference
    const locked = setExplicitPreference('language', 'english', 'global', undefined, true);
    assert.strictEqual(locked.locked, true);

    // Subsequent inferred observations must NOT overwrite locked explicit preference
    const afterLock = inferPreferenceObservation('language', 'hinglish', 'global');
    assert.strictEqual(afterLock?.value, 'english');
    assert.strictEqual(afterLock?.locked, true);
  });

  it('enforces preference priority: current instruction > explicit > document > inferred global > default', () => {
    // Inferred global: detailed
    inferPreferenceObservation('detailLevel', 'detailed', 'global');
    // Document-specific: concise
    inferPreferenceObservation('formattingStyle', 'tables', 'document', 'doc-1');
    // Explicit global: english
    setExplicitPreference('language', 'english', 'global', undefined, true);

    // Without current instruction override:
    const resolved = resolveEffectivePreferences({
      prompt: 'Analyze this section',
      docId: 'doc-1',
    });
    assert.strictEqual(resolved.language, 'english');
    assert.strictEqual(resolved.detailLevel, 'detailed');
    assert.strictEqual(resolved.formattingStyle, 'tables');

    // Current instruction overrides explicit/inferred preferences
    const overridden = resolveEffectivePreferences({
      prompt: 'Isko hinglish me concise summary do',
      docId: 'doc-1',
    });
    assert.strictEqual(overridden.language, 'hinglish');
    assert.strictEqual(overridden.detailLevel, 'concise');
  });

  it('skips learning on private documents and builds compact personalization packets', () => {
    observePreferenceSignalsFromPrompt('Explain in hinglish with detailed examples', 'doc-priv', true);
    const afterPrivate = resolveEffectivePreferences({ prompt: 'Hello', docId: 'doc-priv' });
    assert.strictEqual(afterPrivate.language, 'english');

    const packet = buildPersonalizationPacket({
      prompt: 'Summarize this',
      docId: 'doc-1',
      documentType: 'technical',
      task: 'summarization',
      isSimpleQuery: true,
    });
    assert.strictEqual(packet.activeContext.documentType, 'technical');
    assert.strictEqual(packet.relevantPreferences.formattingStyle, undefined);

    const formatted = formatPersonalizationPacketPromptLayer(packet);
    // Compact overhead: well under ~500-850 tokens (~200 chars here)
    assert.ok(formatted.length < 600, `Expected compact packet, got ${formatted.length} chars`);
    assert.ok(formatted.includes('Personalization Packet'));
  });
});
