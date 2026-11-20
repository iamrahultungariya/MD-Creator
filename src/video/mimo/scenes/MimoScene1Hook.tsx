import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";

export const MimoScene1Hook: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-8">
      {/* Top Header Bar with Real PNG Logo */}
      <div className="absolute top-10 left-12 right-12 flex items-center justify-between z-20">
        <SpringContainer frame={localFrame} fps={fps} delayFrames={2} config={SPRING_CONFIGS.snappy}>
          <div className="flex items-center gap-3">
            <img
              src={MIMO_WEB_ASSETS.logo}
              alt="MD Writer Logo"
              className="w-8 h-8 rounded-lg border border-[#2A2338] shadow-md shadow-black/40"
            />
            <span className="font-semibold text-base text-[#EDEAF5] tracking-tight">MD Writer</span>
            <span className="px-2 py-0.5 rounded-md bg-[#1D1829] border border-[#2A2338] text-[11px] font-mono text-[#9A93AD]">
              v2.3
            </span>
          </div>
        </SpringContainer>

        <SpringContainer frame={localFrame} fps={fps} delayFrames={4} config={SPRING_CONFIGS.snappy}>
          <div className="px-3 py-1 rounded-md bg-[#15111E] border border-[#2A2338] text-xs font-mono text-[#9E7EFF]">
            Built-in AI Companion
          </div>
        </SpringContainer>
      </div>

      {/* Main Center Content: Real 3D Mascot + Intentional Copy */}
      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-6" : "flex-row items-center justify-center gap-14"} max-w-5xl`}>
        {/* Real 3D Mascot Floating with Clean Physical Shadow */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.85}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.smooth}
          className="relative"
        >
          <div className="relative">
            <img
              src={MIMO_WEB_ASSETS.mascotHero}
              alt="Mimo Companion"
              className={`${isShorts ? "w-44 h-44" : "w-64 h-64"} object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.5)] relative z-10`}
            />
          </div>
        </SpringContainer>

        {/* Hero Title & Human Value */}
        <div className="flex flex-col gap-3 text-left">
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <span className="text-xs font-mono font-medium tracking-wider text-[#9E7EFF] uppercase mb-1 block">
              Writing Assistant
            </span>
            <h1 className={`${isShorts ? "text-5xl" : "text-7xl"} font-bold tracking-tight text-[#EDEAF5] leading-[1.08]`}>
              Meet Mimo.
            </h1>
            <p className="text-lg md:text-xl text-[#C4BFD6] font-normal mt-1 max-w-lg leading-snug">
              An intelligent assistant that refines your prose without overwriting your intent.
            </p>
          </SpringContainer>

          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={14}
            fromY={16}
            toY={0}
            config={SPRING_CONFIGS.smooth}
          >
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="px-2.5 py-1 rounded-md bg-[#15111E] border border-[#2A2338] text-xs text-[#9A93AD]">
                Visual line diffs
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#15111E] border border-[#2A2338] text-xs text-[#9A93AD]">
                Direct API keys
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#15111E] border border-[#2A2338] text-xs text-[#9A93AD]">
                100% private notes
              </span>
            </div>
          </SpringContainer>
        </div>
      </div>
    </div>
  );
};
