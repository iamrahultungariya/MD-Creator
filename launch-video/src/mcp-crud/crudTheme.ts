import { FONTS, LIGHT_THEME } from '../mcp/mcpTheme';

export { FONTS, LIGHT_THEME };

export const CRUD_TRANSITION_FRAMES = 18;

export const CRUD_SCENE_DURATIONS = {
  intro: 192, // 3.2s (reuses McpScene1Intro)
  connect: 228, // 3.8s
  create: 312, // 5.2s
  read: 300, // 5.0s
  update: 336, // 5.6s
  trash: 300, // 5.0s
  outro: 252, // 4.2s (reuses McpScene6Outro)
} as const;

export const CRUD_TOTAL_FRAMES =
  CRUD_SCENE_DURATIONS.intro +
  CRUD_SCENE_DURATIONS.connect +
  CRUD_SCENE_DURATIONS.create +
  CRUD_SCENE_DURATIONS.read +
  CRUD_SCENE_DURATIONS.update +
  CRUD_SCENE_DURATIONS.trash +
  CRUD_SCENE_DURATIONS.outro -
  CRUD_TRANSITION_FRAMES * 6; // 1812 frames (~30.2s @ 60fps)

export const CRUD_VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInFrames: CRUD_TOTAL_FRAMES,
} as const;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function centerOf(r: Rect) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Shared ChatGPT Web window dimensions inside the 1920x1080 frame */
export const CHAT_WINDOW = {
  width: 1520,
  height: 780,
  sidebarWidth: 268,
  headerHeight: 60,
} as const;
