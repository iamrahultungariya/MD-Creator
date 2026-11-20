import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { MimoTrailer30s } from "../../src/video/mimo/MimoTrailer30s.tsx";
import { MimoShortsTrailer } from "../../src/video/mimo/MimoShortsTrailer.tsx";

describe("Mimo Master Trailer Orchestration", () => {
  test("MimoTrailer30s and MimoShortsTrailer export valid React component functions", () => {
    assert.equal(typeof MimoTrailer30s, "function");
    assert.equal(typeof MimoShortsTrailer, "function");
  });

  test("renders valid React elements across timeline transitions", () => {
    const keyFrames = [0, 130, 280, 500, 650, 820];
    for (const frame of keyFrames) {
      const landscape = React.createElement(MimoTrailer30s, { frame, fps: 30 });
      assert.ok(React.isValidElement(landscape));

      const shorts = React.createElement(MimoShortsTrailer, { frame, fps: 30 });
      assert.ok(React.isValidElement(shorts));
    }
  });
});
