import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { EASE_OUT_EXPO, fadeUp } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const PillarsOutroScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Phase A: Pillars (frames 0..175)
  const pillarsOpacity = interpolate(frame, [0, 20, 155, 178], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Phase B: Final Logo + CTA Lockup (frames 175..360)
  const outroLogo = fadeUp(frame, 182, 26, 16);
  const outroTitle = fadeUp(frame, 194, 26, 14);
  const outroUrl = fadeUp(frame, 208, 26, 12);

  return (
    <StudioBackdrop>
      {/* Pillars Beat */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pillarsOpacity,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            fontFamily: FONTS.sans,
            fontSize: 44,
            fontWeight: 600,
            letterSpacing: '-0.025em',
            color: LIGHT_THEME.text,
          }}
        >
          <span>Zero Lag</span>
          <span style={{ color: LIGHT_THEME.brand[500] }}>•</span>
          <span>Pure Privacy</span>
          <span style={{ color: LIGHT_THEME.brand[500] }}>•</span>
          <span>Built for Focus</span>
        </div>
      </div>

      {/* Outro Lockup */}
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
            ...outroLogo,
            width: 108,
            height: 108,
            borderRadius: 26,
            backgroundColor: LIGHT_THEME.surface,
            border: `1px solid ${LIGHT_THEME.border}`,
            boxShadow:
              '0 20px 50px -12px rgba(130, 87, 245, 0.2), 0 6px 16px -4px rgba(27, 22, 38, 0.06)',
            padding: 14,
            marginBottom: 28,
          }}
        >
          <Img
            src={staticFile('logo.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              borderRadius: 16,
            }}
          />
        </div>

        <div
          style={{
            ...outroTitle,
            fontFamily: FONTS.sans,
            fontSize: 64,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: LIGHT_THEME.text,
          }}
        >
          MD Writer
        </div>

        <div
          style={{
            ...outroUrl,
            marginTop: 22,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 500,
              color: LIGHT_THEME.surface,
              backgroundColor: LIGHT_THEME.brand[500],
              padding: '12px 28px',
              borderRadius: 999,
              boxShadow: '0 8px 24px -4px rgba(130, 87, 245, 0.35)',
            }}
          >
            writermd.vercel.app
          </span>
        </div>
      </div>
    </StudioBackdrop>
  );
};
