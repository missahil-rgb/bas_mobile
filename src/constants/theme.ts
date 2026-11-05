import '@/global.css';
import { Platform } from 'react-native';

export const Brand = {
  orange: '#F97316',
  darkOrange: '#EA580C',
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
} as const;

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
    primary: '#F97316',
    primaryDark: '#EA580C',
    primaryLight: '#fff7ed',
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
    primary: '#F97316',
    primaryDark: '#EA580C',
    primaryLight: 'rgba(249, 115, 22, 0.15)',
  },
} as const;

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
