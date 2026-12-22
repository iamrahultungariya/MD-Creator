import { FONTS, LIGHT_THEME } from '../mcp/mcpTheme';

export { FONTS, LIGHT_THEME };

/** Crisp 0.2s transitions keep momentum high and prevent drop-off */
export const WHY_TRANSITION_FRAMES = 12;

export const WHY_SCENE_DURATIONS = {
  hook: 156, // 2.6s — instant scroll-stopping hook
  reveal: 168, // 2.8s — Meet WriterMD
  speed: 192, // 3.2s — Reason 01: Speed & Focus (real screenshot)
  privacy: 192, // 3.2s — Reason 02: Local-first Ownership
  mcp: 216, // 3.6s — Reason 03: AI Connected with Approval
  outro: 216, // 3.6s — Punchy CTA
} as const;

export const WHY_TOTAL_FRAMES =
  WHY_SCENE_DURATIONS.hook +
  WHY_SCENE_DURATIONS.reveal +
  WHY_SCENE_DURATIONS.speed +
  WHY_SCENE_DURATIONS.privacy +
  WHY_SCENE_DURATIONS.mcp +
  WHY_SCENE_DURATIONS.outro -
  WHY_TRANSITION_FRAMES * 5; // 1080 frames = exactly 18.0s @ 60fps

export const WHY_VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInFrames: WHY_TOTAL_FRAMES,
} as const;
