import React from 'react';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
// Reused directly from the previous MCP video!
import { PaperBackdrop } from '../mcp/components/McpPrimitives';
import { McpScene1Intro } from '../mcp/scenes/McpScene1Intro';
import { McpScene6Outro } from '../mcp/scenes/McpScene6Outro';
import { CRUD_SCENE_DURATIONS, CRUD_TRANSITION_FRAMES } from './crudTheme';
import { CrudScene2Connect } from './scenes/CrudScene2Connect';
import { CrudScene3Create } from './scenes/CrudScene3Create';
import { CrudScene4Read } from './scenes/CrudScene4Read';
import { CrudScene5Update } from './scenes/CrudScene5Update';
import { CrudScene6Trash } from './scenes/CrudScene6Trash';

export const WriterMDMcpChatGptCrud: React.FC = () => {
  const timing = linearTiming({ durationInFrames: CRUD_TRANSITION_FRAMES });

  return (
    <PaperBackdrop>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.intro}>
          <McpScene1Intro />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.connect}>
          <CrudScene2Connect />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.create}>
          <CrudScene3Create />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.read}>
          <CrudScene4Read />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.update}>
          <CrudScene5Update />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.trash}>
          <CrudScene6Trash />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={CRUD_SCENE_DURATIONS.outro}>
          <McpScene6Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </PaperBackdrop>
  );
};
