import { db, saveDocument, getDocumentContent } from '../../../db';
import { syncDocumentToSupabase, supabase } from '../../../lib/supabase';
import { MimoMessage } from '../types/mimoTypes';
import { profileDocument } from './astContextEngine';
import {
  predictNextWorkflowActions,
  recordBanditOutcome,
  selectWithExploration,
} from './workflowPredictorService';

export const SCOREBOARD_DOC_ID = 'mimo_task_scoreboard';
export const SCOREBOARD_FILENAME = 'mimo_task_scoreboard.md';

export interface TaskScore {
  task: string;
  label: string;
  score: number;
  lastUsedAt: number;
  feedbackScore?: number;
  recentRejections?: number;
  lastRejectedAt?: number;
}

export type IntentCategory =
  | 'Understanding'
  | 'Writing'
  | 'Analysis'
  | 'Visualization'
  | 'Learning';

export type FeedbackEventType =
  | 'suggestion_clicked'
  | 'operation_completed'
  | 'edit_accepted'
  | 'manual_repeat'
  | 'explicit_helpful'
  | 'suggestion_ignored'
  | 'suggestion_dismissed'
  | 'edit_rejected'
  | 'edit_undone'
  | 'explicit_irrelevant';

export const FEEDBACK_REWARDS: Record<FeedbackEventType, number> = {
  suggestion_clicked: 0.5,
  operation_completed: 2,
  edit_accepted: 3,
  manual_repeat: 1,
  explicit_helpful: 4,
  suggestion_ignored: 0,
  suggestion_dismissed: -1,
  edit_rejected: -2,
  edit_undone: -3,
  explicit_irrelevant: -4,
};

export const HALF_LIFE_BY_MEMORY_TYPE = {
  topic: 3,
  operation: 7,
  workflow: 21,
  preference: 60,
} as const;

export interface MultiFactorSignals {
  documentRelevance: number; // C (0..1)
  recentBehavior: number; // R (0..1)
  historicalFrequency: number; // F (0..1)
  acceptanceHistory: number; // A (0..1)
  workflowPrediction: number; // W (0..1)
  preferenceAlignment: number; // P (0..1)
  recentRejections?: number;
}

// Canonical Intent Mapping & Synonym Lexicon (English + Hinglish)
const CANONICAL_INTENTS: Record<
  string,
  { category: IntentCategory; label: string; keywords: string[]; phrases: string[] }
