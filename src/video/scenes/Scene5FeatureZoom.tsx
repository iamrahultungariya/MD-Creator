import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { KineticText } from "../components/KineticText.tsx";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene5FeatureZoom: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#F8FAFC] text-slate-900 overflow-hidden select-none px-8">
      {/* Background soft ambient halo */}
      <div
        className="absolute w-[900px] h-[900px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.25) 0%, rgba(248, 250, 252, 0) 70%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-10">
        {/* Zoomed-in Documents Vault Status Capsule */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromScale={0.88}
          toScale={1.0}
          fromY={30}
          toY={0}
          config={SPRING_CONFIGS.snappy}
        >
          <div
            className="flex items-center gap-6 px-8 py-5 rounded-3xl bg-white border border-slate-200/80 shadow-2xl"
            style={{
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.08), 0 0 20px rgba(124, 58, 237, 0.06)",
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold text-slate-900">Documents Vault</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-600">2 notes</span>
            </div>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
              <span className="w-2 h-2 rounded-full border border-purple-500 inline-block" />
              <span>0 / 300 MB</span>
            </div>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-semibold">
              <span>☁ Back Up</span>
            </div>
          </div>
        </SpringContainer>

        {/* Hero Kinetic Typographic Callout */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={8}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.smooth}
          className="text-center"
        >
          <div className="inline-flex items-center gap-4">
            <span className="w-5 h-5 rounded-full bg-emerald-500 shadow-[0_0_16px_#10B981] inline-block animate-ping" />
            <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-extrabold text-slate-950 tracking-tight`}>
              Instant auto-saving<span className="text-purple-600">.</span>
            </h2>
          </div>

          <div className="mt-4 font-mono text-xs uppercase tracking-widest text-slate-400">
            DOCUMENTS VAULT • MD WRITER v2.3.0
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
