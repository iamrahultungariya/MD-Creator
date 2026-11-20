import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SnappyCursor } from "../components/SnappyCursor.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { Check } from "lucide-react";

export const MimoScene2ByokFleet: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  // Snappy Cursor: zips to Card 1 ("Gemini Flash")
  // Travel time: 18 frames, Dwell: 6 frames, Click: 10 frames
  const startFrame = 15;
  const isSelected = localFrame >= startFrame + 18 + 6;

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-8 md:px-16">
      <div className="z-10 flex flex-col items-center gap-7 w-full max-w-5xl">
        {/* Section Header */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={2}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="text-center"
        >
          <span className="text-xs font-mono font-medium tracking-wider text-[#9E7EFF] uppercase mb-1 block">
            Model Flexibility
          </span>
          <h2 className={`${isShorts ? "text-3xl" : "text-5xl"} font-bold tracking-tight text-[#EDEAF5]`}>
            Connect your own Gemini key.
          </h2>
          <p className="text-[#9A93AD] text-sm md:text-base max-w-lg mx-auto mt-2 leading-relaxed">
            Switch between fast and deep models. Your API key stays private in your browser with no middleman markup.
          </p>
        </SpringContainer>

        {/* 3 Model Cards */}
        <div className={`grid ${isShorts ? "grid-cols-1" : "grid-cols-3"} gap-4 w-full`}>
          {/* Card 1: Gemini 2.5 Flash (Target of cursor click) */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={4}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div
              className={`p-5 rounded-xl border transition-colors duration-150 flex flex-col justify-between h-full relative ${
                isSelected
                  ? "bg-[#1D1829] border-[#8257F5] ring-1 ring-[#8257F5]/50 shadow-lg shadow-black/50"
                  : "bg-[#15111E] border-[#2A2338]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9E7EFF] font-semibold">
                  Fast & Lightweight
                </span>
                {isSelected ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E7EFF] bg-[#251F33] px-2 py-0.5 rounded">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                    Active
                  </span>
                ) : (
                  <span className="w-2 h-2 rounded-full bg-[#2A2338]" />
                )}
              </div>

              <div className="my-4">
                <h3 className="font-semibold text-lg text-[#EDEAF5]">Gemini Flash</h3>
                <p className="text-xs text-[#9A93AD] mt-1.5 leading-relaxed">
                  Sub-second response times for editing paragraphs, spelling, and rapid brainstorming.
                </p>
              </div>

              <div className="pt-3 border-t border-[#2A2338] flex items-center justify-between text-[11px] text-[#6A637C] font-mono">
                <span>Free daily quota</span>
                <span className="text-[#EDEAF5]">1,500 requests</span>
              </div>
            </div>
          </SpringContainer>

          {/* Card 2: Gemini 2.5 Pro */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={6}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-5 rounded-xl bg-[#15111E] border border-[#2A2338] flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A93AD] font-medium">
                  Deep Context
                </span>
                <span className="w-2 h-2 rounded-full bg-[#2A2338]" />
              </div>

              <div className="my-4">
                <h3 className="font-semibold text-lg text-[#EDEAF5]">Gemini Pro</h3>
                <p className="text-xs text-[#9A93AD] mt-1.5 leading-relaxed">
                  Complex structure analysis, cross-chapter consistency, and multi-page synthesis.
                </p>
              </div>

              <div className="pt-3 border-t border-[#2A2338] flex items-center justify-between text-[11px] text-[#6A637C] font-mono">
                <span>Large context</span>
                <span className="text-[#EDEAF5]">1M tokens</span>
              </div>
            </div>
          </SpringContainer>

          {/* Card 3: Gemini Thinking */}
          <SpringContainer
            frame={localFrame}
            fps={fps}
            delayFrames={8}
            fromY={18}
            toY={0}
            config={SPRING_CONFIGS.snappy}
          >
            <div className="p-5 rounded-xl bg-[#15111E] border border-[#2A2338] flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A93AD] font-medium">
                  Reasoning
                </span>
                <span className="w-2 h-2 rounded-full bg-[#2A2338]" />
              </div>

              <div className="my-4">
                <h3 className="font-semibold text-lg text-[#EDEAF5]">Gemini Thinking</h3>
                <p className="text-xs text-[#9A93AD] mt-1.5 leading-relaxed">
                  Transparent chain-of-thought logic checks for technical documentation and specs.
                </p>
              </div>

              <div className="pt-3 border-t border-[#2A2338] flex items-center justify-between text-[11px] text-[#6A637C] font-mono">
                <span>Visible thought process</span>
                <span className="text-[#EDEAF5]">Step-by-step</span>
              </div>
            </div>
          </SpringContainer>
        </div>
      </div>

      {/* Snappy Cursor clicking Card 1 */}
      {!isSelected && (
        <SnappyCursor
          start={{ x: 82, y: 76 }}
          target={isShorts ? { x: 50, y: 44 } : { x: 28, y: 55 }}
          frame={localFrame}
          startFrame={startFrame}
          moveDurationFrames={18}
          dwellDurationFrames={6}
          clickDurationFrames={10}
        />
      )}
    </div>
  );
};