> = {
  summarization: {
    category: 'Understanding',
    label: 'Summarize Key Takeaways',
    phrases: ['tl;dr', 'tldr', 'short kar', 'chota kar', 'important points', 'key takeaways', 'summary nikal'],
    keywords: ['summarize', 'summary', 'summar', 'gist', 'takeaway', 'bullet', 'brief', 'synopsis', 'overview', 'tldr'],
  },
  qa_explanation: {
    category: 'Understanding',
    label: 'Explain Core Concepts',
    phrases: ['what is', 'how does', 'kya hai', 'kaise kaam', 'samjha de'],
    keywords: ['explain', 'why', 'define', 'meaning', 'samjha', 'batao', 'concept'],
  },
  simplify: {
    category: 'Understanding',
    label: 'Simplify Technical Jargon',
    phrases: ['easy language', 'beginner friendly', 'aasan bhasha', 'simple words'],
    keywords: ['simplify', 'simpler', 'jargon', 'beginner', 'aasan', 'eli5'],
  },
  explain_hinglish: {
    category: 'Understanding',
    label: 'Explain in Hinglish',
    phrases: ['explain in hindi', 'hindi me', 'hinglish me', 'in hinglish'],
    keywords: ['hinglish', 'hindi'],
  },
  grammar_polish: {
    category: 'Writing',
    label: 'Polish Flow & Grammar',
    phrases: ['theek kar', 'sudhar de', 'fix grammar', 'polish flow'],
    keywords: ['polish', 'grammar', 'improve', 'clarity', 'refine', 'proofread', 'flow', 'spelling', 'rewrite'],
  },
  chaos_to_clarity: {
    category: 'Writing',
    label: 'Chaos to Clarity Brain-Dump',
    phrases: ['brain dump', 'structure notes', 'organize thoughts', 'stream of consciousness', 'chaos to clarity'],
    keywords: ['chaos', 'dump', 'restructure', 'organize'],
  },
  outline_expansion: {
    category: 'Writing',
    label: 'Expand Outline & Headings',
    phrases: ['draft next', 'continue writing', 'lamba kar', 'add headings'],
    keywords: ['outline', 'heading', 'sections', 'toc', 'expand', 'elaborate'],
  },
  code_analysis: {
    category: 'Analysis',
    label: 'Analyze Code & Architecture',
    phrases: ['find bug', 'code review', 'architecture review'],
    keywords: ['code', 'debug', 'typescript', 'javascript', 'python', 'refactor', 'function', 'syntax', 'architecture'],
  },
  deep_review: {
    category: 'Analysis',
    label: 'Review & Find Contradictions',
    phrases: ['find contradictions', 'deep review', 'extract insights', 'cross vault'],
    keywords: ['review', 'audit', 'contradiction', 'compare', 'insights', 'critique', 'flaw'],
  },
  table_synthesis: {
    category: 'Visualization',
    label: 'Synthesize Comparison Table',
    phrases: ['comparison table', 'make table', 'create chart', 'flow diagram'],
    keywords: ['table', 'tabulate', 'matrix', 'comparison', 'grid', 'columns', 'rows', 'chart', 'diagram', 'mermaid', 'calculator'],
  },
  learning_practice: {
    category: 'Learning',
    label: 'Practice Questions & Revision',
    phrases: ['practice questions', 'revision notes', 'test me', 'quiz me'],
    keywords: ['quiz', 'practice', 'revision', 'flashcard', 'mcq', 'exam', 'study'],
  },
};

// Default seed scoreboard if none exists yet
const DEFAULT_SCORES: Record<string, number> = {
  summarization: 3,
  grammar_polish: 2,
  table_synthesis: 1,
  explain_hinglish: 1,
  chaos_to_clarity: 1,
};

let debouncedSyncTimer: ReturnType<typeof setTimeout> | null = null;
let cachedScoreboard: TaskScore[] | null = null;
let isScoreboardDirty = false;

/**
 * Lazy exponential time decay: S_t = S_0 * 2^(-t / H)
 */
export function computeDecayedScore(
  baseScore: number,
  lastUsedAtMs: number,
  halfLifeDays: number = HALF_LIFE_BY_MEMORY_TYPE.operation,
  nowMs: number = Date.now()
): number {
  if (!Number.isFinite(baseScore) || baseScore <= 0) return 0;
  if (!Number.isFinite(halfLifeDays) || halfLifeDays <= 0) return baseScore;
  const elapsedMs = Math.max(0, nowMs - (lastUsedAtMs || nowMs));
  const elapsedDays = elapsedMs / (1000 * 60 * 60 * 24);
  return baseScore * Math.pow(2, -elapsedDays / halfLifeDays);
}

/**
 * Multi-factor suggestion scoring engine 2.0:
 * S = 0.30C + 0.20R + 0.15F + 0.15A + 0.10W + 0.10P
 */
export function computeMultiFactorScore(signals: MultiFactorSignals): number {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  const raw =
    0.30 * clamp01(signals.documentRelevance) +
    0.20 * clamp01(signals.recentBehavior) +
    0.15 * clamp01(signals.historicalFrequency) +
    0.15 * clamp01(signals.acceptanceHistory) +
    0.10 * clamp01(signals.workflowPrediction) +
    0.10 * clamp01(signals.preferenceAlignment);

  const rejectionPenalty = Math.min(0.45, Math.max(0, (signals.recentRejections || 0) * 0.15));
  return Math.max(0, Math.min(1, raw - rejectionPenalty));
}

/**
 * Deduplicates suggestions by canonical task, id, or normalized label.
 */
