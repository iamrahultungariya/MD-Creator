import React from "react";
import { LaunchTrailer30s } from "./LaunchTrailer30s.tsx";
import { ShortsLaunchTrailer } from "./ShortsLaunchTrailer.tsx";
import {
  VIDEO_WIDTH,
  VIDEO_HEIGHT,
  SHORTS_WIDTH,
  SHORTS_HEIGHT,
  VIDEO_FPS,
  TOTAL_FRAMES,
} from "./constants.ts";

export const VIDEO_COMPOSITIONS = [
  {
    id: "MDWriter-Launch-30s-16x9",
    title: "MD Writer v2.3.0 Master Launch Trailer (16:9)",
    component: LaunchTrailer30s,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: TOTAL_FRAMES,
  },
  {
    id: "MDWriter-Shorts-30s-9x16",
    title: "MD Writer v2.3.0 Shorts / Reels Trailer (9:16)",
    component: ShortsLaunchTrailer,
    width: SHORTS_WIDTH,
    height: SHORTS_HEIGHT,
    fps: VIDEO_FPS,
    durationInFrames: TOTAL_FRAMES,
  },
];
