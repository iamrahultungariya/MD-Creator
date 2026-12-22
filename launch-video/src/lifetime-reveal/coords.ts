/**
 * Single source of truth for interactive element coordinates in 1920x1080 space.
 * Components render directly from these rects and CalibratedCursor reads their centers.
 * Zero pixel drift guaranteed.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function centerOf(r: Rect) {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export const LAYOUT = {
  // Scene 2: Hero
  heroExploreBtn: { x: 828, y: 716, w: 264, h: 58 },

  // Scene 3: PDF Export Studio + .docx
  exportCanvas: { x: 140, y: 196, w: 1640, h: 760 },
  exportDocxTab: { x: 1462, y: 360, w: 274, h: 44 },
  exportRunBtn: { x: 1176, y: 858, w: 564, h: 54 },

  // Scene 4: Encrypted Cloud Sync (1 GB)
  syncCanvas: { x: 160, y: 204, w: 1600, h: 744 },
  syncNowBtn: { x: 840, y: 718, w: 240, h: 52 },

  // Scene 5: Live Web Publishing (Password-Protected)
  publishModal: { x: 184, y: 214, w: 690, h: 720 },
  publishToggle: { x: 766, y: 334, w: 60, h: 32 },
  passwordToggle: { x: 766, y: 506, w: 60, h: 32 },
  copyLinkBtn: { x: 232, y: 794, w: 594, h: 54 },
  publishPreview: { x: 936, y: 214, w: 800, h: 720 },

  // Scene 6: Version Snapshots & Diff History
  historyCanvas: { x: 150, y: 200, w: 1620, h: 750 },
  snapshotV2Row: { x: 184, y: 380, w: 382, h: 86 },
  restoreBtn: { x: 1506, y: 221, w: 228, h: 46 },

  // Scene 7: Close
  finalCtaBtn: { x: 810, y: 766, w: 300, h: 60 },
} as const;

export const COORDS = {
  heroExploreBtn: centerOf(LAYOUT.heroExploreBtn),
  exportDocxTab: centerOf(LAYOUT.exportDocxTab),
  exportRunBtn: centerOf(LAYOUT.exportRunBtn),
  syncNowBtn: centerOf(LAYOUT.syncNowBtn),
  publishToggle: centerOf(LAYOUT.publishToggle),
  passwordToggle: centerOf(LAYOUT.passwordToggle),
  copyLinkBtn: centerOf(LAYOUT.copyLinkBtn),
  snapshotV2Row: centerOf(LAYOUT.snapshotV2Row),
  restoreBtn: centerOf(LAYOUT.restoreBtn),
  finalCtaBtn: centerOf(LAYOUT.finalCtaBtn),
} as const;