export function deduplicateSuggestions<
  T extends { id: string; label: string; task?: string }
>(items: T[]): T[] {
  const seenTasks = new Set<string>();
  const seenIds = new Set<string>();
  const seenLabels = new Set<string>();
  const result: T[] = [];

  for (const item of items) {
    const normLabel = item.label.toLowerCase().trim();
    if (seenIds.has(item.id) || seenLabels.has(normLabel)) continue;
    if (item.task && seenTasks.has(item.task)) continue;

    seenIds.add(item.id);
    seenLabels.add(normLabel);
    if (item.task) seenTasks.add(item.task);
    result.push(item);
  }

  return result;
}

/**
 * Parses markdown bullet points into TaskScore objects
 */
function parseScoreboardMarkdown(markdown: string): TaskScore[] {
  const scores: TaskScore[] = [];
  const lines = markdown.split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(/^[-*]\s*([a-zA-Z0-9_-]+)\s*:\s*(\d+(?:\.\d+)?)(.*)$/);
    if (match) {
      const task = match[1].toLowerCase().trim();
      const score = parseFloat(match[2]);
      const meta = match[3] || '';
      const tsMatch = meta.match(/@ts=(\d+)/);
      const fbMatch = meta.match(/@fb=(-?\d+(?:\.\d+)?)/);
      const rejMatch = meta.match(/@rej=(\d+)/);
      const canonical = CANONICAL_INTENTS[task];
      scores.push({
        task,
        label: canonical?.label || task.replace(/_/g, ' '),
        score,
        lastUsedAt: tsMatch ? parseInt(tsMatch[1], 10) : Date.now(),
        feedbackScore: fbMatch ? parseFloat(fbMatch[1]) : 0,
        recentRejections: rejMatch ? parseInt(rejMatch[1], 10) : 0,
      });
    }
  }

  return scores;
}

/**
 * Serializes TaskScore objects into human-readable Markdown with YAML frontmatter
 */
function serializeScoreboardMarkdown(scores: TaskScore[]): string {
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const now = Date.now();

  const lines = [
    '---',
    'type: mimo_task_scoreboard',
    'version: 2',
    `updatedAt: ${now}`,
    'description: "Mimo Adaptive Intelligence Task & Feedback Profile"',
    '---',
    '',
    '# Mimo Task Preference Scoreboard',
    '',
  ];

  for (const s of sorted) {
    const fb = s.feedbackScore ? ` @fb=${Number(s.feedbackScore.toFixed(2))}` : '';
    const rej = s.recentRejections ? ` @rej=${s.recentRejections}` : '';
    lines.push(`- ${s.task}: ${s.score} @ts=${s.lastUsedAt || now}${fb}${rej}`);
  }

  lines.push('');
  return lines.join('\n');
}

function editDistanceOneOrLess(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a.length < 4 || b.length < 4) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return true;
}

/**
 * Classifies an incoming user prompt into a canonical intent with category & confidence.
 */
