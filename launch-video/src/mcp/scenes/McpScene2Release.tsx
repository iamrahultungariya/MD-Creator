import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_OUT_EXPO, SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import {
  ClipLine,
  EyebrowPill,
  LogoTile,
  revealProgress,
  Stage,
} from '../components/McpPrimitives';

/**
 * Scene 2 — Split Release Reveal:
 * Left side: WriterMD logo mark.
 * Right side: v4.0 headline with WriterMD MCP directly below it.
 */
export const McpScene2Release: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoIn = spring({
    frame: frame - 6,
    fps,
    config: SPRING_SMOOTH,
  });
  const dividerHeight = interpolate(frame, [18, 56], [0, 220], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const badgeProgress = revealProgress(frame, 26, 24);
  const versionProgress = revealProgress(frame, 36, 30);
  const nameProgress = revealProgress(frame, 58, 30);
  const subProgress = revealProgress(frame, 82, 26);

  return (
    <Stage>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 72,
        }}
      >
        {/* Left: WriterMD Logo */}
        <div
          style={{
            opacity: interpolate(frame, [4, 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `translateX(${interpolate(logoIn, [0, 1], [-48, 0])}px) scale(${interpolate(logoIn, [0, 1], [0.92, 1])})`,
          }}
        >
          <LogoTile size={200} radius={44} />
        </div>

        {/* Center: Clean architectural divider */}
        <div
          style={{
            width: 2,
            height: dividerHeight,
            borderRadius: 999,
            background: `linear-gradient(180deg, rgba(212,206,226,0) 0%, ${LIGHT_THEME.borderStrong} 20%, ${LIGHT_THEME.brand[400]} 50%, ${LIGHT_THEME.borderStrong} 80%, rgba(212,206,226,0) 100%)`,
          }}
        />

        {/* Right: v4.0 + WriterMD MCP */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            minWidth: 520,
          }}
        >
          <div
            style={{
              opacity: badgeProgress,
              transform: `translateY(${(1 - badgeProgress) * 14}px)`,
              marginBottom: 18,
            }}
          >
            <EyebrowPill text="New Release" />
          </div>

          <ClipLine progress={versionProgress}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 132,
                fontWeight: 700,
                letterSpacing: '-0.055em',
                lineHeight: 0.94,
                color: LIGHT_THEME.brand[600],
              }}
            >
              v4.0
            </div>
          </ClipLine>

          <div style={{ marginTop: 14 }}>
            <ClipLine progress={nameProgress}>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 58,
                  fontWeight: 600,
                  letterSpacing: '-0.035em',
                  lineHeight: 1.08,
                  color: LIGHT_THEME.text,
                }}
              >
                WriterMD MCP
              </div>
            </ClipLine>
          </div>

          <div style={{ marginTop: 14 }}>
            <ClipLine progress={subProgress}>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 24,
                  fontWeight: 400,
                  letterSpacing: '-0.015em',
                  color: LIGHT_THEME.muted,
                }}
              >
                Connect AI apps directly to your local documents.
              </div>
            </ClipLine>
          </div>
        </div>
      </div>
    </Stage>
  );
};
