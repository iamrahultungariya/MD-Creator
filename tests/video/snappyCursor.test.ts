import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { computeCursorTrajectory } from "../../src/video/mimo/components/SnappyCursor.tsx";

describe("High-Velocity Snappy Cursor Dynamics", () => {
  test("computes fast ballistic movement under 25 frames and exact target landing", () => {
    // Before movement starts
    const atStart = computeCursorTrajectory({
      start: { x: 90, y: 80 },
      target: { x: 50, y: 50 },
      frame: 10,
      startFrame: 15,
      moveDurationFrames: 20,
      dwellDurationFrames: 6,
      clickDurationFrames: 10,
    });
    assert.equal(atStart.current.x, 90);
    assert.equal(atStart.current.y, 80);
    assert.equal(atStart.isClicking, false);

    // During dwell at target (e.g. frame 36 = 15 + 20 + 1)
    const atDwell = computeCursorTrajectory({
      start: { x: 90, y: 80 },
      target: { x: 50, y: 50 },
      frame: 36,
      startFrame: 15,
      moveDurationFrames: 20,
      dwellDurationFrames: 6,
      clickDurationFrames: 10,
    });
    assert.equal(atDwell.current.x, 50);
    assert.equal(atDwell.current.y, 50);
    assert.equal(atDwell.isClicking, false);
    assert.equal(atDwell.isDwelling, true);

    // During click (frame 42 = 15 + 20 + 6 + 1)
    const atClick = computeCursorTrajectory({
      start: { x: 90, y: 80 },
      target: { x: 50, y: 50 },
      frame: 43,
      startFrame: 15,
      moveDurationFrames: 20,
      dwellDurationFrames: 6,
      clickDurationFrames: 10,
    });
    assert.equal(atClick.isClicking, true);
    assert.ok(atClick.rippleProgress > 0 && atClick.rippleProgress <= 1);
  });
});