export function classifyIntentDetail(rawPrompt: string): {
  task: string;
  category: IntentCategory | 'General';
  label: string;
  confidence: number;
} {
  const lower = rawPrompt.toLowerCase().trim();

  // 1. Direct quick action & slash command match
  if (lower === 'summarize' || lower === 'summary' || lower.startsWith('/summarize') || lower.startsWith('/compact')) {
    return { task: 'summarization', category: 'Understanding', label: CANONICAL_INTENTS.summarization.label, confidence: 1 };
  }
  if (lower === 'improve' || lower === 'polish' || lower.startsWith('/polish') || lower.startsWith('/clean-md')) {
    return { task: 'grammar_polish', category: 'Writing', label: CANONICAL_INTENTS.grammar_polish.label, confidence: 1 };
  }
  if (lower === 'table' || lower === 'make table' || lower.startsWith('/table')) {
    return { task: 'table_synthesis', category: 'Visualization', label: CANONICAL_INTENTS.table_synthesis.label, confidence: 1 };
  }
  if (lower === 'translate' || lower === 'hinglish' || lower.startsWith('/hinglish')) {
    return { task: 'explain_hinglish', category: 'Understanding', label: CANONICAL_INTENTS.explain_hinglish.label, confidence: 1 };
  }
  if (lower === 'chaos-to-clarity' || lower === 'chaos' || lower.startsWith('/clarity')) {
    return { task: 'chaos_to_clarity', category: 'Writing', label: CANONICAL_INTENTS.chaos_to_clarity.label, confidence: 1 };
  }
  if (lower.startsWith('/review') || lower.startsWith('/insights')) {
    return { task: 'deep_review', category: 'Analysis', label: CANONICAL_INTENTS.deep_review.label, confidence: 1 };
  }
  if (lower.startsWith('/analyze') || lower.startsWith('/deep')) {
    return { task: 'code_analysis', category: 'Analysis', label: CANONICAL_INTENTS.code_analysis.label, confidence: 1 };
  }

  // 2. Phrase + keyword + fuzzy token scoring across taxonomy
  const tokens = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let bestTask: string | null = null;
  let bestScore = 0;

  for (const [key, config] of Object.entries(CANONICAL_INTENTS)) {
    let score = 0;
    for (const phrase of config.phrases) {
      if (lower.includes(phrase)) score += 3;
    }
    for (const kw of config.keywords) {
      if (lower.includes(kw)) {
        score += 2;
      } else if (tokens.some((t) => editDistanceOneOrLess(t, kw))) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTask = key;
    }
  }

  if (bestTask && bestScore > 0) {
    const cfg = CANONICAL_INTENTS[bestTask];
    return {
      task: bestTask,
      category: cfg.category,
      label: cfg.label,
      confidence: Math.min(1, bestScore / 4),
    };
  }

  // 3. Normalized dynamic fallback for new unique user tasks
  if (tokens.length > 0) {
    const fallbackTask = tokens.slice(0, 2).join('_');
    return {
      task: fallbackTask,
      category: 'General',
      label: fallbackTask.replace(/_/g, ' '),
      confidence: 0.3,
    };
  }

  return {
    task: 'general_assistance',
    category: 'General',
    label: 'General Assistance',
    confidence: 0.2,
  };
}

/**
 * Classifies an incoming user prompt or action string into a canonical task key.
 * Merges synonyms automatically into higher-scoring canonical keys.
 */
export function classifyPromptIntent(rawPrompt: string): string {
  return classifyIntentDetail(rawPrompt).task;
}

/**
 * Loads the current scoreboard from Dexie IndexedDB.
 * Initializes default file if first time.
 */
export async function loadScoreboard(): Promise<TaskScore[]> {
  if (cachedScoreboard && !isScoreboardDirty) {
    return cachedScoreboard;
  }

  try {
    const existing = await getDocumentContent(SCOREBOARD_DOC_ID);
    if (existing && existing.includes('mimo_task_scoreboard')) {
      const parsed = parseScoreboardMarkdown(existing);
      if (parsed.length > 0) {
        cachedScoreboard = parsed;
        return parsed;
      }
    }
  } catch {
    // Document does not exist yet; initialize below
  }

  // Initialize fresh scoreboard in IndexedDB
  const initial: TaskScore[] = Object.entries(DEFAULT_SCORES).map(([task, score]) => ({
    task,
    label: CANONICAL_INTENTS[task]?.label || task,
    score,
    lastUsedAt: Date.now(),
  }));

  // Hydrate from Supabase RPC if user is logged in
  if (supabase) {
    try {
      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (session?.user) {
        const { data: remoteScores } = await supabase.rpc('get_mimo_task_scores');
        if (Array.isArray(remoteScores) && remoteScores.length > 0) {
          for (const r of remoteScores) {
            const idx = initial.findIndex((it) => it.task === r.task);
            if (idx >= 0) {
              initial[idx].score = Math.max(initial[idx].score, r.score);
              initial[idx].lastUsedAt = Math.max(initial[idx].lastUsedAt, new Date(r.last_used_at).getTime());
            } else {
              initial.push({
                task: r.task,
                label: r.label || r.task,
                score: r.score,
                lastUsedAt: new Date(r.last_used_at).getTime(),
              });
            }
          }
        }
      }
    } catch {
      // Offline or table not migrated yet
    }
  }

  const initialMd = serializeScoreboardMarkdown(initial);
  await saveDocument(
    SCOREBOARD_DOC_ID,
    SCOREBOARD_FILENAME,
    initialMd,
    ['system', 'ai_profile']
  ).catch(console.warn);

  // Shield from general AI ingestion
  await db.documents.update(SCOREBOARD_DOC_ID, {
    isAiExcluded: true,
  }).catch(() => {});

  cachedScoreboard = initial;
  return initial;
}

