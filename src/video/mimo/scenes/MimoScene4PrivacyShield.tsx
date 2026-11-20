import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { MIMO_WEB_ASSETS } from "../mimoVideoConstants.ts";
import { Lock, EyeOff, Shield, Sparkles } from "lucide-react";

export const MimoScene4PrivacyShield: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] text-white overflow-hidden select-none px-8 md:px-16">
      {/* Background cyan/purple dual atmospheric glow */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #0284C7 0%, rgba(7, 8, 11, 0) 70%)",
        }}
      />

      <div className={`z-10 flex ${isShorts ? "flex-col items-center gap-8" : "flex-row items-center justify-between w-full max-w-5xl"}`}>
        {/* Left: Privacy Shield Philosophy */}
        <div className="flex flex-col gap-4 max-w-lg">
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={2}
            fromY={24}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-xs font-mono text-cyan-400 uppercase tracking-widest w-fit mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>AIR-GAPPED PRIVACY TAGS</span>
            </div>
            <h2 className={`${isShorts ? "text-4xl" : "text-6xl"} font-black tracking-tight text-white leading-tight`}>
              Privacy Shields & Token Guard<span className="text-cyan-400">.</span>
            </h2>
            <p className="text-slate-400 text-sm md:text-base leading-relaxed mt-2">
              Mark sensitive sections with <span className="font-mono text-cyan-300 bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-800/40">/private</span> tags. Mimo’s AST scanner automatically strips protected paragraphs before dispatching prompts to Google AI.
            </p>
          </SpringContainer>

          {/* 2 Feature Pills */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={20}
            toY={0}
            config={SPRING_CONFIGS.snappy}
            className="flex flex-col gap-3 mt-2"
          >
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                <EyeOff className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-white block">Zero Cloud Exposure:</span>
                <span className="text-slate-400 font-mono text-[11px]">:::private-detail blocks never leave local RAM</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-white block">Selection-Focused Context:</span>
                <span className="text-slate-400 font-mono text-[11px]">Only transmits highlighted text, saving up to 80% tokens</span>
              </div>
            </div>
          </SpringContainer>
        </div>

        {/* Right: Real 3D Mascot Reacting with Happy Animation */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.8}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.bouncy}
          className="relative flex flex-col items-center"
        >
          <div className="relative">
            <div className="absolute -inset-4 rounded-full bg-cyan-500/20 blur-2xl" />
            <img
              src={MIMO_WEB_ASSETS.mascotExcited}
              alt="Mimo Excited Mascot"
              className={`${isShorts ? "w-44 h-44" : "w-64 h-64"} object-contain drop-shadow-[0_20px_35px_rgba(2,132,199,0.35)] relative z-10`}
            />
          </div>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/50 border border-cyan-500/40 text-cyan-300 font-mono text-xs">
            <Shield className="w-3.5 h-3.5 text-cyan-400" />
            <span>100% Client-Side Shield Active</span>
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
