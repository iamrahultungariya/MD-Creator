import { MimoModelChoice, ThinkingLevel } from '../types/mimoTypes';

export interface ModelDefinition {
  id: Exclude<MimoModelChoice, 'auto'>;
  name: string;
  shortLabel: string;
  description: string;
  thinkingLevels: readonly ThinkingLevel[];
  defaultThinking: ThinkingLevel;
  contextWindow: number;
  maxOutputTokens: number;
  ttftTimeoutMs: number;
  capabilities: {
    streaming: boolean;
    tools: boolean;
    structuredOutput: boolean;
    vision: boolean;
    explicitCaching: boolean;
  };
}

export const HYDROGEN: ModelDefinition = {
  id: 'gemini-4-hydrogen',
  name: 'Gemini 4 Hydrogen',
  shortLabel: '4 Hydrogen',
  description: 'Advanced reasoning, deep review & analysis',
  thinkingLevels: ['LOW', 'MEDIUM', 'HIGH', 'XHIGH'],
  defaultThinking: 'MEDIUM',
  contextWindow: 1_048_576,
  maxOutputTokens: 65_536,
  ttftTimeoutMs: 35_000,
  capabilities: {
    streaming: true,
    tools: true,
    structuredOutput: true,
    vision: true,
    explicitCaching: false,
  },
};

export const GEMINI_3_8_FLASH: ModelDefinition = {
  id: 'gemini-3.8-flash',
  name: 'Gemini 3.8 Flash',
  shortLabel: '3.8 Flash',
  description: 'Deep reasoning & heavy tasks',
  thinkingLevels: ['AUTO', 'LOW', 'MEDIUM', 'HIGH'],
  defaultThinking: 'MEDIUM',
  contextWindow: 1_048_576,
  maxOutputTokens: 65_536,
  ttftTimeoutMs: 30_000,
  capabilities: {
    streaming: true,
    tools: true,
    structuredOutput: true,
    vision: true,
    explicitCaching: false,
  },
};

export const GEMINI_3_5_FLASH: ModelDefinition = {
  id: 'gemini-3.5-flash',
  name: 'Gemini 3.6 Flash',
  shortLabel: '3.6 Flash',
  description: 'Balanced multi-turn & high accuracy',
  thinkingLevels: ['AUTO', 'LOW', 'MEDIUM', 'HIGH'],
  defaultThinking: 'LOW',
  contextWindow: 1_048_576,
  maxOutputTokens: 65_536,
  ttftTimeoutMs: 22_000,
  capabilities: {
    streaming: true,
    tools: true,
    structuredOutput: true,
    vision: true,
    explicitCaching: false,
  },
};

export const GEMINI_3_5_FLASH_LITE: ModelDefinition = {
  id: 'gemini-3.5-flash-lite',
  name: 'Gemini 3.5 Flash-Lite',
  shortLabel: '3.5 Lite',
  description: 'Fast pair-writing & quick edits',
  thinkingLevels: ['MINIMAL', 'LOW'],
  defaultThinking: 'MINIMAL',
  contextWindow: 1_048_576,
  maxOutputTokens: 32_768,
  ttftTimeoutMs: 18_000,
  capabilities: {
    streaming: true,
    tools: true,
    structuredOutput: true,
    vision: true,
    explicitCaching: false,
  },
};

export const MODEL_REGISTRY: Record<Exclude<MimoModelChoice, 'auto'>, ModelDefinition> = {
  'gemini-4-hydrogen': HYDROGEN,
  'gemini-3.8-flash': GEMINI_3_8_FLASH,
  'gemini-3.5-flash': GEMINI_3_5_FLASH,
  'gemini-3.5-flash-lite': GEMINI_3_5_FLASH_LITE,
};

export function getModelDefinition(modelId: MimoModelChoice): ModelDefinition {
  if (modelId === 'auto') return GEMINI_3_5_FLASH;
  return MODEL_REGISTRY[modelId] || GEMINI_3_5_FLASH_LITE;
}

export type MimoRoutableCommand =
  | 'summarize'
  | 'translate'
  | 'hinglish'
  | 'polish'
  | 'table'
  | 'chart'
  | 'explain'
  | 'analyze'
  | 'review'
  | 'clarity'
  | 'compare'
  | 'insights'
  | 'deep';

const TASK_ROUTES: Record<
  MimoRoutableCommand,
  readonly [Exclude<MimoModelChoice, 'auto'>, ThinkingLevel]
> = {
  summarize: ['gemini-3.5-flash-lite', 'MINIMAL'],
  translate: ['gemini-3.5-flash-lite', 'LOW'],
  hinglish: ['gemini-3.5-flash-lite', 'LOW'],
  polish: ['gemini-3.5-flash', 'LOW'],
  table: ['gemini-3.5-flash', 'MEDIUM'],
  chart: ['gemini-3.8-flash', 'MEDIUM'],
  explain: ['gemini-4-hydrogen', 'LOW'],
  analyze: ['gemini-4-hydrogen', 'MEDIUM'],
  insights: ['gemini-4-hydrogen', 'MEDIUM'],
  review: ['gemini-4-hydrogen', 'HIGH'],
  clarity: ['gemini-4-hydrogen', 'HIGH'],
  compare: ['gemini-4-hydrogen', 'HIGH'],
  deep: ['gemini-4-hydrogen', 'XHIGH'],
};

/**
 * Intelligent model router for slash commands.
 * Returns the recommended model and thinking level for a given command.
 */
export function routeSlashCommandTask(command: string): {
  model: Exclude<MimoModelChoice, 'auto'>;
  thinking: ThinkingLevel;
} | null {
  const normalized = command.replace(/^\//, '').trim().toLowerCase() as MimoRoutableCommand;
  const route = TASK_ROUTES[normalized];
  if (!route) return null;
  return { model: route[0], thinking: route[1] };
}
