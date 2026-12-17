import { DocumentCategory } from './astContextEngine';
import { loadIntelligenceSettings } from './intelligenceStorageService';

// ============================================================================
// Phase 3: Goal Continuity & Role-Based Contextual Profiles
// ============================================================================

export type MimoRoleProfile = 'student' | 'developer' | 'product' | 'writing';

export interface ActiveGoal {
  goalId: string;
  docId: string;
  goal: string;
  scope: 'document' | 'global';
  status: 'in_progress' | 'completed';
  completed: string[];
  pending: string[];
  source: 'explicit_user_request';
  updatedAt: number;
}

const GOALS_STORAGE_KEY = 'md_writer_mimo_active_goals_v1';
const TRANSITIONS_STORAGE_KEY = 'md_writer_mimo_workflow_transitions_v1';
const BANDIT_STORAGE_KEY = 'md_writer_mimo_bandit_stats_v1';

const memoryGoals = new Map<string, ActiveGoal>();
let memoryTransitions: WorkflowTransitionStore = {
  firstOrder: {},
  secondOrder: {},
  contextual: {},
  lastDocId: null,
  lastActionAt: 0,
  recentActions: [],
};
const memoryBandit = new Map<string, { alpha: number; beta: number }>();

const INACTIVITY_RESET_MS = 30 * 60 * 1000; // 30 minutes
const MIN_TRANSITION_COUNT = 2;

export function resolveRoleProfile(
  category: DocumentCategory,
  manualOverride?: MimoRoleProfile
): MimoRoleProfile {
  if (manualOverride) return manualOverride;
  switch (category) {
    case 'study':
    case 'research':
      return 'student';
    case 'technical':
      return 'developer';
    case 'business':
      return 'product';
    default:
      return 'writing';
  }
}

function loadGoalsMap(): Map<string, ActiveGoal> {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(GOALS_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw) as ActiveGoal[];
        if (Array.isArray(arr)) {
          const map = new Map<string, ActiveGoal>();
          for (const g of arr) map.set(g.docId, g);
          return map;
        }
      }
    }
  } catch {}
  return new Map(memoryGoals);
}

function saveGoalsMap(map: Map<string, ActiveGoal>): void {
  memoryGoals.clear();
  for (const [k, v] of map.entries()) memoryGoals.set(k, v);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(Array.from(map.values())));
    }
  } catch {}
}

export function clearGoals(): void {
  memoryGoals.clear();
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(GOALS_STORAGE_KEY);
  } catch {}
}

export function getActiveGoalForDoc(docId: string): ActiveGoal | null {
  if (!docId) return null;
  const map = loadGoalsMap();
  const goal = map.get(docId);
  return goal && goal.status === 'in_progress' ? goal : null;
}

/**
 * Detects explicit goal declarations (e.g., "prepare DBMS exam", "goal: ...")
 * and initializes per-document task continuity without assuming completion.
 */
export function detectAndRecordGoalFromPrompt(
  prompt: string,
  docId: string,
  isPrivateDoc: boolean = false
): ActiveGoal | null {
  if (isPrivateDoc || !docId || !prompt.trim() || !loadIntelligenceSettings().learnFromInteractions) return null;
  const lower = prompt.toLowerCase();

  const isGoalDeclaration =
    /\b(goal:|prepare for|preparation karni|preparing for|study plan|complete this project|exam ki preparation)\b/.test(
      lower
    );
  if (!isGoalDeclaration) return null;

  const cleanGoal = prompt.trim().replace(/^goal:\s*/i, '').slice(0, 100);
  const defaultPending = /\b(exam|study|unit|dbms|revision|preparation)\b/.test(lower)
    ? ['Summarize key concepts', 'Practice questions', 'Review weak areas']
    : ['Structure core outline', 'Refine clarity & flow', 'Review completeness'];

  const goal: ActiveGoal = {
    goalId: `goal_${docId.slice(0, 8)}_${Date.now()}`,
    docId,
    goal: cleanGoal,
    scope: 'document',
    status: 'in_progress',
    completed: [],
    pending: defaultPending,
    source: 'explicit_user_request',
    updatedAt: Date.now(),
  };

  const map = loadGoalsMap();
  map.set(docId, goal);
  saveGoalsMap(map);
  return goal;
}