/**
 * Schedules a debounced background push to Supabase after 10s of idle user inactivity
 */
function scheduleDebouncedCloudSync(): void {
  if (debouncedSyncTimer) {
    clearTimeout(debouncedSyncTimer);
  }

  debouncedSyncTimer = setTimeout(async () => {
    if (!isScoreboardDirty) return;

    try {
      const meta = await db.documents.get(SCOREBOARD_DOC_ID);
      const content = await getDocumentContent(SCOREBOARD_DOC_ID);
      if (meta && content) {
        await syncDocumentToSupabase(meta, content);
      }

      // Also sync to dedicated public.mimo_task_scores table if available
      if (supabase && cachedScoreboard && cachedScoreboard.length > 0) {
        const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        if (session?.user) {
          await supabase.rpc('sync_mimo_task_scores', {
            p_scores: cachedScoreboard.map((s) => ({
              task: s.task,
              label: s.label,
              score: s.score,
              lastUsedAt: new Date(s.lastUsedAt).toISOString(),
            })),
          });
        }
      }

      isScoreboardDirty = false;
    } catch (err) {
      console.warn('[MimoScoreboard] Debounced cloud push deferred (offline or unauthenticated):', err);
    }
  }, 10000); // 10-Second Inactivity Window
}

/**
 * Increments the score for a completed task or user prompt by +1.
 * Deduplicates and merges semantically identical tasks into the higher-scoring entry.
 */
export async function recordTaskExecution(promptOrAction: string): Promise<void> {
  const current = await loadScoreboard();
  const matchedTask = classifyPromptIntent(promptOrAction);

  let taskFound = false;
  const updated: TaskScore[] = [];

  for (const item of current) {
    if (item.task === matchedTask) {
      updated.push({
        ...item,
        score: item.score + 1,
        lastUsedAt: Date.now(),
      });
      taskFound = true;
    } else {
      updated.push(item);
    }
  }

  // Create new task if not found
  if (!taskFound) {
    const canonical = CANONICAL_INTENTS[matchedTask];
    updated.push({
      task: matchedTask,
      label: canonical?.label || matchedTask.replace(/_/g, ' '),
      score: 1,
      lastUsedAt: Date.now(),
    });
  }

  cachedScoreboard = updated;
  isScoreboardDirty = true;

  // Persist locally in IndexedDB immediately
  const markdown = serializeScoreboardMarkdown(updated);
  await saveDocument(
    SCOREBOARD_DOC_ID,
    SCOREBOARD_FILENAME,
    markdown,
    ['system', 'ai_profile']
  ).catch(console.warn);

  // Trigger 10-second inactivity debounce sync
  scheduleDebouncedCloudSync();
}

/**
 * Records positive or negative user feedback for a suggestion or AI action.
 */
