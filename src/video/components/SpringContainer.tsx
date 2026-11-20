import React from "react";
import { computeSpringProgress, interpolateValue } from "../utils/springMath.ts";
import type { SpringConfig } from "../types.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export interface SpringContainerProps {
  frame: number;
  fps: number;
  delayFrames?: number;
  config?: SpringConfig;
  fromY?: number;
  toY?: number;
  fromScale?: number;
  toScale?: number;
  fromOpacity?: number;
  toOpacity?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const SpringContainer: React.FC<SpringContainerProps> = ({
  frame,
  fps,
  delayFrames = 0,
  config = SPRING_CONFIGS.snappy,
  fromY = 24,
  toY = 0,
  fromScale = 0.95,
  toScale = 1.0,
  fromOpacity = 0,
  toOpacity = 1,
  className = "",
  style = {},
  children,
}) => {
  const progress = computeSpringProgress({ frame, fps, delayFrames, config });

  const currentY = interpolateValue(progress, [0, 1], [fromY, toY], false);
  const currentScale = interpolateValue(progress, [0, 1], [fromScale, toScale], false);
  const currentOpacity = interpolateValue(progress, [0, 1], [fromOpacity, toOpacity], true);

  return (
    <div
      className={className}
      style={{
        ...style,
        opacity: currentOpacity,
        transform: `translate3d(0, ${currentY}px, 0) scale(${currentScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {children}
    </div>
  );
};
