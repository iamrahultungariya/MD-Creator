import { StyleDNA } from '../types/styleDnaTypes';
import { computeDecayedScore, HALF_LIFE_BY_MEMORY_TYPE } from './mimoScoreboardService';
import { loadIntelligenceSettings } from './intelligenceStorageService';

export type PreferenceScope = 'global' | 'category' | 'document';

export type PreferenceKey =
  | 'language'
  | 'detailLevel'
  | 'formattingStyle'
  | 'writingTone'
  | 'editingStyle'
  | 'preferPracticalExamples';

export interface LearnedPreference<T = string | boolean> {
  key: PreferenceKey;
  value: T;
  scope: PreferenceScope;
  scopeId?: string;
  confidence: number; // 0..1
  observations: number;
  source: 'explicit' | 'inferred';
  lastObservedAt: number;
  createdAt: number;
  locked: boolean;
}

export interface EffectivePreferences {
  language: 'english' | 'hinglish' | 'hindi';
  detailLevel: 'concise' | 'standard' | 'detailed';
  formattingStyle: 'tables' | 'bullets' | 'prose' | 'balanced';
  writingTone: string;
  editingStyle: 'minimal_diff' | 'full_restructure';
  preferPracticalExamples: boolean;
}

export interface PersonalizationPacket {
  activeContext: {
    documentType: string;
    task: string;
  };
  relevantPreferences: Partial<EffectivePreferences>;
  responsePolicy: {
    preserveAuthorIntent: boolean;
    avoidFullRewrite: boolean;
  };
}

const STORAGE_KEY = 'md_writer_mimo_learned_prefs_v1';
const INFERRED_CONFIDENCE_THRESHOLD = 0.45;
const memoryFallbackStore = new Map<string, LearnedPreference>();

function makePrefId(key: PreferenceKey, scope: PreferenceScope, scopeId?: string): string {
  return `${scope}:${scopeId || 'default'}:${key}`;
}

export function loadLearnedPreferences(): LearnedPreference[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {
    // Fallback to in-memory store
  }
  return Array.from(memoryFallbackStore.values());
}