export async function recordSuggestionFeedback(
  targetIdOrTask: string,
  eventType: FeedbackEventType,
  promptHint?: string
): Promise<void> {
  const reward = FEEDBACK_REWARDS[eventType] ?? 0;
  if (reward === 0) return;

  const current = await loadScoreboard();
  const matchedTask = promptHint
    ? classifyPromptIntent(promptHint)
    : CANONICAL_INTENTS[targetIdOrTask]
    ? targetIdOrTask
    : classifyPromptIntent(targetIdOrTask);

  const now = Date.now();
  let taskFound = false;
  const updated: TaskScore[] = current.map((item) => {
    if (item.task !== matchedTask) return item;
    taskFound = true;
    const nextFeedback = Math.max(-20, Math.min(50, (item.feedbackScore || 0) + reward));
    const nextRejections =
      reward < 0 ? (item.recentRejections || 0) + 1 : Math.max(0, (item.recentRejections || 0) - 1);
    return {
      ...item,
      feedbackScore: nextFeedback,
      recentRejections: nextRejections,
      lastUsedAt: reward > 0 ? now : item.lastUsedAt,
      ...(reward < 0 ? { lastRejectedAt: now } : {}),
    };
  });

  if (!taskFound) {
    const canonical = CANONICAL_INTENTS[matchedTask];
    updated.push({
      task: matchedTask,
      label: canonical?.label || matchedTask.replace(/_/g, ' '),
      score: reward > 0 ? 1 : 0,
      lastUsedAt: now,
      feedbackScore: reward,
      recentRejections: reward < 0 ? 1 : 0,
      ...(reward < 0 ? { lastRejectedAt: now } : {}),
    });
  }

  cachedScoreboard = updated;
  isScoreboardDirty = true;

  const markdown = serializeScoreboardMarkdown(updated);
  await saveDocument(
    SCOREBOARD_DOC_ID,
    SCOREBOARD_FILENAME,
    markdown,
    ['system', 'ai_profile']
  ).catch(console.warn);

  scheduleDebouncedCloudSync();
  recordBanditOutcome(matchedTask, reward > 0);
}

/**
 * Generates up to 3 deduplicated suggestions for empty chat state using
 * decayed scoreboard + multi-factor scoring (0.30C + 0.20R + 0.15F + 0.15A + 0.10W + 0.10P).
 */
