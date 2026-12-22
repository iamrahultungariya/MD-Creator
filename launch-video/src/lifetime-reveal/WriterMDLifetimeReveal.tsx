import React from 'react';
import { Audio, staticFile } from 'remotion';
import { CalibratedCursor, CursorKeypoint } from './components/CalibratedCursor';
import { PersistentHeader } from './components/PersistentHeader';
import { StageBackdrop } from './components/StageBackdrop';
import { COORDS } from './coords';
import { ClosingScene } from './scenes/ClosingScene';
import { CloudSyncScene } from './scenes/CloudSyncScene';
import { ExportStudioScene } from './scenes/ExportStudioScene';
import { HeroScene } from './scenes/HeroScene';
import { VersionHistoryScene } from './scenes/VersionHistoryScene';
import { WebPublishScene } from './scenes/WebPublishScene';
import { CUES } from './timeline';

/**
 * Calibrated cursor trajectory anchored directly to COORDS — 0px click drift.
 */
const CURSOR_POINTS: CursorKeypoint[] = [
  // Scene 2: Hero Explore Lifetime button
  { frame: 382, x: 1120, y: 830 },
  { frame: CUES.heroExploreClick - 10, x: COORDS.heroExploreBtn.x, y: COORDS.heroExploreBtn.y },
  { frame: CUES.heroExploreClick + 20, x: COORDS.heroExploreBtn.x, y: COORDS.heroExploreBtn.y },

  // Scene 3: Export Studio — switch to Word (.docx), then click Export
  { frame: 632, x: 1320, y: 470 },
  { frame: CUES.exportDocxTabClick - 10, x: COORDS.exportDocxTab.x, y: COORDS.exportDocxTab.y },
  { frame: CUES.exportDocxTabClick + 26, x: COORDS.exportDocxTab.x, y: COORDS.exportDocxTab.y },
  { frame: CUES.exportRunClick - 14, x: COORDS.exportRunBtn.x, y: COORDS.exportRunBtn.y },
  { frame: CUES.exportRunClick + 28, x: COORDS.exportRunBtn.x, y: COORDS.exportRunBtn.y },

  // Scene 4: Encrypted Cloud Sync — Sync Now
  { frame: 1326, x: 1120, y: 860 },
  { frame: CUES.syncNowClick - 10, x: COORDS.syncNowBtn.x, y: COORDS.syncNowBtn.y },
  { frame: CUES.syncNowClick + 28, x: COORDS.syncNowBtn.x, y: COORDS.syncNowBtn.y },

  // Scene 5: Live Web Publishing — Toggle Public → Toggle Password → Copy Share Link
  { frame: 1830, x: 640, y: 420 },
  { frame: CUES.publishToggleClick - 10, x: COORDS.publishToggle.x, y: COORDS.publishToggle.y },
  { frame: CUES.publishToggleClick + 26, x: COORDS.publishToggle.x, y: COORDS.publishToggle.y },
  { frame: CUES.passwordToggleClick - 12, x: COORDS.passwordToggle.x, y: COORDS.passwordToggle.y },
  { frame: CUES.passwordToggleClick + 26, x: COORDS.passwordToggle.x, y: COORDS.passwordToggle.y },
  { frame: CUES.copyLinkClick - 14, x: COORDS.copyLinkBtn.x, y: COORDS.copyLinkBtn.y },
  { frame: CUES.copyLinkClick + 28, x: COORDS.copyLinkBtn.x, y: COORDS.copyLinkBtn.y },

  // Scene 6: Version History — Select v2 → Restore Snapshot
  { frame: 2438, x: 460, y: 580 },
  { frame: CUES.snapshotV2Click - 10, x: COORDS.snapshotV2Row.x, y: COORDS.snapshotV2Row.y },
  { frame: CUES.snapshotV2Click + 32, x: COORDS.snapshotV2Row.x, y: COORDS.snapshotV2Row.y },
  { frame: CUES.restoreClick - 16, x: COORDS.restoreBtn.x, y: COORDS.restoreBtn.y },
  { frame: CUES.restoreClick + 28, x: COORDS.restoreBtn.x, y: COORDS.restoreBtn.y },
];

const CLICK_FRAMES = [
  CUES.heroExploreClick,
  CUES.exportDocxTabClick,
  CUES.exportRunClick,
  CUES.syncNowClick,
  CUES.publishToggleClick,
  CUES.passwordToggleClick,
  CUES.copyLinkClick,
  CUES.snapshotV2Click,
  CUES.restoreClick,
];

const CURSOR_VISIBLE_RANGES: Array<[number, number]> = [
  [382, 456],
  [632, 870],
  [1326, 1420],
  [1830, 2190],
  [2438, 2722],
];

export const WriterMDLifetimeReveal: React.FC = () => {
  return (
    <StageBackdrop>
      {/* Frame-synced tactile SFX track (generated via scripts/generate-lifetime-sfx.py) */}
      <Audio src={staticFile('audio/lifetime-reveal-sfx.wav')} volume={0.86} />

      {/* Connected Lifetime-Exclusive Scenes */}
      <HeroScene />
      <ExportStudioScene />
      <CloudSyncScene />
      <WebPublishScene />
      <VersionHistoryScene />
      <ClosingScene />

      {/* Single Persistent Brand Layer + Active Chapter Progress */}
      <PersistentHeader />

      {/* Precision Calibrated Cursor */}
      <CalibratedCursor
        points={CURSOR_POINTS}
        clickFrames={CLICK_FRAMES}
        visibleRanges={CURSOR_VISIBLE_RANGES}
      />
    </StageBackdrop>
  );
};
