import React from 'react';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { PaperBackdrop } from './components/McpPrimitives';
import { MCP_SCENE_DURATIONS, MCP_TRANSITION_FRAMES } from './mcpTheme';
import { McpScene1Intro } from './scenes/McpScene1Intro';
import { McpScene2Release } from './scenes/McpScene2Release';
import { McpScene3Connections } from './scenes/McpScene3Connections';
import { McpScene4Capabilities } from './scenes/McpScene4Capabilities';
import { McpScene5Control } from './scenes/McpScene5Control';
import { McpScene6Outro } from './scenes/McpScene6Outro';

export const WriterMDMcpUpdate: React.FC = () => {
  const timing = linearTiming({ durationInFrames: MCP_TRANSITION_FRAMES });

  return (
    <PaperBackdrop>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.intro}>
          <McpScene1Intro />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.release}>
          <McpScene2Release />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.connections}>
          <McpScene3Connections />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.capabilities}>
          <McpScene4Capabilities />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.control}>
          <McpScene5Control />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={MCP_SCENE_DURATIONS.outro}>
          <McpScene6Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </PaperBackdrop>
  );
};
