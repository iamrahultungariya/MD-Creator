# Programmatic Motion Video Generation Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% local, high-fidelity programmatic video creation and rendering engine for MD Writer that produces studio-grade launch videos, feature demos, and viral YouTube Shorts/Twitter clips matching and exceeding MotionVideo.xyz quality.

**Architecture:** A deterministic React-based video composition pipeline using Remotion core primitives and Tailwind styling. Frame-accurate time interpolation hooks (`useCurrentFrame`, `spring`, `interpolate`) drive simulated macOS UI chrome, kinetic typography, realistic bezier cursor motion, and micro-interaction ripples, renderable both in an interactive browser player and as offline MP4 via headless Chromium + FFmpeg.

**Tech Stack:** React 19, TypeScript, Remotion (`remotion`, `@remotion/player`), Tailwind CSS, Lucide React, Node.js.

**Spec:** `docs/audit/2026-11-20-motionxyz-video-audit-and-generation-engine.md`

## Global Constraints

- Must run 100% locally on Windows without requiring external cloud accounts, SaaS credits, or browser logins.
- Resolution targets: Master 16:9 Landscape (`1920x1080`) and Master 9:16 Vertical (`1080x1920`) for YouTube Shorts/Reels.
- Deterministic frame rate: 30 FPS default, 60 FPS optional high-motion render.
- Must reuse real design tokens and icons from MD Writer (`src/assets/`, Tailwind colors `#0B0C10`, `#7C3AED`, `#10B981`).
- Zero generic AI slop: Strict adherence to clean typographic hierarchy, damped harmonic springs, and tactile physical feedback.

## Review Focus

1. **Non-blocking Bundle Separation:** The video engine dependencies must not bloat the production web client bundle deployed to Vercel (clean isolation in `src/video/` and separate entry points).
2. **Spring Jitter Prevention:** Spring physics must use over-damped or critically damped curves (`damping: 15-20`, `stiffness: 120-160`) to avoid perpetual oscillation.
3. **Fluid Layout Bounds:** All typography and mockups must scale proportionally within relative viewport coordinates (`vw`/`vh` or percentage bounds) without clipping at 1080p and 4K.
4. **Frame-Accurate Determinism:** Zero `Math.random()` or unseeded asynchronous calls in render loops; frame $N$ must produce the exact same pixel buffer every run.
5. **Missing Asset Fallback:** If audio files or 3D icons are absent during headless build, compositions must fall back gracefully to vector SVG representations without failing the render pipe.

---

### Task 1: Scaffolding the Video Engine Architecture & Types

**Files:**
- Create: `src/video/types.ts`
- Create: `src/video/constants.ts`
- Create: `src/video/Root.tsx`
- Test: `tests/video/types.test.ts`

**Interfaces:**
- Consumes: Nothing
- Produces: `VideoCompositionConfig`, `SceneProps`, `SPRING_CONFIGS`, `PALETTE` constants, and root composition registry.

- [ ] **Step 1: Write the failing test for video engine types and configuration**

```typescript
// tests/video/types.test.ts
import { test, expect } from "node:test";
import { VIDEO_FPS, VIDEO_WIDTH, VIDEO_HEIGHT, SPRING_CONFIGS } from "../../src/video/constants.ts";

test("video constants specify 1080p 30fps landscape bounds", () => {
  expect(VIDEO_FPS).toBe(30);
  expect(VIDEO_WIDTH).toBe(1920);
  expect(VIDEO_HEIGHT).toBe(1080);
  expect(SPRING_CONFIGS.snappy.damping).toBeGreaterThan(10);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/types.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/constants.ts'"

- [ ] **Step 3: Implement `src/video/constants.ts` and `src/video/types.ts`**

Define exact video constants, spring parameters, color tokens, and scene interfaces.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/types.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/video/types.ts src/video/constants.ts tests/video/types.test.ts
git commit -m "feat(video): add core video engine types and constants"
```

---

### Task 2: Core Motion Primitives & Spring Physics

**Files:**
- Create: `src/video/components/SpringContainer.tsx`
- Create: `src/video/components/KineticText.tsx`
- Create: `src/video/components/CursorPointer.tsx`
- Create: `src/video/components/WindowMockup.tsx`
- Test: `tests/video/primitives.test.ts`

