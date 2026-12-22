import React from 'react';
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EASE_OUT_EXPO } from '../../motion';
import { FONTS, LIGHT_THEME, MCP_TOTAL_FRAMES } from '../mcpTheme';

export function revealProgress(frame: number, start: number, duration = 28) {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
}

export const PaperBackdrop: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, MCP_TOTAL_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: LIGHT_THEME.bg,
        position: 'relative',
        overflow: 'hidden',
        fontFamily: FONTS.sans,
      }}
    >
      {/* Subtle architectural dot grid matching WriterMD clean studio aesthetic */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(109, 63, 224, 0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 960,
          height: 960,
          borderRadius: '50%',
          left: 140 + drift * 120,
          top: -220 - drift * 40,
          background:
            'radial-gradient(circle, rgba(130, 87, 245, 0.14) 0%, rgba(251, 250, 253, 0) 68%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 780,
          height: 780,
          borderRadius: '50%',
          right: -40 - drift * 90,
          bottom: -240,
          background:
            'radial-gradient(circle, rgba(158, 126, 255, 0.11) 0%, rgba(251, 250, 253, 0) 70%)',
          pointerEvents: 'none',
        }}
      />
      {children}
    </div>
  );
};

export const Stage: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...style,
    }}
  >
    {children}
  </div>
);

export const ClipLine: React.FC<{
  progress: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ progress, children, style }) => (
  <div style={{ overflow: 'hidden' }}>
    <div
      style={{
        transform: `translateY(${(1 - progress) * 108}%)`,
        opacity: interpolate(progress, [0, 0.2], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        ...style,
      }}
    >
      {children}
    </div>
  </div>
);

export const LogoTile: React.FC<{ size: number; radius?: number }> = ({
  size,
  radius,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: radius ?? Math.round(size * 0.22),
      backgroundColor: LIGHT_THEME.surface,
      border: `1px solid ${LIGHT_THEME.border}`,
      boxShadow:
        '0 28px 70px -20px rgba(109, 63, 224, 0.26), 0 8px 22px -10px rgba(27, 22, 38, 0.08)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: size * 0.14,
      flexShrink: 0,
    }}
  >
    <Img
      src={staticFile('logo.png')}
      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
    />
  </div>
);

export const EyebrowPill: React.FC<{
  text: string;
  style?: React.CSSProperties;
}> = ({ text, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      fontFamily: FONTS.mono,
      fontSize: 14,
      fontWeight: 600,
      letterSpacing: '0.09em',
      textTransform: 'uppercase',
      color: LIGHT_THEME.brand[600],
      backgroundColor: LIGHT_THEME.brand[50],
      border: `1px solid ${LIGHT_THEME.brand[200]}`,
      borderRadius: 999,
      padding: '7px 14px',
      ...style,
    }}
  >
    <span
      style={{
        width: 7,
        height: 7,
        borderRadius: '50%',
        backgroundColor: LIGHT_THEME.brand[500],
      }}
    />
    {text}
  </div>
);
