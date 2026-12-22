import React from 'react';
import { ArrowRight } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CRISP } from '../../motion';
import { ClipLine, LogoTile, revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

/**
 * Beat 6 (15.4s–18.0s): Punchy CTA outro.
 */
export const WhyScene6Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoIn = spring({ frame: frame - 2, fps, config: SPRING_CRISP });
  const titleIn = revealProgress(frame, 14, 22);
  const ctaIn = revealProgress(frame, 36, 20);
  const urlIn = revealProgress(frame, 52, 20);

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
            transform: `scale(${interpolate(logoIn, [0, 1], [0.88, 1])})`,
          }}
        >
          <LogoTile size={118} radius={26} />
        </div>

        <div style={{ marginTop: 28 }}>
          <ClipLine progress={titleIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 72,
                fontWeight: 700,
                letterSpacing: '-0.048em',
                lineHeight: 1.06,
                color: LIGHT_THEME.text,
              }}
            >
              Write without friction.
              <br />
              <span style={{ color: LIGHT_THEME.brand[600] }}>Own every word.</span>
            </div>
          </ClipLine>
        </div>

        <div
          style={{
            marginTop: 34,
            opacity: ctaIn,
            transform: `translateY(${(1 - ctaIn) * 16}px)`,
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
              fontSize: 21,
              fontWeight: 600,
              borderRadius: 12,
              padding: '16px 36px',
              boxShadow: '0 16px 36px -12px rgba(109, 63, 224, 0.5)',
            }}
          >
            Try WriterMD free
            <ArrowRight size={20} strokeWidth={2.4} />
          </div>
        </div>

        <div
          style={{
            marginTop: 20,
            opacity: urlIn,
            fontFamily: FONTS.mono,
            fontSize: 17,
            color: LIGHT_THEME.muted,
          }}
        >
          writermd.vercel.app
        </div>
      </div>
    </Stage>
  );
};
