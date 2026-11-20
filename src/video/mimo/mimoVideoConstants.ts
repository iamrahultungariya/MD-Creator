import type { SceneConfig, ActiveScene } from "../types.ts";

export const MIMO_TOTAL_FRAMES = 900; // 30 seconds at 30 FPS

/** Disk filepaths for tests and server operations */
export const MIMO_ASSET_MANIFEST = {
  astDiffCard: "public/video-assets/mimo_diff_card_clean.png",
  mascotCard: "public/video-assets/mimo_mascot_card.png",
  documentsVault: "public/video-assets/documents_vault_real.png",
  homepageHero: "public/video-assets/homepage_hero.png",
  logo: "public/logo.png",
  mascotHero: "public/mimo/hero.png",
  mascotExcited: "public/mimo/excited.png",
  mascotThinking: "public/mimo/thinking.png",
} as const;

/** Browser web URL paths for <img src="..." /> in React components */
export const MIMO_WEB_ASSETS = {
  astDiffCard: "/video-assets/mimo_diff_card_clean.png",
  mascotCard: "/video-assets/mimo_mascot_card.png",
  documentsVault: "/video-assets/documents_vault_real.png",
  homepageHero: "/video-assets/homepage_hero.png",
  logo: "/logo.png",
  mascotHero: "/mimo/hero.png",
  mascotExcited: "/mimo/excited.png",
  mascotThinking: "/mimo/thinking.png",
} as const;

export const MIMO_SCENE_TIMINGS: SceneConfig[] = [
  { id: "mimo-beat-1-hook", name: "Meet Mimo Hook", durationFrames: 120, startFrame: 0 },
  { id: "mimo-beat-2-byok", name: "Gemini 3.x BYOK Fleet", durationFrames: 150, startFrame: 120 },
  { id: "mimo-beat-3-diff", name: "Non-Destructive AST Diffs", durationFrames: 210, startFrame: 270 },
  { id: "mimo-beat-4-privacy", name: "Privacy Shields & Context", durationFrames: 150, startFrame: 480 },
  { id: "mimo-beat-5-telemetry", name: "Sub-150ms Cold Latency", durationFrames: 150, startFrame: 630 },
  { id: "mimo-beat-6-outro", name: "Studio Outro & CTA", durationFrames: 120, startFrame: 780 },
];

export function getActiveMimoScene(frame: number): ActiveScene {
  const clampedFrame = Math.max(0, Math.min(frame, MIMO_TOTAL_FRAMES - 1));
  for (let i = 0; i < MIMO_SCENE_TIMINGS.length; i++) {
    const s = MIMO_SCENE_TIMINGS[i];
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
  const lastIndex = MIMO_SCENE_TIMINGS.length - 1;
  const last = MIMO_SCENE_TIMINGS[lastIndex];
  return {
    sceneIndex: lastIndex,
    localFrame: last.durationFrames,
    progress: 1.0,
    config: last,
  };
}
