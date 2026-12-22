import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_CAMERA, SPRING_CRISP, TOKENS } from '../tokens';

export interface CursorKeypoint {
  frame: number;
  x: number;
  y: number;
}

interface CalibratedCursorProps {
  points: CursorKeypoint[];
  clickFrames: number[];
  visibleRanges: Array<[number, number]>;
}

/**
 * Precision calibrated cursor with dual concentric click ripple & subtle spring press.
 * Tip sits exactly at (0, 0) in local coords so left/top = exact COORDS (x, y).
 */
export const CalibratedCursor: React.FC<CalibratedCursorProps> = ({
  points,
  clickFrames,
  visibleRanges,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let opacity = 0;
  for (const [start, end] of visibleRanges) {
    if (frame >= start - 10 && frame <= end + 16) {
      const local = interpolate(frame, [start, start + 12, end, end + 14], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      opacity = Math.max(opacity, local);
    }
  }

  if (opacity <= 0.005) return null;

  const frames = points.map((p) => p.frame);
  const x = interpolate(
    frame,
    frames,
    points.map((p) => p.x),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );
  const y = interpolate(
    frame,
    frames,
    points.map((p) => p.y),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );

  let pressScale = 1;
  for (const cf of clickFrames) {
    if (frame >= cf && frame <= cf + 14) {
      const s = spring({ frame: frame - cf, fps, config: SPRING_CRISP });
      pressScale = 1 - 0.14 * Math.sin(Math.min(1, s) * Math.PI);
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity,
        pointerEvents: 'none',
        zIndex: 80,
      }}
    >
      {clickFrames.map((cf) => {
        if (frame < cf || frame > cf + 32) return null;
        const p1 = interpolate(frame, [cf, cf + 26], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const p2 = interpolate(frame, [cf + 4, cf + 32], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <React.Fragment key={cf}>
            <div
              style={{
                position: 'absolute',
                left: -22,
                top: -22,
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: `2px solid ${TOKENS.brand[500]}`,
                transform: `scale(${0.3 + p1 * 1.4})`,
                opacity: 1 - p1,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: -16,
                top: -16,
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: TOKENS.brand[400],
                transform: `scale(${0.2 + p2 * 1.15})`,
                opacity: (1 - p2) * 0.22,
              }}
            />
          </React.Fragment>
        );
      })}

      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        style={{
          transform: `translate(-3px, -2px) scale(${pressScale})`,
          transformOrigin: '3px 2px',
          filter: 'drop-shadow(0 6px 12px rgba(20, 17, 28, 0.28))',
        }}
      >
        <path
          d="M3 2L20 11.4L12.4 13.6L9.2 21L3 2Z"
          fill={TOKENS.text}
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
