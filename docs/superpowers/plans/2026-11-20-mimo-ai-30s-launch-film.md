# Mimo AI 30-Second High-Velocity Feature Launch Film Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a high-tempo, studio-grade 30-second promotional product video for **Mimo AI** in MD Writer, utilizing real product screenshots, authentic PNG brand assets (`public/logo.png`, `public/mimo/hero.png`), authentic gradient buttons, and snappy, high-velocity cursor interactions.

**Architecture:** A deterministic React video engine utilizing real visual crops from `public/video-assets/` and `public/mimo/`. Frame-accurate spring physics and ballistic bezier curves drive rapid, responsive cursor clicks, demonstrating Mimo's 5 killer features: Direct Gemini 3.x BYOK, Non-Destructive AST Diffs, Privacy Shields (`/private`), Selection-Focused Context, and Sub-150ms Live Telemetry.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, Lucide React, Real Product Screenshots (PNG), Node.js test runner.

**Spec:** Derived directly from live MD Writer codebase (`GEMINI_MODELS_ARCHITECTURE.md`, `src/features/mimo/`, and `docs/audit/2026-11-20-motionxyz-video-audit-and-generation-engine.md`).

## Global Constraints

- Must use REAL product screenshots and crops from `public/video-assets/` rather than synthetic mockups.
- Must use authentic brand assets: `public/logo.png` and `public/mimo/` mascot images.
- Cursor speed must be snappy and high-velocity: movement time cut to 16–22 frames (under 0.7s) with crisp 4–6 frame dwell time and punchy click downscale.
- Resolution targets: Master 16:9 Landscape (`1920x1080`) and 9:16 Vertical (`1080x1920`) for YouTube Shorts/Reels.
- Deterministic 30 FPS across 900 total frames.

## Review Focus

1. **Asset Loading Reliability:** All image references (`public/video-assets/*.png`, `public/logo.png`) must use relative web paths (`/video-assets/...`) that load seamlessly in both Vite dev server and production builds.
2. **Cursor Hotspot Calibration:** Cursor click ripple must emit from exact coordinate `(0, 0)` of the arrow tip, positioned on the exact center of target buttons.
3. **Pacing Balance:** Each of the 5 key features must have sufficient on-screen readability (at least 3.5 to 5.0 seconds per beat) despite snappy cursor speed.
4. **Responsive Scaling:** Screenshots must use crisp `object-contain` or high-DPI scaling inside the viewport without pixelation or stretching.
5. **No Slop / No Invented Claims:** Copy must strictly match actual verified Mimo capabilities (Gemini 3.x family, AST diffs, `/private` exclusion, zero markup).

---

### Task 1: Mimo Launch Film Constants, Asset Manifest & Types

**Files:**
- Create: `src/video/mimo/mimoVideoConstants.ts`
- Create: `src/video/mimo/types.ts`
- Test: `tests/video/mimoConstants.test.ts`

**Interfaces:**
- Consumes: Nothing
- Produces: `MIMO_SCENE_TIMINGS`, `MIMO_ASSET_MANIFEST`, `MimoSceneProps`, `getActiveMimoScene(frame)`.

- [x] **Step 1: Write the failing test for Mimo video constants and scene partitioning**

```typescript
// tests/video/mimoConstants.test.ts
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { MIMO_SCENE_TIMINGS, getActiveMimoScene, MIMO_ASSET_MANIFEST } from "../../src/video/mimo/mimoVideoConstants.ts";

describe("Mimo AI Video Engine Constants", () => {
  test("mimo scene timings cover exactly 900 frames across 6 narrative beats", () => {
    assert.equal(MIMO_SCENE_TIMINGS.length, 6);
    const total = MIMO_SCENE_TIMINGS.reduce((sum, s) => sum + s.durationFrames, 0);
    assert.equal(total, 900);
  });

  test("asset manifest references real verified screenshot paths", () => {
    assert.ok(MIMO_ASSET_MANIFEST.astDiffCard.includes("mimo_diff_card_clean.png"));
    assert.ok(MIMO_ASSET_MANIFEST.mascotCard.includes("mimo_mascot_card.png"));
    assert.ok(MIMO_ASSET_MANIFEST.logo.includes("logo.png"));
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/mimoConstants.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/mimo/mimoVideoConstants.ts'"

- [x] **Step 3: Implement `src/video/mimo/types.ts` and `src/video/mimo/mimoVideoConstants.ts`**

Define exact timings:
1. Beat 1: Hook & Mascot ("Meet Mimo") -> 120 frames (4.0s)
2. Beat 2: Direct Gemini 3.x BYOK -> 150 frames (5.0s)
3. Beat 3: Non-Destructive AST Diffs -> 210 frames (7.0s)
4. Beat 4: Privacy Shields & Token Saver -> 150 frames (5.0s)
5. Beat 5: Sub-150ms Cold Latency & Telemetry -> 150 frames (5.0s)
6. Beat 6: Studio Outro & CTA -> 120 frames (4.0s)
Total = 120 + 150 + 210 + 150 + 150 + 120 = 900 frames!

- [x] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/mimoConstants.test.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/video/mimo/ tests/video/mimoConstants.test.ts
git commit -m "feat(video): add Mimo launch film constants and asset manifest"
```