/**
 * Marks a goal step completed ONLY on explicit confirmation or verified operation completion.
 */
export function markGoalStepCompleted(docId: string, stepLabel: string): ActiveGoal | null {
  const map = loadGoalsMap();
  const existing = map.get(docId);
  if (!existing) return null;

  const norm = stepLabel.toLowerCase().trim();
  const matchedPending = existing.pending.find((p) => p.toLowerCase().includes(norm) || norm.includes(p.toLowerCase()));
  const completedLabel = matchedPending || stepLabel;

  const nextCompleted = existing.completed.includes(completedLabel)
    ? existing.completed
    : [...existing.completed, completedLabel];
  const nextPending = existing.pending.filter((p) => p !== completedLabel);

  const updated: ActiveGoal = {
    ...existing,
    completed: nextCompleted,
    pending: nextPending,
    status: nextPending.length === 0 ? 'completed' : 'in_progress',
    updatedAt: Date.now(),
  };

  map.set(docId, updated);
  saveGoalsMap(map);
  return updated;
}

// ============================================================================
// Phase 4: Variable-Order Markov Workflow Predictor & Suppression
// ============================================================================

export interface WorkflowTransitionStore {
  firstOrder: Record<string, Record<string, number>>;
  secondOrder: Record<string, Record<string, number>>;
  contextual: Record<string, Record<string, number>>;
  lastDocId: string | null;
  lastActionAt: number;
  recentActions: string[];
}

function loadTransitions(): WorkflowTransitionStore {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(TRANSITIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkflowTransitionStore;
        if (parsed && parsed.firstOrder) return parsed;
      }
    }
  } catch {}
  return memoryTransitions;
}

function saveTransitions(store: WorkflowTransitionStore): void {
  memoryTransitions = store;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TRANSITIONS_STORAGE_KEY, JSON.stringify(store));
    }
  } catch {}
}

export function clearWorkflowTransitions(): void {
  memoryTransitions = {
    firstOrder: {},
    secondOrder: {},
    contextual: {},
    lastDocId: null,
    lastActionAt: 0,
    recentActions: [],
  };
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(TRANSITIONS_STORAGE_KEY);
  } catch {}
}

export function resetWorkflowSequence(): void {
  const store = loadTransitions();
  store.recentActions = [];
  saveTransitions(store);
}

/**
 * Records a completed user action into first-order, second-order, and contextual Markov tables.
 * Resets sequence on document switch or >30min inactivity.
 */
export function recordWorkflowAction(
  actionId: string,
  docId: string,
  docCategory: DocumentCategory = 'general',
  nowMs: number = Date.now()
): void {
  if (!actionId || !loadIntelligenceSettings().learnFromInteractions) return;
  const store = loadTransitions();

  const docSwitched = store.lastDocId !== null && store.lastDocId !== docId;
  const inactiveTooLong = store.lastActionAt > 0 && nowMs - store.lastActionAt > INACTIVITY_RESET_MS;

  if (docSwitched || inactiveTooLong) {
    store.recentActions = [];
  }

  const prev = store.recentActions;
  if (prev.length >= 1) {
    const last1 = prev[prev.length - 1];
    store.firstOrder[last1] = store.firstOrder[last1] || {};
    store.firstOrder[last1][actionId] = (store.firstOrder[last1][actionId] || 0) + 1;

    const ctxKey = `${docCategory}:${last1}`;
    store.contextual[ctxKey] = store.contextual[ctxKey] || {};
    store.contextual[ctxKey][actionId] = (store.contextual[ctxKey][actionId] || 0) + 1;
  }

  if (prev.length >= 2) {
    const last2Key = `${prev[prev.length - 2]}>${prev[prev.length - 1]}`;
    store.secondOrder[last2Key] = store.secondOrder[last2Key] || {};
    store.secondOrder[last2Key][actionId] = (store.secondOrder[last2Key][actionId] || 0) + 1;
  }

  store.recentActions = [...prev.slice(-2), actionId];
  store.lastDocId = docId;
  store.lastActionAt = nowMs;
  saveTransitions(store);
}

