import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_OUT_EXPO, SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import { ClipLine, LogoTile, revealProgress, Stage } from '../components/McpPrimitives';

/**
 * Scene 1 — WriterMD logo rises smoothly from down to up, followed by slogan.
 */
export const McpScene1Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Logo rises from bottom (+180px) up to rest (0px)
  const logoSpring = spring({
    frame: frame - 8,
    fps,
    config: SPRING_SMOOTH,
  });

  const logoOpacity = interpolate(frame, [6, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const logoY = interpolate(logoSpring, [0, 1], [190, 0]);
  const logoScale = interpolate(logoSpring, [0, 1], [0.9, 1]);

  const titleProgress = revealProgress(frame, 52, 28);
  const sloganProgress = revealProgress(frame, 80, 30);
  const ruleWidth = interpolate(frame, [96, 138], [0, 96], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  return (
    <Stage>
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
            transform: `translateY(${logoY}px) scale(${logoScale})`,
          }}
        >
          <LogoTile size={156} radius={34} />
        </div>

        <div style={{ marginTop: 34 }}>
          <ClipLine progress={titleProgress}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 64,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                lineHeight: 1.05,
                color: LIGHT_THEME.text,
              }}
            >
              WriterMD
            </div>
          </ClipLine>
        </div>

        <div style={{ marginTop: 14 }}>
          <ClipLine progress={sloganProgress}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 34,
                fontWeight: 400,
                letterSpacing: '-0.02em',
                color: LIGHT_THEME.muted,
              }}
            >
              Frictionless documentation.
            </div>
          </ClipLine>
        </div>

        <div
          style={{
            width: ruleWidth,
            height: 3,
            borderRadius: 999,
            backgroundColor: LIGHT_THEME.brand[500],
            marginTop: 30,
          }}
        />
      </div>
    </Stage>
  );
};
