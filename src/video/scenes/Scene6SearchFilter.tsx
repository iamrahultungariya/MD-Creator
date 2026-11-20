import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { computeCubicBezier } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";
import { Search } from "lucide-react";

export const Scene6SearchFilter: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Total scene: 105 frames (3.5s)
  // Frames 0-15: Elements enter with snappy spring
  // Frames 15-45: Query text "welcome" types out character-by-character
  // Frames 35-70: Cursor moves from bottom-right directly to the "Guide" filter chip
  // Frames 70-80: Hover dwell on "Guide"
  // Frames 80-92: Mouse down click on "Guide" chip
  // Frames 92-105: "Guide" chip remains selected, search results filter

  const moveProgress = Math.min(1, Math.max(0, (localFrame - 35) / 35));
  // Relative coordinates inside the scene container (percentage):
  // Start: bottom-right
  const startPoint = { x: 85, y: 75 };
  const control1 = { x: 80, y: 65 };
  const control2 = { x: isShorts ? 65 : 74, y: 58 };
  // Target: Exact center of the "Guide" chip in the filter capsule
  const targetPoint = isShorts ? { x: 58, y: 56 } : { x: 74.5, y: 55 };

  const cursorPos = computeCubicBezier(moveProgress, startPoint, control1, control2, targetPoint);

  const isHovering = localFrame >= 70;
  const isClicking = localFrame >= 80 && localFrame <= 92;
  const clickRipple = isClicking ? (localFrame - 80) / 12 : 0;
  const isSelected = localFrame >= 86;

  // Typing simulation: "welcome"
  const fullText = "welcome";
  const typeIndex = Math.min(fullText.length, Math.max(0, Math.floor((localFrame - 15) / 4)));
  const displayedText = fullText.slice(0, typeIndex);

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-8 md:px-16">
      {/* Background violet atmospheric glow */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none opacity-25"
        style={{
          background: "radial-gradient(circle, #7C3AED 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-10" : "flex-row items-center justify-between w-full max-w-5xl"}`}>
        {/* Left Display Title */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromScale={0.9}
          toScale={1.0}
          config={SPRING_CONFIGS.snappy}
        >
          <h2 className={`${isShorts ? "text-6xl text-center" : "text-8xl"} font-black tracking-tight leading-none`}>
            Search<span className="text-purple-400">.</span>
            <br />
            Filter<span className="text-purple-400">.</span>
          </h2>
        </SpringContainer>

        {/* Right Search Input & Filters Box */}
        <div className="flex flex-col gap-4 w-full max-w-md">
          {/* Search Box */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={5}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div
              className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white text-slate-900 shadow-2xl border border-white/20"
              style={{
                boxShadow: "0 20px 45px -10px rgba(0, 0, 0, 0.5), 0 0 25px rgba(124, 58, 237, 0.2)",
              }}
            >
              <Search className="w-5 h-5 text-purple-600 shrink-0" />
              <div className="font-mono text-lg font-medium tracking-tight text-slate-900 flex-1 flex items-center">
                <span>{displayedText}</span>
                <span className="inline-block w-0.5 h-5 bg-purple-600 ml-1 animate-pulse" />
              </div>
              {displayedText.length > 0 && (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">ESC</span>
              )}
            </div>
          </SpringContainer>

          {/* Filter Pills Capsule */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div
              className="flex items-center justify-between p-2.5 rounded-2xl bg-white text-slate-800 shadow-2xl border border-white/20 relative"
              style={{
                boxShadow: "0 20px 45px -10px rgba(0, 0, 0, 0.5)",
              }}
            >
              <span className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                isSelected ? "bg-slate-100 text-slate-600" : "bg-purple-600 text-white font-semibold"
              }`}>
                All
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Welcome</span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Notes</span>

              {/* Target Chip: "Guide" */}
              <span
                className={`px-3 py-1.5 rounded-xl text-xs transition-all duration-100 ${
                  isSelected
                    ? "bg-purple-600 text-white font-semibold shadow-md shadow-purple-600/30 ring-2 ring-purple-400"
                    : isHovering
                    ? "bg-purple-100 text-purple-800 font-medium"
                    : "bg-slate-100 text-slate-600"
                }`}
                style={{
                  transform: isClicking ? "scale(0.92)" : "scale(1.0)",
                  transformOrigin: "center center",
                }}
              >
                Guide
              </span>

              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Reference</span>
            </div>
          </SpringContainer>
        </div>
      </div>

      {/* Pixel-Locked Cursor Navigation to "Guide" Chip */}
      <CursorPointer
        x={`${cursorPos.x}%`}
        y={`${cursorPos.y}%`}
        isClicking={isClicking}
        clickRippleProgress={clickRipple}
      />
    </div>
  );
};
