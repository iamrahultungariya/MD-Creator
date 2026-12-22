import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CRISP } from '../../motion';
import { ClipLine, LogoTile, revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

/**
 * Beat 2 (2.6s–5.4s): Crisp reveal — Meet WriterMD. Fast. Local. Built for AI.
 */
export const WhyScene2Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoIn = spring({ frame: frame - 2, fps, config: SPRING_CRISP });
  const titleIn = revealProgress(frame, 18, 22);
  const pillsIn = [
    revealProgress(frame, 44, 18),
    revealProgress(frame, 60, 18),
    revealProgress(frame, 76, 18),
  ];

  const PILLARS = ['Fast', 'Local-first', 'AI-ready'] as const;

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
            transform: `translateY(${interpolate(logoIn, [0, 1], [60, 0])}px) scale(${interpolate(logoIn, [0, 1], [0.88, 1])})`,
          }}
        >
          <LogoTile size={140} radius={32} />
        </div>

        <div style={{ marginTop: 28 }}>
          <ClipLine progress={titleIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 84,
                fontWeight: 700,
                letterSpacing: '-0.048em',
                lineHeight: 1.02,
                color: LIGHT_THEME.text,
              }}
            >
              Meet <span style={{ color: LIGHT_THEME.brand[600] }}>WriterMD.</span>
            </div>
          </ClipLine>
        </div>

        <div style={{ display: 'flex', gap: 14, marginTop: 32 }}>
          {PILLARS.map((word, idx) => (
            <div
              key={word}
              style={{
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: idx === 2 ? LIGHT_THEME.brand[600] : LIGHT_THEME.brand[50],
                border: `1px solid ${idx === 2 ? LIGHT_THEME.brand[600] : LIGHT_THEME.brand[200]}`,
                fontFamily: FONTS.mono,
                fontSize: 17,
                fontWeight: 600,
                color: idx === 2 ? '#FFFFFF' : LIGHT_THEME.brand[600],
                opacity: pillsIn[idx],
                transform: `translateY(${(1 - pillsIn[idx]) * 14}px)`,
              }}
            >
              {word}
            </div>
          ))}
        </div>
      </div>
    </Stage>
  );
};
