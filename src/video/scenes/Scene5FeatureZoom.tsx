import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../constants.ts";
import { Cloud } from "lucide-react";

export const Scene5FeatureZoom: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#F8FAFC] text-slate-900 overflow-hidden select-none px-6 md:px-12">
      {/* Background soft ambient halo */}
      <div
        className="absolute w-[900px] h-[900px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.25) 0%, rgba(248, 250, 252, 0) 70%)",
        }}
      />

      <div className="z-10 flex flex-col items-center gap-10">
        {/* Real Documents Vault Status Capsule */}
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
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1), 0 0 30px rgba(124, 58, 237, 0.08)",
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold tracking-tight text-slate-950">Documents Vault</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-mono font-medium text-slate-600">
                2 notes
              </span>
            </div>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
              <div className="w-3.5 h-3.5 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
              <span>0 / 300 MB</span>
            </div>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-semibold">
              <Cloud className="w-3.5 h-3.5 text-purple-600" />
              <span>Back Up</span>
            </div>
          </div>
        </SpringContainer>

        {/* Hero Kinetic Typographic Callout */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={7}
          fromY={24}
          toY={0}
          config={SPRING_CONFIGS.smooth}
          className="text-center"
        >
          <div className="inline-flex items-center gap-4">
            <span className="relative flex h-5 w-5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-5 w-5 bg-emerald-500 shadow-[0_0_16px_#10B981]" />
            </span>
            <h2 className={`${isShorts ? "text-5xl" : "text-7xl"} font-black text-slate-950 tracking-tight`}>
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
