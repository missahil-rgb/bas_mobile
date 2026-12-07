// Breadcrumb: bas_mobile/src/components/staff/chat/ChatTechWallpaper.tsx

import React from 'react';
import { View, StyleSheet, Platform, UIManager } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface ChatTechWallpaperProps {
  isDark: boolean;
}

let cachedSvgMod: typeof import('react-native-svg') | null | undefined;

function getSvgModule(): typeof import('react-native-svg') | null {
  if (cachedSvgMod !== undefined) {
    return cachedSvgMod;
  }
  try {
    if (Platform.OS !== 'web') {
      const hasSvg =
        typeof UIManager?.hasViewManagerConfig === 'function'
          ? UIManager.hasViewManagerConfig('RNSVGSvgView') ||
            UIManager.hasViewManagerConfig('RNSVGSvgViewAndroid') ||
            UIManager.hasViewManagerConfig('RNSVGPath')
          : true;
      if (!hasSvg) {
        cachedSvgMod = null;
        return null;
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedSvgMod = require('react-native-svg') as typeof import('react-native-svg');
    return cachedSvgMod;
  } catch {
    cachedSvgMod = null;
    return null;
  }
}

const TILE_SIZE = 180;

export const ChatTechWallpaper: React.FC<ChatTechWallpaperProps> = React.memo(
  ({ isDark }) => {
    const bgColor = isDark ? '#0e0e0e' : '#F5F2ED';
    const strokeColor = isDark
      ? 'rgba(255, 255, 255, 0.055)'
      : 'rgba(15, 23, 42, 0.055)';

    const svgMod = getSvgModule();

    if (!svgMod) {
      // Lightweight vector icon grid fallback if native SVG view is absent
      const fallbackColor = isDark
        ? 'rgba(255, 255, 255, 0.04)'
        : 'rgba(15, 23, 42, 0.045)';
      const icons: React.ComponentProps<typeof MaterialCommunityIcons>['name'][] =
        [
          'code-tags',
          'memory',
          'console',
          'cloud-outline',
          'database-outline',
          'cog-outline',
          'vector-polyline',
          'chip',
        ];
      return (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]}
          pointerEvents="none"
        >
          <View style={styles.fallbackGrid}>
            {Array.from({ length: 48 }).map((_, idx) => (
              <View key={idx} style={styles.fallbackCell}>
                <MaterialCommunityIcons
                  name={icons[idx % icons.length]}
                  size={20}
                  color={fallbackColor}
                />
              </View>
            ))}
          </View>
        </View>
      );
    }

    const { Svg, Defs, Pattern, Rect, G, Path, Circle, Ellipse } = svgMod;

    return (
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]}
        pointerEvents="none"
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id="basTechPattern"
              patternUnits="userSpaceOnUse"
              width={TILE_SIZE}
              height={TILE_SIZE}
            >
              {/* 1. Code Brackets </> */}
              <G
                transform="translate(14, 16) rotate(-10)"
                stroke={strokeColor}
                strokeWidth={1.35}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Path d="M7 4 L1 10 L7 16" />
                <Path d="M17 4 L23 10 L17 16" />
                <Path d="M14 2 L10 18" />
              </G>

              {/* 2. Circuit Trace */}
              <G
                transform="translate(76, 12) rotate(8)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Path d="M2 12 H10 L14 6 H24" />
                <Path d="M10 12 L15 18 H22" />
                <Circle cx="2" cy="12" r="2" />
                <Circle cx="26" cy="6" r="2" />
                <Circle cx="24" cy="18" r="2" />
              </G>

              {/* 3. Terminal Window */}
              <G
                transform="translate(132, 22) rotate(12)"
                stroke={strokeColor}
                strokeWidth={1.3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Rect x="0" y="0" width="24" height="18" rx="3" />
                <Path d="M0 5 H24" />
                <Path d="M5 10 L9 12.5 L5 15" />
                <Path d="M11 15 H17" />
              </G>

              {/* 4. Cloud */}
              <G
                transform="translate(26, 72) rotate(6)"
                stroke={strokeColor}
                strokeWidth={1.3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Path d="M6 16 H20 A4 4 0 0 0 20.5 8.1 A6 6 0 0 0 9 6.5 A4.5 4.5 0 0 0 6 16 Z" />
              </G>

              {/* 5. Microchip */}
              <G
                transform="translate(86, 68) rotate(-8)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Rect x="5" y="5" width="14" height="14" rx="2" />
                <Rect x="9" y="9" width="6" height="6" rx="1" />
                <Path d="M9 1 V5 M15 1 V5 M9 19 V23 M15 19 V23 M1 9 H5 M1 15 H5 M19 9 H23 M19 15 H23" />
              </G>

              {/* 6. Database Cylinder */}
              <G
                transform="translate(142, 82) rotate(-12)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Ellipse cx="10" cy="4" rx="8" ry="3" />
                <Path d="M2 4 V16 C2 17.7 5.6 19 10 19 C14.4 19 18 17.7 18 16 V4" />
                <Path d="M2 10 C2 11.7 5.6 13 10 13 C14.4 13 18 11.7 18 10" />
              </G>

              {/* 7. Gear */}
              <G
                transform="translate(18, 130) rotate(14)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Circle cx="11" cy="11" r="3.5" />
                <Path d="M11 2 V4.5 M11 17.5 V20 M2 11 H4.5 M17.5 11 H20 M4.6 4.6 L6.4 6.4 M15.6 15.6 L17.4 17.4 M17.4 4.6 L15.6 6.4 M6.4 15.6 L4.6 17.4" />
                <Circle cx="11" cy="11" r="6.8" />
              </G>

              {/* 8. Secondary Terminal & Circuit Accent */}
              <G
                transform="translate(82, 132) rotate(-10)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Path d="M5 4 L1 9 L5 14" />
                <Path d="M15 4 L19 9 L15 14" />
                <Circle cx="10" cy="9" r="1.5" />
              </G>

              <G
                transform="translate(134, 138) rotate(5)"
                stroke={strokeColor}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <Path d="M2 8 H12 L16 3 H24" />
                <Circle cx="2" cy="8" r="1.8" />
                <Circle cx="25" cy="3" r="1.8" />
              </G>
            </Pattern>
          </Defs>

          <Rect width="100%" height="100%" fill="url(#basTechPattern)" />
        </Svg>
      </View>
    );
  }
);

ChatTechWallpaper.displayName = 'ChatTechWallpaper';

const styles = StyleSheet.create({
  fallbackGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignContent: 'space-around',
    padding: 12,
  },
  fallbackCell: {
    width: '25%',
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
