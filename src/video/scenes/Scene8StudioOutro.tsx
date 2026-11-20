import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene8StudioOutro: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-white text-slate-900 overflow-hidden select-none">
      {/* Background Soft Ambient Purple Aura */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(139, 92, 246, 0.18) 0%, rgba(255, 255, 255, 0) 70%)",
          top: "45%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-6">
        {/* Centered 3D "M" Icon */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromScale={0.8}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
        >
          <div
            className="w-28 h-28 rounded-3xl bg-gradient-to-b from-[#181926] to-[#0A0B10] p-5 flex items-center justify-center border border-slate-200 shadow-2xl relative overflow-hidden"
            style={{
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.25), 0 0 30px rgba(124, 58, 237, 0.25)",
            }}
          >
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
            <svg viewBox="0 0 100 100" className="w-16 h-16">
              <path
                d="M18 80V28C18 22.5 22.5 18 28 18H32C37.5 18 42 22.5 42 28V80"
                fill="#7C3AED"
              />
              <path
                d="M36 32L65 72C68 76 74 76 77 72L82 65V35C82 25 74 20 65 20H55"
                fill="#4C1D95"
              />
            </svg>
          </div>
        </SpringContainer>

        {/* Master Brand Heading */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <h1 className={`${isShorts ? "text-6xl" : "text-7xl"} font-black tracking-tight text-slate-950`}>
            MD Writer
          </h1>
          <div className="mt-2 flex items-center justify-center gap-2 text-xs font-mono text-purple-600 font-semibold tracking-wide">
            <span className="px-2 py-0.5 rounded bg-purple-50 border border-purple-100">v2.3.0</span>
            <span>writermd.vercel.app</span>
          </div>
        </SpringContainer>

        {/* Glowing High-Conversion Call To Action Button */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={10}
          fromScale={0.9}
          toScale={1.0}
          fromY={15}
          toY={0}
          config={SPRING_CONFIGS.bouncy}
        >
          <div className="relative group cursor-pointer mt-4">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 opacity-60 blur-lg group-hover:opacity-90 transition-opacity" />
            <button className="relative px-8 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-lg shadow-xl tracking-tight">
              Open Studio
            </button>
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
