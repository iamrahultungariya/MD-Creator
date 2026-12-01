import React from 'react';
import { LIGHT_THEME } from '../theme';

export const StudioBackdrop: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: LIGHT_THEME.bg,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Subtle architectural dot grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(${LIGHT_THEME.borderStrong} 1px, transparent 1px)`,
          backgroundSize: '32px 32px',
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      />

      {/* Soft ambient violet glow */}
      <div
        style={{
          position: 'absolute',
          width: 1400,
          height: 900,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(ellipse at center, rgba(130, 87, 245, 0.07) 0%, rgba(251, 250, 253, 0) 68%)',
          pointerEvents: 'none',
        }}
      />

      {children}
    </div>
  );
};