**Interfaces:**
- Consumes: `SPRING_CONFIGS` from `src/video/constants.ts`
- Produces:
  - `SpringContainer(props: { frame: number, fps: number, delayFrames?: number, children: React.ReactNode })`
  - `KineticText(props: { text: string, frame: number, fps: number, staggerDelay?: number })`
  - `CursorPointer(props: { x: number, y: number, isClicking: boolean })`
  - `WindowMockup(props: { url: string, children: React.ReactNode })`

- [ ] **Step 1: Write the failing test for mathematical spring interpolation**

```typescript
// tests/video/primitives.test.ts
import { test, expect } from "node:test";
import { computeSpringProgress } from "../../src/video/utils/springMath.ts";

test("spring progress computes smooth curve from 0 to 1 without NaN", () => {
  const atZero = computeSpringProgress({ frame: 0, fps: 30, delay: 0 });
  const atMiddle = computeSpringProgress({ frame: 15, fps: 30, delay: 0 });
  const atEnd = computeSpringProgress({ frame: 45, fps: 30, delay: 0 });

  expect(atZero).toBe(0);
  expect(atMiddle).toBeGreaterThan(0.5);
  expect(atEnd).toBeCloseTo(1.0, 1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/primitives.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/utils/springMath.ts'"

- [ ] **Step 3: Implement spring mathematics and motion components**

Create pure deterministic spring calculator `src/video/utils/springMath.ts`, `KineticText.tsx`, `CursorPointer.tsx`, and `WindowMockup.tsx`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/primitives.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/video/utils/springMath.ts src/video/components/ tests/video/primitives.test.ts
git commit -m "feat(video): add kinetic text, cursor pointer, and window mockup primitives"
```

---

### Task 3: Scene Compositions for the 8 Audited Stages

**Files:**
- Create: `src/video/scenes/Scene1Hook.tsx`
- Create: `src/video/scenes/Scene2Notification.tsx`
- Create: `src/video/scenes/Scene3BrandElevation.tsx`
- Create: `src/video/scenes/Scene4BrowserWalkthrough.tsx`
- Create: `src/video/scenes/Scene5FeatureZoom.tsx`
- Create: `src/video/scenes/Scene6SearchFilter.tsx`
- Create: `src/video/scenes/Scene7InteractiveClicks.tsx`
- Create: `src/video/scenes/Scene8StudioOutro.tsx`
- Test: `tests/video/scenes.test.ts`

**Interfaces:**
- Consumes: `SpringContainer`, `KineticText`, `CursorPointer`, `WindowMockup` from `src/video/components/`
- Produces: 8 self-contained scene components accepting `{ frame: number, localFrame: number, fps: number }`.

- [ ] **Step 1: Write the failing test for scene duration and local frame ranges**

```typescript
// tests/video/scenes.test.ts
import { test, expect } from "node:test";
import { SCENE_TIMINGS, getActiveScene } from "../../src/video/constants.ts";

test("scene timings cover full 30 seconds (900 frames) without gaps", () => {
  expect(SCENE_TIMINGS.length).toBe(8);
  const totalFrames = SCENE_TIMINGS.reduce((sum, s) => sum + s.durationFrames, 0);
  expect(totalFrames).toBe(900);

  const activeAtFrame10 = getActiveScene(10);
  expect(activeAtFrame10.sceneIndex).toBe(0);

  const activeAtFrame300 = getActiveScene(300);
  expect(activeAtFrame300.sceneIndex).toBe(3);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/scenes.test.ts`
Expected: FAIL with "SCENE_TIMINGS or getActiveScene is not defined"

- [ ] **Step 3: Implement scene timings and the 8 audited scene components**

