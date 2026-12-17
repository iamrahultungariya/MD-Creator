import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  DEFAULT_INTELLIGENCE_SETTINGS,
  saveIntelligenceSettings,
  loadIntelligenceSettings,
  queueIntelligenceEvent,
  flushIntelligenceEvents,
  loadIntelligenceEvents,
  compactIntelligenceMemory,
  exportIntelligenceProfile,
  resetAllIntelligenceData,
} from '../../src/features/mimo/services/intelligenceStorageService';
import {
  observePreferenceSignalsFromPrompt,
  loadLearnedPreferences,
} from '../../src/features/mimo/services/preferenceMemoryService';
import {
  shouldSuppressSuggestions,
} from '../../src/features/mimo/services/workflowPredictorService';

describe('Mimo 2.0 Phase 5: Batched Storage, Compaction, Privacy Controls & Settings UI', () => {
  beforeEach(() => {
    saveIntelligenceSettings(DEFAULT_INTELLIGENCE_SETTINGS);
    resetAllIntelligenceData();
  });

  it('queues intelligence events, flushes in batch, and prunes expired >30-day events', () => {
    const now = 1_750_000_000_000;
    const oldTs = now - 40 * 24 * 60 * 60 * 1000; // 40 days ago

    queueIntelligenceEvent({
      type: 'query_submitted',
      sessionId: 's1',
      intent: 'summarization',
      timestamp: oldTs,
    });
    queueIntelligenceEvent({
      type: 'query_submitted',
      sessionId: 's1',
      intent: 'grammar_polish',
      timestamp: now - 1000,
    });

    const flushed = flushIntelligenceEvents(now);
    assert.strictEqual(flushed, 2);

    // Compaction removes the 40-day-old event and keeps the recent one
    const events = loadIntelligenceEvents();
    assert.strictEqual(events.length, 1);
    assert.strictEqual(events[0].intent, 'grammar_polish');

    const comp = compactIntelligenceMemory(now);
    assert.strictEqual(comp.keptCount, 1);
  });

  it('pauses learning and proactive suggestions when disabled in IntelligenceSettings', () => {
    saveIntelligenceSettings({
      learnFromInteractions: false,
      proactiveSuggestions: false,
    });

    assert.strictEqual(loadIntelligenceSettings().learnFromInteractions, false);

    observePreferenceSignalsFromPrompt('Explain in hinglish with detailed examples', 'doc-1');
    assert.strictEqual(loadLearnedPreferences().length, 0);

    queueIntelligenceEvent({
      type: 'query_submitted',
      sessionId: 's1',
      intent: 'summarization',
    });
    assert.strictEqual(flushIntelligenceEvents(), 0);

    const suppressed = shouldSuppressSuggestions({ contextLength: 300 });
    assert.strictEqual(suppressed.suppressed, true);
    assert.strictEqual(suppressed.reason, 'user_disabled_proactive_mode');
  });

  it('exports profile and clears all learned intelligence data', () => {
    observePreferenceSignalsFromPrompt('Explain in hinglish', 'doc-1');
    queueIntelligenceEvent({
      type: 'operation_completed',
      sessionId: 's1',
      intent: 'explain_hinglish',
    });

    const exported = exportIntelligenceProfile();
    assert.strictEqual(exported.version, 2);
    assert.ok(exported.learnedPreferences.length >= 1);
    assert.strictEqual(exported.eventCount, 1);

    resetAllIntelligenceData();
    assert.strictEqual(loadLearnedPreferences().length, 0);
    assert.strictEqual(loadIntelligenceEvents().length, 0);
  });

  it('renders Mimo Intelligence controls in MimoSettingsModal with flat design system', () => {
    const modalCode = fs.readFileSync('src/features/mimo/components/MimoSettingsModal.tsx', 'utf-8');
    assert.ok(modalCode.includes("id: 'intelligence'"), 'MimoSettingsModal must include Intelligence tab');
    assert.ok(modalCode.includes('Learn from my interactions'));
    assert.ok(modalCode.includes('Proactive suggestions'));
    assert.ok(modalCode.includes('Document awareness'));
    assert.ok(modalCode.includes('Clear Learned Data'));
    assert.ok(modalCode.includes('Export Profile'));
    assert.ok(!modalCode.includes('backdrop-blur'));
    assert.ok(!modalCode.includes('animate-ping'));
  });
});
