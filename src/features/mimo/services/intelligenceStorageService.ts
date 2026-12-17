import {
  clearLearnedPreferences,
  loadLearnedPreferences,
  LearnedPreference,
} from './preferenceMemoryService';
import {
  clearGoals,
  clearWorkflowTransitions,
} from './workflowPredictorService';

export interface IntelligenceSettings {
  learnFromInteractions: boolean;
  proactiveSuggestions: boolean;
  documentAwareness: boolean;
  rawEventRetentionDays: number;
  maxStorageBytes: number;
}

export type IntelligenceEventType =
  | 'query_submitted'
  | 'command_executed'
  | 'suggestion_shown'
  | 'suggestion_accepted'
  | 'suggestion_dismissed'
  | 'operation_completed'
  | 'edit_accepted'
  | 'edit_rejected'
  | 'edit_undone'
  | 'preference_confirmed';

export interface IntelligenceEvent {
  id: string;
  type: IntelligenceEventType;
  sessionId: string;
  timestamp: number;
  intent?: string;
  documentType?: string;
  documentId?: string;
  actionId?: string;
  suggestionId?: string;
  metadata?: {
    language?: string;
    responseLength?: string;
    modelId?: string;
    thinkingLevel?: string;
    outcome?: string;
  };
}

const SETTINGS_STORAGE_KEY = 'md_writer_mimo_intelligence_settings_v1';
const EVENTS_STORAGE_KEY = 'md_writer_mimo_intelligence_events_v1';

export const DEFAULT_INTELLIGENCE_SETTINGS: IntelligenceSettings = {
  learnFromInteractions: true,
  proactiveSuggestions: true,
  documentAwareness: true,
  rawEventRetentionDays: 30,
  maxStorageBytes: 5 * 1024 * 1024, // 5MB local budget
};

let memorySettings: IntelligenceSettings = { ...DEFAULT_INTELLIGENCE_SETTINGS };
let memoryEvents: IntelligenceEvent[] = [];
let pendingQueue: IntelligenceEvent[] = [];
let flushScheduled = false;

export function loadIntelligenceSettings(): IntelligenceSettings {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_INTELLIGENCE_SETTINGS, ...parsed };
      }
    }
  } catch {}
  return { ...memorySettings };
}

export function saveIntelligenceSettings(
  partial: Partial<IntelligenceSettings>
): IntelligenceSettings {
  const next = { ...loadIntelligenceSettings(), ...partial };
  memorySettings = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {}
  return next;
}

export function loadIntelligenceEvents(): IntelligenceEvent[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {}
  return [...memoryEvents];
}

function saveIntelligenceEvents(events: IntelligenceEvent[]): void {
  memoryEvents = events;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
    }
  } catch {}
}

/**
 * Prunes expired events (>30 days) and enforces the 5MB local storage budget.
 */
export function compactIntelligenceMemory(nowMs: number = Date.now()): {
  keptCount: number;
  removedCount: number;
} {
  const settings = loadIntelligenceSettings();
  const events = loadIntelligenceEvents();
  const cutoffMs = nowMs - settings.rawEventRetentionDays * 24 * 60 * 60 * 1000;

  let filtered = events.filter((e) => e.timestamp >= cutoffMs);
  const removedByAge = events.length - filtered.length;

  // Enforce 5MB budget by trimming oldest records if needed
  let serialized = JSON.stringify(filtered);
  let removedBySize = 0;
  while (serialized.length > settings.maxStorageBytes && filtered.length > 0) {
    const dropCount = Math.max(1, Math.floor(filtered.length * 0.2));
    filtered = filtered.slice(dropCount);
    removedBySize += dropCount;
    serialized = JSON.stringify(filtered);
  }

  if (removedByAge > 0 || removedBySize > 0) {
    saveIntelligenceEvents(filtered);
  }

  return {
    keptCount: filtered.length,
    removedCount: removedByAge + removedBySize,
  };
}

/**
 * Flushes queued intelligence events synchronously (used by idle scheduler and tests).
 */
export function flushIntelligenceEvents(nowMs: number = Date.now()): number {
  flushScheduled = false;
  if (pendingQueue.length === 0) return 0;

  const batch = pendingQueue.splice(0, pendingQueue.length);
  const existing = loadIntelligenceEvents();
  const merged = [...existing, ...batch].slice(-2000); // Hard cap at 2000 recent events
  saveIntelligenceEvents(merged);
  compactIntelligenceMemory(nowMs);
  return batch.length;
}

/**
 * Queues a derived intelligence event for batched idle persistence (0ms editor impact).
 */
export function queueIntelligenceEvent(
  event: Omit<IntelligenceEvent, 'id' | 'timestamp'> & { timestamp?: number }
): void {
  const settings = loadIntelligenceSettings();
  if (!settings.learnFromInteractions) return;

  pendingQueue.push({
    ...event,
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: event.timestamp ?? Date.now(),
  });

  if (pendingQueue.length >= 20) {
    flushIntelligenceEvents();
    return;
  }

  if (!flushScheduled) {
    flushScheduled = true;
    const schedule =
      typeof window !== 'undefined' && typeof (window as any).requestIdleCallback === 'function'
        ? (cb: () => void) => (window as any).requestIdleCallback(cb, { timeout: 2000 })
        : (cb: () => void) => setTimeout(cb, 250);
    schedule(() => {
      flushIntelligenceEvents();
    });
  }
}

export interface ExportedIntelligenceProfile {
  exportedAt: string;
  version: 2;
  settings: IntelligenceSettings;
  learnedPreferences: LearnedPreference[];
  eventCount: number;
}

export function exportIntelligenceProfile(): ExportedIntelligenceProfile {
  flushIntelligenceEvents();
  return {
    exportedAt: new Date().toISOString(),
    version: 2,
    settings: loadIntelligenceSettings(),
    learnedPreferences: loadLearnedPreferences(),
    eventCount: loadIntelligenceEvents().length,
  };
}

export function resetAllIntelligenceData(): void {
  pendingQueue = [];
  flushScheduled = false;
  memoryEvents = [];
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(EVENTS_STORAGE_KEY);
    }
  } catch {}
  clearLearnedPreferences();
  clearGoals();
  clearWorkflowTransitions();
}
