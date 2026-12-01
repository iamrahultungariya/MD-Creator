import { Easing, interpolate } from 'remotion';

/**
 * Restrained editorial easing curves — zero cheesy overshoot.
 */
export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_CAMERA = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);

export const SPRING_CRISP = {
  damping: 22,
  stiffness: 210,
  mass: 0.75,
} as const;

export const SPRING_SMOOTH = {
  damping: 26,
  stiffness: 140,
  mass: 0.9,
} as const;

export function fadeUp(
  frame: number,
  startFrame: number,
  durationFrames = 24,
  distance = 18
) {
  const progress = interpolate(
    frame,
    [startFrame, startFrame + durationFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_OUT_EXPO,
    }
  );
  return {
    opacity: progress,
    transform: `translateY(${(1 - progress) * distance}px)`,
  };
}
