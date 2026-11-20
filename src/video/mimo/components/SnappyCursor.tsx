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

  // Pure mathematical cubic ease-out for liquid wave expansion
  const easeOut = 1 - Math.pow(1 - rippleProgress, 2.5);
  const echoEaseOut = Math.max(0, 1 - Math.pow(1 - Math.max(0, rippleProgress - 0.15) / 0.85, 2.2));

  return (
    <div
      className={`absolute z-50 pointer-events-none select-none ${className}`}
      style={{
        left: `${current.x}%`,
        top: `${current.y}%`,
        willChange: "transform, left, top",
      }}
    >
      {/* Multi-Tier Smooth Liquid Wave Ripple anchored at exact pointer tip (0, 0) */}
      {rippleProgress > 0 && rippleProgress <= 1 && (
        <>
          {/* Inner Core Accent Glow */}
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              left: 0,
              top: 0,
              width: 32,
              height: 32,
              transform: `translate(-50%, -50%) scale(${0.3 + easeOut * 1.2})`,
              background: "radial-gradient(circle, rgba(130, 87, 245, 0.45) 0%, rgba(130, 87, 245, 0) 70%)",
              opacity: Math.max(0, 1 - rippleProgress * 1.5),
            }}
          />

          {/* Primary Crisp Liquid Wave Ring */}
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              left: 0,
              top: 0,
              width: 60,
              height: 60,
              transform: `translate(-50%, -50%) scale(${0.15 + easeOut * 1.7})`,
              border: "1.5px solid rgba(158, 126, 255, 0.75)",
              opacity: Math.max(0, 1 - rippleProgress * 1.1),
            }}
          />

          {/* Secondary Soft Outer Echo Wave */}
          {rippleProgress > 0.15 && (
            <div
              className="absolute rounded-full pointer-events-none"
              style={{
                left: 0,
                top: 0,
                width: 90,
                height: 90,
                transform: `translate(-50%, -50%) scale(${0.1 + echoEaseOut * 1.5})`,
                border: "1px solid rgba(130, 87, 245, 0.35)",
                opacity: Math.max(0, (1 - echoEaseOut) * 0.6),
              }}
            />
          )}
        </>
      )}

      {/* High-Precision Pointer Arrow with Tactile Click Depth */}
      <div
        style={{
          transform: isClicking ? "scale(0.93) translate(0.5px, 0.5px)" : "scale(1.0)",
          transformOrigin: "0 0",
          transition: "transform 40ms cubic-bezier(0.16, 1, 0.3, 1)",
          filter: "drop-shadow(0 3px 8px rgba(0, 0, 0, 0.45))",
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 1L8.5 22.5L12 14L20.5 10.5L1 1Z"
            fill="#15111E"
            stroke="#EDEAF5"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};
