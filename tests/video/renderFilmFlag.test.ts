import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { parseRenderArgs } from "../../scripts/render-video-utils.ts";

describe("Render Script Film Flag", () => {
  test("parseRenderArgs parses --film=mimo flag correctly", () => {
    const args = parseRenderArgs(["--film=mimo", "--format=landscape"]);
    assert.equal(args.film, "mimo");
    assert.equal(args.format, "landscape");
  });

  test("parseRenderArgs defaults film to mimo when omitted", () => {
    const args = parseRenderArgs([]);
    assert.equal(args.film, "mimo");
  });
});
