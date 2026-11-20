import React from "react";
import type { MimoSceneProps } from "../types.ts";
import { SpringContainer } from "../../components/SpringContainer.tsx";
import { SnappyCursor } from "../components/SnappyCursor.tsx";
import { SPRING_CONFIGS } from "../../constants.ts";
import { Check, FileText } from "lucide-react";

export const MimoScene3AstDiff: React.FC<MimoSceneProps> = ({ localFrame, fps, isShorts }) => {
  // Snappy Cursor: zips to the "Accept changes" button
  // Travel time: 20 frames, Dwell: 6 frames, Click: 10 frames
  const startFrame = 25;
  const isAccepted = localFrame >= startFrame + 20 + 6 + 4;

  return (
    <div className="relative w-full h-full flex flex-col justify-center items-center bg-[#0E0B14] text-[#EDEAF5] overflow-hidden select-none px-6 md:px-14">
      <div className="z-10 flex flex-col items-center gap-6 w-full max-w-4xl">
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
            Controlled Editing
          </span>
          <h2 className={`${isShorts ? "text-3xl" : "text-5xl"} font-bold tracking-tight text-[#EDEAF5]`}>
            Review changes before applying.
          </h2>
          <p className="text-[#9A93AD] text-sm md:text-base max-w-lg mx-auto mt-2 leading-relaxed">
            Mimo shows exact line-by-line diffs. You decide what stays and what gets replaced.
          </p>
        </SpringContainer>

        {/* Real Markdown Editor Window with Live Diff Preview */}
        <SpringContainer
          frame={localFrame}
          fps={fps}
          delayFrames={5}
          fromScale={0.94}
          toScale={1.0}
          fromY={20}
          toY={0}
          config={SPRING_CONFIGS.snappy}
          className="w-full"
        >
          <div className="rounded-xl border border-[#2A2338] bg-[#15111E] shadow-2xl shadow-black/60 overflow-hidden">
            {/* Editor Top Bar */}
            <div className="h-10 px-4 bg-[#1D1829] border-b border-[#2A2338] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#9A93AD]">
                <FileText className="w-3.5 h-3.5 text-[#9E7EFF]" />
                <span className="font-mono text-[#EDEAF5]">project-overview.md</span>
                <span className="text-[11px] text-[#6A637C]">• Saved</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#9E7EFF] bg-[#251F33] px-2 py-0.5 rounded">
                  Mimo Suggestion
                </span>
              </div>
            </div>

            {/* Editor Content Area */}
            <div className="p-6 md:p-8 flex flex-col gap-4 font-mono text-sm leading-relaxed">
              <div className="text-xs text-[#6A637C] select-none font-sans">
                ## Introduction
              </div>

              {/* The Diff Section */}
              <div className="flex flex-col gap-2 rounded-lg p-4 bg-[#0E0B14] border border-[#2A2338]">
                {/* Proposed Deletion (Strikethrough) - dissolves when accepted */}
                {!isAccepted ? (
                  <div className="flex items-start gap-3 text-rose-400 bg-rose-950/20 border border-rose-900/30 rounded p-2.5 text-xs md:text-sm">
                    <span className="text-rose-500 font-bold select-none">-</span>
                    <span className="line-through opacity-80">
                      MD Writer is a quick tool that lets you type markdown notes on your computer.
                    </span>
                  </div>
                ) : null}

                {/* Proposed Addition - merges into clean document text when accepted */}
                <div
                  className={`flex items-start gap-3 rounded p-2.5 text-xs md:text-sm transition-all duration-300 ${
                    isAccepted
                      ? "text-[#EDEAF5] bg-transparent border-transparent"
                      : "text-emerald-400 bg-emerald-950/20 border border-emerald-900/30"
                  }`}
                >
                  {!isAccepted && <span className="text-emerald-500 font-bold select-none">+</span>}
                  <span className={isAccepted ? "font-sans font-normal text-base text-[#EDEAF5] leading-relaxed" : ""}>
                    MD Writer is an offline-first markdown workspace built for focus and long-form thought.
                  </span>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center justify-between pt-2 border-t border-[#2A2338]">
                <span className="text-xs text-[#6A637C] font-sans">
                  {isAccepted ? "Change applied to line 14" : "1 insertion, 1 deletion proposed"}
                </span>

                <div className="flex items-center gap-2.5">
                  {!isAccepted && (
                    <button className="px-3 py-1.5 rounded-md text-xs font-sans text-[#9A93AD] hover:text-[#EDEAF5]">
                      Dismiss
                    </button>
                  )}

                  <button
                    className={`px-4 py-1.5 rounded-md text-xs font-sans font-medium flex items-center gap-1.5 transition-all duration-150 ${
                      isAccepted
                        ? "bg-emerald-950/50 text-emerald-300 border border-emerald-800/50 shadow-sm"
                        : "bg-[#8257F5] text-white hover:bg-[#6D3FE0] shadow-sm shadow-[#8257F5]/30 active:scale-95"
                    }`}
                  >
                    {isAccepted ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Applied to document</span>
                      </>
                    ) : (
                      <span>Accept changes</span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </SpringContainer>
      </div>

      {/* Snappy Cursor clicking "Accept changes" */}
      {!isAccepted && (
        <SnappyCursor
          start={{ x: 82, y: 76 }}
          target={isShorts ? { x: 74, y: 64 } : { x: 71.5, y: 62.5 }}
          frame={localFrame}
          startFrame={startFrame}
          moveDurationFrames={20}
          dwellDurationFrames={6}
          clickDurationFrames={10}
        />
      )}
    </div>
  );
};
