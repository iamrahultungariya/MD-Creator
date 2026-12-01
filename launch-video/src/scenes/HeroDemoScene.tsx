import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { CameraRig } from '../components/CameraRig';
import { CursorOverlay } from '../components/CursorOverlay';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { WindowFrame } from '../components/WindowFrame';
import { EASE_OUT_EXPO, fadeUp } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const HeroDemoScene: React.FC = () => {
  const frame = useCurrentFrame();

  const labelStyle = fadeUp(frame, 8, 24, 14);

  // Crossfade from Home screenshot to Active Editor screenshot after cursor click at frame 120
  const editorOpacity = interpolate(frame, [122, 148], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  return (
    <StudioBackdrop>
      {/* Top context pill */}
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: '50%',
          transform: `translateX(-50%) ${labelStyle.transform}`,
          opacity: labelStyle.opacity,
          zIndex: 40,
          fontFamily: FONTS.mono,
          fontSize: 14,
          fontWeight: 500,
          color: LIGHT_THEME.textSecondary,
          backgroundColor: LIGHT_THEME.surface,
          border: `1px solid ${LIGHT_THEME.border}`,
          padding: '8px 18px',
          borderRadius: 999,
          boxShadow: '0 4px 16px rgba(27, 22, 38, 0.06)',
        }}
      >
        01 — Instant Workspace
      </div>

      <CameraRig
        keyframes={[
          { frame: 0, scale: 0.92, x: 0, y: 26, rotateX: 3, rotateY: 0 },
          { frame: 45, scale: 1.0, x: 0, y: 14, rotateX: 0, rotateY: 0 },
          { frame: 135, scale: 1.12, x: -40, y: 0, rotateX: 0, rotateY: -1.5 },
          { frame: 250, scale: 1.38, x: -120, y: -30, rotateX: 0, rotateY: 0 },
          { frame: 360, scale: 1.18, x: 40, y: 10, rotateX: 0, rotateY: 1 },
        ]}
      >
        <WindowFrame url="writermd.vercel.app/editor">
          <Img
            src={staticFile('screen-home.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
            }}
          />
          <Img
            src={staticFile('screen-editor-active.png')}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top left',
              opacity: editorOpacity,
            }}
          />

          <CursorOverlay
            points={[
              { frame: 30, x: 1120, y: 640 },
              { frame: 95, x: 780, y: 470 },
              { frame: 120, x: 780, y: 470 },
              { frame: 210, x: 460, y: 310 },
              { frame: 310, x: 1080, y: 340 },
            ]}
            clickFrames={[118]}
          />
        </WindowFrame>
      </CameraRig>
    </StudioBackdrop>
  );
};
