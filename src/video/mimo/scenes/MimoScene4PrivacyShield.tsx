import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";
import { Lock, EyeOff } from "lucide-react";

export const MimoScene4PrivacyShield: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-8 md:px-16">
      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-7" : "flex-row items-center justify-between w-full max-w-5xl"}`}>
        {/* Left: Document Privacy Concept */}
        <div className="flex flex-col gap-4 max-w-lg">
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={2}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <span className="text-xs font-mono font-medium tracking-wider text-[#9E7EFF] uppercase mb-1 block">
              Data Control
            </span>
            <h2 className={`${isShorts ? "text-3xl" : "text-5xl"} font-bold tracking-tight text-[#EDEAF5] leading-tight`}>
              Keep private notes out of prompts.
            </h2>
            <p className="text-[#9A93AD] text-sm md:text-base leading-relaxed mt-2">
              Mark any section with <span className="font-mono text-[#EDEAF5] bg-[#1D1829] px-1.5 py-0.5 rounded border border-[#2A2338]">#private</span> tags. Mimo automatically excludes those lines when generating suggestions.
            </p>
          </SpringContainer>

          {/* Visual Document Shield Example */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={6}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
            className="flex flex-col gap-2.5 mt-2"
          >
            {/* Standard Sent Paragraph */}
            <div className="p-3.5 rounded-lg bg-[#15111E] border border-[#2A2338] text-xs font-mono text-[#EDEAF5]">
              <span className="text-[#6A637C] block text-[10px] uppercase font-sans mb-1">Included in prompt</span>
              The product roadmap outlines four major releases through the fourth quarter.
            </div>

            {/* Shielded Block */}
            <div className="p-3.5 rounded-lg bg-[#1D1829] border border-[#3D3352] text-xs font-mono text-[#9A93AD] relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-rose-400/90 text-[10px] uppercase font-sans font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3 text-rose-400" />
                  Excluded from prompt
                </span>
                <span className="text-[10px] text-[#6A637C] bg-[#15111E] px-1.5 py-0.5 rounded">
                  :::private
                </span>
              </div>
              <div className="line-through opacity-60">
                Internal team compensation and budget allocations for 2026.
              </div>
            </div>
          </SpringContainer>
        </div>

        {/* Right: Real 3D Mascot */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.88}
          toScale={1.0}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.smooth}
          className="relative flex flex-col items-center"
        >
          <div className="relative">
            <img
              src={MIMO_WEB_ASSETS.mascotExcited}
              alt="Mimo Companion"
              className={`${isShorts ? "w-40 h-40" : "w-60 h-60"} object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.5)] relative z-10`}
            />
          </div>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#15111E] border border-[#2A2338] text-xs text-[#C4BFD6]">
            <EyeOff className="w-3.5 h-3.5 text-[#9E7EFF]" />
            <span>Client-side exclusion active</span>
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
