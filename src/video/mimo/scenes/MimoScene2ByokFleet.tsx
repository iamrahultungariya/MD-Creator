import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SnappyCursor } from "../components/SnappyCursor.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { Zap, Brain, Sparkles, CheckCircle2 } from "lucide-react";

export const MimoScene2ByokFleet: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  // Snappy Cursor: zips from bottom-right (85%, 80%) to center of Card 1 (Flash-Lite) (28%, 56%)
  // Travel time: 18 frames! Dwell: 6 frames! Click: 10 frames!
  const startFrame = 15;
  const isSelected = localFrame >= startFrame + 18 + 6;

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-8 md:px-16">
      {/* Background violet atmospheric glow */}
      <div
        className="absolute w-[900px] h-[700px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #7C3AED 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-8 w-full max-w-5xl">
        {/* Section Header */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <div className="inline-block px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-mono text-purple-300 uppercase tracking-widest mb-2">
            DIRECT BYOK ARCHITECTURE
          </div>
          <h2 className={`${isShorts ? "text-4xl" : "text-6xl"} font-black tracking-tight text-white`}>
            Google Gemini 3.x Family Fleet<span className="text-purple-400">.</span>
          </h2>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto mt-2">
            Connect your own Google AI Studio key. Wholesale rates, 1500 free daily requests, zero markups.
          </p>
        </SpringContainer>

        {/* 3 Model Fleet Cards */}
        <div className={`grid ${isShorts ? "grid-cols-1" : "grid-cols-3"} gap-5 w-full`}>
          {/* Card 1: Gemini 3.5 Flash-Lite (TARGET) */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={4}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div
              className={`p-6 rounded-2xl border transition-all duration-150 flex flex-col justify-between h-full relative ${
                isSelected
                  ? "bg-purple-950/40 border-purple-400 ring-2 ring-purple-400/40 shadow-xl shadow-purple-600/20"
                  : "bg-white/[0.03] border-white/10"
              }`}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 flex items-center gap-1 text-xs font-semibold text-purple-300">
                  <CheckCircle2 className="w-4 h-4 text-purple-400" />
                  <span>Active</span>
                </div>
              )}
              <div>
                <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mb-4">
                  <Zap className="w-5 h-5 text-purple-400" />
                </div>
                <h3 className="font-bold text-lg text-white">Gemini 3.5 Flash-Lite</h3>
                <span className="text-xs font-mono text-purple-400 block mt-0.5">Ultra-Fast Latency</span>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                  Sub-second response times for real-time pair writing, drafting, and instantaneous grammar polish.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Latency: ~140ms</span>
                <span className="text-emerald-400">Lowest Quota</span>
              </div>
            </div>
          </SpringContainer>

          {/* Card 2: Gemini 3.5 Flash */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={7}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between h-full">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                </div>
                <h3 className="font-bold text-lg text-white">Gemini 3.5 Flash</h3>
                <span className="text-xs font-mono text-indigo-400 block mt-0.5">Balanced Reasoning</span>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                  Superior structural synthesis, document transformation, and multi-paragraph rewrites.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Latency: ~450ms</span>
                <span className="text-slate-400">High Stability</span>
              </div>
            </div>
          </SpringContainer>

          {/* Card 3: Gemini 3.8 Flash */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={10}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between h-full">
              <div>
                <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mb-4">
                  <Brain className="w-5 h-5 text-violet-400" />
                </div>
                <h3 className="font-bold text-lg text-white">Gemini 3.8 Flash</h3>
                <span className="text-xs font-mono text-violet-400 block mt-0.5">Deep Architectural Reasoning</span>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                  Maximum cognitive depth for complex technical specifications and multi-chapter book synthesis.
                </p>
              </div>
              <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Latency: ~1.2s</span>
                <span className="text-slate-400">Max Depth</span>
              </div>
            </div>
          </SpringContainer>
        </div>
      </div>

      {/* High-Velocity Snappy Cursor clicking Card 1 */}
      <SnappyCursor
        start={{ x: 85, y: 80 }}
        target={isShorts ? { x: 50, y: 48 } : { x: 28, y: 56 }}
        frame={localFrame}
        startFrame={startFrame}
        moveDurationFrames={18}
        dwellDurationFrames={6}
        clickDurationFrames={10}
      />
    </div>
  );
};
