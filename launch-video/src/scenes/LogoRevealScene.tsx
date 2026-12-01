import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { EASE_OUT_EXPO, fadeUp, SPRING_SMOOTH } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const LogoRevealScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({
    frame: frame - 6,
    fps,
    config: SPRING_SMOOTH,
  });

  const logoScale = interpolate(logoSpring, [0, 1], [0.86, 1]);
  const logoOpacity = interpolate(frame, [6, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const titleStyle = fadeUp(frame, 20, 26, 16);
  const subStyle = fadeUp(frame, 34, 26, 14);

  return (
    <StudioBackdrop>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            opacity: logoOpacity,
            transform: `scale(${logoScale})`,
            width: 132,
            height: 132,
            borderRadius: 32,
            backgroundColor: LIGHT_THEME.surface,
            border: `1px solid ${LIGHT_THEME.border}`,
            boxShadow:
              '0 24px 60px -15px rgba(130, 87, 245, 0.22), 0 8px 20px -6px rgba(27, 22, 38, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            marginBottom: 32,
          }}
        >
          <Img
            src={staticFile('logo.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              borderRadius: 18,
            }}
          />
        </div>

        <div
          style={{
            ...titleStyle,
            fontFamily: FONTS.sans,
            fontSize: 72,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: LIGHT_THEME.text,
            lineHeight: 1.1,
          }}
        >
          MD Writer
        </div>

        <div
          style={{
            ...subStyle,
            fontFamily: FONTS.sans,
            fontSize: 28,
            fontWeight: 400,
            color: LIGHT_THEME.muted,
            marginTop: 14,
            letterSpacing: '-0.01em',
          }}
        >
          Fast, private writing with live preview.
        </div>
      </div>
    </StudioBackdrop>
  );
};
