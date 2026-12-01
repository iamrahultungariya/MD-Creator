import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { CameraRig } from '../components/CameraRig';
import { CursorOverlay } from '../components/CursorOverlay';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { WindowFrame } from '../components/WindowFrame';
import { EASE_OUT_EXPO, fadeUp } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const SpotlightScene: React.FC = () => {
  const frame = useCurrentFrame();

  const labelStyle = fadeUp(frame, 8, 22, 14);
  const commandOpacity = interpolate(frame, [90, 114], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const keycapScale = interpolate(frame, [72, 82, 92], [1, 0.92, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <StudioBackdrop>
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: '50%',
          transform: `translateX(-50%) ${labelStyle.transform}`,
          opacity: labelStyle.opacity,
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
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
        <span>02 — Keyboard-First Control</span>
        <span
          style={{
            transform: `scale(${keycapScale})`,
            backgroundColor: LIGHT_THEME.brand[50],
            color: LIGHT_THEME.brand[600],
            border: `1px solid ${LIGHT_THEME.brand[200]}`,
            padding: '2px 8px',
            borderRadius: 6,
            fontSize: 12,
          }}
        >
          Ctrl + K
        </span>
      </div>

      <CameraRig
        keyframes={[
          { frame: 0, scale: 1.15, x: 40, y: 12, rotateX: 0, rotateY: 1 },
          { frame: 85, scale: 1.02, x: 0, y: 18, rotateX: 0, rotateY: 0 },
          { frame: 150, scale: 1.24, x: 0, y: 36, rotateX: 0, rotateY: 0 },
          { frame: 300, scale: 1.18, x: 0, y: 20, rotateX: 0, rotateY: 0 },
        ]}
      >
        <WindowFrame url="writermd.vercel.app/editor">
          <Img
            src={staticFile('screen-editor-active.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top left',
            }}
          />
          <Img
            src={staticFile('screen-command.png')}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
              opacity: commandOpacity,
            }}
          />
          <CursorOverlay
            points={[
              { frame: 100, x: 780, y: 390 },
              { frame: 180, x: 780, y: 320 },
              { frame: 250, x: 780, y: 375 },
            ]}
            clickFrames={[255]}
          />
        </WindowFrame>
      </CameraRig>
    </StudioBackdrop>
  );
};
