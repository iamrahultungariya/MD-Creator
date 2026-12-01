import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_CAMERA, SPRING_CRISP } from '../motion';
import { LIGHT_THEME } from '../theme';

export interface CursorPoint {
  frame: number;
  x: number;
  y: number;
}

interface CursorOverlayProps {
  points: CursorPoint[];
  clickFrames?: number[];
}

export const CursorOverlay: React.FC<CursorOverlayProps> = ({
  points,
  clickFrames = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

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

  const opacity = interpolate(
    frame,
    [points[0].frame, points[0].frame + 12],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Compute click press scale
  let pressScale = 1;
  for (const cf of clickFrames) {
    if (frame >= cf && frame <= cf + 14) {
      const s = spring({
        frame: frame - cf,
        fps,
        config: SPRING_CRISP,
      });
      pressScale = 1 - 0.14 * Math.sin(s * Math.PI);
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
        zIndex: 50,
        transform: `scale(${pressScale})`,
        transformOrigin: 'top left',
      }}
    >
      {/* Click ripples */}
      {clickFrames.map((cf) => {
        if (frame < cf || frame > cf + 28) return null;
        const p = interpolate(frame, [cf, cf + 28], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={cf}
            style={{
              position: 'absolute',
              left: -18,
              top: -18,
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: `2px solid ${LIGHT_THEME.brand[500]}`,
              transform: `scale(${0.4 + p * 1.4})`,
              opacity: 1 - p,
            }}
          />
        );
      })}

      {/* Crisp macOS-style vector pointer */}
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        style={{
          filter: 'drop-shadow(0 4px 10px rgba(27, 22, 38, 0.25))',
        }}
      >
        <path
          d="M4.5 3.5L19.5 11.2L12.6 13.4L9.8 20.2L4.5 3.5Z"
          fill="#1B1626"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
