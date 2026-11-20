import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene2Notification: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] overflow-hidden select-none">
      {/* Giant Background Watermark Outline */}
      <div
        className="absolute font-extrabold text-[#11131A] pointer-events-none select-none tracking-tighter"
        style={{
          fontSize: isShorts ? "18rem" : "32rem",
          WebkitTextStroke: "1px rgba(255, 255, 255, 0.05)",
          color: "transparent",
        }}
      >
        v2.3.0
      </div>

      {/* Floating Apple-grade Glass Toast */}
      <SpringContainer
        frame={localFrame}
        fps={fps}
        delayFrames={4}
        fromY={40}
        toY={0}
        fromScale={0.92}
        toScale={1.0}
        config={SPRING_CONFIGS.snappy}
        className="z-10"
      >
        <div
          className="w-[460px] max-w-[90vw] p-6 rounded-3xl bg-white text-slate-900 shadow-2xl border border-white/40"
          style={{
            boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(124, 58, 237, 0.2)",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10B981]" />
              <h3 className="font-semibold text-lg text-slate-900 tracking-tight">v2.3.0 is live</h3>
            </div>
            <button className="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
          </div>

          <p className="text-sm text-slate-500 mb-6 font-normal">
            New updates, instant local backup, and high-performance vault improvements are available.
          </p>

          <div className="flex items-center justify-end gap-3">
            <button className="px-4 py-2 text-sm font-medium text-slate-600 rounded-full hover:bg-slate-100 transition-colors">
              Dismiss
            </button>
            <button className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-full shadow-md hover:bg-black transition-all">
              Check out changes
            </button>
          </div>
        </div>
      </SpringContainer>

      {/* Live Domain Pill */}
      <div className="absolute bottom-12">
        <SpringContainer frame={localFrame} fps={fps} delayFrames={10} fromY={10} toY={0} config={SPRING_CONFIGS.gentle}>
          <div className="text-xs font-mono text-purple-300/70 tracking-widest uppercase">
            writermd.vercel.app
          </div>
        </SpringContainer>
      </div>
    </div>
  );
};
