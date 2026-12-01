import { loadFont as loadGeist } from '@remotion/google-fonts/Geist';
import { loadFont as loadGeistMono } from '@remotion/google-fonts/GeistMono';

const geist = loadGeist('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const geistMono = loadGeistMono('normal', {
  weights: ['400', '500', '600'],
  subsets: ['latin'],
});

export const FONTS = {
  sans: geist.fontFamily,
  mono: geistMono.fontFamily,
};

/**
 * Light-first theme tokens extracted directly from MD Writer (src/index.css).
 */
export const LIGHT_THEME = {
  bg: '#FBFAFD',
  surface: '#FFFFFF',
  elevated: '#F3F0F9',
  subtle: '#F0EDF6',
  border: '#E7E3F0',
  borderStrong: '#D4CEE2',
  text: '#1B1626',
  textSecondary: '#484157',
  muted: '#6B6480',
  textSubtle: '#9A93AD',
  brand: {
    50: '#F6F3FF',
    100: '#ECE6FF',
    200: '#D9CDFF',
    400: '#9E7EFF',
    500: '#8257F5',
    600: '#6D3FE0',
    700: '#5A2FBF',
  },
} as const;

export const VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInFrames: 1800, // 30s @ 60fps
} as const;
