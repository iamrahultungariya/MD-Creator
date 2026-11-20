import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { computeCubicBezier } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";
import { Plus, Cloud, Check } from "lucide-react";

export const Scene7InteractiveClicks: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Total scene: 75 frames (2.5s)
  // Frames 0-10: Elements enter with snappy spring
  // Frames 10-38: Cursor glides gracefully from bottom-left to center of "+ New Note" button
  // Frames 38-46: Dwell on button
  // Frames 46-58: Mouse down click on "+ New Note" button (button compresses, shockwave expands)
  // Frames 58-75: Button feedback active (shows "✓ Created!"), follow-through settle

  const moveProgress = Math.min(1, Math.max(0, (localFrame - 10) / 28));
  // In percentage coordinates:
  // Start: bottom-left
  const startPoint = { x: 35, y: 70 };
  const control1 = { x: 50, y: 65 };
  const control2 = { x: isShorts ? 50 : 68, y: isShorts ? 68 : 55 };
  // Target: Exact center of "+ New Note" button
  const targetPoint = isShorts ? { x: 50, y: 73 } : { x: 74, y: 55 };

  const cursorPos = computeCubicBezier(moveProgress, startPoint, control1, control2, targetPoint);

  const isHovering = localFrame >= 38;
  const isClicking = localFrame >= 46 && localFrame <= 58;
  const clickRipple = isClicking ? (localFrame - 46) / 12 : 0;
  const isTriggered = localFrame >= 52;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-[#4C1D95] via-[#5B21B6] to-[#3B0764] text-white overflow-hidden select-none px-8 md:px-16">
      {/* Dynamic ambient pulse */}
      <div
        className="absolute w-[900px] h-[900px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.25) 0%, rgba(76, 29, 149, 0) 70%)",
        }}
      />

      <div className={`z-10 grid ${isShorts ? "grid-cols-1 gap-10" : "grid-cols-2 gap-20"} w-full max-w-4xl`}>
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
          <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight text-white`}>
            Back up<span className="text-purple-300">.</span>
          </h2>
          <div
            className="px-8 py-5 rounded-3xl bg-white text-purple-900 font-bold text-lg shadow-2xl flex items-center gap-3 border border-white/40"
            style={{
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.5), 0 0 30px rgba(124, 58, 237, 0.3)",
            }}
          >
            <Cloud className="w-5 h-5 text-purple-600" />
            <span>Back Up</span>
          </div>
        </SpringContainer>

        {/* Action 2: New Note (Target) */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="flex flex-col items-center gap-6"
        >
          <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight text-white`}>
            New Note<span className="text-purple-300">.</span>
          </h2>
          <div
            className={`px-8 py-5 rounded-3xl font-bold text-lg shadow-2xl flex items-center gap-3 transition-all duration-100 border ${
              isTriggered
                ? "bg-purple-50 text-purple-700 border-purple-300 ring-4 ring-purple-400/40"
                : isHovering
                ? "bg-white text-purple-900 border-white/60 shadow-purple-500/30"
                : "bg-white text-purple-900 border-white/40"
            }`}
            style={{
              transform: isClicking ? "scale(0.93)" : "scale(1.0)",
              transformOrigin: "center center",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.5), 0 0 35px rgba(168, 85, 247, 0.4)",
            }}
          >
            {isTriggered ? (
              <>
                <Check className="w-5 h-5 text-emerald-600 stroke-[3]" />
                <span className="text-emerald-700">Note Created!</span>
              </>
            ) : (
              <>
                <Plus className="w-5 h-5 text-purple-600 stroke-[3]" />
                <span>+ New Note</span>
              </>
            )}
          </div>
        </SpringContainer>
      </div>

      {/* Pixel-Locked Cursor Navigation to "+ New Note" */}
      <CursorPointer
        x={`${cursorPos.x}%`}
        y={`${cursorPos.y}%`}
        isClicking={isClicking}
        clickRippleProgress={clickRipple}
      />
    </div>
  );
};
