import React from 'react';
import { FONTS, LIGHT_THEME } from '../theme';

interface WindowFrameProps {
  children: React.ReactNode;
  url?: string;
  width?: number;
  height?: number;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({
  children,
  url = 'writermd.vercel.app',
  width = 1560,
  height = 900,
}) => {
  return (
    <div
      style={{
        width,
        height,
        backgroundColor: LIGHT_THEME.surface,
        borderRadius: 20,
        border: `1px solid ${LIGHT_THEME.border}`,
        boxShadow:
          '0 30px 90px -20px rgba(27, 22, 38, 0.14), 0 8px 24px -8px rgba(130, 87, 245, 0.08)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Minimal browser/app chrome */}
      <div
        style={{
          height: 44,
          backgroundColor: LIGHT_THEME.elevated,
          borderBottom: `1px solid ${LIGHT_THEME.border}`,
          display: 'flex',
          alignItems: 'center',
          padding: '0 18px',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <div
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              backgroundColor: '#E7E3F0',
            }}
          />
          <div
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              backgroundColor: '#E7E3F0',
            }}
          />
          <div
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              backgroundColor: '#E7E3F0',
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            fontFamily: FONTS.mono,
            fontSize: 13,
            color: LIGHT_THEME.muted,
            backgroundColor: LIGHT_THEME.surface,
            padding: '4px 16px',
            borderRadius: 8,
            border: `1px solid ${LIGHT_THEME.border}`,
          }}
        >
          {url}
        </div>
      </div>

      {/* Viewport content */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: LIGHT_THEME.surface,
        }}
      >
        {children}
      </div>
    </div>
  );
};
