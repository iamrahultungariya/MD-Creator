import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { Scene1Hook } from "../../src/video/scenes/Scene1Hook.tsx";
import { Scene2Notification } from "../../src/video/scenes/Scene2Notification.tsx";
import { Scene3BrandElevation } from "../../src/video/scenes/Scene3BrandElevation.tsx";
import { Scene4BrowserWalkthrough } from "../../src/video/scenes/Scene4BrowserWalkthrough.tsx";
import { Scene5FeatureZoom } from "../../src/video/scenes/Scene5FeatureZoom.tsx";
import { Scene6SearchFilter } from "../../src/video/scenes/Scene6SearchFilter.tsx";
import { Scene7InteractiveClicks } from "../../src/video/scenes/Scene7InteractiveClicks.tsx";
import { Scene8StudioOutro } from "../../src/video/scenes/Scene8StudioOutro.tsx";

describe("8 Audited Scene Compositions", () => {
  const mockProps = { frame: 50, localFrame: 20, fps: 30 };

  test("all 8 scenes export callable functional components", () => {
    const scenes = [
      Scene1Hook,
      Scene2Notification,
      Scene3BrandElevation,
      Scene4BrowserWalkthrough,
      Scene5FeatureZoom,
      Scene6SearchFilter,
      Scene7InteractiveClicks,
      Scene8StudioOutro,
    ];

    for (const Scene of scenes) {
      assert.equal(typeof Scene, "function");
      const element = React.createElement(Scene, mockProps);
      assert.ok(React.isValidElement(element));
    }
  });
});