function rankTransitions(counts: Record<string, number> | undefined): Array<{ actionId: string; probability: number; count: number }> {
  if (!counts) return [];
  const entries = Object.entries(counts).filter(([, c]) => c >= MIN_TRANSITION_COUNT);
  if (entries.length === 0) return [];

  const total = entries.reduce((sum, [, c]) => sum + c, 0);
  // Laplace smoothing (+1 / (total + k))
  const k = entries.length;
  return entries
    .map(([actionId, count]) => ({
      actionId,
      count,
      probability: Number(((count + 1) / (total + k)).toFixed(4)),
    }))
    .sort((a, b) => b.probability - a.probability);
}

/**
 * Predicts likely next actions using second-order -> contextual -> first-order fallback.
 */
export function predictNextWorkflowActions(
  docId: string,
  docCategory: DocumentCategory = 'general',
  limit: number = 3
): Array<{ actionId: string; probability: number; level: 'second_order' | 'contextual' | 'first_order' }> {
  const store = loadTransitions();
  if (store.lastDocId && store.lastDocId !== docId) {
    return [];
  }

  const prev = store.recentActions;
  if (prev.length === 0) return [];

  const results: Array<{
    actionId: string;
    probability: number;
    level: 'second_order' | 'contextual' | 'first_order';
  }> = [];
  const seen = new Set<string>();

  if (prev.length >= 2) {
    const key2 = `${prev[prev.length - 2]}>${prev[prev.length - 1]}`;
    for (const item of rankTransitions(store.secondOrder[key2])) {
      if (!seen.has(item.actionId)) {
        seen.add(item.actionId);
        results.push({ actionId: item.actionId, probability: item.probability, level: 'second_order' });
      }
    }
  }

  const last1 = prev[prev.length - 1];
  const ctxKey = `${docCategory}:${last1}`;
  for (const item of rankTransitions(store.contextual[ctxKey])) {
    if (!seen.has(item.actionId)) {
      seen.add(item.actionId);
      results.push({ actionId: item.actionId, probability: item.probability, level: 'contextual' });
    }
  }

  for (const item of rankTransitions(store.firstOrder[last1])) {
    if (!seen.has(item.actionId)) {
      seen.add(item.actionId);
      results.push({ actionId: item.actionId, probability: item.probability, level: 'first_order' });
    }
  }

  return results.slice(0, limit);
}

// ============================================================================
// Beta-Bernoulli Thompson Sampling & Proactive Suppression
// ============================================================================

function loadBanditMap(): Map<string, { alpha: number; beta: number }> {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(BANDIT_STORAGE_KEY);
      if (raw) {
        const obj = JSON.parse(raw) as Record<string, { alpha: number; beta: number }>;
        const map = new Map<string, { alpha: number; beta: number }>();
        for (const [k, v] of Object.entries(obj)) map.set(k, v);
        return map;
      }
    }
  } catch {}
  return new Map(memoryBandit);
}

function saveBanditMap(map: Map<string, { alpha: number; beta: number }>): void {
  memoryBandit.clear();
  for (const [k, v] of map.entries()) memoryBandit.set(k, v);
  try {
    if (typeof localStorage !== 'undefined') {
      const obj: Record<string, { alpha: number; beta: number }> = {};
      for (const [k, v] of map.entries()) obj[k] = v;
      localStorage.setItem(BANDIT_STORAGE_KEY, JSON.stringify(obj));
    }
  } catch {}
}

