import React from 'react';
import {
  FileText,
  Gauge,
  Keyboard,
  ShieldCheck,
} from 'lucide-react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { fadeUp, SPRING_SMOOTH } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

const BentoCard: React.FC<{
  delay: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - delay,
    fps,
    config: SPRING_SMOOTH,
  });

  const opacity = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        backgroundColor: LIGHT_THEME.surface,
        border: `1px solid ${LIGHT_THEME.border}`,
        borderRadius: 24,
        padding: 32,
        boxShadow:
          '0 12px 36px -12px rgba(27, 22, 38, 0.08), 0 2px 8px -2px rgba(27, 22, 38, 0.04)',
        opacity,
        transform: `translateY(${(1 - progress) * 24}px) scale(${0.97 + progress * 0.03})`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const BentoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const headerStyle = fadeUp(frame, 4, 24, 16);

  return (
    <StudioBackdrop>
      <div
        style={{
          width: 1480,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
        }}
      >
        {/* Header */}
        <div
          style={{
            ...headerStyle,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                color: LIGHT_THEME.brand[600],
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: 8,
              }}
            >
              Built for Everyday Writing
            </div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 48,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: LIGHT_THEME.text,
              }}
            >
              Speed, privacy, and clean output.
            </div>
          </div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              color: LIGHT_THEME.muted,
            }}
          >
            Light &amp; Dark Themes Included
          </div>
        </div>

        {/* 2-row asymmetric Bento Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.15fr 0.85fr 1fr',
            gridTemplateRows: '290px 290px',
            gap: 22,
          }}
        >
          {/* Card 1: 60fps Performance (spans 1 col, 1 row) */}
          <BentoCard delay={14}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: LIGHT_THEME.brand[50],
                  border: `1px solid ${LIGHT_THEME.brand[200]}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: LIGHT_THEME.brand[600],
                }}
              >
                <Gauge size={22} />
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  color: LIGHT_THEME.brand[600],
                  backgroundColor: LIGHT_THEME.brand[50],
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                60 FPS LOCKED
              </span>
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: 600,
                  color: LIGHT_THEME.text,
                  letterSpacing: '-0.02em',
                }}
              >
                Zero-lag editing
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 18,
                  color: LIGHT_THEME.muted,
                  marginTop: 8,
                  lineHeight: 1.45,
                }}
              >
                Responsive typing and live split preview with no input delay.
              </div>
            </div>
          </BentoCard>

          {/* Card 2: Pure Privacy */}
          <BentoCard
            delay={22}
            style={{
              backgroundColor: LIGHT_THEME.elevated,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: LIGHT_THEME.surface,
                border: `1px solid ${LIGHT_THEME.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: LIGHT_THEME.text,
              }}
            >
              <ShieldCheck size={22} />
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: 600,
                  color: LIGHT_THEME.text,
                  letterSpacing: '-0.02em',
                }}
              >
                Local-first privacy
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 18,
                  color: LIGHT_THEME.textSecondary,
                  marginTop: 8,
                  lineHeight: 1.45,
                }}
              >
                Documents live in your browser. Zero forced cloud lock-in.
              </div>
            </div>
          </BentoCard>

          {/* Card 3: Cropped 4K Documents Preview (spans 2 rows) */}
          <BentoCard
            delay={30}
            style={{
              gridRow: '1 / span 2',
              padding: 0,
              position: 'relative',
            }}
          >
            <div style={{ padding: '28px 28px 16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <FileText size={20} color={LIGHT_THEME.brand[600]} />
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    color: LIGHT_THEME.muted,
                  }}
                >
                  WORKSPACE LIBRARY
                </span>
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 26,
                  fontWeight: 600,
                  color: LIGHT_THEME.text,
                  letterSpacing: '-0.02em',
                }}
              >
                Organized documents
              </div>
            </div>
            <div
              style={{
                flex: 1,
                margin: '0 20px 20px',
                borderRadius: 14,
                border: `1px solid ${LIGHT_THEME.border}`,
                overflow: 'hidden',
                backgroundColor: LIGHT_THEME.bg,
              }}
            >
              <Img
                src={staticFile('screen-documents.png')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'top left',
                }}
              />
            </div>
          </BentoCard>

          {/* Card 4: Keyboard Shortcuts */}
          <BentoCard delay={38}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Keyboard size={22} color={LIGHT_THEME.brand[600]} />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  color: LIGHT_THEME.muted,
                }}
              >
                SHORTCUTS
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['Ctrl + K', 'Ctrl + B', 'Ctrl + I', 'Ctrl + S'].map((k) => (
                <span
                  key={k}
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    fontWeight: 500,
                    color: LIGHT_THEME.text,
                    backgroundColor: LIGHT_THEME.elevated,
                    border: `1px solid ${LIGHT_THEME.borderStrong}`,
                    padding: '8px 14px',
                    borderRadius: 10,
                  }}
                >
                  {k}
                </span>
              ))}
            </div>

            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 20,
                fontWeight: 500,
                color: LIGHT_THEME.textSecondary,
              }}
            >
              Navigate and format without leaving the keyboard.
            </div>
          </BentoCard>

          {/* Card 5: Clean Export Formats */}
          <BentoCard delay={46}>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                color: LIGHT_THEME.muted,
              }}
            >
              EXPORT FORMATS
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['.MD', 'PDF', 'DOCX', 'HTML'].map((fmt, idx) => (
                <span
                  key={fmt}
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 16,
                    fontWeight: 600,
                    color:
                      idx === 0 ? LIGHT_THEME.surface : LIGHT_THEME.brand[600],
                    backgroundColor:
                      idx === 0
                        ? LIGHT_THEME.brand[500]
                        : LIGHT_THEME.brand[50],
                    border: `1px solid ${
                      idx === 0
                        ? LIGHT_THEME.brand[500]
                        : LIGHT_THEME.brand[200]
                    }`,
                    padding: '10px 18px',
                    borderRadius: 12,
                  }}
                >
                  {fmt}
                </span>
              ))}
            </div>

            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 20,
                fontWeight: 500,
                color: LIGHT_THEME.textSecondary,
              }}
            >
              Portable files, ready to share anywhere.
            </div>
          </BentoCard>
        </div>
      </div>
    </StudioBackdrop>
  );
};
