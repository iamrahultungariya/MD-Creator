import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene3BrandElevation: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-gradient-to-br from-[#4C1D95] via-[#5B21B6] to-[#3B0764] overflow-hidden select-none">
      {/* Specular Ambient Glow */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.3) 0%, rgba(76, 29, 149, 0) 70%)",
          top: "45%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-6">
        {/* 3D Folded "M" App Icon */}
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
            className="w-32 h-32 rounded-[2.2rem] bg-gradient-to-b from-[#181926] to-[#0A0B10] p-6 flex items-center justify-center border border-white/20 shadow-2xl relative overflow-hidden"
            style={{
              boxShadow: "0 30px 70px -15px rgba(0, 0, 0, 0.7), 0 0 40px rgba(139, 92, 246, 0.4)",
            }}
          >
            {/* Glossy top bevel sheen */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />

            <svg viewBox="0 0 100 100" className="w-20 h-20 drop-shadow-[0_4px_12px_rgba(124,58,237,0.6)]">
              {/* Left leg of M */}
              <path
                d="M18 80V28C18 22.5 22.5 18 28 18H32C37.5 18 42 22.5 42 28V80"
                fill="url(#m-grad-left)"
              />
              {/* Origami fold diagonal */}
              <path
                d="M36 32L65 72C68 76 74 76 77 72L82 65V35C82 25 74 20 65 20H55"
                fill="url(#m-grad-right)"
              />
              <defs>
                <linearGradient id="m-grad-left" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C4B5FD" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
                <linearGradient id="m-grad-right" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#3B0764" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </SpringContainer>

        {/* Brand Name & Vault Badge */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={6}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <h1 className={`${isShorts ? "text-6xl" : "text-7xl"} font-black text-white tracking-tight leading-tight`}>
            MD Writer
          </h1>
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
            <span className="text-white font-medium text-sm">Documents Vault</span>
            <span className="px-2 py-0.5 rounded-md bg-purple-500/40 text-purple-200 text-xs font-mono">
              v2.3.0
            </span>
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
