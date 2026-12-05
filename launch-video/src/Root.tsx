import React from 'react';
import { Composition } from 'remotion';
import { FILM_CONFIG, StudioFilm } from './film/StudioFilm';
import { LaunchVideo } from './LaunchVideo';
import { VIDEO_CONFIG } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
