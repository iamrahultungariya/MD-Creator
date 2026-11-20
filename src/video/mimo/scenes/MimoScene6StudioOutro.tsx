import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";
import { Sparkles, ArrowRight } from "lucide-react";

export const MimoScene6StudioOutro: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-white text-slate-900 overflow-hidden select-none px-8">
      {/* Soft ambient violet glow halo */}
      <div
        className="absolute w-[900px] h-[900px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(124, 58, 237, 0.16) 0%, rgba(255, 255, 255, 0) 70%)",
          top: "45%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-6">
        {/* Real Brand Logo PNG */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromScale={0.75}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
        >
          <div
            className="w-28 h-28 rounded-3xl bg-white p-3 flex items-center justify-center border border-slate-200/80 shadow-2xl relative"
            style={{
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.15), 0 0 35px rgba(124, 58, 237, 0.25)",
            }}
          >
            <img
              src={MIMO_WEB_ASSETS.logo}
              alt="MD Writer Official Logo"
              className="w-full h-full object-contain rounded-2xl"
            />
          </div>
        </SpringContainer>

        {/* Master Heading & Positioning */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-semibold tracking-wide mb-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>MIMO AI • POWERED BY GEMINI 3.x</span>
          </div>
          <h1 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight text-slate-950`}>
            Write with Mimo<span className="text-purple-600">.</span>
          </h1>
          <p className="text-slate-500 text-sm md:text-base max-w-md mx-auto mt-2">
            Local-first plain text studio. Free tier included. No credit card or account required.
          </p>
        </SpringContainer>

        {/* Authentic Brand Gradient CTA Button */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={9}
          fromScale={0.9}
          toScale={1.0}
          fromY={15}
          toY={0}
          config={SPRING_CONFIGS.bouncy}
        >
          <div className="relative group cursor-pointer mt-3">
            {/* Pulsing ambient gradient halo */}
            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 opacity-60 blur-xl group-hover:opacity-90 transition-opacity" />
            <button
              className="relative px-9 py-4 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-white font-extrabold text-lg shadow-2xl tracking-tight flex items-center gap-3 border border-white/20 hover:scale-105 transition-transform"
              style={{
                boxShadow: "0 15px 35px -10px rgba(124, 58, 237, 0.6)",
              }}
            >
              <span>Try Mimo Free • Open Studio</span>
              <ArrowRight className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </SpringContainer>

        {/* Domain and status line */}
        <div className="mt-2 text-xs font-mono text-slate-400">
          writermd.vercel.app • Google Gemini 3.x BYOK
        </div>
      </div>
    </div>
  );
};
