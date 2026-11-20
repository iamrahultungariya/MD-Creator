import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { computeCubicBezier } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene6SearchFilter: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Cursor trajectory moving to click "Guide" pill
  const cursorProgress = Math.min(1, Math.max(0, (localFrame - 20) / 60));
  const cursorPos = computeCubicBezier(
    cursorProgress,
    { x: 1300, y: 700 },
    { x: 1100, y: 620 },
    { x: 980, y: 550 },
    { x: 880, y: 535 }
  );

  const isClicking = localFrame >= 75 && localFrame <= 90;
  const clickRipple = isClicking ? (localFrame - 75) / 15 : 0;

  // Typing simulation: "welcome"
  const fullText = "welcome";
  const typeIndex = Math.min(fullText.length, Math.max(0, Math.floor((localFrame - 15) / 5)));
  const displayedText = fullText.slice(0, typeIndex);

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-12">
      {/* Background violet sphere */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #7C3AED 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-8" : "flex-row items-center justify-between w-full max-w-5xl"}`}>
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
            Search<span className="text-purple-500">.</span>
            <br />
            Filter<span className="text-purple-500">.</span>
          </h2>
        </SpringContainer>

        {/* Right Search Input & Filters Box */}
        <div className="flex flex-col gap-4 w-full max-w-md">
          {/* Search Box */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={6}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-white text-slate-900 shadow-xl border border-white/20">
              <span className="text-slate-400 text-lg">🔍</span>
              <span className="font-mono text-base font-medium tracking-tight text-slate-800 flex-1">
                {displayedText}
                <span className="inline-block w-0.5 h-4 bg-purple-600 ml-0.5 animate-pulse" />
              </span>
              <button className="text-slate-300 hover:text-slate-500 text-sm">✕</button>
            </div>
          </SpringContainer>

          {/* Filter Pills Capsule */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={10}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-white text-slate-800 shadow-xl border border-white/20 overflow-hidden">
              <span className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-medium text-xs">All</span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Welcome</span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Notes</span>
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isClicking
                    ? "bg-purple-600 text-white shadow-md scale-95"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Guide
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs">Reference</span>
            </div>
          </SpringContainer>
        </div>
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
