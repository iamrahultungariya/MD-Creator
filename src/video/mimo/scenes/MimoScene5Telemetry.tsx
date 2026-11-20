import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { Activity, Clock, ShieldAlert, Cpu } from "lucide-react";

export const MimoScene5Telemetry: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-8 md:px-16">
      {/* Background amber/violet gradient aura */}
      <div
        className="absolute w-[900px] h-[750px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #F59E0B 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-8 w-full max-w-5xl">
        {/* Header */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-400 uppercase tracking-widest mb-1">
            <Activity className="w-3.5 h-3.5" />
            <span>REAL-TIME TELEMETRY ENGINE</span>
          </div>
          <h2 className={`${isShorts ? "text-4xl" : "text-6xl"} font-black tracking-tight text-white`}>
            Sub-150ms Cold Latency<span className="text-amber-400">.</span>
          </h2>
          <p className="text-slate-400 text-xs md:text-sm max-w-lg mx-auto mt-1">
            Live health probing, hardware token counters, and automatic downward fallbacks to prevent 429 rate limits.
          </p>
        </SpringContainer>

        {/* 3 Telemetry KPI Metric Cards */}
        <div className={`grid ${isShorts ? "grid-cols-1" : "grid-cols-3"} gap-5 w-full`}>
          {/* Gauge 1: Real-time Roundtrip Latency */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={5}
            fromScale={0.9}
            toScale={1.0}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ping Probe</span>
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>ONLINE</span>
                </span>
              </div>
              <div className="my-5">
                <div className="text-5xl font-black font-mono text-white tracking-tight">
                  142<span className="text-2xl text-amber-400 ml-1">ms</span>
                </div>
                <span className="text-xs text-slate-400 block mt-1">Round-trip network latency</span>
              </div>
              <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full w-[24%]" />
              </div>
            </div>
          </SpringContainer>

          {/* Gauge 2: Google AI Studio Daily Quota */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromScale={0.9}
            toScale={1.0}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-purple-400" />
                  <span>Daily Free Quota</span>
                </span>
                <span className="text-purple-300 font-semibold">1,500 RPD</span>
              </div>
              <div className="my-5">
                <div className="text-5xl font-black font-mono text-white tracking-tight">
                  0<span className="text-2xl text-purple-400 font-sans ml-1">/ 1.5k</span>
                </div>
                <span className="text-xs text-slate-400 block mt-1">Requests Used Today</span>
              </div>
              <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full w-[8%]" />
              </div>
            </div>
          </SpringContainer>

          {/* Gauge 3: Downward Cascade Safety */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={11}
            fromScale={0.9}
            toScale={1.0}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Cascade Engine</span>
                </span>
                <span className="text-cyan-400 font-semibold">Zero 429</span>
              </div>
              <div className="my-4">
                <div className="text-sm font-mono text-slate-300 space-y-1.5">
                  <div className="p-2 rounded-lg bg-white/5 text-purple-300">
                    3.8 Flash ──► 3.5 Flash
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 text-emerald-300">
                    3.5 Flash ──► 3.5 Flash-Lite
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 block mt-2">Never escalates upwards to heavier tiers</span>
              </div>
            </div>
          </SpringContainer>
        </div>
      </div>
    </div>
  );
};
