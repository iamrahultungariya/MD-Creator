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
 * Exact light-theme design tokens sourced directly from WriterMD:
 * - src/index.css (:root variables + @theme Electric Violet ramp)
 * - src/pages/PricingPage.tsx (stage canvas #FBFAFD)
 */
export const TOKENS = {
  canvas: '#FBFAFD',
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  elevated: '#FAFAFA',
  subtle: '#F5F5F5',
  border: '#E5E5E5',
  borderSubtle: '#F0F0F0',
  borderStrong: '#D4D4D4',
  text: '#171717',
  textSecondary: '#404040',
  muted: '#737373',
  textSubtle: '#A3A3A3',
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
  diff: {
    addBg: '#ECFDF5',
    addBorder: '#A7F3D0',
    addText: '#065F46',
    delBg: '#FEF2F2',
    delBorder: '#FECACA',
    delText: '#991B1B',
  },
  amber: {
    bg: '#FFFBEB',
    border: '#FDE68A',
    text: '#92400E',
  },
  emerald: {
    bg: '#ECFDF5',
    border: '#A7F3D0',
    text: '#047857',
    dot: '#10B981',
  },
  shadow: {
    canvas: '0 28px 80px -24px rgba(23, 23, 23, 0.12), 0 8px 24px -10px rgba(109, 63, 224, 0.08)',
    card: '0 14px 34px -18px rgba(23, 23, 23, 0.14), 0 2px 8px -2px rgba(23, 23, 23, 0.05)',
    modal: '0 24px 64px -18px rgba(23, 23, 23, 0.22), 0 8px 20px -8px rgba(23, 23, 23, 0.08)',
    brandBtn: '0 10px 24px -10px rgba(109, 63, 224, 0.55)',
  },
} as const;

export const APP_VERSION_LABEL = 'v4.1.0';
export const APP_URL = 'writermd.vercel.app';

export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_CAMERA = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);

export const SPRING_CRISP = {
  damping: 24,
  stiffness: 220,
  mass: 0.72,
} as const;

export const SPRING_SMOOTH = {
  damping: 28,
  stiffness: 135,
  mass: 0.92,
} as const;

export const SPRING_LOGO = {
  damping: 26,
  stiffness: 118,
  mass: 0.95,
} as const;