export function saveLearnedPreferences(prefs: LearnedPreference[]): void {
  memoryFallbackStore.clear();
  for (const p of prefs) {
    memoryFallbackStore.set(makePrefId(p.key, p.scope, p.scopeId), p);
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLearnedPreferences(): void {
  memoryFallbackStore.clear();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {}
}

export function togglePreferenceLock(
  key: PreferenceKey,
  scope: PreferenceScope = 'global',
  scopeId?: string,
  locked?: boolean
): void {
  const id = makePrefId(key, scope, scopeId);
  const prefs = loadLearnedPreferences().map((p) => {
    if (makePrefId(p.key, p.scope, p.scopeId) !== id) return p;
    return { ...p, locked: locked !== undefined ? locked : !p.locked };
  });
  saveLearnedPreferences(prefs);
}

export function deleteLearnedPreference(
  key: PreferenceKey,
  scope: PreferenceScope = 'global',
  scopeId?: string
): void {
  const id = makePrefId(key, scope, scopeId);
  const prefs = loadLearnedPreferences().filter(
    (p) => makePrefId(p.key, p.scope, p.scopeId) !== id
  );
  saveLearnedPreferences(prefs);
}

export function setExplicitPreference<T extends string | boolean>(
  key: PreferenceKey,
  value: T,
  scope: PreferenceScope = 'global',
  scopeId?: string,
  locked: boolean = true
): LearnedPreference<T> {
  const prefs = loadLearnedPreferences();
  const id = makePrefId(key, scope, scopeId);
  const now = Date.now();
  const existing = prefs.find((p) => makePrefId(p.key, p.scope, p.scopeId) === id);

  const next: LearnedPreference<T> = {
    key,
    value,
    scope,
    ...(scopeId ? { scopeId } : {}),
    confidence: 1,
    observations: (existing?.observations || 0) + 1,
    source: 'explicit',
    lastObservedAt: now,
    createdAt: existing?.createdAt || now,
    locked,
  };

  const filtered = prefs.filter((p) => makePrefId(p.key, p.scope, p.scopeId) !== id);
  filtered.push(next);
  saveLearnedPreferences(filtered);
  return next;
}

export function inferPreferenceObservation<T extends string | boolean>(
  key: PreferenceKey,
  value: T,
  scope: PreferenceScope = 'global',
  scopeId?: string,
  nowMs: number = Date.now()
): LearnedPreference | null {
  const prefs = loadLearnedPreferences();
  const id = makePrefId(key, scope, scopeId);
  const existing = prefs.find((p) => makePrefId(p.key, p.scope, p.scopeId) === id);

  // Never overwrite a locked explicit preference
  if (existing && existing.locked) {
    return existing;
  }

  let nextConfidence: number;
  let nextObservations: number;

  if (existing && existing.value === value) {
    const decayedConf = computeDecayedScore(
      existing.confidence,
      existing.lastObservedAt,
      HALF_LIFE_BY_MEMORY_TYPE.preference,
      nowMs
    );
    nextConfidence = Math.min(0.95, decayedConf + (1 - decayedConf) * 0.25);
    nextObservations = existing.observations + 1;
  } else if (existing && existing.value !== value) {
    // Competing signal reduces old confidence before switching
    const decayedConf = computeDecayedScore(
      existing.confidence,
      existing.lastObservedAt,
      HALF_LIFE_BY_MEMORY_TYPE.preference,
      nowMs
    );
    if (decayedConf > 0.55) {
      const weakened: LearnedPreference = {
        ...existing,
        confidence: Math.max(0.2, decayedConf - 0.2),
        lastObservedAt: nowMs,
      };
      const filtered = prefs.filter((p) => makePrefId(p.key, p.scope, p.scopeId) !== id);
      filtered.push(weakened);
      saveLearnedPreferences(filtered);
      return weakened;
    }
    nextConfidence = 0.48;
    nextObservations = 1;
  } else {
    nextConfidence = 0.48;
    nextObservations = 1;
  }

  const next: LearnedPreference<T> = {
    key,
    value,
    scope,
    ...(scopeId ? { scopeId } : {}),
    confidence: Number(nextConfidence.toFixed(4)),
    observations: nextObservations,
    source: 'inferred',
    lastObservedAt: nowMs,
    createdAt: existing?.createdAt || nowMs,
    locked: false,
  };

  const filtered = prefs.filter((p) => makePrefId(p.key, p.scope, p.scopeId) !== id);
  filtered.push(next);
  saveLearnedPreferences(filtered);
  return next;
}

/**
 * Extracts preference signals from a user prompt without storing raw prompt text.
 */
export function extractPromptPreferenceSignals(prompt: string): Partial<EffectivePreferences> {
  const lower = prompt.toLowerCase();
  const signals: Partial<EffectivePreferences> = {};

  if (/\b(hinglish|hindi me|hinglish me|samjha|batao)\b/.test(lower)) {
    signals.language = 'hinglish';
  } else if (/\b(in hindi|shuddh hindi)\b/.test(lower)) {
    signals.language = 'hindi';
  } else if (/\b(in english|english me)\b/.test(lower)) {
    signals.language = 'english';
  }

  if (/\b(concise|brief|short|tl;dr|tldr|chota|bullet only)\b/.test(lower)) {
    signals.detailLevel = 'concise';
  } else if (/\b(detailed|in-depth|in depth|deep dive|thorough|step by step|detail me)\b/.test(lower)) {
    signals.detailLevel = 'detailed';
  }

  if (/\b(table|tabulate|comparison table|matrix)\b/.test(lower)) {
    signals.formattingStyle = 'tables';
  } else if (/\b(bullet|points|checklist)\b/.test(lower)) {
    signals.formattingStyle = 'bullets';
  } else if (/\b(paragraph|prose|essay)\b/.test(lower)) {
    signals.formattingStyle = 'prose';
  }

  if (/\b(example|examples|practical|real-world|real world|snippet|udahaaran)\b/.test(lower)) {
    signals.preferPracticalExamples = true;
  }

  if (/\b(minimal|surgical|small edit|preserve)\b/.test(lower)) {
    signals.editingStyle = 'minimal_diff';
  } else if (/\b(full rewrite|restructure|overhaul|chaos to clarity)\b/.test(lower)) {
    signals.editingStyle = 'full_restructure';
  }

  return signals;
}

/**
 * Observes preference signals from a submitted prompt and persists them locally.
 */
export function observePreferenceSignalsFromPrompt(
  prompt: string,
  docId?: string,
  isPrivateDoc: boolean = false
): void {
  if (isPrivateDoc || !prompt.trim() || !loadIntelligenceSettings().learnFromInteractions) return;
  const signals = extractPromptPreferenceSignals(prompt);

  // Language & detail/format are learned globally; doc-specific edits stay scoped when docId is provided
  if (signals.language) {
    inferPreferenceObservation('language', signals.language, 'global');
  }
  if (signals.detailLevel) {
    inferPreferenceObservation('detailLevel', signals.detailLevel, 'global');
  }
  if (signals.formattingStyle) {
    inferPreferenceObservation(
      'formattingStyle',
      signals.formattingStyle,
      docId ? 'document' : 'global',
      docId
    );
  }
  if (signals.preferPracticalExamples !== undefined) {
    inferPreferenceObservation('preferPracticalExamples', signals.preferPracticalExamples, 'global');
  }
  if (signals.editingStyle) {
    inferPreferenceObservation(
      'editingStyle',
      signals.editingStyle,
      docId ? 'document' : 'global',
      docId
    );
  }
}

function getEffectiveConfidence(pref: LearnedPreference, nowMs: number): number {
  if (pref.source === 'explicit' || pref.locked) return 1;
  return computeDecayedScore(
    pref.confidence,
    pref.lastObservedAt,
    HALF_LIFE_BY_MEMORY_TYPE.preference,
    nowMs
  );
}

/**
 * Resolves preferences using strict priority:
 * Current user instruction -> Explicit saved preference -> Document-specific -> Inferred global -> Default
 */
export function resolveEffectivePreferences(options: {
  prompt?: string;
  docId?: string;
  category?: string;
  styleDna?: Partial<StyleDNA>;
  nowMs?: number;
}): EffectivePreferences {
  const { prompt = '', docId, category, styleDna, nowMs = Date.now() } = options;
  const prefs = loadLearnedPreferences();
  const promptSignals = extractPromptPreferenceSignals(prompt);

  const pickValue = <T extends string | boolean>(
    key: PreferenceKey,
    defaultValue: T
  ): T => {
    // 1. Current user instruction always wins
    if (promptSignals[key as keyof EffectivePreferences] !== undefined) {
      return promptSignals[key as keyof EffectivePreferences] as T;
    }

    const matching = prefs.filter((p) => p.key === key);

    // 2. Explicit saved / locked preference (document -> category -> global)
    const explicit =
      matching.find((p) => (p.source === 'explicit' || p.locked) && p.scope === 'document' && p.scopeId === docId) ||
      matching.find((p) => (p.source === 'explicit' || p.locked) && p.scope === 'category' && p.scopeId === category) ||
      matching.find((p) => (p.source === 'explicit' || p.locked) && p.scope === 'global');
    if (explicit) return explicit.value as T;

    // 3. Document-specific inferred preference
    if (docId) {
      const docPref = matching.find(
        (p) =>
          p.scope === 'document' &&
          p.scopeId === docId &&
          getEffectiveConfidence(p, nowMs) >= INFERRED_CONFIDENCE_THRESHOLD
      );
      if (docPref) return docPref.value as T;
    }

    // 4. Category / Global inferred preference
    const inferred =
      matching.find(
        (p) =>
          p.scope === 'category' &&
          p.scopeId === category &&
          getEffectiveConfidence(p, nowMs) >= INFERRED_CONFIDENCE_THRESHOLD
      ) ||
      matching.find(
        (p) =>
          p.scope === 'global' &&
          getEffectiveConfidence(p, nowMs) >= INFERRED_CONFIDENCE_THRESHOLD
      );
    if (inferred) return inferred.value as T;

    // 5. Default behavior
    return defaultValue;
  };

  return {
    language: pickValue('language', 'english'),
    detailLevel: pickValue(
      'detailLevel',
      styleDna?.tone === 'concise' ? 'concise' : 'standard'
    ),
    formattingStyle: pickValue(
      'formattingStyle',
      styleDna?.formatting === 'bullet-heavy'
        ? 'bullets'
        : styleDna?.formatting === 'prose-focused'
        ? 'prose'
        : 'balanced'
    ),
    writingTone: pickValue('writingTone', styleDna?.tone || 'crisp-technical'),
    editingStyle: pickValue('editingStyle', 'minimal_diff'),
    preferPracticalExamples: pickValue('preferPracticalExamples', false),
  };
}

/**
 * Builds a compact Personalization Packet for Gemini (target <= 500-850 tokens; lean for simple queries).
 */
export function buildPersonalizationPacket(options: {
  prompt: string;
  docId?: string;
  documentType?: string;
  task: string;
  isPrivateDoc?: boolean;
  isSimpleQuery?: boolean;
  styleDna?: Partial<StyleDNA>;
}): PersonalizationPacket {
  const {
    prompt,
    docId,
    documentType = 'general',
    task,
    isPrivateDoc = false,
    isSimpleQuery = false,
    styleDna,
  } = options;

  const effective = resolveEffectivePreferences({
    prompt,
    docId: isPrivateDoc ? undefined : docId,
    category: isPrivateDoc ? undefined : documentType,
    styleDna,
  });

  if (isSimpleQuery) {
    return {
      activeContext: {
        documentType,
        task,
      },
      relevantPreferences: {
        language: effective.language,
        detailLevel: effective.detailLevel,
      },
      responsePolicy: {
        preserveAuthorIntent: true,
        avoidFullRewrite: effective.editingStyle === 'minimal_diff',
      },
    };
  }

  return {
    activeContext: {
      documentType,
      task,
    },
    relevantPreferences: {
      language: effective.language,
      detailLevel: effective.detailLevel,
      formattingStyle: effective.formattingStyle,
      preferPracticalExamples: effective.preferPracticalExamples,
      editingStyle: effective.editingStyle,
    },
    responsePolicy: {
      preserveAuthorIntent: true,
      avoidFullRewrite: effective.editingStyle === 'minimal_diff',
    },
  };
}

/**
 * Formats the Personalization Packet as a compact, non-privileged system context block.
 */
export function formatPersonalizationPacketPromptLayer(packet: PersonalizationPacket): string {
  return `[Personalization Packet (Learned User Preferences — Current User Instruction Takes Priority)]\n${JSON.stringify(
    packet
  )}`;
}
