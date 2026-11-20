import React from "react";
import type { SceneComponentProps } from "../types.ts";
import { KineticText } from "../components/KineticText.tsx";
import { SpringContainer } from "../components/SpringContainer.tsx";
import { SPRING_CONFIGS } from "../constants.ts";

export const Scene1Hook: React.FC<SceneComponentProps> = ({ localFrame, fps, isShorts }) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#07080B] overflow-hidden select-none">
      {/* Ambient background light orb */}
      <div
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(124, 58, 237, 0.15) 0%, rgba(7, 8, 11, 0) 70%)",
          top: "40%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* Top Brand Pill */}
      <div className="absolute top-12 left-16">
        <SpringContainer frame={localFrame} fps={fps} delayFrames={2} config={SPRING_CONFIGS.snappy}>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-400 tracking-widest uppercase">
            <span>MD WRITER</span>
            <span className="text-purple-400">•</span>
            <span>v2.3.0</span>
          </div>
        </SpringContainer>
      </div>

      {/* Main Kinetic Typography */}
      <div className={`z-10 ${isShorts ? "px-8" : "px-24"}`}>
        <KineticText
          words={[
            { text: "Write", dotColor: "#A855F7" },
            { text: "Organize", dotColor: "#8B5CF6" },
            { text: "Back up", dotColor: "#7C3AED" },
          ]}
          frame={localFrame}
          fps={fps}
          startDelayFrames={6}
          staggerFrames={9}
          wordClassName={`${isShorts ? "text-6xl" : "text-8xl"} font-extrabold tracking-tight text-white leading-[1.08]`}
        />
      </div>
    </div>
  );
};
