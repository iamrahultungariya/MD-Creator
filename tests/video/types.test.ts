import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { VIDEO_FPS, VIDEO_WIDTH, VIDEO_HEIGHT, SPRING_CONFIGS, SCENE_TIMINGS, getActiveScene } from "../../src/video/constants.ts";

describe("Video Engine Core Constants & Types", () => {
  test("video constants specify 1080p 30fps landscape bounds", () => {
    assert.equal(VIDEO_FPS, 30);
    assert.equal(VIDEO_WIDTH, 1920);
    assert.equal(VIDEO_HEIGHT, 1080);
    assert.ok(SPRING_CONFIGS.snappy.damping > 10);
    assert.ok(SPRING_CONFIGS.smooth.damping > 10);
  });

  test("scene timings partition the exact 30s (900 frames) timeline without gaps", () => {
    assert.equal(SCENE_TIMINGS.length, 8);
    const totalFrames = SCENE_TIMINGS.reduce((acc, s) => acc + s.durationFrames, 0);
    assert.equal(totalFrames, 900);

    const s0 = getActiveScene(0);
    assert.equal(s0.sceneIndex, 0);
    assert.equal(s0.localFrame, 0);

    const sEnd = getActiveScene(899);
    assert.equal(sEnd.sceneIndex, 7);
  });
});