export async function getDocumentContextSuggestions(
  docTitle: string,
  docContent: string,
  docId: string = 'active'
): Promise<Array<{ id: string; label: string; prompt: string; task?: string }>> {
  const scoreboard = await loadScoreboard();
  const now = Date.now();
  const scoreMap = new Map<string, TaskScore & { decayed: number }>();
  let maxDecayed = 1;

  for (const item of scoreboard) {
    const decayed = computeDecayedScore(item.score, item.lastUsedAt, HALF_LIFE_BY_MEMORY_TYPE.operation, now);
    if (decayed > maxDecayed) maxDecayed = decayed;
    scoreMap.set(item.task, { ...item, decayed });
  }

  const profile = profileDocument(docId, docTitle, docContent);
  const predictedWorkflow = predictNextWorkflowActions(docId, profile.category, 3);
  const workflowBoostMap = new Map(predictedWorkflow.map((p) => [p.actionId, p.probability]));

  const len = docContent.length;
  const hasTables = profile.tableCount > 0;
  const hasHeadings = profile.headingCount > 0;
  const hasCode = profile.codeBlockCount > 0;

  const candidates: Array<{
    id: string;
    task: string;
    label: string;
    prompt: string;
    docRel: number;
    workflowFit: number;
  }> = [
    {
      id: 'sugg_expand',
      task: 'outline_expansion',
      label: profile.incompleteSections.length > 0 ? `Complete "${profile.incompleteSections[0]}"` : 'Draft outline & intro',
      prompt:
        profile.incompleteSections.length > 0
          ? `Help me complete the incomplete section "${profile.incompleteSections[0]}" in "${docTitle || 'this note'}".`
          : `Help me flesh out "${docTitle || 'this note'}" with clear headings, core arguments, and an executive summary.`,
      docRel: len < 100 || profile.incompleteSections.length > 0 ? 0.96 : 0.3,
      workflowFit: workflowBoostMap.get('outline_expansion') ?? 0.7,
    },
    {
      id: 'sugg_structure',
      task: 'chaos_to_clarity',
      label: 'Structure with headings',
      prompt: 'Organize this document into structured logical sections with clean H2 and H3 markdown headings.',
      docRel: !hasHeadings && len > 250 ? 0.95 : 0.35,
      workflowFit: workflowBoostMap.get('chaos_to_clarity') ?? 0.75,
    },
    {
      id: 'sugg_summarize',
      task: 'summarization',
      label: 'Summarize key takeaways',
      prompt: 'Extract the core takeaways, decisions, and action items from this document in structured bullets.',
      docRel: len >= 100 ? 0.9 : 0.25,
      workflowFit: workflowBoostMap.get('summarization') ?? 0.8,
    },
    {
      id: 'sugg_table',
      task: 'table_synthesis',
      label: 'Synthesize comparison table',
      prompt: 'Extract key parameters, specs, or comparisons from this note into a clean, formatted Markdown table.',
      docRel: !hasTables && len > 200 ? 0.85 : 0.35,
      workflowFit: workflowBoostMap.get('table_synthesis') ?? 0.65,
    },
    {
      id: 'sugg_polish',
      task: 'grammar_polish',
      label: 'Polish flow & grammar',
      prompt: 'Review this text for tight grammar, publication-grade clarity, and cohesive transition sentences.',
      docRel: len > 120 ? 0.8 : 0.3,
      workflowFit: workflowBoostMap.get('grammar_polish') ?? 0.7,
    },
    {
      id: 'sugg_learning',
      task: 'learning_practice',
      label: 'Generate practice questions',
      prompt: 'Generate 5 practice questions and quick revision notes from this document.',
      docRel: profile.category === 'study' ? 0.94 : 0.25,
      workflowFit: workflowBoostMap.get('learning_practice') ?? 0.55,
    },
    {
      id: 'sugg_hinglish',
      task: 'explain_hinglish',
      label: 'Explain in Hinglish',
      prompt: 'Explain the technical nuances and key ideas of this document in clear, natural tech-savvy Hinglish.',
      docRel: profile.language === 'hinglish' ? 0.85 : len > 80 ? 0.55 : 0.2,
      workflowFit: workflowBoostMap.get('explain_hinglish') ?? 0.5,
    },
    {
      id: 'sugg_insights',
      task: 'deep_review',
      label: hasCode ? 'Review architecture & logic' : 'Scan cross-vault links',
      prompt: hasCode
        ? 'Review the technical structure, edge cases, and potential contradictions in this document.'
        : 'Check this document for parameters or concepts that connect to other notes in my vault.',
      docRel: profile.category === 'technical' || len > 200 ? 0.78 : 0.3,
      workflowFit: workflowBoostMap.get('deep_review') ?? 0.6,
    },
  ];

  const ranked = candidates
    .map((c) => {
      const entry = scoreMap.get(c.task);
      const freqNorm = entry ? Math.min(1, entry.decayed / maxDecayed) : 0.1;
      const recencyNorm = entry
        ? computeDecayedScore(1, entry.lastUsedAt, HALF_LIFE_BY_MEMORY_TYPE.topic, now)
        : 0.1;
      const fbRaw = entry?.feedbackScore || 0;
      const acceptanceNorm = Math.max(0, Math.min(1, 0.5 + fbRaw / 20));
      const prefNorm = entry && entry.decayed > 1 ? 0.8 : 0.4;

      const finalScore = computeMultiFactorScore({
        documentRelevance: c.docRel,
        recentBehavior: recencyNorm,
        historicalFrequency: freqNorm,
        acceptanceHistory: acceptanceNorm,
        workflowPrediction: c.workflowFit,
        preferenceAlignment: prefNorm,
        recentRejections: entry?.recentRejections || 0,
      });

      return { ...c, finalScore };
    })
    .sort((a, b) => b.finalScore - a.finalScore);

  const deduped = deduplicateSuggestions(ranked);
  const selected = selectWithExploration(deduped, deduped.slice(3), 3);
  return selected.map(({ id, label, prompt, task }) => ({ id, label, prompt, task }));
}

