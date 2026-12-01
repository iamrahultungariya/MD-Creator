import React from 'react';
import { Composition } from 'remotion';
import { LaunchVideo } from './LaunchVideo';
import { VIDEO_CONFIG } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MDWriterLaunch"
      component={LaunchVideo}
      durationInFrames={VIDEO_CONFIG.durationInFrames}
      fps={VIDEO_CONFIG.fps}
      width={VIDEO_CONFIG.width}
      height={VIDEO_CONFIG.height}
    />
  );
};
