export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/**
 * 54-second continuous timeline @ 60fps (3,240 frames).
 * Dedicated exclusively to WriterMD Lifetime premium features.
 */
export const SCENES = {
  intro: { start: 0, end: 180 },       // 0:00–0:03  Brand + Lifetime reveal
  hero: { start: 180, end: 480 },      // 0:03–0:08  Price lock-up & 4 exclusive pillars
  export: { start: 480, end: 1140 },   // 0:08–0:19  PDF Export Studio + Microsoft Word (.docx)
  sync: { start: 1140, end: 1740 },    // 0:19–0:29  Encrypted Cloud Sync (1 GB)
  publish: { start: 1740, end: 2340 }, // 0:29–0:39  Live Web Publishing (Password-Protected)
  history: { start: 2340, end: 2880 }, // 0:39–0:48  Version Snapshots & Diff History
  close: { start: 2880, end: 3240 },   // 0:48–0:54  Payoff & Lifetime CTA
} as const;

export const TOTAL_FRAMES = SCENES.close.end; // 3240 frames = 54.0s

/**
 * Exact frame-synced interaction cues shared between animations and generate-lifetime-sfx.py.
 */
export const CUES = {
  // Scene 1: Intro
  logoLand: 24,
  badgeIn: 204,

  // Scene 2: Hero
  heroExploreClick: 432,

  // Scene 3: PDF Export Studio + .docx
  exportDocxTabClick: 690,
  exportRunClick: 830,
  exportPdfReady: 930,
  exportDocxReady: 968,

  // Scene 4: Encrypted Cloud Sync (1 GB)
  syncNowClick: 1380,
  syncPulseStart: 1396,
  syncMeterSettle: 1510,
  syncVerified: 1560,

  // Scene 5: Live Web Publishing
  publishToggleClick: 1885,
  publishUrlIn: 1922,
  passwordToggleClick: 2020,
  passwordTypeStart: 2052,
  copyLinkClick: 2150,
  previewUnlock: 2188,

  // Scene 6: Version Snapshots & Diff History
  snapshotV2Click: 2495,
  diffReveal: 2520,
  restoreClick: 2685,
  restoreDone: 2712,

  // Scene 7: Close resolve
  closeMerge: 2896,
  closeGridIn: 2970,
  closeCtaIn: 3040,
} as const;

export interface SfxCue {
  frame: number;
  kind: 'click' | 'key' | 'soft_pop' | 'whoosh' | 'approve' | 'toggle' | 'lock' | 'paper';
  gain?: number;
}

export const SFX_CUES: SfxCue[] = [
  // Intro
  { frame: CUES.logoLand, kind: 'soft_pop', gain: 0.42 },

  // Hero
  { frame: SCENES.hero.start + 6, kind: 'whoosh', gain: 0.30 },
  { frame: CUES.badgeIn, kind: 'soft_pop', gain: 0.25 },
  { frame: CUES.heroExploreClick, kind: 'click', gain: 0.84 },

  // Export Studio
  { frame: SCENES.export.start + 12, kind: 'whoosh', gain: 0.32 },
  { frame: CUES.exportDocxTabClick, kind: 'click', gain: 0.78 },
  { frame: CUES.exportRunClick, kind: 'click', gain: 0.84 },
  { frame: CUES.exportPdfReady, kind: 'paper', gain: 0.56 },
  { frame: CUES.exportDocxReady, kind: 'approve', gain: 0.68 },

  // Cloud Sync
  { frame: SCENES.sync.start + 12, kind: 'whoosh', gain: 0.30 },
  { frame: CUES.syncNowClick, kind: 'click', gain: 0.82 },
  { frame: CUES.syncPulseStart, kind: 'lock', gain: 0.48 },
  { frame: CUES.syncVerified, kind: 'approve', gain: 0.72 },

  // Live Web Publishing
  { frame: SCENES.publish.start + 12, kind: 'whoosh', gain: 0.30 },
  { frame: CUES.publishToggleClick, kind: 'toggle', gain: 0.72 },
  { frame: CUES.publishUrlIn, kind: 'soft_pop', gain: 0.32 },
  { frame: CUES.passwordToggleClick, kind: 'toggle', gain: 0.70 },
  { frame: CUES.passwordTypeStart, kind: 'key', gain: 0.44 },
  { frame: CUES.passwordTypeStart + 7, kind: 'key', gain: 0.40 },
  { frame: CUES.passwordTypeStart + 14, kind: 'key', gain: 0.46 },
  { frame: CUES.passwordTypeStart + 21, kind: 'key', gain: 0.42 },
  { frame: CUES.passwordTypeStart + 28, kind: 'key', gain: 0.38 },
  { frame: CUES.passwordTypeStart + 35, kind: 'key', gain: 0.44 },
  { frame: CUES.copyLinkClick, kind: 'click', gain: 0.82 },
  { frame: CUES.previewUnlock, kind: 'lock', gain: 0.52 },
  { frame: CUES.previewUnlock + 18, kind: 'approve', gain: 0.66 },

  // Version Snapshots & Diff History
  { frame: SCENES.history.start + 12, kind: 'whoosh', gain: 0.30 },
  { frame: CUES.snapshotV2Click, kind: 'click', gain: 0.78 },
  { frame: CUES.diffReveal, kind: 'soft_pop', gain: 0.34 },
  { frame: CUES.restoreClick, kind: 'click', gain: 0.84 },
  { frame: CUES.restoreDone, kind: 'approve', gain: 0.74 },

  // Close
  { frame: CUES.closeMerge, kind: 'whoosh', gain: 0.30 },
  { frame: CUES.closeGridIn, kind: 'soft_pop', gain: 0.24 },
  { frame: CUES.closeCtaIn, kind: 'approve', gain: 0.46 },
];
