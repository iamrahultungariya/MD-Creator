import React from 'react';
import { MascotState } from '../types/mimoTypes';
import { useMimoStore } from '../stores/useMimoStore';

export interface MimoAvatarProps {
  state?: MascotState;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'floating' | 'hero';
  className?: string;
  onClick?: () => void;
}

const STATE_ASSETS: Record<MascotState, string> = {
  happy: '/mimo/happy.png',
  thinking: '/mimo/thinking.png',
  excited: '/mimo/excited.png',
  typing: '/mimo/typing.png',
  sleeping: '/mimo/sleeping.png',
};

const SIZE_CLASSES = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
  floating: 'w-12 h-12 sm:w-14 sm:h-14',
  hero: 'w-24 h-24 sm:w-28 sm:h-28',
};

export const MimoAvatar: React.FC<MimoAvatarProps> = React.memo(({
  state: propState,
  size = 'md',
  className = '',
  onClick,
}) => {
  const storeState = useMimoStore((s) => (propState ? undefined : s.mascotState));
  const activeState = propState || storeState || 'happy';

  const assetSrc = STATE_ASSETS[activeState] || STATE_ASSETS.happy;

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-center justify-center select-none bg-transparent ${
        onClick ? 'cursor-pointer group' : ''
      } ${className}`}
      title={`Mimo (${activeState})`}
    >
      <div
        className={`relative ${SIZE_CLASSES[size]} flex items-center justify-center overflow-visible bg-transparent`}
      >
        <img
          src={assetSrc}
          alt={`Mimo ${activeState}`}
          className="w-full h-full object-contain select-none pointer-events-none"
          draggable={false}
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = STATE_ASSETS.happy;
            }
          }}
        />
      </div>
    </div>
  );
});