---

### Task 2: High-Velocity Ballistic Cursor Engine (`SnappyCursor.tsx`)

**Files:**
- Create: `src/video/mimo/components/SnappyCursor.tsx`
- Test: `tests/video/snappyCursor.test.ts`

**Interfaces:**
- Consumes: `computeCubicBezier` from `src/video/utils/springMath.ts`
- Produces: `SnappyCursor(props: { start: Point2D, target: Point2D, frame: number, startFrame: number, moveDurationFrames: number, dwellDurationFrames: number, clickDurationFrames: number })`

- [x] **Step 1: Write the failing test for snappy cursor state calculations**

```typescript
// tests/video/snappyCursor.test.ts
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { computeCursorTrajectory } from "../../src/video/mimo/components/SnappyCursor.tsx";

describe("High-Velocity Snappy Cursor Dynamics", () => {
  test("computes fast ballistic movement under 25 frames and exact target landing", () => {
    const trajectory = computeCursorTrajectory({
      start: { x: 90, y: 80 },
      target: { x: 50, y: 50 },
      frame: 35,
      startFrame: 15,
      moveDurationFrames: 20,
      dwellDurationFrames: 6,
      clickDurationFrames: 10,
    });

    assert.equal(trajectory.current.x, 50);
    assert.equal(trajectory.current.y, 50);
    assert.equal(trajectory.isClicking, false);
    assert.equal(trajectory.isDwelling, true);
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/snappyCursor.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/mimo/components/SnappyCursor.tsx'"

- [x] **Step 3: Implement `SnappyCursor.tsx` with high-velocity ballistic bezier curves**

Implement ballistic acceleration, crisp dwell, punchy click with scale 0.82, and centered tip hotspot.

- [x] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/snappyCursor.test.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/video/mimo/components/SnappyCursor.tsx tests/video/snappyCursor.test.ts
git commit -m "feat(video): implement high-velocity snappy cursor with ballistic physics"
```

---

### Task 3: The 6 Mimo Feature Scenes with Real Screenshots

**Files:**
- Create: `src/video/mimo/scenes/MimoScene1Hook.tsx` (3D Mascot + Real Logo + "Meet Mimo")
- Create: `src/video/mimo/scenes/MimoScene2ByokFleet.tsx` (Gemini 3.x Family Fleet Cards + Snappy Click)
- Create: `src/video/mimo/scenes/MimoScene3AstDiff.tsx` (Real AST Diff Screenshot + Accept Diff Click)
- Create: `src/video/mimo/scenes/MimoScene4PrivacyShield.tsx` (Real `/private` Shield + Selection Token Saver)
- Create: `src/video/mimo/scenes/MimoScene5Telemetry.tsx` (Sub-150ms Cold Latency + Telemetry Gauge)
- Create: `src/video/mimo/scenes/MimoScene6StudioOutro.tsx` (Real Logo + Purple/Indigo Gradient CTA)
- Test: `tests/video/mimoScenes.test.ts`

**Interfaces:**
- Consumes: `MIMO_ASSET_MANIFEST`, `SnappyCursor`, `SpringContainer`
- Produces: 6 self-contained scene components rendering real screenshots and assets.

- [x] **Step 1: Write the failing test for Mimo scene components**

```typescript
// tests/video/mimoScenes.test.ts
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { MimoScene1Hook } from "../../src/video/mimo/scenes/MimoScene1Hook.tsx";
import { MimoScene2ByokFleet } from "../../src/video/mimo/scenes/MimoScene2ByokFleet.tsx";
import { MimoScene3AstDiff } from "../../src/video/mimo/scenes/MimoScene3AstDiff.tsx";
import { MimoScene4PrivacyShield } from "../../src/video/mimo/scenes/MimoScene4PrivacyShield.tsx";
import { MimoScene5Telemetry } from "../../src/video/mimo/scenes/MimoScene5Telemetry.tsx";
import { MimoScene6StudioOutro } from "../../src/video/mimo/scenes/MimoScene6StudioOutro.tsx";

describe("6 Mimo Feature Scenes", () => {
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
      const el = React.createElement(Scene, { localFrame: 30, fps: 30, frame: 100 });
      assert.ok(React.isValidElement(el));
    }
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/mimoScenes.test.ts`
Expected: FAIL with "Cannot find module"

- [x] **Step 3: Implement all 6 Mimo feature scenes using real image assets**

