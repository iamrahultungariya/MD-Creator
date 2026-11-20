import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { computeCubicBezier } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene7InteractiveClicks: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Cursor trajectory moving to click "New Note"
  const cursorProgress = Math.min(1, Math.max(0, (localFrame - 10) / 45));
  const cursorPos = computeCubicBezier(
    cursorProgress,
    { x: 700, y: 650 },
    { x: 950, y: 580 },
    { x: 1100, y: 540 },
    { x: 1220, y: 520 }
  );

  const isClicking = localFrame >= 45 && localFrame <= 60;
  const clickRipple = isClicking ? (localFrame - 45) / 15 : 0;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#4C1D95] text-white overflow-hidden select-none px-12">
      <div className={`z-10 grid ${isShorts ? "grid-cols-1 gap-12" : "grid-cols-2 gap-24"} w-full max-w-4xl`}>
        {/* Action 1: Back up */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="flex flex-col items-center gap-6"
        >
          <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight`}>
            Back up<span className="text-purple-300">.</span>
          </h2>
          <div className="px-8 py-5 rounded-3xl bg-white text-purple-700 font-bold text-lg shadow-2xl flex items-center gap-3">
            <span>☁ Back Up</span>
          </div>
        </SpringContainer>

        {/* Action 2: New Note */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={6}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="flex flex-col items-center gap-6"
        >
          <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight`}>
            New Note<span className="text-purple-300">.</span>
          </h2>
          <div
            className={`px-8 py-5 rounded-3xl bg-white text-purple-700 font-bold text-lg shadow-2xl flex items-center gap-3 transition-transform ${
              isClicking ? "scale-95 bg-purple-50" : "scale-100"
            }`}
          >
            <span>+ New Note</span>
          </div>
        </SpringContainer>
      </div>

      {/* Simulated Cursor */}
      <CursorPointer
        x={cursorPos.x}
        y={cursorPos.y}
        isClicking={isClicking}
        clickRippleProgress={clickRipple}
      />
    </div>
  );
};
