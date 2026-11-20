import React from "react";
import type { Point2D } from "../../utils/springMath.ts";
import { computeCubicBezier } from "../../utils/springMath.ts";

export interface SnappyTrajectoryOptions {
  start: Point2D;
  target: Point2D;
  frame: number;
  startFrame: number;
  moveDurationFrames?: number;
  dwellDurationFrames?: number;
  clickDurationFrames?: number;
}

export interface SnappyTrajectoryResult {
  current: Point2D;
  isDwelling: boolean;
  isClicking: boolean;
  rippleProgress: number;
}

/**
 * High-velocity, human-like ballistic cursor trajectory calculator.
 * Employs sharp acceleration and micro-deceleration curve under 25 frames.
 */
export function computeCursorTrajectory({
  start,
  target,
  frame,
  startFrame,
  moveDurationFrames = 20,
  dwellDurationFrames = 6,
  clickDurationFrames = 10,
}: SnappyTrajectoryOptions): SnappyTrajectoryResult {
  if (frame < startFrame) {
    return {
      current: { ...start },
      isDwelling: false,
      isClicking: false,
      rippleProgress: 0,
    };
  }

  const moveFrame = frame - startFrame;
  const dwellStart = moveDurationFrames;
  const clickStart = dwellStart + dwellDurationFrames;
  const clickEnd = clickStart + clickDurationFrames;

  // Ballistic cubic bezier movement
  if (moveFrame < moveDurationFrames) {
    const t = moveFrame / moveDurationFrames;
    // Fast acceleration, smooth deceleration curve
    const control1: Point2D = {
      x: start.x + (target.x - start.x) * 0.15,
      y: start.y + (target.y - start.y) * 0.65,
    };
    const control2: Point2D = {
      x: start.x + (target.x - start.x) * 0.75,
      y: target.y,
    };
    const current = computeCubicBezier(t, start, control1, control2, target);
    return {
      current,
      isDwelling: false,
      isClicking: false,
      rippleProgress: 0,
    };
  }

  // At target
  const isDwelling = moveFrame >= dwellStart && moveFrame < clickStart;
  const isClicking = moveFrame >= clickStart && moveFrame <= clickEnd;
  const rippleProgress = isClicking ? (moveFrame - clickStart) / clickDurationFrames : 0;

  return {
    current: { ...target },
    isDwelling,
    isClicking,
    rippleProgress,
  };
}

export interface SnappyCursorProps {
  start: Point2D;
  target: Point2D;
  frame: number;
  startFrame: number;
  moveDurationFrames?: number;
  dwellDurationFrames?: number;
  clickDurationFrames?: number;
  className?: string;
}

export const SnappyCursor: React.FC<SnappyCursorProps> = ({
  start,
  target,
  frame,
  startFrame,
  moveDurationFrames = 20,
  dwellDurationFrames = 6,
  clickDurationFrames = 10,
  className = "",
}) => {
  const { current, isClicking, rippleProgress } = computeCursorTrajectory({
    start,
    target,
    frame,
    startFrame,
    moveDurationFrames,
    dwellDurationFrames,
    clickDurationFrames,
  });

  return (
    <div
      className={`absolute z-50 pointer-events-none select-none ${className}`}
      style={{
        left: `${current.x}%`,
        top: `${current.y}%`,
        willChange: "transform, left, top",
      }}
    >
      {/* Shockwave Ripple anchored at exact tip (0, 0) */}
      {rippleProgress > 0 && rippleProgress <= 1 && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            left: 0,
            top: 0,
            width: 52,
            height: 52,
            transform: `translate(-50%, -50%) scale(${0.2 + rippleProgress * 1.8})`,
            backgroundColor: "rgba(168, 85, 247, 0.28)",
            border: "2px solid rgba(168, 85, 247, 0.85)",
            opacity: Math.max(0, 1 - rippleProgress * 1.2),
            boxShadow: "0 0 18px rgba(168, 85, 247, 0.6)",
          }}
        />
      )}

      {/* High-Precision Pointer Arrow with Instant Press Physics */}
      <div
        style={{
          transform: isClicking ? "scale(0.82) translate(1px, 1px)" : "scale(1.0)",
          transformOrigin: "0 0",
          transition: "transform 50ms ease-out",
          filter: "drop-shadow(0 4px 10px rgba(0, 0, 0, 0.55))",
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 1L8.5 22.5L12 14L20.5 10.5L1 1Z"
            fill="#0F172A"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};
