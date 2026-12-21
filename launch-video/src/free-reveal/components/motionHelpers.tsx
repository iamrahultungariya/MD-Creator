import React from 'react';
import { Easing, interpolate } from 'remotion';
import { EASE_OUT_EXPO } from '../tokens';

export function reveal(frame: number, start: number, duration = 26): number {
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

export function fadeUpStyle(
  frame: number,
  start: number,
  duration = 26,
  distance = 20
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
