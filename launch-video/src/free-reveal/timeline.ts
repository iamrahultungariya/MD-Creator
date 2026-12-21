export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/**
 * 52-second continuous timeline @ 60fps (3,120 frames).
 * Every beat maps directly to the approved storyboard.
 */
export const SCENES = {
  intro: { start: 0, end: 180 },       // 0:00–0:03
  hero: { start: 180, end: 420 },      // 0:03–0:07
  mimo: { start: 420, end: 960 },      // 0:07–0:16
  editor: { start: 960, end: 1620 },   // 0:16–0:27
  export: { start: 1620, end: 2100 },  // 0:27–0:35
  mcp: { start: 2100, end: 2700 },     // 0:35–0:45
  close: { start: 2700, end: 3120 },   // 0:45–0:52
} as const;

export const TOTAL_FRAMES = SCENES.close.end; // 3120 frames = 52.0s

/**
 * Exact frame-synced interaction cues.
 * Both the visual animations and the procedural SFX generator read these exact frames.
 */
export const CUES = {
  // Scene 1: Logo lands
  logoLand: 24,
  versionIn: 204,

  // Scene 2: Hero button click
  heroExploreClick: 382,

  // Scene 3: Mimo interactions
  mimoPolishClick: 650,
  mimoDiffAppear: 705,
  mimoAcceptClick: 830,

  // Scene 4: Editor typing & toggles
  slashTypeStart: 1055,
  slashMenuOpen: 1072,
  slashHeadingInsert: 1135,
  slashTableInsert: 1205,
  slashCodeInsert: 1275,
  splitPreviewOpen: 1340,
  focusModeClick: 1455,
  metricsReveal: 1510,

  // Scene 5: Export modal interactions
  exportBtnClick: 1690,
  exportModalOpen: 1700,
  exportMdClick: 1865,
  exportCopyConfirm: 1882,

  // Scene 6: MCP toggle & approval
  mcpToggleClick: 2210,
  mcpRequestArrive: 2305,
  mcpApproveClick: 2515,
  mcpApprovedDone: 2535,

  // Scene 7: Close resolve
  closeMerge: 2718,
  closeCtaIn: 2880,
} as const;

export interface SfxCue {
  frame: number;
  kind: 'click' | 'key' | 'soft_pop' | 'whoosh' | 'approve' | 'toggle';
  gain?: number;
}

/**
 * Exact SFX cue list exported for scripts/generate-sfx.py so audio is sample-locked
 * to the animation timeline. Zero cheesy synth pads or AI-slop music.
 */
export const SFX_CUES: SfxCue[] = [
  // Intro
  { frame: CUES.logoLand, kind: 'soft_pop', gain: 0.45 },

  // Hero transition
  { frame: SCENES.hero.start + 6, kind: 'whoosh', gain: 0.35 },
  { frame: CUES.versionIn, kind: 'soft_pop', gain: 0.25 },
  { frame: CUES.heroExploreClick, kind: 'click', gain: 0.85 },

  // Mimo
  { frame: SCENES.mimo.start + 12, kind: 'whoosh', gain: 0.32 },
  { frame: CUES.mimoPolishClick, kind: 'click', gain: 0.8 },
  { frame: CUES.mimoDiffAppear, kind: 'soft_pop', gain: 0.38 },
  { frame: CUES.mimoAcceptClick, kind: 'approve', gain: 0.68 },

  // Editor
  { frame: SCENES.editor.start + 10, kind: 'whoosh', gain: 0.3 },
  // Typing `/` and short command letters
  { frame: CUES.slashTypeStart, kind: 'key', gain: 0.62 },
  { frame: CUES.slashMenuOpen, kind: 'soft_pop', gain: 0.24 },
  // Typing "heading" / selecting
  { frame: CUES.slashHeadingInsert - 38, kind: 'key', gain: 0.42 },
  { frame: CUES.slashHeadingInsert - 31, kind: 'key', gain: 0.38 },
  { frame: CUES.slashHeadingInsert - 24, kind: 'key', gain: 0.44 },
  { frame: CUES.slashHeadingInsert, kind: 'click', gain: 0.72 },
  // Table insert
  { frame: CUES.slashTableInsert - 26, kind: 'key', gain: 0.4 },
  { frame: CUES.slashTableInsert - 19, kind: 'key', gain: 0.36 },
  { frame: CUES.slashTableInsert, kind: 'click', gain: 0.7 },
  // Code block insert
  { frame: CUES.slashCodeInsert - 26, kind: 'key', gain: 0.42 },
  { frame: CUES.slashCodeInsert - 19, kind: 'key', gain: 0.38 },
  { frame: CUES.slashCodeInsert, kind: 'click', gain: 0.7 },
  // Split preview & focus mode
  { frame: CUES.splitPreviewOpen, kind: 'soft_pop', gain: 0.35 },
  { frame: CUES.focusModeClick, kind: 'toggle', gain: 0.62 },
  { frame: CUES.metricsReveal, kind: 'soft_pop', gain: 0.24 },

  // Export
  { frame: CUES.exportBtnClick, kind: 'click', gain: 0.8 },
  { frame: CUES.exportModalOpen, kind: 'soft_pop', gain: 0.32 },
  { frame: CUES.exportMdClick, kind: 'click', gain: 0.82 },
  { frame: CUES.exportCopyConfirm, kind: 'approve', gain: 0.6 },

  // MCP
  { frame: SCENES.mcp.start + 12, kind: 'whoosh', gain: 0.32 },
  { frame: CUES.mcpToggleClick, kind: 'toggle', gain: 0.72 },
  { frame: CUES.mcpRequestArrive, kind: 'soft_pop', gain: 0.48 },
  { frame: CUES.mcpApproveClick, kind: 'click', gain: 0.82 },
  { frame: CUES.mcpApprovedDone, kind: 'approve', gain: 0.75 },

  // Closing resolve
  { frame: CUES.closeMerge, kind: 'whoosh', gain: 0.3 },
  { frame: CUES.closeCtaIn, kind: 'soft_pop', gain: 0.32 },
];
