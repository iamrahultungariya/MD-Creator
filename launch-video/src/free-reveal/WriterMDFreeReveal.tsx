import React from 'react';
import { Audio, staticFile } from 'remotion';
import { CalibratedCursor, CursorKeypoint } from './components/CalibratedCursor';
import { PersistentHeader } from './components/PersistentHeader';
import { StageBackdrop } from './components/StageBackdrop';
import { COORDS } from './coords';
import { ClosingScene } from './scenes/ClosingScene';
import { EditorScene } from './scenes/EditorScene';
import { ExportScene } from './scenes/ExportScene';
import { HeroScene } from './scenes/HeroScene';
import { McpScene } from './scenes/McpScene';
import { MimoScene } from './scenes/MimoScene';
import { CUES } from './timeline';

/**
 * Calibrated cursor trajectory — every target reads directly from COORDS
 * which is mathematically derived from the exact button rects in coords.ts.
 */
const CURSOR_POINTS: CursorKeypoint[] = [
  // Scene 2: Hero explore button
  { frame: 332, x: 1120, y: 780 },
  { frame: CUES.heroExploreClick - 10, x: COORDS.heroExploreBtn.x, y: COORDS.heroExploreBtn.y },
  { frame: CUES.heroExploreClick + 20, x: COORDS.heroExploreBtn.x, y: COORDS.heroExploreBtn.y },

  // Scene 3: Mimo Polish → Accept Diff
  { frame: 590, x: 1410, y: 690 },
  { frame: CUES.mimoPolishClick - 10, x: COORDS.mimoPolishBtn.x, y: COORDS.mimoPolishBtn.y },
  { frame: CUES.mimoPolishClick + 18, x: COORDS.mimoPolishBtn.x, y: COORDS.mimoPolishBtn.y },
  { frame: CUES.mimoAcceptClick - 12, x: COORDS.mimoAcceptBtn.x, y: COORDS.mimoAcceptBtn.y },
  { frame: CUES.mimoAcceptClick + 24, x: COORDS.mimoAcceptBtn.x, y: COORDS.mimoAcceptBtn.y },

  // Scene 4: Focus Mode → Export Button (handoff to Scene 5)
  { frame: 1400, x: 1220, y: 420 },
  { frame: CUES.focusModeClick - 10, x: COORDS.editorFocusBtn.x, y: COORDS.editorFocusBtn.y },
  { frame: CUES.focusModeClick + 22, x: COORDS.editorFocusBtn.x, y: COORDS.editorFocusBtn.y },
  { frame: CUES.exportBtnClick - 12, x: COORDS.editorExportBtn.x, y: COORDS.editorExportBtn.y },
  { frame: CUES.exportBtnClick + 12, x: COORDS.editorExportBtn.x, y: COORDS.editorExportBtn.y },

  // Scene 5: Select Free Markdown (.md) export option
  { frame: 1810, x: 1180, y: 540 },
  { frame: CUES.exportMdClick - 12, x: COORDS.exportMdOption.x, y: COORDS.exportMdOption.y },
  { frame: CUES.exportMdClick + 24, x: COORDS.exportMdOption.x, y: COORDS.exportMdOption.y },

  // Scene 6: Enable MCP toggle → Approve request
  { frame: 2158, x: 1290, y: 390 },
  { frame: CUES.mcpToggleClick - 10, x: COORDS.mcpToggle.x, y: COORDS.mcpToggle.y },
  { frame: CUES.mcpToggleClick + 22, x: COORDS.mcpToggle.x, y: COORDS.mcpToggle.y },
  { frame: CUES.mcpApproveClick - 14, x: COORDS.mcpApproveBtn.x, y: COORDS.mcpApproveBtn.y },
  { frame: CUES.mcpApproveClick + 28, x: COORDS.mcpApproveBtn.x, y: COORDS.mcpApproveBtn.y },
];

const CLICK_FRAMES = [
  CUES.heroExploreClick,
  CUES.mimoPolishClick,
  CUES.mimoAcceptClick,
  CUES.focusModeClick,
  CUES.exportBtnClick,
  CUES.exportMdClick,
  CUES.mcpToggleClick,
  CUES.mcpApproveClick,
];

const CURSOR_VISIBLE_RANGES: Array<[number, number]> = [
  [332, 405],
  [590, 865],
  [1400, 1712],
  [1810, 1900],
  [2158, 2555],
];

export const WriterMDFreeReveal: React.FC = () => {
  return (
    <StageBackdrop>
      {/* Frame-synced studio SFX track (generated via scripts/generate-sfx.py) */}
      <Audio src={staticFile('audio/free-reveal-sfx.wav')} volume={0.85} />

      {/* Connected Scenes */}
      <HeroScene />
      <MimoScene />
      <EditorScene />
      <ExportScene />
      <McpScene />
      <ClosingScene />

      {/* Single Persistent Brand Layer (center → top-left header → center) */}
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
