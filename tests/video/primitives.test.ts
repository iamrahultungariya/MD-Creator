import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { computeSpringProgress, interpolateValue, computeCubicBezier } from "../../src/video/utils/springMath.ts";

describe("Motion Primitives & Spring Physics Math", () => {
  test("spring progress computes smooth curve from 0 to 1 without NaN", () => {
    const atBeforeDelay = computeSpringProgress({ frame: 5, fps: 30, delayFrames: 10 });
    const atDelay = computeSpringProgress({ frame: 10, fps: 30, delayFrames: 10 });
    const atQuarter = computeSpringProgress({ frame: 20, fps: 30, delayFrames: 10 });
    const atSteadyState = computeSpringProgress({ frame: 60, fps: 30, delayFrames: 10 });

    assert.equal(atBeforeDelay, 0);
    assert.equal(atDelay, 0);
    assert.ok(atQuarter > 0 && atQuarter < 1.2, `Quarter progress was ${atQuarter}`);
    assert.ok(Math.abs(atSteadyState - 1.0) < 0.05, `Steady state progress was ${atSteadyState}`);
  });

  test("interpolateValue maps progress to target number ranges accurately", () => {
    const start = interpolateValue(0, [0, 1], [100, 200]);
    const half = interpolateValue(0.5, [0, 1], [100, 200]);
    const end = interpolateValue(1, [0, 1], [100, 200]);

    assert.equal(start, 100);
    assert.equal(half, 150);
    assert.equal(end, 200);
  });

  test("computeCubicBezier produces smooth 2D curve points", () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 20, y: 80 };
    const p2 = { x: 80, y: 20 };
    const p3 = { x: 100, y: 100 };

    const start = computeCubicBezier(0, p0, p1, p2, p3);
    const mid = computeCubicBezier(0.5, p0, p1, p2, p3);
    const end = computeCubicBezier(1, p0, p1, p2, p3);

    assert.equal(start.x, 0);
    assert.equal(start.y, 0);
    assert.equal(end.x, 100);
    assert.equal(end.y, 100);
    assert.ok(mid.x > 0 && mid.x < 100);
    assert.ok(mid.y > 0 && mid.y < 100);
  });
});
