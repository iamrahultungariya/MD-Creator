import React from 'react';
import { ArrowRight } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import { ClipLine, LogoTile, revealProgress, Stage } from '../components/McpPrimitives';

/**
 * Scene 6 — Clean professional outro & CTA.
 */
export const McpScene6Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoIn = spring({
    frame: frame - 8,
    fps,
    config: SPRING_SMOOTH,
  });
  const titleIn = revealProgress(frame, 26, 28);
  const subIn = revealProgress(frame, 48, 26);
  const ctaIn = revealProgress(frame, 68, 24);
  const urlIn = revealProgress(frame, 90, 24);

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
            opacity: interpolate(frame, [4, 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `translateY(${interpolate(logoIn, [0, 1], [28, 0])}px) scale(${interpolate(logoIn, [0, 1], [0.92, 1])})`,
          }}
        >
          <LogoTile size={124} radius={28} />
        </div>

        <div style={{ marginTop: 32 }}>
          <ClipLine progress={titleIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 68,
                fontWeight: 600,
                letterSpacing: '-0.045em',
                lineHeight: 1.05,
                color: LIGHT_THEME.text,
              }}
            >
              Start using WriterMD MCP.
            </div>
          </ClipLine>
        </div>

        <div style={{ marginTop: 16 }}>
          <ClipLine progress={subIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 26,
                color: LIGHT_THEME.muted,
                letterSpacing: '-0.015em',
              }}
            >
              Faster workflows. Complete control.
            </div>
          </ClipLine>
        </div>

        <div
          style={{
            marginTop: 38,
            opacity: ctaIn,
            transform: `translateY(${(1 - ctaIn) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: LIGHT_THEME.brand[600],
              color: '#FFFFFF',
              fontFamily: FONTS.sans,
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              borderRadius: 12,
              padding: '16px 34px',
              boxShadow: '0 16px 36px -12px rgba(109, 63, 224, 0.52)',
            }}
          >
            Open WriterMD
            <ArrowRight size={20} strokeWidth={2.3} />
          </div>
        </div>

        <div
          style={{
            marginTop: 22,
            opacity: urlIn,
            fontFamily: FONTS.mono,
            fontSize: 17,
            color: LIGHT_THEME.muted,
          }}
        >
          writermd.vercel.app/mcp
        </div>
      </div>
    </Stage>
  );
};
