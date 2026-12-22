import React from 'react';
import { HardDrive, Lock, WifiOff } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CRISP } from '../../motion';
import { ClipLine, EyebrowPill, revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

const PROOF_CARDS = [
  {
    title: 'Works offline',
    desc: 'Write anywhere, even with zero internet.',
    Icon: WifiOff,
  },
  {
    title: 'Private by default',
    desc: 'Your notes live inside your browser, not someone’s server.',
    Icon: Lock,
  },
  {
    title: 'Export anytime',
    desc: 'Take your work out as Markdown, PDF, DOCX, or HTML.',
    Icon: HardDrive,
  },
] as const;

/**
 * Beat 4 (8.6s–11.8s): Reason 02 — Local-first ownership & privacy.
 */
export const WhyScene4Privacy: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = revealProgress(frame, 4, 22);

  return (
    <Stage>
      <div
        style={{
          width: 1420,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 44,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 16,
          }}
        >
          <div style={{ opacity: headerIn }}>
            <EyebrowPill text="02 · Ownership" />
          </div>
          <ClipLine progress={headerIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 72,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: 1.04,
                color: LIGHT_THEME.text,
              }}
            >
              Your docs stay <span style={{ color: LIGHT_THEME.brand[600] }}>on your device.</span>
            </div>
          </ClipLine>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, width: '100%' }}>
          {PROOF_CARDS.map((card, idx) => {
            const enter = spring({
              frame: frame - (24 + idx * 14),
              fps,
              config: SPRING_CRISP,
            });
            const Icon = card.Icon;
            return (
              <div
                key={card.title}
                style={{
                  borderRadius: 18,
                  backgroundColor: LIGHT_THEME.surface,
                  border: `1.5px solid ${LIGHT_THEME.border}`,
                  boxShadow: '0 18px 44px -26px rgba(27, 22, 38, 0.14)',
                  padding: '32px 30px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  opacity: interpolate(enter, [0, 0.3, 1], [0, 0.9, 1]),
                  transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    backgroundColor: LIGHT_THEME.brand[50],
                    border: `1px solid ${LIGHT_THEME.brand[200]}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: LIGHT_THEME.brand[600],
                  }}
                >
                  <Icon size={22} strokeWidth={2.1} />
                </div>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 26,
                    fontWeight: 600,
                    letterSpacing: '-0.025em',
                    color: LIGHT_THEME.text,
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 18,
                    lineHeight: 1.45,
                    color: LIGHT_THEME.muted,
                  }}
                >
                  {card.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};
