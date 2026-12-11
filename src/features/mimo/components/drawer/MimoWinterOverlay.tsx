import React, { useId } from 'react';

interface SnowFlakeSpec {
  left: string;
  duration: string;
  delay: string;
  swayDuration: string;
  reverse?: boolean;
  size: number;
  layer: 'far' | 'mid' | 'near';
}

const DRAWER_SNOWFLAKES: SnowFlakeSpec[] = [
  { left: '7%', duration: '15.2s', delay: '-3.1s', swayDuration: '4.8s', size: 10, layer: 'far' },
  { left: '21%', duration: '16.4s', delay: '-9.4s', swayDuration: '5.3s', reverse: true, size: 12, layer: 'far' },
  { left: '44%', duration: '14.6s', delay: '-5.2s', swayDuration: '4.5s', size: 9, layer: 'far' },
  { left: '68%', duration: '17.1s', delay: '-11.8s', swayDuration: '5.1s', reverse: true, size: 11, layer: 'far' },
  { left: '89%', duration: '15.8s', delay: '-2.6s', swayDuration: '4.9s', size: 10, layer: 'far' },

  { left: '12%', duration: '11.4s', delay: '-1.7s', swayDuration: '3.6s', reverse: true, size: 3.5, layer: 'mid' },
  { left: '29%', duration: '12.6s', delay: '-6.8s', swayDuration: '4.0s', size: 4, layer: 'mid' },
  { left: '38%', duration: '10.9s', delay: '-4.1s', swayDuration: '3.4s', reverse: true, size: 3, layer: 'mid' },
  { left: '56%', duration: '12.2s', delay: '-8.5s', swayDuration: '3.8s', size: 4, layer: 'mid' },
  { left: '74%', duration: '11.8s', delay: '-2.9s', swayDuration: '3.5s', reverse: true, size: 3.5, layer: 'mid' },
  { left: '93%', duration: '12.9s', delay: '-7.2s', swayDuration: '4.1s', size: 3.5, layer: 'mid' },

  { left: '16%', duration: '9.4s', delay: '-2.4s', swayDuration: '3.1s', size: 12, layer: 'near' },
  { left: '51%', duration: '10.1s', delay: '-5.9s', swayDuration: '3.4s', reverse: true, size: 14, layer: 'near' },
  { left: '81%', duration: '9.7s', delay: '-1.2s', swayDuration: '3.2s', size: 11, layer: 'near' },
];

/**
 * Full-drawer frosted winter backdrop: ambient edge vignette, 4-corner ice ferns,
 * and a single GPU-composited 3-layer snowfall across the drawer height.
 */
