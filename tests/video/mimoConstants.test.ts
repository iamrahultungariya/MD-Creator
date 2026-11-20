import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  MIMO_SCENE_TIMINGS,
  getActiveMimoScene,
  MIMO_ASSET_MANIFEST,
  MIMO_TOTAL_FRAMES,
} from "../../src/video/mimo/mimoVideoConstants.ts";

describe("Mimo AI Video Engine Constants & Asset Manifest", () => {
  test("mimo scene timings cover exactly 900 frames across 6 narrative beats", () => {
    assert.equal(MIMO_SCENE_TIMINGS.length, 6);
    const total = MIMO_SCENE_TIMINGS.reduce((sum, s) => sum + s.durationFrames, 0);
    assert.equal(total, 900);
    assert.equal(MIMO_TOTAL_FRAMES, 900);

    const s0 = getActiveMimoScene(0);
    assert.equal(s0.sceneIndex, 0);
    assert.equal(s0.config.id, "mimo-beat-1-hook");

    const sEnd = getActiveMimoScene(899);
    assert.equal(sEnd.sceneIndex, 5);
    assert.equal(sEnd.config.id, "mimo-beat-6-outro");
  });

  test("asset manifest references real verified screenshot and logo paths on disk", () => {
    const cwd = process.cwd();
    assert.ok(fs.existsSync(path.join(cwd, MIMO_ASSET_MANIFEST.astDiffCard)));
    assert.ok(fs.existsSync(path.join(cwd, MIMO_ASSET_MANIFEST.mascotCard)));
    assert.ok(fs.existsSync(path.join(cwd, MIMO_ASSET_MANIFEST.logo)));
  });
});
