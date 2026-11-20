import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { WindowMockup } from "../components/WindowMockup.tsx";
import { CursorPointer } from "../components/CursorPointer.tsx";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { computeCubicBezier } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";
import { Plus, Cloud, FileText, Search } from "lucide-react";

export const Scene4BrowserWalkthrough: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  // Total scene duration: 180 frames (6.0s)
  // Cursor trajectory with deliberate human timing (Fitts's Law):
  // Frames 0-25: Window settles, cursor waits off-screen
  // Frames 25-100: Cursor glides smoothly along a natural bezier arc towards Card 2
  // Frames 100-125: Cursor hovers directly on Card 2 (dwell time)
  // Frames 125-142: Cursor clicks down on Card 2 (scale 0.85, card compresses, ripple emits)
  // Frames 142-180: Card shows active state, cursor gently lingers

  const moveProgress = Math.min(1, Math.max(0, (localFrame - 25) / 75));
  // Bezier curve in percentage coordinates relative to the scene container (0% to 100%)
  const startPoint = { x: 88, y: 85 };
  const control1 = { x: 78, y: 72 };
  const control2 = { x: 74, y: 55 };
  // Target: Center of Card 2 (right column inside window)
  const targetPoint = isShorts ? { x: 50, y: 62 } : { x: 68, y: 56 };

  const cursorPos = computeCubicBezier(moveProgress, startPoint, control1, control2, targetPoint);

  const isHovering = localFrame >= 100;
  const isClicking = localFrame >= 125 && localFrame <= 140;
  const clickRipple = isClicking ? (localFrame - 125) / 15 : 0;
  const isSelected = localFrame >= 135;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#07080B] overflow-hidden select-none p-6 md:p-12">
      {/* Background radial violet atmosphere */}
      <div
        className="absolute w-[1000px] h-[600px] rounded-full pointer-events-none opacity-30"
        style={{
          background: "radial-gradient(ellipse, rgba(124, 58, 237, 0.3) 0%, rgba(7, 8, 11, 0) 70%)",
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
          <div className="p-6 md:p-8 bg-[#090A10] text-slate-100 min-h-[460px] flex flex-col justify-between">
            {/* Real Documents Vault Header Bar */}
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl md:text-2xl font-bold tracking-tight text-white">Documents Vault</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-mono text-slate-300">
                      2 notes
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Instant auto-saving</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-slate-300">
                    <Cloud className="w-3.5 h-3.5 text-purple-400" />
                    <span>Back Up</span>
                  </button>
                  <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 text-xs font-bold text-white shadow-lg shadow-purple-600/30">
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Note</span>
                  </button>
                </div>
              </div>

              {/* Filter Row */}
              <div className="flex items-center justify-between mt-4 pb-4">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-400 w-64">
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-500 font-mono">Filter notes...</span>
                  <span className="ml-auto text-[10px] font-mono px-1 rounded bg-white/10">/</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-medium">All</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-400">Welcome</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-400">Notes</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-400">Guide</span>
                </div>
              </div>
            </div>

            {/* Note Cards Grid */}
            <div className={`grid ${isShorts ? "grid-cols-1" : "grid-cols-2"} gap-5 mt-2`}>
              {/* Note Card 1 */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-400" />
                    <h4 className="font-semibold text-sm md:text-base text-white tracking-tight">MD Writer — User Guide</h4>
                  </div>
                  <span className="text-xs font-mono text-slate-500">1068 words</span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  Welcome to MD Writer: a fast, private, distraction-free Markdown studio with instant IndexedDB persistence and zero telemetry.
                </p>
                <div className="flex gap-2 mt-3">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400">#Guide</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400">#Reference</span>
                </div>
              </div>

              {/* Note Card 2 - Target Element */}
              <div
                className={`p-5 rounded-2xl border transition-all duration-150 ${
                  isSelected
                    ? "bg-purple-950/30 border-purple-500 ring-2 ring-purple-500/30"
                    : isHovering
                    ? "bg-white/[0.04] border-purple-500/50 shadow-lg shadow-purple-500/10"
                    : "bg-white/[0.02] border-white/10"
                }`}
                style={{
                  transform: isClicking ? "scale(0.975)" : "scale(1.0)",
                  transformOrigin: "center center",
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-400" />
                    <h4 className="font-semibold text-sm md:text-base text-white tracking-tight">Welcome to MD Writer</h4>
                  </div>
                  <span className="text-xs font-mono text-slate-500">106 words</span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  Start writing your notes, documents, or ideas here. Everything auto-saves continuously to your browser vault as you type.
                </p>
                <div className="flex gap-2 mt-3">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400">#Welcome</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400">#Notes</span>
                </div>
              </div>
            </div>

            {/* Subtle footer status line */}
            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span>Local browser workspace • IndexedDB 4.0</span>
              <span>Storage: 0 / 300 MB</span>
            </div>
          </div>
        </WindowMockup>
      </SpringContainer>

      {/* Pixel-Locked Cursor Navigation */}
      <CursorPointer
        x={`${cursorPos.x}%`}
        y={`${cursorPos.y}%`}
        isClicking={isClicking}
        clickRippleProgress={clickRipple}
      />
    </div>
  );
};
