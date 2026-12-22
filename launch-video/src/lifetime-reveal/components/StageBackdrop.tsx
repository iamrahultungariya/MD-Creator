import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { TOTAL_FRAMES } from '../timeline';
import { TOKENS } from '../tokens';

/**
 * Editorial alabaster-violet stage backdrop with calm breathing radial light pools
 * (Electric Violet + restrained warm champagne glow for Lifetime distinction).
 */
export const StageBackdrop: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, TOTAL_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });
  const breath = Math.sin((frame / 180) * Math.PI) * 0.5 + 0.5;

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
      {/* Ultra-fine architectural dot grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(#DFDAEA 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          opacity: 0.44,
          pointerEvents: 'none',
        }}
      />

      {/* Primary electric-violet studio light (top-left drift) */}
      <div
        style={{
          position: 'absolute',
          width: 1120,
          height: 1120,
          borderRadius: '50%',
          left: -200 + drift * 220,
          top: -380 + drift * 90,
          background:
            'radial-gradient(circle, rgba(130, 87, 245, 0.11) 0%, rgba(251, 250, 253, 0) 68%)',
          opacity: 0.85 + breath * 0.15,
          pointerEvents: 'none',
        }}
      />

      {/* Secondary warm champagne-gold highlight (top-right, Lifetime signature) */}
      <div
        style={{
          position: 'absolute',
          width: 780,
          height: 780,
          borderRadius: '50%',
          right: -120 - drift * 80,
          top: -280 + drift * 120,
          background:
            'radial-gradient(circle, rgba(217, 164, 65, 0.085) 0%, rgba(251, 250, 253, 0) 68%)',
          pointerEvents: 'none',
        }}
      />

      {/* Lower anchoring violet wash */}
      <div
        style={{
          position: 'absolute',
          width: 900,
          height: 900,
          borderRadius: '50%',
          right: -180 + drift * 120,
          bottom: -360 - drift * 40,
          background:
            'radial-gradient(circle, rgba(109, 63, 224, 0.08) 0%, rgba(251, 250, 253, 0) 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Soft perimeter vignette to keep focus crisp on center canvas */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, rgba(251,250,253,0) 62%, rgba(20,17,28,0.035) 100%)',
          pointerEvents: 'none',
        }}
      />

      {children}
    </div>
  );
};