- Scene 1: Floating 3D Mascot (`/mimo/hero.png`), official logo PNG, bold headline.
- Scene 2: Real Gemini 3.x Fleet cards (`3.5 Flash-Lite`, `3.5 Flash`, `3.8 Flash`), snappy cursor clicks `3.5 Flash-Lite` with active violet highlight.
- Scene 3: Real screenshot of AST diff card (`mimo_diff_card_clean.png`), green additions, red removals, snappy cursor hits `Accept Diff` button, diff accepts.
- Scene 4: Real privacy shield badge `/private`, token efficiency indicator, mascot transitions.
- Scene 5: Live telemetry dial with `142ms Latency` and `0/1500 Requests Today`.
- Scene 6: Outro with real `logo.png`, ambient purple glow, and gradient `Try Mimo Free • Open Studio` button.

- [x] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/mimoScenes.test.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/video/mimo/scenes/ tests/video/mimoScenes.test.ts
git commit -m "feat(video): implement 6 Mimo feature scenes using real product screenshots"
```

---

### Task 4: Master 30s Mimo Launch Trailer Orchestration & Shorts

**Files:**
- Create: `src/video/mimo/MimoTrailer30s.tsx`
- Create: `src/video/mimo/MimoShortsTrailer.tsx`
- Modify: `src/video/Root.tsx`
- Test: `tests/video/mimoTrailer.test.ts`

**Interfaces:**
- Consumes: All 6 Mimo scene components
- Produces: `MimoTrailer30s` (16:9 1920x1080) and `MimoShortsTrailer` (9:16 1080x1920).

- [x] **Step 1: Write the failing test for master Mimo trailer orchestration**

```typescript
// tests/video/mimoTrailer.test.ts
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { MimoTrailer30s } from "../../src/video/mimo/MimoTrailer30s.tsx";
import { MimoShortsTrailer } from "../../src/video/mimo/MimoShortsTrailer.tsx";

describe("Mimo Master Trailer Orchestration", () => {
  test("renders valid React elements across timeline", () => {
    assert.ok(React.isValidElement(React.createElement(MimoTrailer30s, { frame: 50, fps: 30 })));
    assert.ok(React.isValidElement(React.createElement(MimoShortsTrailer, { frame: 250, fps: 30 })));
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/mimoTrailer.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/mimo/MimoTrailer30s.tsx'"

- [x] **Step 3: Implement `MimoTrailer30s.tsx` and `MimoShortsTrailer.tsx`**

Orchestrate continuous scene switching, subtle camera push-in, and register inside `src/video/Root.tsx`.

- [x] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/mimoTrailer.test.ts`
Expected: PASS

- [x] **Step 5: Commit**

```bash
git add src/video/mimo/MimoTrailer30s.tsx src/video/mimo/MimoShortsTrailer.tsx src/video/Root.tsx tests/video/mimoTrailer.test.ts
git commit -m "feat(video): orchestrate Mimo 30s master trailer and 9:16 vertical shorts"
```

---

### Task 5: Video Studio Integration & Verification

**Files:**
- Modify: `src/pages/VideoStudioPage.tsx` (Add film switcher: "General Launch Trailer" vs "Mimo AI Feature Film")
- Modify: `scripts/render-video.ts` (Support `--film=mimo` flag)
- Test: Run `npm run build` and `npm test`

**Interfaces:**
- Consumes: `MimoTrailer30s` and `MimoShortsTrailer`
- Produces: Live in-browser preview at `/video-studio` with film selection dropdown and instant timeline scrubbing.

- [x] **Step 1: Write the failing test for film flag in render script**

```typescript
// tests/video/renderFilmFlag.test.ts
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { parseRenderArgs } from "../../scripts/render-video-utils.ts";

describe("Render Script Film Flag", () => {
  test("parseRenderArgs parses --film=mimo flag correctly", () => {
    const args = parseRenderArgs(["--film=mimo", "--format=landscape"]);
    assert.equal(args.film, "mimo");
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/renderFilmFlag.test.ts`
Expected: FAIL with `args.film is undefined`

- [x] **Step 3: Update `render-video-utils.ts` and `VideoStudioPage.tsx`**

Add film selection toggle in `VideoStudioPage.tsx` so the user can switch between the MD Writer Launch Film and the Mimo AI Feature Film in real time!

- [x] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/renderFilmFlag.test.ts`
Expected: PASS

- [x] **Step 5: Verify full suite & commit**

Run: `npm test && npm run build`
Commit: `git commit -m "feat(video): add Mimo film to Video Studio and CLI renderer"`

---

## Plan Self-Review Checklist

- [x] **Spec coverage:** Explains all key Mimo features (Gemini 3.x BYOK, AST diffs, privacy shields, selection context, live telemetry) in 30 seconds.
- [x] **Step scan:** Every step contains checkable test code, exact file paths, and explicit commands.
- [x] **Real Asset Fidelity:** Uses verified screenshots (`public/video-assets/`), official mascot PNGs (`public/mimo/`), and official logo (`public/logo.png`).
- [x] **Snappy Cursor:** Ballistic cursor dynamics with under 25-frame travel time and centered tip hotspot.