export const MimoDrawerWinterBackdrop: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const fernId = `mimo-fern-${uid}`;
  const bokehId = `mimo-bokeh-${uid}`;
  const topFrostId = `mimo-top-frost-${uid}`;
  const leftFrostId = `mimo-left-frost-${uid}`;
  const bottomFrostId = `mimo-bot-frost-${uid}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0 select-none"
    >
      {/* Subtle Frost Vignette & Corner Ice Ferns */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 490 900"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-90 dark:opacity-100"
      >
        <defs>
          <linearGradient id={topFrostId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={bottomFrostId} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#93C5FD" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={leftFrostId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.25" />
            <stop offset="40%" stopColor="#93C5FD" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={bokehId} cx="45%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#BAE6FD" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </radialGradient>
          <g id={fernId} stroke="currentColor" strokeLinecap="round" fill="none">
            <path d="M0,0 Q18,-14 44,-34 M10,-8 L13,-22 M18,-14 L32,-14 M26,-20 L28,-32 M33,-25 L44,-24" strokeWidth="0.9" opacity="0.5" />
            <path d="M0,0 Q26,-6 58,-14 M16,-4 L24,-12 M28,-7 L38,-2 M40,-9 L48,-16" strokeWidth="0.8" opacity="0.4" />
            <path d="M0,0 Q8,-22 18,-48 M5,-16 L14,-22 M9,-26 L3,-34 M13,-36 L21,-40" strokeWidth="0.8" opacity="0.38" />
          </g>
        </defs>

        <rect x="0" y="0" width="490" height="90" fill={`url(#${topFrostId})`} />
        <rect x="0" y="810" width="490" height="90" fill={`url(#${bottomFrostId})`} />
        <rect x="0" y="0" width="42" height="900" fill={`url(#${leftFrostId})`} />

        <g className="text-sky-400/70 dark:text-sky-200/75">
          <use href={`#${fernId}`} transform="translate(2, 898) scale(1.15)" />
          <use href={`#${fernId}`} transform="translate(488, 898) scale(-1.15, 1.15)" />
          <use href={`#${fernId}`} transform="translate(4, 4) scale(0.9, -0.85)" opacity="0.7" />
          <use href={`#${fernId}`} transform="translate(486, 4) scale(-0.9, -0.85)" opacity="0.7" />
        </g>
      </svg>

      {/* Unified Full-Height 3-Layer Snowfall */}
      {DRAWER_SNOWFLAKES.map((flake, idx) => (
        <div
          key={idx}
          style={{ left: flake.left, top: 0 }}
          className="absolute"
        >
          <div
            className="mimo-drawer-snow-fall"
            style={
              {
                '--d': flake.duration,
                '--delay': flake.delay,
              } as React.CSSProperties
            }
          >
            <div
              className={flake.reverse ? 'mimo-drawer-snow-sway-rev' : 'mimo-drawer-snow-sway'}
              style={{ '--sd': flake.swayDuration } as React.CSSProperties}
            >
              {flake.layer === 'far' && (
                <div
                  style={{ width: flake.size, height: flake.size }}
                  className="rounded-full bg-sky-300/35 dark:bg-sky-100/25 blur-[1.5px]"
                />
              )}
              {flake.layer === 'mid' && (
                <div
                  style={{ width: flake.size, height: flake.size }}
                  className="rounded-full bg-sky-400/55 dark:bg-sky-100/65"
                />
              )}
              {flake.layer === 'near' && (
                <svg
                  width={flake.size}
                  height={flake.size}
                  viewBox="-6 -6 12 12"
                  className="text-sky-500/60 dark:text-sky-100/75"
                >
                  <g stroke="currentColor" strokeLinecap="round" fill="none">
                    <line x1="0" y1="-5" x2="0" y2="5" strokeWidth="0.85" />
                    <line x1="-4.33" y1="-2.5" x2="4.33" y2="2.5" strokeWidth="0.85" />
                    <line x1="-4.33" y1="2.5" x2="4.33" y2="-2.5" strokeWidth="0.85" />
                    <path d="M-1.3,-3.6 L0,-2.4 L1.3,-3.6 M-1.3,3.6 L0,2.4 L1.3,3.6" strokeWidth="0.6" />
                    <circle cx="0" cy="0" r="0.85" fill="currentColor" stroke="none" />
                  </g>
                </svg>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Sculpted snow trim & translucent icicles for the MimoDrawerHeader bottom border.
 */
export const MimoHeaderIcicleTrim: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const icicleBodyId = `mimo-hdr-icicle-${uid}`;
  const icicleSpecId = `mimo-hdr-spec-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 490 22"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 -bottom-[17px] w-full h-[18px] z-20"
    >
      <defs>
        <linearGradient id={icicleBodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F0F9FF" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={icicleSpecId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Subtle frost ridge along header divider */}
      <path
        d="M0,1 C45,2 95,0.5 145,1.5 C210,2.5 290,0.8 360,1.6 C420,2.2 460,1 490,1.5 L490,0 L0,0 Z"
        fill="#E0F2FE"
        opacity="0.7"
      />

      {/* Left icicle cluster */}
      <path d="M18,1 C19.2,7 20.5,13 21.8,16 C23,12.5 24,7 25,1 Z" fill={`url(#${icicleBodyId})`} />
      <path d="M20.2,1.5 L21.7,14.5" stroke={`url(#${icicleSpecId})`} strokeWidth="0.9" strokeLinecap="round" />

      <path d="M28,1 C28.8,5 29.6,8.5 30.4,10.5 C31.2,8 31.8,5 32.5,1 Z" fill={`url(#${icicleBodyId})`} opacity="0.85" />

      <path d="M40,1 C41.4,9 43,16 44.5,20 C46,15.5 47.4,9 48.8,1 Z" fill={`url(#${icicleBodyId})`} />
      <path d="M42.5,1.5 L44.4,18.2" stroke={`url(#${icicleSpecId})`} strokeWidth="1.05" strokeLinecap="round" />

      {/* Center-right subtle icicles */}
      <path d="M168,1 C168.7,5 169.3,8 170,10 C170.7,8 171.3,5 172,1 Z" fill={`url(#${icicleBodyId})`} opacity="0.7" />
      <path d="M432,1 C433.1,6.5 434.2,11.5 435.3,14 C436.4,11 437.4,6.5 438.4,1 Z" fill={`url(#${icicleBodyId})`} opacity="0.88" />
      <path d="M446,1 C447.3,8.5 448.8,15 450.2,18.5 C451.7,14.5 453,8.5 454.3,1 Z" fill={`url(#${icicleBodyId})`} />
      <path d="M448.4,1.5 L450.1,16.8" stroke={`url(#${icicleSpecId})`} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Lightweight corner ice-fern & snow-sparkle overlay for popovers and hero cards.
 */
export const MimoCornerFrostAccents: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const fernId = `mimo-pop-fern-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0 text-sky-400/55 dark:text-sky-200/45"
    >
      <defs>
        <g id={fernId} stroke="currentColor" strokeLinecap="round" fill="none">
          <path d="M0,0 Q10,-8 24,-20 M6,-5 L8,-13 M11,-8 L19,-8 M15,-12 L16,-19" strokeWidth="0.7" opacity="0.6" />
          <path d="M0,0 Q15,-4 34,-9 M10,-3 L15,-8 M18,-5 L24,-1" strokeWidth="0.6" opacity="0.45" />
        </g>
      </defs>
      <use href={`#${fernId}`} transform="translate(2, 158) scale(1)" />
      <use href={`#${fernId}`} transform="translate(238, 158) scale(-1, 1)" />
      <use href={`#${fernId}`} transform="translate(2, 2) scale(0.8, -0.8)" opacity="0.7" />
      <use href={`#${fernId}`} transform="translate(238, 2) scale(-0.8, -0.8)" opacity="0.7" />
      <g fill="currentColor" opacity="0.55">
        <circle cx="18" cy="14" r="0.8" />
        <circle cx="222" cy="18" r="0.7" />
        <circle cx="24" cy="144" r="0.7" />
        <circle cx="216" cy="146" r="0.8" />
      </g>
    </svg>
  );
};
