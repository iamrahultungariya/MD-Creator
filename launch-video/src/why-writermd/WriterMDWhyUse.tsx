import React from 'react';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { PaperBackdrop } from '../mcp/components/McpPrimitives';
import { WHY_SCENE_DURATIONS, WHY_TRANSITION_FRAMES } from './whyTheme';
import { WhyScene1Hook } from './scenes/WhyScene1Hook';
import { WhyScene2Reveal } from './scenes/WhyScene2Reveal';
import { WhyScene3Speed } from './scenes/WhyScene3Speed';
import { WhyScene4Privacy } from './scenes/WhyScene4Privacy';
import { WhyScene5Mcp } from './scenes/WhyScene5Mcp';
import { WhyScene6Outro } from './scenes/WhyScene6Outro';

export const WriterMDWhyUse: React.FC = () => {
  const timing = linearTiming({ durationInFrames: WHY_TRANSITION_FRAMES });

  return (
    <PaperBackdrop>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.hook}>
          <WhyScene1Hook />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.reveal}>
          <WhyScene2Reveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.speed}>
          <WhyScene3Speed />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.privacy}>
          <WhyScene4Privacy />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.mcp}>
          <WhyScene5Mcp />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={WHY_SCENE_DURATIONS.outro}>
          <WhyScene6Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </PaperBackdrop>
  );
};
