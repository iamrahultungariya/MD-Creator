import React from 'react';
import { Composition } from 'remotion';
import { FILM_CONFIG, StudioFilm } from './film/StudioFilm';
import { WriterMDFreeReveal } from './free-reveal/WriterMDFreeReveal';
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from './free-reveal/timeline';
import { WriterMDLifetimeReveal } from './lifetime-reveal/WriterMDLifetimeReveal';
import {
  FPS as LT_FPS,
  HEIGHT as LT_HEIGHT,
  TOTAL_FRAMES as LT_TOTAL_FRAMES,
  WIDTH as LT_WIDTH,
} from './lifetime-reveal/timeline';
import { LaunchVideo } from './LaunchVideo';
import { CRUD_VIDEO_CONFIG } from './mcp-crud/crudTheme';
import { WriterMDMcpChatGptCrud } from './mcp-crud/WriterMDMcpChatGptCrud';
import { MCP_VIDEO_CONFIG } from './mcp/mcpTheme';
import { WriterMDMcpUpdate } from './mcp/WriterMDMcpUpdate';
import { WHY_VIDEO_CONFIG } from './why-writermd/whyTheme';
import { WriterMDWhyUse } from './why-writermd/WriterMDWhyUse';
import { VIDEO_CONFIG } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WriterMDLifetimeReveal"
        component={WriterMDLifetimeReveal}
        durationInFrames={LT_TOTAL_FRAMES}
        fps={LT_FPS}
        width={LT_WIDTH}
        height={LT_HEIGHT}
      />
      <Composition
        id="WriterMDFreeReveal"
        component={WriterMDFreeReveal}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="WriterMDWhyUse"
        component={WriterMDWhyUse}
        durationInFrames={WHY_VIDEO_CONFIG.durationInFrames}
        fps={WHY_VIDEO_CONFIG.fps}
        width={WHY_VIDEO_CONFIG.width}
        height={WHY_VIDEO_CONFIG.height}
      />
      <Composition
        id="WriterMDMcpChatGptCrud"
        component={WriterMDMcpChatGptCrud}
        durationInFrames={CRUD_VIDEO_CONFIG.durationInFrames}
        fps={CRUD_VIDEO_CONFIG.fps}
        width={CRUD_VIDEO_CONFIG.width}
        height={CRUD_VIDEO_CONFIG.height}
      />
      <Composition
        id="WriterMDMcpUpdate"
        component={WriterMDMcpUpdate}
        durationInFrames={MCP_VIDEO_CONFIG.durationInFrames}
        fps={MCP_VIDEO_CONFIG.fps}
        width={MCP_VIDEO_CONFIG.width}
        height={MCP_VIDEO_CONFIG.height}
      />
      <Composition
        id="WriterMDFilm"
        component={StudioFilm}
        durationInFrames={FILM_CONFIG.durationInFrames}
        fps={FILM_CONFIG.fps}
        width={FILM_CONFIG.width}
        height={FILM_CONFIG.height}
      />
      <Composition
        id="MDWriterLaunch"
        component={LaunchVideo}
        durationInFrames={VIDEO_CONFIG.durationInFrames}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />
    </>
  );
};
