import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CUES, SCENES } from '../timeline';
import {
  APP_VERSION_LABEL,
  EASE_OUT_EXPO,
  FONTS,
  SPRING_LOGO,
  TOKENS,
} from '../tokens';

/**
 * Single connected brand layer across the entire 52s film:
 *   Scene 1 (0–180):   Logo rises from bottom → center; "WriterMD" + subtitle reveal.
 *   Scene 2 (180–420): Smoothly morphs to top-left header; v4.1.0 slides in top-right.
 *   Scenes 3–6:        Pinned neatly in top-left / top-right header.
 *   Scene 7 (2700+):   Smoothly glides back to center (full circle).
 */
export const PersistentHeader: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Intro rise (0 → 44)
  const introLogoRise = spring({
    frame: frame - 4,
    fps,
    config: SPRING_LOGO,
  });

  const introOpacity = interpolate(frame, [2, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const introSubOpacity = interpolate(frame, [42, 68, 174, 198], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const introSubY = interpolate(frame, [42, 68], [16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Morph progress: 0 = centered (intro/close), 1 = top-left header
  const toHeader = interpolate(frame, [SCENES.hero.start, SCENES.hero.start + 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const toCenterEnd = interpolate(frame, [SCENES.close.start + 10, SCENES.close.start + 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const headerMode = toHeader * (1 - toCenterEnd);

  // Subtle wordmark intro reveal in Scene 1
  const wordmarkReveal = interpolate(frame, [26, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Center coordinates for Scene 1 (slightly higher than exact middle so tagline sits balanced)
  const centerX = 960;
  const centerY = interpolate(toCenterEnd, [0, 1], [468, 366]);
  // Top-left compact header coordinates
  const headerX = 76;
  const headerY = 48;

  const currentX = interpolate(headerMode, [0, 1], [centerX, headerX]);
  const currentY =
    interpolate(headerMode, [0, 1], [centerY, headerY]) +
    (1 - introLogoRise) * (1 - headerMode) * 90;

  const logoSize = interpolate(headerMode, [0, 1], [86, 36]);
  const logoRadius = interpolate(headerMode, [0, 1], [20, 9]);
  const logoScale = interpolate(introLogoRise, [0, 1], [0.88, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Wordmark layout shifts smoothly from stacked (center) to inline (header)
  const titleSize = interpolate(headerMode, [0, 1], [54, 21]);
  const titleOffsetX = interpolate(headerMode, [0, 1], [0, 48]);
  const titleOffsetY = interpolate(headerMode, [0, 1], [74, 0]);
  const titleAlignX = interpolate(headerMode, [0, 1], [-50, 0]); // percent

  // Top-right version badge slides in at Scene 2 and gently fades out in Scene 7
  const versionIn = interpolate(frame, [CUES.versionIn - 10, CUES.versionIn + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const versionOut = interpolate(frame, [SCENES.close.start + 6, SCENES.close.start + 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const versionOpacity = versionIn * versionOut;
  const versionX = interpolate(versionIn, [0, 1], [28, 0]);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40 }}>
      {/* Soft top bar hairline visible only while in compact header mode */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 92,
          borderBottom: `1px solid ${TOKENS.border}`,
          backgroundColor: 'rgba(251, 250, 253, 0.82)',
          backdropFilter: 'blur(8px)',
          opacity: interpolate(headerMode, [0.4, 1], [0, 0.92], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      />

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
        <div
          style={{
            width: logoSize,
            height: logoSize,
            borderRadius: logoRadius,
            backgroundColor: TOKENS.surface,
            border: `1px solid ${TOKENS.border}`,
            boxShadow:
              headerMode > 0.5
                ? '0 4px 12px -4px rgba(23, 23, 23, 0.1)'
                : '0 20px 50px -16px rgba(109, 63, 224, 0.24), 0 6px 18px -8px rgba(23, 23, 23, 0.08)',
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

        {/* Wordmark */}
        <div
          style={{
            position: 'absolute',
            left: headerMode < 0.01 ? '50%' : titleOffsetX,
            top: headerMode < 0.01 ? '50%' : '50%',
            transform: `translate(${titleAlignX}%, calc(-50% + ${titleOffsetY}px))`,
            opacity: wordmarkReveal,
            fontFamily: FONTS.sans,
            fontSize: titleSize,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: TOKENS.text,
            whiteSpace: 'nowrap',
            lineHeight: 1,
          }}
        >
          WriterMD
        </div>
      </div>

      {/* Scene 1 Subtitle ("A better space to write.") */}
      {introSubOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 590,
            transform: `translate(-50%, ${introSubY}px)`,
            opacity: introSubOpacity,
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 28,
            fontWeight: 400,
            color: TOKENS.muted,
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
          }}
        >
          A better space to write.
        </div>
      )}

      {/* Top-right Version Badge (v4.1.0) */}
      <div
        style={{
          position: 'absolute',
          right: 76,
          top: 48,
          transform: `translate(${versionX}px, -50%)`,
          opacity: versionOpacity,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          borderRadius: 999,
          backgroundColor: TOKENS.surface,
          border: `1px solid ${TOKENS.border}`,
          boxShadow: '0 2px 10px -4px rgba(23, 23, 23, 0.08)',
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: TOKENS.brand[500],
          }}
        />
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 13,
            fontWeight: 600,
            color: TOKENS.textSecondary,
            letterSpacing: '0.01em',
          }}
        >
          {APP_VERSION_LABEL}
        </span>
      </div>
    </div>
  );
};
