import React from 'react';
import { TOKENS } from '../tokens';

interface AppCanvasProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Pure frameless WriterMD app viewport.
 * Strictly NO browser tabs, NO URL bar, NO macOS traffic-light dots.
 */
export const AppCanvas: React.FC<AppCanvasProps> = ({ children, style }) => {
  return (
    <div
      style={{
        backgroundColor: TOKENS.surface,
        border: `1px solid ${TOKENS.border}`,
        borderRadius: 14,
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
