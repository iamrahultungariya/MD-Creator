import React, { createContext, useContext } from 'react';
import type { LiveBlockContextValue, LiveBlockTheme } from './types';

const LiveBlockContext = createContext<LiveBlockContextValue>({
  theme: 'light',
});

interface LiveBlockProviderProps {
  theme: LiveBlockTheme;
  onUpdateFenceSource?: (language: string, previousRaw: string, nextRaw: string) => void;
  children: React.ReactNode;
}

export const LiveBlockProvider: React.FC<LiveBlockProviderProps> = ({
  theme,
  onUpdateFenceSource,
  children,
}) => {
  return (
    <LiveBlockContext.Provider value={{ theme, onUpdateFenceSource }}>
      {children}
    </LiveBlockContext.Provider>
  );
};

export function useLiveBlockContext(): LiveBlockContextValue {
  return useContext(LiveBlockContext);
}