/**
 * Generates up to 3 contextual follow-up suggestions from 3 distinct intelligence sources:
 * 1) Conversation outcome, 2) Document profile, 3) Markov workflow prediction.
 */
export async function getActiveChatFollowUpSuggestions(
  messages: MimoMessage[],
  docContent: string,
  docId: string = 'active'
): Promise<Array<{ id: string; label: string; prompt: string; task?: string }>> {
  if (!messages || messages.length === 0) {
    return [];
  }

  const last10 = messages.slice(-10);
  const lastAssistantMsg = [...last10].reverse().find((m) => m.role === 'assistant');
  const lastUserMsg = [...last10].reverse().find((m) => m.role === 'user');

  const assistantText = (lastAssistantMsg?.text || '').toLowerCase();
  const userText = (lastUserMsg?.text || '').toLowerCase();
  const profile = profileDocument(docId, '', docContent || '');

  const followUps: Array<{ id: string; label: string; prompt: string; task?: string }> = [];

  // Source 1: Current conversation outcome
  if (assistantText.includes('|') && assistantText.includes('---')) {
    followUps.push({
      id: 'f_apply_doc',
      task: 'grammar_polish',
      label: 'Insert into active note',
      prompt: 'Propose a non-destructive diff to insert this table into the relevant section of my document.',
    });
  } else if (assistantText.includes('diff') || lastAssistantMsg?.diffHunk) {
    followUps.push({
      id: 'f_refine_tone',
      task: 'grammar_polish',
      label: 'Make tone more concise',
      prompt: 'Keep the same proposed diff but make the vocabulary more punchy, direct, and concise.',
    });
  } else if (userText.includes('summar')) {
    followUps.push({
      id: 'f_action_items',
      task: 'outline_expansion',
      label: 'Convert to action items',
      prompt: 'Convert these summary bullets into actionable todo checklist items with owners and checkboxes.',
    });
  } else {
    followUps.push({
      id: 'f_propose_diff',
      task: 'grammar_polish',
      label: 'Propose as markdown diff',
      prompt: 'Propose these improvements as a non-destructive replacement diff for my active document.',
    });
  }

  // Source 2: Current document context
  if (profile.incompleteSections.length > 0) {
    followUps.push({
      id: 'f_doc_incomplete',
      task: 'outline_expansion',
      label: `Fill "${profile.incompleteSections[0]}"`,
      prompt: `Draft content for the incomplete section "${profile.incompleteSections[0]}" in my document.`,
    });
  } else if (profile.category === 'study') {
    followUps.push({
      id: 'f_doc_practice',
      task: 'learning_practice',
      label: 'Create practice questions',
      prompt: 'Generate practice questions based on the concepts just discussed and my study notes.',
    });
  } else if (profile.tableCount === 0 && profile.wordCount > 120) {
    followUps.push({
      id: 'f_doc_table',
      task: 'table_synthesis',
      label: 'Synthesize comparison table',
      prompt: 'Summarize the key comparisons from this discussion into a clean Markdown table.',
    });
  }

  // Source 3: Personalized workflow prediction (Markov)
  const predicted = predictNextWorkflowActions(docId, profile.category, 2);
  for (const pred of predicted) {
    const canonical = CANONICAL_INTENTS[pred.actionId];
    if (canonical) {
      followUps.push({
        id: `f_wf_${pred.actionId}`,
        task: pred.actionId,
        label: canonical.label,
        prompt: `Run ${canonical.label.toLowerCase()} on the active document based on this conversation.`,
      });
      break;
    }
  }

  if (followUps.length < 2) {
    followUps.push({
      id: 'f_next_steps',
      task: 'outline_expansion',
      label: 'What should we write next?',
      prompt: 'Based on this section, what are the next 2 logical headings and arguments we should develop?',
    });
  }

  return deduplicateSuggestions(followUps).slice(0, 3);
}
