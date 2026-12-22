import React from 'react';
import { TOKENS } from '../tokens';

interface AppCanvasProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Pure frameless WriterMD Lifetime studio viewport.
 * No browser chrome, no traffic-light dots, ultra-clean 1px hairline border + layered depth shadow.
 */
export const AppCanvas: React.FC<AppCanvasProps> = ({ children, style }) => {
  return (
    <div
      style={{
        backgroundColor: TOKENS.surface,
        border: `1px solid ${TOKENS.border}`,
        borderRadius: 16,
        boxShadow: TOKENS.shadow.canvas,
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
