import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { StudioBackdrop } from '../components/StudioBackdrop';
import { EASE_OUT_EXPO, fadeUp } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();

  const line1 = fadeUp(frame, 8, 28, 22);
  const line2 = fadeUp(frame, 26, 28, 22);
  const pill = fadeUp(frame, 48, 24, 14);

  const lineWidth = interpolate(frame, [52, 84], [0, 120], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  return (
    <StudioBackdrop>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          maxWidth: 1120,
          padding: '0 64px',
        }}
      >
        <div
          style={{
            ...pill,
            fontFamily: FONTS.mono,
            fontSize: 15,
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: LIGHT_THEME.brand[600],
            backgroundColor: LIGHT_THEME.brand[50],
            border: `1px solid ${LIGHT_THEME.brand[200]}`,
            padding: '8px 18px',
            borderRadius: 999,
            marginBottom: 32,
          }}
        >
          Local-first Markdown Workspace
        </div>

        <div
          style={{
            ...line1,
            fontFamily: FONTS.sans,
            fontSize: 84,
            fontWeight: 600,
            letterSpacing: '-0.035em',
            lineHeight: 1.08,
            color: LIGHT_THEME.text,
          }}
        >
          Write in Markdown.
        </div>

        <div
          style={{
            ...line2,
            fontFamily: FONTS.sans,
            fontSize: 84,
            fontWeight: 600,
            letterSpacing: '-0.035em',
            lineHeight: 1.08,
            color: LIGHT_THEME.brand[500],
            marginTop: 8,
          }}
        >
          Keep everything local.
        </div>

        <div
          style={{
            width: lineWidth,
            height: 3,
            borderRadius: 999,
            backgroundColor: LIGHT_THEME.brand[500],
            marginTop: 40,
            opacity: 0.7,
          }}
        />
      </div>
    </StudioBackdrop>
  );
};