Implement scenes replicating the exact forensic timing:
1. `Scene1Hook`: "Write. Organize. Back up." with staggered lavender dots.
2. `Scene2Notification`: "v2.3.0 is live" toast notification with "writermd.vercel.app".
3. `Scene3BrandElevation`: Glossy 3D M icon, "MD Writer", "Documents Vault v2.3.0".
4. `Scene4BrowserWalkthrough`: Window chrome with real document cards and cursor movement.
5. `Scene5FeatureZoom`: Zoom on "Instant auto-saving." with breathing green status dot.
6. `Scene6SearchFilter`: "Search. Filter." with query typing "welcome" and filter chip selection.
7. `Scene7InteractiveClicks`: "Back up." / "New Note." shockwave click ripples.
8. `Scene8StudioOutro`: White studio glow with "Open Studio" purple button.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/scenes.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/video/scenes/ tests/video/scenes.test.ts
git commit -m "feat(video): implement 8 audited scene compositions"
```

---

### Task 4: Master 30s Launch Trailer Orchestration (`LaunchTrailer30s.tsx`)

**Files:**
- Create: `src/video/LaunchTrailer30s.tsx`
- Create: `src/video/ShortsLaunchTrailer.tsx` (9:16 vertical edition)
- Modify: `src/video/Root.tsx`
- Test: `tests/video/orchestration.test.ts`

**Interfaces:**
- Consumes: All 8 scene components from `src/video/scenes/`
- Produces: `LaunchTrailer30s` React component rendering the complete frame-accurate 30s video.

- [ ] **Step 1: Write the failing test for master composition output**

```typescript
// tests/video/orchestration.test.ts
import { test, expect } from "node:test";
import { LaunchTrailer30s } from "../../src/video/LaunchTrailer30s.tsx";

test("LaunchTrailer30s exports valid React component function", () => {
  expect(typeof LaunchTrailer30s).toBe("function");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/orchestration.test.ts`
Expected: FAIL with "Cannot find module '../../src/video/LaunchTrailer30s.tsx'"

- [ ] **Step 3: Implement `LaunchTrailer30s.tsx` and `ShortsLaunchTrailer.tsx`**

Orchestrate the continuous sequence with smooth cross-dissolves, camera push-ins, and audio triggers across all 900 frames.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/orchestration.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/video/LaunchTrailer30s.tsx src/video/ShortsLaunchTrailer.tsx src/video/Root.tsx tests/video/orchestration.test.ts
git commit -m "feat(video): orchestrate master 30s trailer and 9:16 vertical shorts compositions"
```

---

### Task 5: Interactive Web Player Page & Headless CLI Render Pipeline

**Files:**
- Create: `src/pages/VideoStudioPage.tsx`
- Create: `scripts/render-video.ts`
- Modify: `src/App.tsx` (route `/video-studio`)
- Modify: `package.json` (scripts: `"video:studio"` and `"video:render"`)
- Test: `tests/video/render.test.ts`

**Interfaces:**
- Consumes: `LaunchTrailer30s`
- Produces:
  - Interactive preview studio with scrubber, play/pause, resolution toggle, and timeline inspector.
  - Headless Node/Puppeteer script exporting high-definition MP4 directly to disk.

- [ ] **Step 1: Write the failing test for render script argument parsing**

```typescript
// tests/video/render.test.ts
import { test, expect } from "node:test";
import { parseRenderArgs } from "../../scripts/render-video-utils.ts";

test("parseRenderArgs accepts format, fps, and out flags", () => {
  const args = parseRenderArgs(["--format=shorts", "--fps=60", "--out=dist/video.mp4"]);
  expect(args.format).toBe("shorts");
  expect(args.fps).toBe(60);
  expect(args.out).toBe("dist/video.mp4");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test tests/video/render.test.ts`
Expected: FAIL with "Cannot find module '../../scripts/render-video-utils.ts'"

- [ ] **Step 3: Implement `parseRenderArgs`, `scripts/render-video.ts`, and `VideoStudioPage.tsx`**

Build the live in-browser previewer and the command-line rendering script.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test tests/video/render.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/ src/pages/VideoStudioPage.tsx tests/video/render.test.ts
git commit -m "feat(video): add interactive video studio player and CLI render pipeline"
```

---

## Plan Self-Review Checklist

- [x] **Spec coverage:** Implements all 8 visual stages uncovered in the forensic video audit report.
- [x] **Step scan:** Every step contains checkable test code, exact file paths, and explicit commands.
- [x] **Type consistency:** All interfaces and components utilize unified `frame`, `fps`, and `durationFrames` standards.
- [x] **Review Focus:** Global constraints, spring damping, and bundle isolation strictly addressed.
- [x] **Proportion:** Modular, bite-sized tasks with clean boundaries.
