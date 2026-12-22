import { FONTS, LIGHT_THEME } from '../theme';

export { FONTS, LIGHT_THEME };

export const MCP_TRANSITION_FRAMES = 20;

export const MCP_SCENE_DURATIONS = {
  intro: 210, // 3.5s
  release: 210, // 3.5s
  connections: 350, // ~5.5s (1.5s ChatGPT Web, 1.5s Gemini Web, 2.5s More coming soon)
  capabilities: 380, // 6.0s visible
  control: 500, // ~8.0s visible with 3 locked cursor clicks
  outro: 270, // 4.5s
} as const;

export const MCP_TOTAL_FRAMES =
  MCP_SCENE_DURATIONS.intro +
  MCP_SCENE_DURATIONS.release +
  MCP_SCENE_DURATIONS.connections +
  MCP_SCENE_DURATIONS.capabilities +
  MCP_SCENE_DURATIONS.control +
  MCP_SCENE_DURATIONS.outro -
  MCP_TRANSITION_FRAMES * 5; // 1820 frames (~30.33s @ 60fps)

export const MCP_VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInFrames: MCP_TOTAL_FRAMES,
} as const;

export interface DomPoint {
  centerX: number;
  centerY: number;
}

export interface FrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Maps a DOM center coordinate from a captured viewport into a scaled Remotion frame container.
 */
export function mapDomPointToFrame(
  point: DomPoint,
  viewport: { width: number; height: number },
  frameRect: FrameRect
) {
  return {
    x: frameRect.x + (point.centerX / viewport.width) * frameRect.width,
    y: frameRect.y + (point.centerY / viewport.height) * frameRect.height,
  };
}
