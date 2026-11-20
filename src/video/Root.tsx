import { LaunchTrailer30s } from "./LaunchTrailer30s.tsx";
import { ShortsLaunchTrailer } from "./ShortsLaunchTrailer.tsx";
import { MimoTrailer30s } from "./mimo/MimoTrailer30s.tsx";
import { MimoShortsTrailer } from "./mimo/MimoShortsTrailer.tsx";
import {
  VIDEO_WIDTH,
  VIDEO_HEIGHT,
  SHORTS_WIDTH,
  SHORTS_HEIGHT,
  VIDEO_FPS,
  TOTAL_FRAMES,
} from "./constants.ts";
import { MIMO_TOTAL_FRAMES } from "./mimo/mimoVideoConstants.ts";

export const VIDEO_COMPOSITIONS = [
  {
    id: "Mimo-AI-Launch-30s-16x9",
    title: "Mimo AI 30s Feature Launch Film (16:9 Landscape)",
    component: MimoTrailer30s,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: MIMO_TOTAL_FRAMES,
  },
  {
    id: "Mimo-AI-Shorts-30s-9x16",
    title: "Mimo AI 30s Shorts / Reels Film (9:16 Vertical)",
    component: MimoShortsTrailer,
    width: SHORTS_WIDTH,
    height: SHORTS_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: MIMO_TOTAL_FRAMES,
  },
  {
    id: "MDWriter-Launch-30s-16x9",
    title: "MD Writer v2.3.0 General Launch Trailer (16:9)",
    component: LaunchTrailer30s,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: TOTAL_FRAMES,
  },
  {
    id: "MDWriter-Shorts-30s-9x16",
    title: "MD Writer v2.3.0 General Shorts Trailer (9:16)",
    component: ShortsLaunchTrailer,
    width: SHORTS_WIDTH,
    height: SHORTS_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: TOTAL_FRAMES,
  },
];
