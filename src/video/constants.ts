import type { SpringConfig, SceneConfig, ActiveScene } from "./types.ts";

export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const SHORTS_WIDTH = 1080;
export const SHORTS_HEIGHT = 1920;
export const TOTAL_FRAMES = 900; // 30.00 seconds at 30 FPS

export const SPRING_CONFIGS: Record<string, SpringConfig> = {
  snappy: { stiffness: 180, damping: 18, mass: 1 },
  smooth: { stiffness: 110, damping: 15, mass: 1 },
  gentle: { stiffness: 60, damping: 12, mass: 1 },
  bouncy: { stiffness: 150, damping: 11, mass: 1 },
};

export const PALETTE = {
  bg: "#060709",
  surface: "#0F1117",
  surfaceBorder: "rgba(255, 255, 255, 0.08)",
  primary: "#7C3AED",
  primaryGlow: "rgba(124, 58, 237, 0.35)",
  accent: "#A78BFA",
  success: "#10B981",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
} as const;

export const SCENE_TIMINGS: SceneConfig[] = [
  { id: "scene-1-hook", name: "Kinetic Hook", durationFrames: 105, startFrame: 0 },
  { id: "scene-2-notification", name: "Notification Toast", durationFrames: 105, startFrame: 105 },
  { id: "scene-3-brand", name: "3D Brand Elevation", durationFrames: 60, startFrame: 210 },
  { id: "scene-4-workspace", name: "Browser Workspace Walkthrough", durationFrames: 180, startFrame: 270 },
  { id: "scene-5-autosave", name: "Feature Macro Zoom", durationFrames: 150, startFrame: 450 },
  { id: "scene-6-search", name: "High-Contrast Search & Filter", durationFrames: 105, startFrame: 600 },
  { id: "scene-7-actions", name: "Tactile Micro-Actions", durationFrames: 75, startFrame: 705 },
  { id: "scene-8-outro", name: "Studio Outro & CTA", durationFrames: 120, startFrame: 780 },
];

export function getActiveScene(frame: number): ActiveScene {
  const clampedFrame = Math.max(0, Math.min(frame, TOTAL_FRAMES - 1));
  for (let i = 0; i < SCENE_TIMINGS.length; i++) {
    const s = SCENE_TIMINGS[i];
    if (clampedFrame >= s.startFrame && clampedFrame < s.startFrame + s.durationFrames) {
      const localFrame = clampedFrame - s.startFrame;
      return {
        sceneIndex: i,
        localFrame,
        progress: s.durationFrames > 0 ? localFrame / s.durationFrames : 0,
        config: s,
      };
    }
  }
  const lastIndex = SCENE_TIMINGS.length - 1;
  const last = SCENE_TIMINGS[lastIndex];
  return {
    sceneIndex: lastIndex,
    localFrame: last.durationFrames,
    progress: 1.0,
    config: last,
  };
}
