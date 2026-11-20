import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { Clock, ShieldCheck, Zap } from "lucide-react";

export const MimoScene5Telemetry: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-8 md:px-16">
      <div className="z-10 flex flex-col items-center gap-7 w-full max-w-5xl">
        {/* Header */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <span className="text-xs font-mono font-medium tracking-wider text-[#9E7EFF] uppercase mb-1 block">
            Transparent Usage
          </span>
          <h2 className={`${isShorts ? "text-3xl" : "text-5xl"} font-bold tracking-tight text-[#EDEAF5]`}>
            Monitor tokens and limits in real time.
          </h2>
          <p className="text-[#9A93AD] text-sm md:text-base max-w-lg mx-auto mt-2 leading-relaxed">
            Keep track of your daily requests and token efficiency directly from the editor status bar.
          </p>
        </SpringContainer>

        {/* 3 Metric Cards */}
        <div className={`grid ${isShorts ? "grid-cols-1" : "grid-cols-3"} gap-4 w-full`}>
          {/* Card 1: Free Daily Limit */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={4}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-5 rounded-xl bg-[#15111E] border border-[#2A2338] flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs text-[#9A93AD]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9E7EFF]" />
                  <span>Free Tier Allowance</span>
                </span>
                <span className="text-[11px] font-mono text-[#EDEAF5]">Google AI</span>
              </div>
              <div className="my-4">
                <div className="text-4xl font-bold font-mono text-[#EDEAF5] tracking-tight">
                  1,500<span className="text-sm font-sans text-[#9A93AD] ml-1.5">req / day</span>
                </div>
                <span className="text-xs text-[#9A93AD] block mt-1">Generous daily limit for drafting</span>
              </div>
              <div className="pt-2.5 border-t border-[#2A2338] text-[11px] text-[#6A637C]">
                Resets every 24 hours automatically
              </div>
            </div>
          </SpringContainer>

          {/* Card 2: Selection-Only Context */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={6}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-5 rounded-xl bg-[#15111E] border border-[#2A2338] flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs text-[#9A93AD]">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#9E7EFF]" />
                  <span>Context Scope</span>
                </span>
                <span className="text-[11px] font-mono text-emerald-400">Efficient</span>
              </div>
              <div className="my-4">
                <div className="text-3xl font-bold text-[#EDEAF5] tracking-tight">
                  Selection Only
                </div>
                <span className="text-xs text-[#9A93AD] block mt-1">Sends only highlighted paragraphs</span>
              </div>
              <div className="pt-2.5 border-t border-[#2A2338] text-[11px] text-[#6A637C]">
                Saves up to 80% on prompt token usage
              </div>
            </div>
          </SpringContainer>

          {/* Card 3: Real-Time Streaming */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-5 rounded-xl bg-[#15111E] border border-[#2A2338] flex flex-col justify-between h-full">
              <div className="flex items-center justify-between text-xs text-[#9A93AD]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#9E7EFF]" />
                  <span>Streaming Speed</span>
                </span>
                <span className="text-[11px] font-mono text-[#EDEAF5]">Direct</span>
              </div>
              <div className="my-4">
                <div className="text-3xl font-bold text-[#EDEAF5] tracking-tight">
                  Instant Tokens
                </div>
                <span className="text-xs text-[#9A93AD] block mt-1">Direct browser-to-API connection</span>
              </div>
              <div className="pt-2.5 border-t border-[#2A2338] text-[11px] text-[#6A637C]">
                No proxy queue or server bottleneck
              </div>
            </div>
          </SpringContainer>
        </div>
      </div>
    </div>
  );
};
