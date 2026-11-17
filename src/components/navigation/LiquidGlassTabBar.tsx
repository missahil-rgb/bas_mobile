// Breadcrumb: bas_mobile/src/components/navigation/LiquidGlassTabBar.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { hapticFeedback } from '../../utils/haptics';

export interface TabRoute {
  key: string;
  name: string;
  params?: Record<string, any>;
}

export interface TabDescriptor {
  options: {
    title?: string;
    tabBarLabel?: string | ((props: any) => React.ReactNode);
    tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
    tabBarBadge?: string | number;
    tabBarButton?: (props: any) => React.ReactNode;
    tabBarItemStyle?: any;
    tabBarStyle?: any;
    tabBarAccessibilityLabel?: string;
    tabBarButtonTestID?: string;
    href?: any;
  };
}

export interface LiquidGlassTabBarProps {
  state: any;
  descriptors: any;
  emitter?: any;
  navigateToTab?: (routeKey: string) => void;
  navigation?: any;
  insets?: any;
}

export const LiquidGlassTabBar: React.FC<LiquidGlassTabBarProps> = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  navigation,
  insets: propInsets,
}) => {
  const { theme, isDark } = useTheme();
  const contextInsets = useSafeAreaInsets();
  const insets = propInsets || contextInsets;

  // If the current route explicitly requested to hide the tab bar (e.g. secondary sub-screens), don't render
  const currentRoute = state.routes[state.index];
  const currentOptions = descriptors[currentRoute.key]?.options;
  const tabBarStyle = currentOptions?.tabBarStyle as any;
  if (tabBarStyle?.display === 'none') {
    return null;
  }

  // Filter only visible navigation tabs (Home, Tasks, Calendar, Chat, Settings)
  const visibleRoutes = state.routes.filter((route: TabRoute) => {
    const { options } = descriptors[route.key];
    if (options.tabBarButton && typeof options.tabBarButton === 'function') {
      const btnResult = options.tabBarButton({} as any);
      if (btnResult === null) return false;
    }
    if ((options.tabBarItemStyle as any)?.display === 'none') return false;
    if ((options as any).href === null) return false;
    return true;
  });

  const bottomInset = Platform.OS === 'web'
    ? (insets.bottom > 0 ? insets.bottom + 6 : 14)
    : Math.max(insets.bottom, 12);

  // Check if native liquid glass is supported on iOS 18+
  let liquidGlassSupported = false;
  try {
    liquidGlassSupported = Platform.OS === 'ios' && isLiquidGlassAvailable();
  } catch {
    liquidGlassSupported = false;
  }

  // Cross-browser & cross-device backdrop filter style
  const webGlassBackdropStyle: ViewStyle = Platform.OS === 'web'
    ? ({
      backdropFilter: 'blur(24px) saturate(180%)',
      WebkitBackdropFilter: 'blur(24px) saturate(180%)',
    } as any)
    : {};

  const webDropletBackdropStyle: ViewStyle = Platform.OS === 'web'
    ? ({
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
    } as any)
    : {};

  return (
    <View
      style={[
        styles.dockWrapper,
        {
          bottom: bottomInset,
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.dockInnerWrapper} pointerEvents="box-none">
        {/* Outer Shadow Container (Without overflow: hidden so Android elevation shadow is never clipped!) */}
        <View style={styles.dockShadowChassis}>
          {/* Inner Glass Container (With overflow: hidden for smooth rounded pill clipping) */}
          <View
            style={[
              styles.dockGlassContent,
              {
                backgroundColor: isDark
                  ? 'rgba(15, 23, 42, 0.88)'
                  : 'rgba(255, 255, 255, 0.90)',
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(255, 255, 255, 0.78)',
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.30)'
                  : 'rgba(255, 255, 255, 0.98)',
              },
              webGlassBackdropStyle,
            ]}
          >
            {/* Native Liquid Glass Layer (when on iOS 18+) */}
            {liquidGlassSupported ? (
              <GlassView
                style={StyleSheet.absoluteFill}
                glassEffectStyle="regular"
                colorScheme={isDark ? 'dark' : 'light'}
              />
            ) : null}

            {/* Ambient Top Specular Light Reflection */}
            <View
              style={[
                styles.specularSheen,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.20)'
                    : 'rgba(255, 255, 255, 0.95)',
                },
              ]}
              pointerEvents="none"
            />

            {/* Tab Items Row */}
            <View style={styles.tabsRow}>
              {visibleRoutes.map((route: TabRoute) => {
                const { options } = descriptors[route.key];
                const isFocused = state.index === state.routes.indexOf(route);

                const rawLabel =
                  options.tabBarLabel !== undefined
                    ? options.tabBarLabel
                    : options.title !== undefined
                      ? options.title
                      : route.name;
                const label = typeof rawLabel === 'string' ? rawLabel : route.name;

                const color = isFocused
                  ? Brand.orange
                  : isDark
                    ? '#94a3b8'
                    : '#64748b';

                // Resolve Icon
                let iconElement: React.ReactNode = null;
                if (options.tabBarIcon) {
                  iconElement = options.tabBarIcon({
                    focused: isFocused,
                    color,
                    size: 20,
                  });
                } else {
                  let iconName: keyof typeof Feather.glyphMap = 'circle';
                  if (route.name === 'index') iconName = 'home';
                  else if (route.name === 'tasks') iconName = 'check-square';
                  else if (route.name === 'calendar') iconName = 'calendar';
                  else if (route.name === 'chat') iconName = 'message-square';
                  else if (route.name === 'settings') iconName = 'settings';
                  iconElement = <Feather name={iconName} size={20} color={color} />;
                }

                const badge = options.tabBarBadge;

                const onPress = () => {
                  // Haptic feedback on every tab press (iOS & Android)
                  hapticFeedback.selection();

                  // Prevent duplicate navigation if already focused
                  if (isFocused) return;

                  let isPrevented = false;
                  if (emitter?.emit) {
                    const event = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    isPrevented = !!event?.defaultPrevented;
                  } else if (navigation?.emit) {
                    const event = navigation.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    isPrevented = !!event?.defaultPrevented;
                  }

                  if (!isFocused && !isPrevented) {
                    if (navigateToTab) {
                      navigateToTab(route.key);
                    } else if (navigation?.navigate) {
                      navigation.navigate(route.name, route.params);
                    }
                  }
                };

                const onLongPress = () => {
                  hapticFeedback.medium();

                  if (emitter?.emit) {
                    emitter.emit({
                      type: 'tabLongPress',
                      target: route.key,
                    });
                  } else if (navigation?.emit) {
                    navigation.emit({
                      type: 'tabLongPress',
                      target: route.key,
                    });
                  }
                };

                return (
                  <TouchableOpacity
                    key={route.key}
                    accessibilityRole="button"
                    accessibilityState={isFocused ? { selected: true } : {}}
                    accessibilityLabel={options.tabBarAccessibilityLabel || label}
                    testID={options.tabBarButtonTestID}
                    onPress={onPress}
                    onLongPress={onLongPress}
                    style={[
                      styles.tabButton,
                      Platform.OS === 'web'
                        ? ({ outline: 'none', userSelect: 'none' } as any)
                        : null,
                    ]}
                    activeOpacity={0.8}
                  >
                    {/* Active Liquid Glass Droplet Bubble (matching Image 2) */}
                    {isFocused && (
                      <View
                        style={[
                          styles.activeDropletBubble,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.16)'
                              : 'rgba(255, 255, 255, 0.95)',
                            borderColor: isDark
                              ? 'rgba(255, 255, 255, 0.22)'
                              : 'rgba(255, 255, 255, 0.98)',
                            borderTopColor: isDark
                              ? 'rgba(255, 255, 255, 0.35)'
                              : 'rgba(255, 255, 255, 1)',
                          },
                          webDropletBackdropStyle,
                        ]}
                      />
                    )}

                    <View style={styles.iconContainer}>
                      {iconElement}
                      {badge !== undefined && badge !== null && (
                        <View style={styles.badgePill}>
                          <Text style={styles.badgeText}>{String(badge)}</Text>
                        </View>
                      )}
                    </View>

                    <Text
                      style={[
                        styles.tabLabel,
                        {
                          color,
                          fontWeight: isFocused ? '800' : '600',
                        },
                      ]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dockWrapper: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as any,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  dockInnerWrapper: {
    width: '100%',
    maxWidth: 500,
    paddingHorizontal: 14,
  },
  dockShadowChassis: {
    height: 66,
    borderRadius: 33,
    // Outer shadow container: NO overflow: 'hidden' so Android elevation shadow is never clipped!
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 18,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
      },
    }),
  },
  dockGlassContent: {
    flex: 1,
    borderRadius: 33,
    borderWidth: 1.2,
    borderTopWidth: 1.6,
    overflow: 'hidden',
    position: 'relative',
  },
  specularSheen: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.85,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 4,
  },
  activeDropletBubble: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 2,
    right: 2,
    borderRadius: 28,
    borderWidth: 1.2,
    borderTopWidth: 1.5,
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(249, 115, 22, 0.3)',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.16,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 3px 8px rgba(249, 115, 22, 0.15)',
      },
    }),
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: 0.1,
    marginTop: 2.5,
  },
  badgePill: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: Brand.orange,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
});
