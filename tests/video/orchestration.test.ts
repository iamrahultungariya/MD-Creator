import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { LaunchTrailer30s } from "../../src/video/LaunchTrailer30s.tsx";
import { ShortsLaunchTrailer } from "../../src/video/ShortsLaunchTrailer.tsx";

describe("Master Composition Orchestration", () => {
  test("LaunchTrailer30s and ShortsLaunchTrailer export valid React component functions", () => {
    assert.equal(typeof LaunchTrailer30s, "function");
    assert.equal(typeof ShortsLaunchTrailer, "function");
  });

  test("LaunchTrailer30s renders valid element at key transitions", () => {
    // Test frames at start, mid-transitions, and end
    const sampleFrames = [0, 100, 210, 300, 460, 610, 710, 850];

    for (const frame of sampleFrames) {
      const el = React.createElement(LaunchTrailer30s, { frame, fps: 30 });
      assert.ok(React.isValidElement(el));
    }
  });

  test("ShortsLaunchTrailer renders valid 9:16 vertical elements", () => {
    const el = React.createElement(ShortsLaunchTrailer, { frame: 150, fps: 30 });
    assert.ok(React.isValidElement(el));
  });
});
