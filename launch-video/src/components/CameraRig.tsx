import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { EASE_CAMERA } from '../motion';

export interface CameraKeyframe {
  frame: number;
  scale: number;
  x: number;
  y: number;
  rotateX?: number;
  rotateY?: number;
}

interface CameraRigProps {
  keyframes: CameraKeyframe[];
  children: React.ReactNode;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  keyframes,
  children,
}) => {
  const frame = useCurrentFrame();

  const frames = keyframes.map((k) => k.frame);
  const scale = interpolate(
    frame,
    frames,
    keyframes.map((k) => k.scale),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );
  const x = interpolate(
    frame,
    frames,
    keyframes.map((k) => k.x),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );
  const y = interpolate(
    frame,
    frames,
    keyframes.map((k) => k.y),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );
  const rotateX = interpolate(
    frame,
    frames,
    keyframes.map((k) => k.rotateX ?? 0),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );
  const rotateY = interpolate(
    frame,
    frames,
    keyframes.map((k) => k.rotateY ?? 0),
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_CAMERA }
  );

  return (
    <div
      style={{
        perspective: 1600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
      }}
    >
      <div
        style={{
          transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
};
