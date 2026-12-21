import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { TOTAL_FRAMES } from '../timeline';
import { TOKENS } from '../tokens';

/**
 * Clean light-mode stage backdrop matching WriterMD's #FBFAFD canvas.
 * Restrained ambient violet wash — zero loud gradients or clutter.
 */
export const StageBackdrop: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, TOTAL_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: TOKENS.canvas,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural dot grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(#E5E5E5 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          opacity: 0.42,
          pointerEvents: 'none',
        }}
      />

      {/* Soft electric-violet radial light (top-left drift) */}
      <div
        style={{
          position: 'absolute',
          width: 960,
          height: 960,
          borderRadius: '50%',
          left: -140 + drift * 180,
          top: -320 + drift * 80,
          background:
            'radial-gradient(circle, rgba(130, 87, 245, 0.09) 0%, rgba(251, 250, 253, 0) 68%)',
          pointerEvents: 'none',
        }}
      />

      {/* Soft secondary wash (bottom-right drift) */}
      <div
        style={{
          position: 'absolute',
          width: 820,
          height: 820,
          borderRadius: '50%',
          right: -180 + drift * 90,
          bottom: -300 - drift * 40,
          background:
            'radial-gradient(circle, rgba(109, 63, 224, 0.07) 0%, rgba(251, 250, 253, 0) 70%)',
          pointerEvents: 'none',
        }}
      />

      {children}
    </div>
  );
};
