import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { WindowMockup } from "../components/WindowMockup.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { computeCubicBezier, interpolateValue } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene4BrowserWalkthrough: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Cursor trajectory across the screen
  const cursorProgress = Math.min(1, Math.max(0, (localFrame - 15) / 120));
  const cursorPos = computeCubicBezier(
    cursorProgress,
    { x: 1200, y: 800 },
    { x: 950, y: 650 },
    { x: 750, y: 520 },
    { x: 620, y: 480 }
  );

  const isClicking = localFrame >= 130 && localFrame <= 145;
  const clickRipple = isClicking ? (localFrame - 130) / 15 : 0;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#07080B] overflow-hidden select-none p-8">
      {/* Background radial haze */}
      <div
        className="absolute w-[1000px] h-[600px] rounded-full pointer-events-none opacity-40"
        style={{
          background: "radial-gradient(ellipse, rgba(124, 58, 237, 0.25) 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      {/* Simulated Browser Window */}
      <SpringContainer
        frame={localFrame}
        fps={fps}
        delayFrames={2}
        fromScale={0.94}
        toScale={1.0}
        fromY={20}
        toY={0}
        config={SPRING_CONFIGS.snappy}
        className="w-full max-w-5xl z-10"
      >
        <WindowMockup url="writermd.vercel.app/documents">
          <div className="p-8 bg-slate-950 text-slate-100 min-h-[480px]">
            {/* Header bar */}
            <div className="flex items-center justify-between pb-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold tracking-tight">Documents Vault</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs text-slate-300">2 notes</span>
                <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300">
                  Instant auto-saving
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm shadow-lg shadow-purple-600/30">
                  + New Note
                </button>
              </div>
            </div>

            {/* Note Cards Grid */}
            <div className="grid grid-cols-2 gap-6 mt-6">
              {/* Note 1 */}
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-purple-500/40 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-lg text-white">MD Writer — User Guide</h4>
                  <span className="text-xs font-mono text-slate-500">1068 words</span>
                </div>
                <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                  Welcome to MD Writer — a fast, private, distraction-free Markdown studio designed for seamless writing, note-taking, and documentation.
                </p>
                <div className="flex gap-2 mt-4">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-slate-400">#Guide</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-slate-400">#Reference</span>
                </div>
              </div>

              {/* Note 2 */}
              <div
                className={`p-6 rounded-2xl bg-white/[0.03] border transition-all ${
                  isClicking ? "border-purple-500 bg-purple-950/20 scale-[0.99]" : "border-white/10"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-lg text-white">Welcome to MD Writer</h4>
                  <span className="text-xs font-mono text-slate-500">106 words</span>
                </div>
                <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                  Start writing your notes, documents, or ideas here. Everything auto-saves continuously to your browser vault as you type.
                </p>
                <div className="flex gap-2 mt-4">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-slate-400">#Welcome</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-slate-400">#Notes</span>
                </div>
              </div>
            </div>
          </div>
        </WindowMockup>
      </SpringContainer>

      {/* Simulated Bezier Cursor */}
      <CursorPointer
        x={cursorPos.x}
        y={cursorPos.y}
        isClicking={isClicking}
        clickRippleProgress={clickRipple}
      />
    </div>
  );
};
