import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";

export const MimoScene6StudioOutro: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-8">
      <div className="z-10 flex flex-col items-center gap-6 text-center max-w-xl">
        {/* Real Brand Logo PNG */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromScale={0.8}
          toScale={1.0}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.snappy}
        >
          <div className="w-20 h-20 rounded-2xl bg-[#15111E] p-2 flex items-center justify-center border border-[#2A2338] shadow-2xl shadow-black/60">
            <img
              src={MIMO_WEB_ASSETS.logo}
              alt="MD Writer Logo"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
        </SpringContainer>

        {/* Master Heading & Human Positioning */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromY={18}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="flex flex-col gap-2"
        >
          <span className="text-xs font-mono font-medium tracking-wider text-[#9E7EFF] uppercase block">
            MD Writer + Mimo
          </span>
          <h1 className={`${isShorts ? "text-4xl" : "text-6xl"} font-bold tracking-tight text-[#EDEAF5]`}>
            Write with clarity.
          </h1>
          <p className="text-[#9A93AD] text-sm md:text-base max-w-md mx-auto mt-1 leading-relaxed">
            An offline-first markdown workspace with built-in AI editing. Free and open source.
          </p>
        </SpringContainer>

        {/* Authentic Solid Brand CTA Button (No AI-slop rainbow gradient) */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={9}
          fromScale={0.94}
          toScale={1.0}
          fromY={14}
          toY={0}
          config={SPRING_CONFIGS.smooth}
        >
          <div className="mt-2">
            <button className="px-8 py-3.5 rounded-xl bg-[#8257F5] hover:bg-[#6D3FE0] text-white font-medium text-base shadow-lg shadow-[#8257F5]/25 border border-[#9E7EFF]/30 transition-colors">
              Start writing in MD Writer
            </button>
          </div>
        </SpringContainer>

        {/* Honest product details */}
        <div className="mt-3 text-xs text-[#6A637C] font-mono flex items-center gap-3">
          <span>writermd.vercel.app</span>
          <span>•</span>
          <span>Local storage</span>
          <span>•</span>
          <span>No account required</span>
        </div>
      </div>
    </div>
  );
};
