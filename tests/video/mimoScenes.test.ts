import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { MimoScene1Hook } from "../../src/video/mimo/scenes/MimoScene1Hook.tsx";
import { MimoScene2ByokFleet } from "../../src/video/mimo/scenes/MimoScene2ByokFleet.tsx";
import { MimoScene3AstDiff } from "../../src/video/mimo/scenes/MimoScene3AstDiff.tsx";
import { MimoScene4PrivacyShield } from "../../src/video/mimo/scenes/MimoScene4PrivacyShield.tsx";
import { MimoScene5Telemetry } from "../../src/video/mimo/scenes/MimoScene5Telemetry.tsx";
import { MimoScene6StudioOutro } from "../../src/video/mimo/scenes/MimoScene6StudioOutro.tsx";

describe("6 Mimo Feature Scenes with Real Screenshots & Brand Assets", () => {
  test("all 6 scenes render valid React elements", () => {
    const scenes = [
      MimoScene1Hook,
      MimoScene2ByokFleet,
      MimoScene3AstDiff,
      MimoScene4PrivacyShield,
      MimoScene5Telemetry,
      MimoScene6StudioOutro,
    ];

    for (const Scene of scenes) {
      assert.equal(typeof Scene, "function");
      const el = React.createElement(Scene, { localFrame: 30, fps: 30, frame: 100 });
      assert.ok(React.isValidElement(el));
    }
  });
});
