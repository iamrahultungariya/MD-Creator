import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, SPRING_LOGO, TOKENS } from '../tokens';
import { SpecularSweep } from './motionHelpers';

const CHAPTERS = [
  { label: 'PDF & DOCX', start: SCENES.export.start, end: SCENES.export.end },
  { label: 'Cloud Sync', start: SCENES.sync.start, end: SCENES.sync.end },
  { label: 'Publishing', start: SCENES.publish.start, end: SCENES.publish.end },
  { label: 'History', start: SCENES.history.start, end: SCENES.history.end },
] as const;

/**
 * Single connected brand layer across the entire 54s film:
 * - Intro (0–180): centered logo + WriterMD + italic subtitle
 * - Hero (180–480): glides into top-left compact header; LIFETIME pill slides in top-right
 * - Scenes 3–6: subtle active chapter pill bar tracks the 4 exclusive Lifetime features
 * - Close (2880+): glides smoothly back to center
 */
export const PersistentHeader: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const introLogoRise = spring({ frame: frame - 4, fps, config: SPRING_LOGO });

  const introOpacity = interpolate(frame, [2, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const introSubOpacity = interpolate(frame, [42, 68, 170, 196], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const introSubY = interpolate(frame, [42, 68], [16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const toHeader = interpolate(frame, [SCENES.hero.start, SCENES.hero.start + 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const toCenterEnd = interpolate(frame, [SCENES.close.start + 10, SCENES.close.start + 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const headerMode = toHeader * (1 - toCenterEnd);

  const wordmarkReveal = interpolate(frame, [24, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const centerX = 960;
  const centerY = interpolate(toCenterEnd, [0, 1], [456, 310]);
  const headerX = 76;
  const headerY = 48;

  const currentX = interpolate(headerMode, [0, 1], [centerX, headerX]);
  const currentY =
    interpolate(headerMode, [0, 1], [centerY, headerY]) +
    (1 - introLogoRise) * (1 - headerMode) * 86;

  const logoSize = interpolate(headerMode, [0, 1], [88, 36]);
  const logoRadius = interpolate(headerMode, [0, 1], [22, 10]);
  const logoScale = interpolate(introLogoRise, [0, 1], [0.88, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleSize = interpolate(headerMode, [0, 1], [54, 21]);
  const titleOffsetX = interpolate(headerMode, [0, 1], [0, 48]);
  const titleOffsetY = interpolate(headerMode, [0, 1], [76, 0]);
  const titleAlignX = interpolate(headerMode, [0, 1], [-50, 0]);

  const badgeIn = interpolate(frame, [CUES.badgeIn - 10, CUES.badgeIn + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const badgeOut = interpolate(frame, [SCENES.close.start + 6, SCENES.close.start + 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const badgeOpacity = badgeIn * badgeOut;
  const badgeX = interpolate(badgeIn, [0, 1], [28, 0]);

  const chaptersOpacity =
    interpolate(frame, [SCENES.export.start + 6, SCENES.export.start + 28], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_OUT_EXPO,
    }) *
    interpolate(frame, [SCENES.close.start - 10, SCENES.close.start + 22], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_OUT_EXPO,
    });

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40 }}>
      {/* Glass top bar hairline */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 92,
          borderBottom: `1px solid ${TOKENS.border}`,
          backgroundColor: 'rgba(251, 250, 253, 0.84)',
          backdropFilter: 'blur(10px)',
          opacity: interpolate(headerMode, [0.35, 1], [0, 0.94], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      />

      {/* Active Chapter Indicator Pills (top center, scenes 3–6) */}
      {chaptersOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 48,
            transform: 'translate(-50%, -50%)',
            opacity: chaptersOpacity,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px',
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.86)',
            border: `1px solid ${TOKENS.border}`,
            boxShadow: '0 4px 16px -8px rgba(20, 17, 28, 0.12)',
          }}
        >
          {CHAPTERS.map((ch) => {
            const active = frame >= ch.start && frame < ch.end;
            const done = frame >= ch.end;
            const progress = active
              ? interpolate(frame, [ch.start, ch.end], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              : done
              ? 1
              : 0;
            return (
              <div
                key={ch.label}
                style={{
                  position: 'relative',
                  padding: '6px 14px',
                  borderRadius: 999,
                  fontFamily: FONTS.sans,
                  fontSize: 12.5,
                  fontWeight: active ? 600 : 500,
                  color: active
                    ? TOKENS.brand[700]
                    : done
                    ? TOKENS.textSecondary
                    : TOKENS.muted,
                  backgroundColor: active ? TOKENS.brand[50] : 'transparent',
                  border: active ? `1px solid ${TOKENS.brand[200]}` : '1px solid transparent',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                }}
              >
                {ch.label}
                {active && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 10,
                      right: 10,
                      bottom: 2,
                      height: 2,
                      borderRadius: 2,
                      backgroundColor: TOKENS.brand[100],
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round(progress * 100)}%`,
                        height: '100%',
                        backgroundColor: TOKENS.brand[500],
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Moving Logo + Wordmark */}
      <div
        style={{
          position: 'absolute',
          left: currentX,
          top: currentY,
          opacity: introOpacity,
          transform: `translate(${interpolate(headerMode, [0, 1], [-50, 0])}%, -50%) scale(${logoScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Subtle radial glow behind logo in centered intro/close */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 240,
            height: 240,
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(circle, rgba(130, 87, 245, 0.20) 0%, rgba(217, 164, 65, 0.08) 45%, transparent 72%)',
            opacity: 1 - headerMode,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'relative',
            width: logoSize,
            height: logoSize,
            borderRadius: logoRadius,
            backgroundColor: TOKENS.surface,
            border: `1px solid ${TOKENS.border}`,
            boxShadow:
              headerMode > 0.5
                ? '0 4px 14px -4px rgba(20, 17, 28, 0.12)'
                : '0 24px 60px -18px rgba(109, 63, 224, 0.28), 0 8px 20px -8px rgba(20, 17, 28, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: logoSize * 0.14,
          }}
        >
          <Img
            src={staticFile('logo.png')}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: headerMode < 0.01 ? '50%' : titleOffsetX,
            top: '50%',
            transform: `translate(${titleAlignX}%, calc(-50% + ${titleOffsetY}px))`,
            opacity: wordmarkReveal,
            fontFamily: FONTS.sans,
            fontSize: titleSize,
            fontWeight: 600,
            letterSpacing: '-0.032em',
            color: TOKENS.text,
            whiteSpace: 'nowrap',
            lineHeight: 1,
          }}
        >
          WriterMD
        </div>
      </div>

      {/* Intro Tagline */}
      {introSubOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 584,
            transform: `translate(-50%, ${introSubY}px)`,
            opacity: introSubOpacity,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: TOKENS.gold[50],
              border: `1px solid ${TOKENS.gold[200]}`,
              fontFamily: FONTS.mono,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: TOKENS.gold.text,
              textTransform: 'uppercase',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: TOKENS.gold[400],
              }}
            />
            Lifetime License
            <SpecularSweep frame={frame} start={58} duration={38} />
          </div>
          <div
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 29,
              fontWeight: 400,
              color: TOKENS.muted,
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
            }}
          >
            Pay once. Own the complete studio.
          </div>
        </div>
      )}

      {/* Top-right Lifetime License Badge */}
      {badgeOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            right: 76,
            top: 48,
            transform: `translate(${badgeX}px, -50%)`,
            opacity: badgeOpacity,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 14px',
            borderRadius: 999,
            backgroundColor: TOKENS.text,
            border: `1px solid rgba(255, 255, 255, 0.12)`,
            boxShadow: '0 8px 20px -10px rgba(20, 17, 28, 0.45)',
            overflow: 'hidden',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: TOKENS.gold[400],
              boxShadow: '0 0 8px rgba(217, 164, 65, 0.8)',
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 12,
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Lifetime
          </span>
          <SpecularSweep
            frame={frame}
            start={CUES.badgeIn + 8}
            duration={40}
            color="rgba(255, 255, 255, 0.25)"
          />
        </div>
      )}
    </div>
  );
};
