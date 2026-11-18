// Breadcrumb: bas_mobile/src/components/staff/home/HomeGradientBackground.tsx

import React, { useMemo } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';

interface HomeGradientBackgroundProps {
  isDark?: boolean;
  style?: StyleProp<ViewStyle>;
}

// 33-step linear color stops computed to match the exact aesthetic of the home gradient palette
// Light Mode: Top #FFE9CF (soft light orange / peach) -> Mid #FFF6EB (warm cream) -> Bottom #FFFFFF (pure white)
const LIGHT_GRADIENT_STOPS = [
  '#ffe9cf', '#ffead1', '#ffebd3', '#ffebd4', '#ffecd6', '#ffedd8',
  '#ffeeda', '#ffefdb', '#fff0dd', '#fff0df', '#fff1e1', '#fff2e2',
  '#fff3e4', '#fff4e6', '#fff4e8', '#fff5e9', '#fff6eb', '#fff7ec',
  '#fff7ee', '#fff8ef', '#fff8f0', '#fff9f1', '#fff9f3', '#fffaf4',
  '#fffbf5', '#fffbf6', '#fffcf8', '#fffcf9', '#fffdfa', '#fffdfb',
  '#fffefd', '#fffefe', '#ffffff',
];

// Dark Mode: Top #1F1611 (warm dark amber) -> Mid #16171F (deep charcoal tint) -> Bottom #0F172A (dark slate)
const DARK_GRADIENT_STOPS = [
  '#1f1611', '#1e1612', '#1e1613', '#1d1614', '#1d1615', '#1c1615',
  '#1c1616', '#1b1617', '#1b1718', '#1a1719', '#19171a', '#19171b',
  '#18171c', '#18171c', '#17171d', '#17171e', '#16171f', '#161720',
  '#151720', '#151721', '#141722', '#141722', '#131723', '#131724',
  '#131725', '#121725', '#121726', '#111727', '#111727', '#101728',
  '#101729', '#0f1729', '#0f172a',
];

/**
 * Pure code vector gradient background.
 * Replaces direct bitmap images (home-gradient-bg.png & home-gradient-bg-dark.png)
 * to completely eliminate bitmap scaling lag, decoding delays, and screen flicker glitches.
 */
export const HomeGradientBackground: React.FC<HomeGradientBackgroundProps> = ({
  isDark: propIsDark,
  style,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const isDark = propIsDark !== undefined ? propIsDark : themeIsDark;

  // In dark mode, completely remove the gradient background per user request
  if (isDark) {
    return null;
  }

  const stops = LIGHT_GRADIENT_STOPS;

  return (
    <View
      style={[styles.container, style]}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no"
    >
      {stops.map((color, index) => (
        <View
          key={index}
          style={[styles.slice, { backgroundColor: color }]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: -1,
  },
  slice: {
    flex: 1,
  },
});
