import React from 'react';
import { Easing, interpolate } from 'remotion';
import { EASE_OUT_EXPO, EASE_SILK } from '../tokens';

export function reveal(frame: number, start: number, duration = 28): number {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
}

export function fadeBand(
  frame: number,
  enterStart: number,
  enterEnd: number,
  exitStart: number,
  exitEnd: number
): number {
  return interpolate(frame, [enterStart, enterEnd, exitStart, exitEnd], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
}

/**
 * Subtle continuous camera dolly so scenes feel alive and cinematic without ever wobbling.
 */
export function dollyTransform(
  frame: number,
  start: number,
  end: number,
  fromScale = 0.992,
  toScale = 1.008,
  fromY = 6,
  toY = -4
): string {
  const p = interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SILK,
  });
  const s = fromScale + (toScale - fromScale) * p;
  const y = fromY + (toY - fromY) * p;
  return `translateY(${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
}

export function fadeUpStyle(
  frame: number,
  start: number,
  duration = 28,
  distance = 22
): React.CSSProperties {
  const p = reveal(frame, start, duration);
  return {
    opacity: p,
    transform: `translateY(${(1 - p) * distance}px)`,
  };
}

export const ClipLine: React.FC<{
  progress: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ progress, children, style }) => (
  <div style={{ overflow: 'hidden' }}>
    <div
      style={{
        transform: `translateY(${(1 - progress) * 108}%)`,
        opacity: interpolate(progress, [0, 0.25], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        ...style,
      }}
    >
      {children}
    </div>
  </div>
);

/**
 * Single restrained metallic light sweep for Lifetime prestige pills & primary CTAs.
 */
export const SpecularSweep: React.FC<{
  frame: number;
  start: number;
  duration?: number;
  color?: string;
}> = ({ frame, start, duration = 42, color = 'rgba(255, 255, 255, 0.55)' }) => {
  if (frame < start || frame > start + duration) return null;
  const p = interpolate(frame, [start, start + duration], [-35, 135], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SILK,
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        borderRadius: 'inherit',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -20,
          bottom: -20,
          left: `${p}%`,
          width: '36%',
          transform: 'skewX(-22deg)',
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
        }}
      />
    </div>
  );
};
