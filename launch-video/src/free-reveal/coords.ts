/**
 * Single source of truth for interactive element coordinates in 1920x1080 space.
 * Components render directly using these rects (or offsets anchored to them),
 * and CalibratedCursor reads the exact centers — guaranteeing 0px click drift.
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
  // Hero (Scene 2) — centered ghost CTA button
  heroExploreBtn: { x: 840, y: 650, w: 240, h: 56 },

  // Mimo Scene (Scene 3) — frameless split app canvas
  mimoCanvas: { x: 160, y: 205, w: 1600, h: 745 },
  mimoPolishBtn: { x: 1400, y: 436, w: 106, h: 36 },
  mimoAcceptBtn: { x: 1206, y: 760, w: 132, h: 38 },

  // Editor Scene (Scene 4) — expanded frameless app canvas
  // Toolbar is 58px tall (y: 196..254). All 3 buttons sit centered at y: 208 (h: 34 -> 208..242).
  editorCanvas: { x: 120, y: 196, w: 1680, h: 760 },
  editorSplitBtn: { x: 1438, y: 208, w: 88, h: 34 },
  editorFocusBtn: { x: 1538, y: 208, w: 94, h: 34 },
  editorExportBtn: { x: 1644, y: 208, w: 112, h: 34 },

  // Slash menu row anchors inside editorCanvas
  slashMenuRow: { x: 240, y: 530, w: 320, h: 44 },

  // Export Scene (Scene 5) — ExportModal centered over editorCanvas
  exportModal: { x: 640, y: 226, w: 640, h: 668 },
  exportMdOption: { x: 672, y: 325, w: 576, h: 76 },

  // MCP Scene (Scene 6) — doc card (left) + MCP control & modal (right)
  mcpToggle: { x: 1438, y: 288, w: 56, h: 32 },
  mcpApproveBtn: { x: 1288, y: 768, w: 170, h: 44 },

  // Closing Scene (Scene 7)
  finalCtaBtn: { x: 830, y: 716, w: 260, h: 58 },
} as const;

export const COORDS = {
  heroExploreBtn: centerOf(LAYOUT.heroExploreBtn),
  mimoPolishBtn: centerOf(LAYOUT.mimoPolishBtn),
  mimoAcceptBtn: centerOf(LAYOUT.mimoAcceptBtn),
  slashMenuRow: centerOf(LAYOUT.slashMenuRow),
  editorSplitBtn: centerOf(LAYOUT.editorSplitBtn),
  editorFocusBtn: centerOf(LAYOUT.editorFocusBtn),
  editorExportBtn: centerOf(LAYOUT.editorExportBtn),
  exportMdOption: centerOf(LAYOUT.exportMdOption),
  mcpToggle: centerOf(LAYOUT.mcpToggle),
  mcpApproveBtn: centerOf(LAYOUT.mcpApproveBtn),
  finalCtaBtn: centerOf(LAYOUT.finalCtaBtn),
} as const;
