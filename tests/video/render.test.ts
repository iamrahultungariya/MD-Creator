import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { parseRenderArgs } from "../../scripts/render-video-utils.ts";

describe("CLI Render Script Utilities", () => {
  test("parseRenderArgs accepts explicit format, fps, and out flags", () => {
    const args = parseRenderArgs(["--format=shorts", "--fps=60", "--out=dist/my-short.mp4"]);
    assert.equal(args.format, "shorts");
    assert.equal(args.fps, 60);
    assert.equal(args.out, "dist/my-short.mp4");
  });

  test("parseRenderArgs applies safe defaults when args are omitted", () => {
    const args = parseRenderArgs([]);
    assert.equal(args.format, "landscape");
    assert.equal(args.fps, 30);
    assert.equal(args.out, "dist/mdwriter-launch-30s.mp4");
  });
});
