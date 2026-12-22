import { loadFont as loadGeist } from '@remotion/google-fonts/Geist';
import { loadFont as loadGeistMono } from '@remotion/google-fonts/GeistMono';
import { loadFont as loadLiterata } from '@remotion/google-fonts/Literata';
import { Easing } from 'remotion';

const geist = loadGeist('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const geistMono = loadGeistMono('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const literata = loadLiterata('normal', {
  weights: ['400', '500', '600'],
  subsets: ['latin'],
});

export const FONTS = {
  sans: geist.fontFamily,
  mono: geistMono.fontFamily,
  serif: literata.fontFamily,
} as const;

/**
 * Refined light-mode prestige palette anchored in WriterMD's #FBFAFD canvas,
 * Electric Violet brand ramp, obsidian primary controls, and restrained warm gold accents.
 */
export const TOKENS = {
  canvas: '#FBFAFD',
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  elevated: '#F9F8FC',
  subtle: '#F4F2F8',
  border: '#E6E2EE',
  borderSubtle: '#F1EEF7',
  borderStrong: '#D3CCE0',
  text: '#14111C',
  textSecondary: '#3E384D',
  muted: '#706880',
  textSubtle: '#9B93AA',
  brand: {
    50: '#F6F3FF',
    100: '#ECE6FF',
    200: '#D9CDFF',
    300: '#BDA8FF',
    400: '#9E7EFF',
    500: '#8257F5',
    600: '#6D3FE0',
    700: '#5A2FBF',
    800: '#46258F',
    900: '#2F1A63',
    950: '#1C0F3D',
  },
  gold: {
    50: '#FFFBF2',
    100: '#FEF3D7',
    200: '#FDE4A8',
    400: '#D9A441',
    600: '#A67519',
    text: '#7C530E',
  },
  diff: {
    addBg: '#ECFDF5',
    addBorder: '#A7F3D0',
    addText: '#065F46',
    delBg: '#FEF2F2',
    delBorder: '#FECACA',
    delText: '#991B1B',
  },
  emerald: {
    bg: '#ECFDF5',
    border: '#A7F3D0',
    text: '#047857',
    dot: '#10B981',
  },
  blue: {
    bg: '#EFF6FF',
    border: '#BFDBFE',
    text: '#1D4ED8',
  },
  shadow: {
    canvas:
      '0 42px 110px -32px rgba(20, 17, 28, 0.16), 0 14px 36px -14px rgba(109, 63, 224, 0.12), 0 0 0 1px rgba(255, 255, 255, 0.85) inset',
    card:
      '0 20px 46px -22px rgba(20, 17, 28, 0.18), 0 4px 12px -4px rgba(20, 17, 28, 0.06)',
    modal:
      '0 32px 84px -24px rgba(20, 17, 28, 0.24), 0 10px 26px -10px rgba(109, 63, 224, 0.14)',
    brandBtn:
      '0 14px 32px -12px rgba(109, 63, 224, 0.62), 0 2px 6px -1px rgba(109, 63, 224, 0.24)',
    obsidianBtn:
      '0 14px 30px -12px rgba(20, 17, 28, 0.45), 0 2px 6px -1px rgba(20, 17, 28, 0.18)',
  },
} as const;

export const LIFETIME_PRICE = '₹2,799';
export const CLOUD_STORAGE_GB = '1 GB';
export const LAUNCH_CODE = 'WINTER20';
export const APP_URL = 'writermd.vercel.app';
export const PUBLISHED_URL = 'writermd.vercel.app/p/q4-roadmap';

export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_CAMERA = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);
export const EASE_SILK = Easing.bezier(0.25, 0.8, 0.25, 1);

export const SPRING_CRISP = {
  damping: 26,
  stiffness: 240,
  mass: 0.68,
} as const;

export const SPRING_SMOOTH = {
  damping: 30,
  stiffness: 128,
  mass: 0.94,
} as const;

export const SPRING_LOGO = {
  damping: 28,
  stiffness: 112,
  mass: 0.98,
} as const;

export const SPRING_SETTLE = {
  damping: 22,
  stiffness: 165,
  mass: 0.82,
} as const;
