import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";

export const MimoScene1Hook: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] overflow-hidden select-none px-8">
      {/* Ambient background light orb */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(124, 58, 237, 0.22) 0%, rgba(7, 8, 11, 0) 70%)",
          top: "45%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Top Header Bar with Real PNG Logo */}
      <div className="absolute top-10 left-12 right-12 flex items-center justify-between z-20">
        <SpringContainer frame={localFrame} fps={fps} delayFrames={2} config={SPRING_CONFIGS.snappy}>
          <div className="flex items-center gap-3">
            <img
              src={MIMO_WEB_ASSETS.logo}
              alt="MD Writer Logo"
              className="w-8 h-8 rounded-lg shadow-lg shadow-purple-500/20"
            />
            <span className="font-bold text-base text-white tracking-tight">MD Writer</span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-purple-300">
              v2.3.0
            </span>
          </div>
        </SpringContainer>

        <SpringContainer frame={localFrame} fps={fps} delayFrames={4} config={SPRING_CONFIGS.snappy}>
          <div className="px-3.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-mono text-purple-300">
            GEMINI 3.x INTENT ENGINE
          </div>
        </SpringContainer>
      </div>

      {/* Main Center Content: Real 3D Mascot + Kinetic Hook */}
      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-6" : "flex-row items-center justify-center gap-14"} max-w-5xl`}>
        {/* Real 3D Mascot Floating with Tactile Spring */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.7}
          toScale={1.0}
          fromY={40}
          toY={0}
          config={SPRING_CONFIGS.bouncy}
          className="relative"
        >
          <div className="relative">
            {/* Glow halo behind mascot */}
            <div className="absolute -inset-4 rounded-full bg-purple-600/30 blur-2xl animate-pulse" />
            <img
              src={MIMO_WEB_ASSETS.mascotHero}
              alt="Mimo 3D Companion"
              className={`${isShorts ? "w-44 h-44" : "w-64 h-64"} object-contain drop-shadow-[0_20px_35px_rgba(124,58,237,0.45)] relative z-10`}
            />
          </div>
        </SpringContainer>

        {/* Hero Title & Positioning */}
        <div className="flex flex-col gap-3 text-left">
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={30}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="inline-block px-3.5 py-1 rounded-full bg-purple-600/20 text-purple-300 text-xs font-mono font-bold tracking-widest uppercase mb-1 w-fit">
              MEET MIMO
            </div>
            <h1 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black tracking-tight text-white leading-[1.05]`}>
              An AI built for writers<span className="text-purple-400">,</span>
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-white">
                not chatbots.
              </span>
            </h1>
          </SpringContainer>

          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={14}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.smooth}
          >
            <p className="text-slate-400 text-base md:text-lg max-w-lg leading-relaxed mt-1">
              Zero middleman markup. Inspect non-destructive diffs before applying. 100% private with BYOK.
            </p>
          </SpringContainer>
        </div>
      </div>
    </div>
  );
};