export function recordBanditOutcome(actionId: string, accepted: boolean): void {
  const map = loadBanditMap();
  const cur = map.get(actionId) || { alpha: 1, beta: 1 };
  map.set(actionId, {
    alpha: cur.alpha + (accepted ? 1 : 0),
    beta: cur.beta + (accepted ? 0 : 1),
  });
  saveBanditMap(map);
}

function sampleBetaMeanWithJitter(alpha: number, beta: number): number {
  const mean = alpha / (alpha + beta);
  const std = Math.sqrt((alpha * beta) / (Math.pow(alpha + beta, 2) * (alpha + beta + 1)));
  // Box-Muller normal approximation for lightweight Thompson exploration
  const u1 = Math.max(1e-6, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(0, Math.min(1, mean + z * std));
}

/**
 * Selects up to `maxVisible` (default 3) suggestions balancing proven (~80%),
 * contextual (~15%), and controlled exploration (~5%) via Beta-Bernoulli sampling.
 */
export function selectWithExploration<T extends { id: string; task?: string }>(
  ranked: T[],
  explorationPool: T[],
  maxVisible: number = 3,
  exploreProbability: number = 0.05
): T[] {
  if (ranked.length === 0) return explorationPool.slice(0, maxVisible);
  const base = ranked.slice(0, maxVisible);

  if (explorationPool.length === 0 || Math.random() > exploreProbability) {
    return base;
  }

  const bandit = loadBanditMap();
  const existingIds = new Set(base.map((b) => b.id));
  const unseen = explorationPool.filter((c) => !existingIds.has(c.id));
  if (unseen.length === 0) return base;

  const bestExplore = unseen
    .map((item) => {
      const key = item.task || item.id;
      const stats = bandit.get(key) || { alpha: 1, beta: 1 };
      return { item, sample: sampleBetaMeanWithJitter(stats.alpha, stats.beta) };
    })
    .sort((a, b) => b.sample - a.sample)[0]?.item;

  if (!bestExplore) return base;
  if (base.length < maxVisible) return [...base, bestExplore];
  return [...base.slice(0, maxVisible - 1), bestExplore];
}

export interface SuppressionContext {
  isTyping?: boolean;
  isGenerating?: boolean;
  isPrivateDoc?: boolean;
  proactiveDisabled?: boolean;
  contextLength?: number;
  lastProactiveShownAt?: number;
  cooldownSeconds?: number;
  nowMs?: number;
}

export const PROACTIVE_LIMITS = {
  maxVisible: 3,
  proactiveCooldownSeconds: 120,
  minimumRelevance: 0.75,
} as const;

export function shouldSuppressSuggestions(ctx: SuppressionContext): {
  suppressed: boolean;
  reason?: string;
} {
  const settings = loadIntelligenceSettings();
  if (ctx.proactiveDisabled || !settings.proactiveSuggestions) {
    return { suppressed: true, reason: 'user_disabled_proactive_mode' };
  }
  if (ctx.isPrivateDoc) return { suppressed: true, reason: 'document_is_private' };
  if (ctx.isTyping) return { suppressed: true, reason: 'user_is_actively_typing' };
  if (ctx.isGenerating) return { suppressed: true, reason: 'ai_request_is_running' };
  if (typeof ctx.contextLength === 'number' && ctx.contextLength < 20) {
    return { suppressed: true, reason: 'context_is_insufficient' };
  }
  const cooldownMs = (ctx.cooldownSeconds ?? PROACTIVE_LIMITS.proactiveCooldownSeconds) * 1000;
  const now = ctx.nowMs ?? Date.now();
  if (ctx.lastProactiveShownAt && now - ctx.lastProactiveShownAt < cooldownMs) {
    return { suppressed: true, reason: 'proactive_cooldown_active' };
  }
  return { suppressed: false };
}
