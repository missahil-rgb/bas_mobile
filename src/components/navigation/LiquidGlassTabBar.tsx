// Breadcrumb: bas_mobile/src/components/navigation/LiquidGlassTabBar.tsx

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ViewStyle,
  Animated,
  Easing,
  PanResponder,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { hapticFeedback } from '../../utils/haptics';

const CRM_ROUTE_NAMES = [
  'leads',
  'opportunities',
  'contacts',
  'followups',
  'proposals',
  'activities',
];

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
  const { isDark } = useTheme();
  const contextInsets = useSafeAreaInsets();
  const insets = propInsets || contextInsets;
  const { subscribe, resetTabBar, getIsVisible } = useTabBarScroll();

  const currentRoute = state.routes[state.index];
  const isCrmMode = CRM_ROUTE_NAMES.includes(currentRoute?.name);

  // Scroll-aware dock visibility animation (60fps native driver translateY + opacity)
  const dockVisibleAnim = useRef(
    new Animated.Value(getIsVisible() ? 1 : 0)
  ).current;
  const [isDockInteractive, setIsDockInteractive] = useState<boolean>(() =>
    getIsVisible()
  );

  useEffect(() => {
    const syncVisibility = (visible: boolean) => {
      setIsDockInteractive(visible);
      Animated.timing(dockVisibleAnim, {
        toValue: visible ? 1 : 0,
        duration: visible ? 220 : 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    };
    return subscribe(syncVisibility);
  }, [subscribe, dockVisibleAnim]);

  // Always show dock smoothly when switching tabs or routes
  useEffect(() => {
    resetTabBar();
  }, [currentRoute?.key, resetTabBar]);

  const bottomInset = Platform.OS === 'web'
    ? (insets.bottom > 0 ? insets.bottom + 6 : 14)
    : Math.max(insets.bottom, 12);

  const hideTranslateDistance = 66 + bottomInset + 28;
  const dockTranslateY = dockVisibleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [hideTranslateDistance, 0],
  });

  const currentOptions = currentRoute?.key
    ? descriptors[currentRoute.key]?.options
    : undefined;
  const tabBarStyle = currentOptions?.tabBarStyle as any;
  const shouldHideTabBar = !isCrmMode && tabBarStyle?.display === 'none';

  // Filter visible routes based on active module:
  // When inside CRM module -> display CRM page tabs
  // When outside CRM module -> display normal bottom tabs
  const visibleRoutes = useMemo(() => {
    if (isCrmMode) {
      return state.routes.filter((route: TabRoute) =>
        CRM_ROUTE_NAMES.includes(route.name)
      );
    }

    return state.routes.filter((route: TabRoute) => {
      if (CRM_ROUTE_NAMES.includes(route.name)) return false;
      const descriptor = descriptors[route.key];
      if (!descriptor) return false;
      const { options } = descriptor;
      if (options.tabBarButton && typeof options.tabBarButton === 'function') {
        const btnResult = options.tabBarButton({} as any);
        if (btnResult === null) return false;
      }
      if ((options.tabBarItemStyle as any)?.display === 'none') return false;
      if ((options as any).href === null) return false;
      return true;
    });
  }, [state.routes, descriptors, isCrmMode]);

  const activeVisibleIndex = visibleRoutes.findIndex(
    (r: TabRoute) => r.key === currentRoute?.key || r.name === currentRoute?.name
  );

  const lastValidIndexRef = useRef(activeVisibleIndex >= 0 ? activeVisibleIndex : 0);
  if (activeVisibleIndex >= 0) {
    lastValidIndexRef.current = activeVisibleIndex;
  }
  const currentIndex = activeVisibleIndex >= 0 ? activeVisibleIndex : lastValidIndexRef.current;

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

  // Row measurement for calculating exact pixel offsets
  const tabsRowRef = useRef<any>(null);
  const rowWidthRef = useRef(0);
  const rowPageXRef = useRef(0);
  const [rowWidth, setRowWidth] = useState(0);

  const measureRow = useCallback(() => {
    tabsRowRef.current?.measure((_x: number, _y: number, width: number, _height: number, pageX: number) => {
      if (width > 0) {
        rowWidthRef.current = width;
        rowPageXRef.current = pageX;
        setRowWidth((prev) => (Math.abs(prev - width) > 1 ? width : prev));
      }
    });
  }, []);

  // Animation values for the fluid liquid droplet bubble
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleX = useRef(new Animated.Value(1)).current;
  const isDraggingRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const prevIsCrmModeRef = useRef(isCrmMode);

  // Recalculate droplet position smoothly when switching between CRM mode and normal tabs
  useEffect(() => {
    if (prevIsCrmModeRef.current !== isCrmMode) {
      prevIsCrmModeRef.current = isCrmMode;
      hasInitializedRef.current = false;
    }
  }, [isCrmMode]);

  const totalTabs = visibleRoutes.length;
  const effectiveWidth = Math.max(0, rowWidth - 8);
  const tabWidth = totalTabs > 0 ? effectiveWidth / totalTabs : 0;

  // Reusable tab navigation trigger
  const navigateToRoute = useCallback(
    (targetRoute: TabRoute) => {
      if (targetRoute.key === currentRoute?.key) return;

      hapticFeedback.selection();

      let isPrevented = false;
      if (emitter?.emit) {
        const event = emitter.emit({
          type: 'tabPress',
          target: targetRoute.key,
          canPreventDefault: true,
        });
        isPrevented = !!event?.defaultPrevented;
      } else if (navigation?.emit) {
        const event = navigation.emit({
          type: 'tabPress',
          target: targetRoute.key,
          canPreventDefault: true,
        });
        isPrevented = !!event?.defaultPrevented;
      }

      if (!isPrevented) {
        if (navigateToTab) {
          navigateToTab(targetRoute.key);
        } else if (navigation?.navigate) {
          navigation.navigate(targetRoute.name, targetRoute.params);
        }
      }
    },
    [currentRoute?.key, emitter, navigation, navigateToTab]
  );

  // Smooth fluid spring animation when tab changes
  useEffect(() => {
    if (tabWidth > 0 && totalTabs > 0 && currentIndex >= 0) {
      const targetX = currentIndex * tabWidth;

      if (!hasInitializedRef.current) {
        translateX.setValue(targetX);
        hasInitializedRef.current = true;
        return;
      }

      if (isDraggingRef.current) return;

      Animated.parallel([
        Animated.spring(translateX, {
          toValue: targetX,
          damping: 18,
          mass: 0.8,
          stiffness: 170,
          overshootClamping: false,
          restDisplacementThreshold: 0.5,
          restSpeedThreshold: 0.5,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.sequence([
          Animated.timing(scaleX, {
            toValue: 1.10,
            duration: 85,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.spring(scaleX, {
            toValue: 1.0,
            damping: 14,
            stiffness: 220,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ]).start();
    }
  }, [currentIndex, tabWidth, totalTabs, scaleX, translateX]);

  // Swipe / Scrub Gesture across the tab bar dock
  const currentHoverIndexRef = useRef(currentIndex);

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy)
        );
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy)
        );
      },
      onPanResponderGrant: () => {
        isDraggingRef.current = true;
        currentHoverIndexRef.current = currentIndex;
        measureRow();
      },
      onPanResponderMove: (evt) => {
        const numTabs = visibleRoutes.length;
        const currentWidth = rowWidthRef.current || rowWidth;
        if (numTabs <= 0 || currentWidth <= 0) return;

        const innerWidth = Math.max(1, currentWidth - 8);
        const tWidth = innerWidth / numTabs;

        const fallbackPageX = Math.max(
          14,
          (Dimensions.get('window').width - currentWidth) / 2
        );
        const originX = rowPageXRef.current > 0 ? rowPageXRef.current : fallbackPageX;
        const touchX = evt.nativeEvent.pageX - originX - 4;

        const targetIndex = Math.max(
          0,
          Math.min(Math.floor(touchX / tWidth), numTabs - 1)
        );

        if (targetIndex !== currentHoverIndexRef.current) {
          currentHoverIndexRef.current = targetIndex;
          hapticFeedback.selection();
        }

        // Real-time track finger clamped inside dock
        const clampedBubbleX = Math.max(
          0,
          Math.min(touchX - tWidth / 2, (numTabs - 1) * tWidth)
        );
        translateX.setValue(clampedBubbleX);
      },
      onPanResponderRelease: (_, gestureState) => {
        isDraggingRef.current = false;
        const numTabs = visibleRoutes.length;
        const currentWidth = rowWidthRef.current || rowWidth;
        if (numTabs <= 0 || currentWidth <= 0) return;

        const innerWidth = Math.max(1, currentWidth - 8);
        const tWidth = innerWidth / numTabs;

        let finalIndex = currentHoverIndexRef.current;

        // Quick flick velocity detection
        if (Math.abs(gestureState.vx) > 0.4) {
          if (gestureState.vx > 0.4 && currentIndex < numTabs - 1) {
            finalIndex = Math.min(currentIndex + 1, numTabs - 1);
          } else if (gestureState.vx < -0.4 && currentIndex > 0) {
            finalIndex = Math.max(currentIndex - 1, 0);
          }
        }

        finalIndex = Math.max(0, Math.min(finalIndex, numTabs - 1));

        // Animate bubble into final slot
        const targetX = finalIndex * tWidth;
        Animated.spring(translateX, {
          toValue: targetX,
          damping: 18,
          mass: 0.8,
          stiffness: 170,
          useNativeDriver: Platform.OS !== 'web',
        }).start();

        // Open the swiped-to tab page
        const targetRoute = visibleRoutes[finalIndex];
        if (targetRoute) {
          navigateToRoute(targetRoute);
        }
      },
      onPanResponderTerminate: () => {
        isDraggingRef.current = false;
        const numTabs = visibleRoutes.length;
        const currentWidth = rowWidthRef.current || rowWidth;
        if (numTabs > 0 && currentWidth > 0) {
          const tWidth = Math.max(1, currentWidth - 8) / numTabs;
          Animated.spring(translateX, {
            toValue: currentIndex * tWidth,
            damping: 18,
            stiffness: 170,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        }
      },
    });
  }, [visibleRoutes, currentIndex, rowWidth, navigateToRoute, translateX, measureRow]);

  // If the current route explicitly requested to hide the tab bar (e.g. secondary sub-screens), don't render
  // (Placed after all hooks so hook call counts remain identical across route transitions.)
  if (shouldHideTabBar) {
    return null;
  }

  return (
    <View
      style={[
        styles.dockWrapper,
        {
          bottom: bottomInset,
        },
      ]}
      pointerEvents={isDockInteractive ? 'box-none' : 'none'}
    >
      <Animated.View
        style={[
          styles.dockInnerWrapper,
          {
            opacity: dockVisibleAnim,
            transform: [{ translateY: dockTranslateY }],
          },
        ]}
        pointerEvents={isDockInteractive ? 'box-none' : 'none'}
      >
        {/* Outer Shadow Container (Without overflow: hidden so Android elevation shadow is never clipped!) */}
        <View style={styles.dockShadowChassis}>
          {/* Inner Glass Container (With overflow: hidden for smooth rounded pill clipping) */}
          <View
            style={[
              styles.dockGlassContent,
              {
                backgroundColor: isDark
                  ? 'rgba(20, 20, 20, 0.94)'
                  : 'rgba(255, 255, 255, 0.90)',
                borderColor: isDark
                  ? '#262626'
                  : 'rgba(255, 255, 255, 0.78)',
                borderTopColor: isDark
                  ? '#262626'
                  : 'rgba(255, 255, 255, 0.98)',
                borderTopWidth: isDark ? 1.2 : 1.6,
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

            {/* Ambient Top Specular Light Reflection (hidden in dark mode to remove gradient sheen) */}
            {!isDark && (
              <View
                style={[
                  styles.specularSheen,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  },
                ]}
                pointerEvents="none"
              />
            )}

            {/* Tab Items Row with Animated Sliding Droplet & Swipe Gesture */}
            <View
              ref={tabsRowRef}
              collapsable={false}
              style={styles.tabsRow}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - rowWidthRef.current) > 1) {
                  rowWidthRef.current = w;
                  setRowWidth(w);
                  measureRow();
                }
              }}
              {...panResponder.panHandlers}
            >
              {/* Fluid Animated Sliding Liquid Glass Droplet Bubble */}
              {tabWidth > 0 && (
                <Animated.View
                  style={[
                    styles.activeDropletBubble,
                    {
                      left: 6,
                      width: Math.max(0, tabWidth - 4),
                      opacity: rowWidth > 0 ? 1 : 0,
                      transform: [
                        { translateX },
                        { scaleX },
                      ],
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(255, 255, 255, 0.95)',
                      borderColor: isDark
                        ? '#333333'
                        : 'rgba(255, 255, 255, 0.98)',
                      borderTopColor: isDark
                        ? '#333333'
                        : 'rgba(255, 255, 255, 1)',
                      borderTopWidth: isDark ? 1.2 : 1.5,
                    },
                    webDropletBackdropStyle,
                  ]}
                  pointerEvents="none"
                />
              )}

              {visibleRoutes.map((route: TabRoute, index: number) => {
                const { options } = descriptors[route.key];
                const isFocused = currentIndex === index;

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
                const iconSize = totalTabs >= 6 ? 18 : 20;

                if (options.tabBarIcon) {
                  iconElement = options.tabBarIcon({
                    focused: isFocused,
                    color,
                    size: iconSize,
                  });
                } else {
                  let iconName: keyof typeof Feather.glyphMap = 'circle';
                  if (route.name === 'index') iconName = 'home';
                  else if (route.name === 'tasks') iconName = 'check-square';
                  else if (route.name === 'calendar') iconName = 'calendar';
                  else if (route.name === 'chat') iconName = 'message-square';
                  else if (route.name === 'settings') iconName = 'settings';
                  else if (route.name === 'leads') iconName = 'target';
                  else if (route.name === 'opportunities') iconName = 'trending-up';
                  else if (route.name === 'contacts') iconName = 'book-open';
                  else if (route.name === 'followups') iconName = 'phone-call';
                  else if (route.name === 'proposals') iconName = 'file-text';
                  else if (route.name === 'activities') iconName = 'activity';
                  iconElement = <Feather name={iconName} size={iconSize} color={color} />;
                }

                const badge = options.tabBarBadge;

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
                    onPress={() => navigateToRoute(route)}
                    onLongPress={onLongPress}
                    style={[
                      styles.tabButton,
                      Platform.OS === 'web'
                        ? ({ outline: 'none', userSelect: 'none' } as any)
                        : null,
                    ]}
                    activeOpacity={0.8}
                  >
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
                          fontSize: totalTabs >= 6 ? 9 : 10,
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
      </Animated.View>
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
    position: 'relative',
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 4,
    zIndex: 2,
  },
  activeDropletBubble: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    borderRadius: 28,
    borderWidth: 1.2,
    zIndex: 1,
    ...Platform.select({
      ios: {
        shadowColor: primaryAlpha(0.3),
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.16,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: `0 3px 8px ${primaryAlpha(0.15)}`,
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
