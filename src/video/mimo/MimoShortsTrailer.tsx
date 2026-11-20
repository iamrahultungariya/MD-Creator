import React from "react";
import { getActiveMimoScene, MIMO_TOTAL_FRAMES } from "./mimoVideoConstants.ts";
import { SHORTS_WIDTH, SHORTS_HEIGHT } from "../constants.ts";
import { MimoScene1Hook } from "./scenes/MimoScene1Hook.tsx";
import { MimoScene2ByokFleet } from "./scenes/MimoScene2ByokFleet.tsx";
import { MimoScene3AstDiff } from "./scenes/MimoScene3AstDiff.tsx";
import { MimoScene4PrivacyShield } from "./scenes/MimoScene4PrivacyShield.tsx";
import { MimoScene5Telemetry } from "./scenes/MimoScene5Telemetry.tsx";
import { MimoScene6StudioOutro } from "./scenes/MimoScene6StudioOutro.tsx";

export interface MimoShortsTrailerProps {
  frame: number;
  fps?: number;
  width?: number;
  height?: number;
  className?: string;
}

const MIMO_SCENES = [
  MimoScene1Hook,
  MimoScene2ByokFleet,
  MimoScene3AstDiff,
  MimoScene4PrivacyShield,
  MimoScene5Telemetry,
  MimoScene6StudioOutro,
];

export const MimoShortsTrailer: React.FC<MimoShortsTrailerProps> = ({
  frame,
  fps = 30,
  width = SHORTS_WIDTH,
  height = SHORTS_HEIGHT,
  className = "",
}) => {
  const active = getActiveMimoScene(frame);
  const CurrentScene = MIMO_SCENES[active.sceneIndex] || MimoScene1Hook;
  const cameraDrift = 1 + (frame / MIMO_TOTAL_FRAMES) * 0.015;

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
