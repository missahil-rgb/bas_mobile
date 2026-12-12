import '@/global.css';
import { Platform } from 'react-native';

/**
 * ============================================================================
 * CENTRAL APP BRAND COLOR
 * Change PRIMARY_COLOR below to any hex color to re-theme the entire app.
 * All shades, tints, borders, and alpha variants derive automatically.
 * ============================================================================
 */
export const PRIMARY_COLOR = '#F97316';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) {
    return { r: 249, g: 115, b: 22 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const wA = 1 - weightB;
  return rgbToHex(
    a.r * wA + b.r * weightB,
    a.g * wA + b.g * weightB,
    a.b * wA + b.b * weightB
  );
}

const isDefaultOrange = PRIMARY_COLOR.trim().toUpperCase() === '#F97316';
const PRIMARY_RGB = hexToRgb(PRIMARY_COLOR);

/**
 * Returns `rgba(r, g, b, alpha)` for the active PRIMARY_COLOR.
 */
export function primaryAlpha(alpha: number): string {
  return `rgba(${PRIMARY_RGB.r}, ${PRIMARY_RGB.g}, ${PRIMARY_RGB.b}, ${alpha})`;
}

const PRIMARY_DARK = isDefaultOrange
  ? '#EA580C'
  : mixHex(PRIMARY_COLOR, '#000000', 0.14);
const PRIMARY_LIGHT = isDefaultOrange
  ? '#FB923C'
  : mixHex(PRIMARY_COLOR, '#FFFFFF', 0.25);
const PRIMARY_DEEP = isDefaultOrange
  ? '#C2410C'
  : mixHex(PRIMARY_COLOR, '#000000', 0.28);
const PRIMARY_BG = isDefaultOrange
  ? '#FFF7ED'
  : mixHex(PRIMARY_COLOR, '#FFFFFF', 0.94);
const PRIMARY_BORDER = isDefaultOrange
  ? '#FFEDD5'
  : mixHex(PRIMARY_COLOR, '#FFFFFF', 0.85);
const PRIMARY_TINT = isDefaultOrange
  ? '#FFFAF5'
  : mixHex(PRIMARY_COLOR, '#FFFFFF', 0.97);

export const Brand = {
  orange: PRIMARY_COLOR,
  darkOrange: PRIMARY_DARK,
  lightOrange: PRIMARY_LIGHT,
  deepOrange: PRIMARY_DEEP,
  orangeBg: PRIMARY_BG,
  orangeBorder: PRIMARY_BORDER,
  orangeTint: PRIMARY_TINT,
  navy: '#0f172a',
  navyCard: '#1e293b',
  slate: '#64748b',
  slateLight: '#94a3b8',
  slateDark: '#334155',
  light: '#f8fafc',
  white: '#ffffff',
  green: '#22c55e',
  greenLight: '#dcfce7',
  red: '#ef4444',
  redLight: '#fee2e2',
  yellow: '#eab308',
  border: '#e2e8f0',
  inputBg: '#f8fafc',
};

export const Colors = {
  light: {
    text: '#0f172a',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
    background: '#f8fafc',
    surface: '#ffffff',
    card: '#ffffff',
    cardAlt: '#f1f5f9',
    cardBorder: '#f1f5f9',
    border: '#e2e8f0',
    inputBg: '#f1f5f9',
    inputBorder: '#e2e8f0',
    tabBarBg: '#ffffff',
    tabBarBorder: '#f1f5f9',
    headerBg: '#ffffff',
    headerBorder: '#f1f5f9',
    primary: PRIMARY_COLOR,
    primaryDark: PRIMARY_DARK,
    primaryLight: PRIMARY_BG,
  },
  dark: {
    text: '#ffffff',
    textSecondary: '#a3a3a3',
    textMuted: '#737373',
    background: '#000000',
    surface: '#121212',
    card: '#141414',
    cardAlt: '#1c1c1c',
    cardBorder: '#262626',
    border: '#262626',
    inputBg: '#181818',
    inputBorder: '#2e2e2e',
    tabBarBg: '#000000',
    tabBarBorder: '#1c1c1c',
    headerBg: '#000000',
    headerBorder: '#1c1c1c',
    primary: PRIMARY_COLOR,
    primaryDark: PRIMARY_DARK,
    primaryLight: primaryAlpha(0.15),
  },
};

export type ThemeColors = {
  [K in keyof typeof Colors.light]: string;
};
export type ThemeColor = keyof ThemeColors;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 480;
