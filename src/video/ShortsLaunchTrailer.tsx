import React from "react";
import { getActiveScene, TOTAL_FRAMES, SHORTS_WIDTH, SHORTS_HEIGHT } from "./constants.ts";
import { Scene1Hook } from "./scenes/Scene1Hook.tsx";
import { Scene2Notification } from "./scenes/Scene2Notification.tsx";
import { Scene3BrandElevation } from "./scenes/Scene3BrandElevation.tsx";
import { Scene4BrowserWalkthrough } from "./scenes/Scene4BrowserWalkthrough.tsx";
import { Scene5FeatureZoom } from "./scenes/Scene5FeatureZoom.tsx";
import { Scene6SearchFilter } from "./scenes/Scene6SearchFilter.tsx";
import { Scene7InteractiveClicks } from "./scenes/Scene7InteractiveClicks.tsx";
import { Scene8StudioOutro } from "./scenes/Scene8StudioOutro.tsx";

export interface ShortsTrailerProps {
  frame: number;
  fps?: number;
  width?: number;
  height?: number;
  className?: string;
}

const SCENE_COMPONENTS = [
  Scene1Hook,
  Scene2Notification,
  Scene3BrandElevation,
  Scene4BrowserWalkthrough,
  Scene5FeatureZoom,
  Scene6SearchFilter,
  Scene7InteractiveClicks,
  Scene8StudioOutro,
];

export const ShortsLaunchTrailer: React.FC<ShortsTrailerProps> = ({
  frame,
  fps = 30,
  width = SHORTS_WIDTH,
  height = SHORTS_HEIGHT,
  className = "",
}) => {
  const active = getActiveScene(frame);
  const CurrentScene = SCENE_COMPONENTS[active.sceneIndex] || Scene1Hook;
  const cameraDrift = 1 + (frame / TOTAL_FRAMES) * 0.02;

  return (
    <div
      className={`relative overflow-hidden bg-black select-none ${className}`}
      style={{
        width,
        height,
        maxWidth: "100%",
        aspectRatio: `${width} / ${height}`,
      }}
    >
      <div
        className="w-full h-full transition-transform"
        style={{
          transform: `scale(${cameraDrift})`,
          transformOrigin: "center center",
        }}
      >
        <CurrentScene
          frame={frame}
          localFrame={active.localFrame}
          fps={fps}
          isShorts={true}
        />
      </div>
    </div>
  );
};
