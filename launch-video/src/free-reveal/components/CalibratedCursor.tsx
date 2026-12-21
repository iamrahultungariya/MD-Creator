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
 * Precision calibrated cursor.
 * Tip of the SVG arrow sits at (0, 0) in local coords so left/top = exact COORDS (x, y).
 */
export const CalibratedCursor: React.FC<CalibratedCursorProps> = ({
  points,
  clickFrames,
  visibleRanges,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Visibility envelope across active interactive windows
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

  // Subtle press depression synced to click frames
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
      {/* Click ripples centered directly on arrow tip (0, 0) */}
      {clickFrames.map((cf) => {
        if (frame < cf || frame > cf + 26) return null;
        const p = interpolate(frame, [cf, cf + 26], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={cf}
            style={{
              position: 'absolute',
              left: -20,
              top: -20,
              width: 40,
              height: 40,
              borderRadius: '50%',
              border: `2px solid ${TOKENS.brand[500]}`,
              transform: `scale(${0.35 + p * 1.35})`,
              opacity: 1 - p,
            }}
          />
        );
      })}

      {/* Arrow tip placed precisely at (0,0) */}
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        style={{
          transform: `translate(-3px, -2px) scale(${pressScale})`,
          transformOrigin: '3px 2px',
          filter: 'drop-shadow(0 4px 10px rgba(23, 23, 23, 0.28))',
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
