import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SnappyCursor } from "../components/SnappyCursor.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";
import { Check, ShieldCheck } from "lucide-react";

export const MimoScene3AstDiff: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  // Snappy Cursor: zips from bottom-right (80%, 75%) to exact "Accept Diff" button center (68%, 68%)
  // Travel time: 20 frames! Dwell: 6 frames! Click: 10 frames!
  const startFrame = 25;
  const isAccepted = localFrame >= startFrame + 20 + 6 + 6;

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-6 md:px-12">
      {/* Background ambient lighting */}
      <div
        className="absolute w-[950px] h-[750px] rounded-full pointer-events-none opacity-25"
        style={{
          background: "radial-gradient(circle, #059669 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-6 w-full max-w-5xl">
        {/* Section Headline */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400 uppercase tracking-widest mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>NON-DESTRUCTIVE EDITING</span>
          </div>
          <h2 className={`${isShorts ? "text-4xl" : "text-6xl"} font-black tracking-tight text-white`}>
            AST Diffs: Never Overwrite Blindly<span className="text-emerald-400">.</span>
          </h2>
          <p className="text-slate-400 text-xs md:text-sm max-w-lg mx-auto mt-1">
            Mimo never mangles your markdown. Review removals in red, additions in green, and accept with 1 click.
          </p>
        </SpringContainer>

        {/* Real Product Screenshot: Mimo AST Diff Card */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.92}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="relative max-w-3xl w-full"
        >
          <div
            className="rounded-3xl border border-white/20 bg-white shadow-2xl overflow-hidden relative"
            style={{
              boxShadow: "0 25px 70px -15px rgba(0, 0, 0, 0.7), 0 0 40px rgba(16, 185, 129, 0.25)",
            }}
          >
            {/* Real Screenshot Image */}
            <img
              src={MIMO_WEB_ASSETS.astDiffCard}
              alt="Mimo Real AST Diff Card"
              className="w-full h-auto object-contain block"
            />

            {/* Live Accepted Overlay when Clicked */}
            {isAccepted && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-3 transition-opacity duration-200">
                <div className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/50 animate-bounce">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                <h3 className="font-extrabold text-2xl text-white tracking-tight">Changes Applied Seamlessly</h3>
                <span className="text-xs font-mono text-emerald-400">
                  +3 additions merged • 0 lost keystrokes • Stored in IndexedDB
                </span>
              </div>
            )}
          </div>
        </SpringContainer>
      </div>

      {/* High-Velocity Snappy Cursor clicking "Accept Diff" button */}
      {!isAccepted && (
        <SnappyCursor
          start={{ x: 80, y: 78 }}
          target={isShorts ? { x: 70, y: 68 } : { x: 67.5, y: 68 }}
          frame={localFrame}
          startFrame={startFrame}
          moveDurationFrames={20}
          dwellDurationFrames={6}
          clickDurationFrames={10}
        />
      )}
    </div>
  );
};
