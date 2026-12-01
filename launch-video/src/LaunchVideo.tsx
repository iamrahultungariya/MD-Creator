import React from 'react';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { HookScene } from './scenes/HookScene';
import { LogoRevealScene } from './scenes/LogoRevealScene';
import { HeroDemoScene } from './scenes/HeroDemoScene';
import { SpotlightScene } from './scenes/SpotlightScene';
import { BentoScene } from './scenes/BentoScene';
import { PillarsOutroScene } from './scenes/PillarsOutroScene';

/**
 * Total duration = 1800 frames (30s @ 60fps).
 * Scene durations sum to 1875 minus 5 transitions * 15 frames = 1800 frames.
 */
const TRANSITION_FRAMES = 15;

export const LaunchVideo: React.FC = () => {
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={195}>
        <HookScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      <TransitionSeries.Sequence durationInFrames={195}>
        <LogoRevealScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-bottom' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      <TransitionSeries.Sequence durationInFrames={375}>
        <HeroDemoScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      <TransitionSeries.Sequence durationInFrames={315}>
        <SpotlightScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-right' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      <TransitionSeries.Sequence durationInFrames={435}>
        <BentoScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      <TransitionSeries.Sequence durationInFrames={360}>
        <PillarsOutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
