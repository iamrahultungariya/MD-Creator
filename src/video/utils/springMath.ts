import type { SpringConfig } from "../types.ts";
import { SPRING_CONFIGS } from "../constants.ts";

export interface SpringOptions {
  frame: number;
  fps: number;
  delayFrames?: number;
  config?: SpringConfig;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Analytical Damped Harmonic Oscillator for frame-accurate, buttery smooth spring physics.
 * Evaluates in sub-microsecond C-level math without numerical integration drift.
 */
export function computeSpringProgress({
  frame,
  fps,
  delayFrames = 0,
  config = SPRING_CONFIGS.snappy,
}: SpringOptions): number {
  if (frame <= delayFrames) return 0;

  const t = (frame - delayFrames) / fps;
  const { stiffness: k, damping: c, mass: m } = config;

  // Natural angular frequency
  const w0 = Math.sqrt(k / m);
  // Damping ratio
  const zeta = c / (2 * Math.sqrt(k * m));

  if (zeta < 1) {
    // Under-damped (harmonic with bounce)
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * t);
    const envelope = Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t);
    const progress = 1 - decay * envelope;
    return progress;
  } else if (zeta === 1) {
    // Critically damped (fastest settle with 0 overshoot)
    const decay = Math.exp(-w0 * t);
    return 1 - decay * (1 + w0 * t);
  } else {
    // Over-damped (smooth luxury drift)
    const r1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
    const r2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
    const a = r2 / (r2 - r1);
    const b = -r1 / (r2 - r1);
    return 1 - (a * Math.exp(r1 * t) + b * Math.exp(r2 * t));
  }
}

/**
 * Linear or clamped interpolation helper mapping [inMin, inMax] -> [outMin, outMax].
 */
export function interpolateValue(
  input: number,
  inputRange: [number, number],
  outputRange: [number, number],
  clamp: boolean = true
): number {
  const [inMin, inMax] = inputRange;
  const [outMin, outMax] = outputRange;

  if (inMax === inMin) return outMin;

  let ratio = (input - inMin) / (inMax - inMin);
  if (clamp) {
    ratio = Math.max(0, Math.min(1, ratio));
  }
  return outMin + ratio * (outMax - outMin);
}

/**
 * Cubic Bezier 2D curve interpolation for human-like cursor paths and organic drifts.
 */
export function computeCubicBezier(
  t: number,
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D
): Point2D {
  const clampedT = Math.max(0, Math.min(1, t));
  const u = 1 - clampedT;
  const tt = clampedT * clampedT;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * clampedT;

  const x = uuu * p0.x + 3 * uu * clampedT * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
  const y = uuu * p0.y + 3 * uu * clampedT * p1.y + 3 * u * tt * p2.y + ttt * p3.y;

  return { x, y };
}
