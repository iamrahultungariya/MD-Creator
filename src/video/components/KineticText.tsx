import React from "react";
import { computeSpringProgress, interpolateValue } from "../utils/springMath.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export interface KineticTextProps {
  words: { text: string; dotColor?: string }[];
  frame: number;
  fps: number;
  startDelayFrames?: number;
  staggerFrames?: number;
  className?: string;
  wordClassName?: string;
}

export const KineticText: React.FC<KineticTextProps> = ({
  words,
  frame,
  fps,
  startDelayFrames = 0,
  staggerFrames = 4,
  className = "flex flex-col gap-2",
  wordClassName = "text-7xl font-bold tracking-tight text-white",
}) => {
  return (
    <div className={className}>
      {words.map((item, idx) => {
        const wordDelay = startDelayFrames + idx * staggerFrames;
        const progress = computeSpringProgress({
          frame,
          fps,
          delayFrames: wordDelay,
          config: SPRING_CONFIGS.snappy,
        });

        const y = interpolateValue(progress, [0, 1], [40, 0], false);
        const opacity = interpolateValue(progress, [0, 1], [0, 1], true);
        const scale = interpolateValue(progress, [0, 1], [0.92, 1], false);

        // Dot spring (pops slightly after the word lands)
        const dotDelay = wordDelay + 3;
        const dotProgress = computeSpringProgress({
          frame,
          fps,
          delayFrames: dotDelay,
          config: SPRING_CONFIGS.bouncy,
        });
        const dotScale = interpolateValue(dotProgress, [0, 1], [0, 1], false);

        return (
          <div
            key={idx}
            className={`inline-flex items-baseline ${wordClassName}`}
            style={{
              opacity,
              transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
              transformOrigin: "left center",
              willChange: "transform, opacity",
            }}
          >
            <span>{item.text}</span>
            {item.dotColor && (
              <span
                className="inline-block rounded-full ml-1"
                style={{
                  width: "0.22em",
                  height: "0.22em",
                  backgroundColor: item.dotColor,
                  transform: `scale(${dotScale})`,
                  boxShadow: `0 0 16px ${item.dotColor}`,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
