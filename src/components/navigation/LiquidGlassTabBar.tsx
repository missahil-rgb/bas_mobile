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
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import {
  DockPortal,
  DockRect,
  DockTabConfig,
  useDockCustomization,
} from '../../context/DockCustomizationContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';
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

interface RenderedCustomSlot {
  route: TabRoute;
  config?: DockTabConfig;
  key: string;
  label: string;
  iconName?: keyof typeof Feather.glyphMap;
  params?: Record<string, string>;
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
  const { portal } = useAuth();
  const {
    getSlotsForPortal,
    removeDockTab,
    isDragging,
    dragItem,
    dropPreview,
    lastPlacedEvent,
    registerDockMetrics,
    updateDockScrollOffset,
  } = useDockCustomization();
  const contextInsets = useSafeAreaInsets();
  const insets = propInsets || contextInsets;
  const { subscribe, resetTabBar, getIsVisible } = useTabBarScroll();

  const currentRoute = state.routes[state.index];
  const isCrmMode = CRM_ROUTE_NAMES.includes(currentRoute?.name);
  const activePortal: DockPortal | null =
    portal === 'admin' || portal === 'staff' || portal === 'client' ? portal : null;
  const isCustomDockMode = !isCrmMode && activePortal !== null;

  // Scroll-aware dock visibility animation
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

  // Build scrollable custom slots (when Admin/Staff) + fallback for CRM or Client mode
  const customSlots = useMemo<RenderedCustomSlot[]>(() => {
    if (isCustomDockMode && activePortal) {
      const configured = getSlotsForPortal(activePortal);
      const list: RenderedCustomSlot[] = [];
      configured.forEach((slot: DockTabConfig, idx: number) => {
        const matched = state.routes.find((r: TabRoute) => r.name === slot.routeName);
        if (matched) {
          list.push({
            route: matched,
            config: slot,
            key: `custom-${idx}-${slot.id}-${matched.key}`,
            label: slot.label,
            iconName: slot.icon,
            params: slot.params,
          });
        }
      });
      if (list.length >= 1) return list;
    }

    const fallbackRoutes: TabRoute[] = state.routes.filter((route: TabRoute) => {
      if (isCrmMode) return CRM_ROUTE_NAMES.includes(route.name);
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

    return fallbackRoutes.map((route: TabRoute): RenderedCustomSlot => {
      const options = descriptors[route.key]?.options || {};
      const rawLabel =
        options.tabBarLabel !== undefined
          ? options.tabBarLabel
          : options.title !== undefined
            ? options.title
            : route.name;
      return {
        route,
        key: route.key,
        label: typeof rawLabel === 'string' ? rawLabel : route.name,
      };
    });
  }, [isCustomDockMode, activePortal, getSlotsForPortal, state.routes, descriptors, isCrmMode]);

  const settingsRoute = useMemo<TabRoute | undefined>(
    () => (isCustomDockMode ? state.routes.find((r: TabRoute) => r.name === 'settings') : undefined),
    [isCustomDockMode, state.routes]
  );

  const isCurrentRouteInDock = useMemo(() => {
    if (settingsRoute && currentRoute?.name === 'settings') return true;
    return customSlots.some((s) => s.route.name === currentRoute?.name);
  }, [customSlots, settingsRoute, currentRoute?.name]);

  const shouldHideTabBar =
    !isCrmMode && !isCurrentRouteInDock && !isDragging && tabBarStyle?.display === 'none';

  const isSettingsActive = Boolean(settingsRoute && currentRoute?.name === 'settings');

  const activeCustomIndex = useMemo(() => {
    if (isSettingsActive) return -1;
    return customSlots.findIndex((slot) => {
      if (slot.route.key !== currentRoute?.key && slot.route.name !== currentRoute?.name) {
        return false;
      }
      if (slot.params?.tab && currentRoute?.params?.tab) {
        return slot.params.tab === currentRoute.params.tab;
      }
      return true;
    });
  }, [isSettingsActive, customSlots, currentRoute?.key, currentRoute?.name, currentRoute?.params?.tab]);

  const lastCustomIndexRef = useRef(activeCustomIndex >= 0 ? activeCustomIndex : 0);
  if (activeCustomIndex >= 0) {
    lastCustomIndexRef.current = activeCustomIndex;
  }

  // Native liquid glass support check
  let liquidGlassSupported = false;
  try {
    liquidGlassSupported = Platform.OS === 'ios' && isLiquidGlassAvailable();
  } catch {
    liquidGlassSupported = false;
  }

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

  // Layout Measurements
  const tabsRowRef = useRef<any>(null);
  const scrollAreaRef = useRef<any>(null);
  const settingsSlotRef = useRef<any>(null);
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  const [rowWidth, setRowWidth] = useState(0);
  const [scrollAreaWidth, setScrollAreaWidth] = useState(0);
  const rowWidthRef = useRef(0);
  const rowPageXRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const scrollRectRef = useRef<DockRect | null>(null);
  const settingsRectRef = useRef<DockRect | null>(null);

  // Dimensions calculation
  const settingsWidth = settingsRoute && rowWidth > 0 ? Math.max(66, Math.min(82, rowWidth / 5)) : 0;
  const effectiveScrollAreaW = scrollAreaWidth > 0 ? scrollAreaWidth : Math.max(0, rowWidth - settingsWidth - 8);
  const countWithPreview =
    customSlots.length + (isDragging && dropPreview?.kind === 'insert' ? 1 : 0);
  const needsHorizontalScroll = isCustomDockMode && customSlots.length > 4;

  const slotWidth = useMemo(() => {
    if (effectiveScrollAreaW <= 0) return 0;
    if (isCustomDockMode) {
      if (customSlots.length <= 4 && !(isDragging && dropPreview?.kind === 'insert' && customSlots.length >= 4)) {
        return effectiveScrollAreaW / Math.max(1, countWithPreview);
      }
      return Math.max(68, effectiveScrollAreaW / 4);
    }
    return effectiveScrollAreaW / Math.max(1, customSlots.length);
  }, [effectiveScrollAreaW, isCustomDockMode, customSlots.length, isDragging, dropPreview?.kind, countWithPreview]);

  const measureZones = useCallback(() => {
    tabsRowRef.current?.measure((_x: number, _y: number, width: number, _height: number, pageX: number) => {
      if (width > 0) {
        rowWidthRef.current = width;
        rowPageXRef.current = pageX;
        setRowWidth((prev) => (Math.abs(prev - width) > 1 ? width : prev));
      }
    });

    scrollAreaRef.current?.measureInWindow?.((wx: number, wy: number, wWidth: number, wHeight: number) => {
      if (wWidth > 0 && wHeight > 0) {
        scrollRectRef.current = { x: wx, y: wy, width: wWidth, height: wHeight };
        if (settingsRectRef.current || !settingsRoute) {
          registerDockMetrics({
            scrollAreaRect: scrollRectRef.current,
            settingsRect: settingsRectRef.current,
            scrollOffset: scrollOffsetRef.current,
            slotWidth: slotWidth || wWidth / 4,
          });
        }
      }
    });

    if (settingsRoute) {
      settingsSlotRef.current?.measureInWindow?.((sx: number, sy: number, sWidth: number, sHeight: number) => {
        if (sWidth > 0 && sHeight > 0) {
          settingsRectRef.current = { x: sx, y: sy, width: sWidth, height: sHeight };
          if (scrollRectRef.current) {
            registerDockMetrics({
              scrollAreaRect: scrollRectRef.current,
              settingsRect: settingsRectRef.current,
              scrollOffset: scrollOffsetRef.current,
              slotWidth: slotWidth || scrollRectRef.current.width / 4,
            });
          }
        }
      });
    }
  }, [settingsRoute, registerDockMetrics, slotWidth]);

  useEffect(() => {
    if (isDragging) {
      const t = setTimeout(measureZones, 24);
      return () => clearTimeout(t);
    }
  }, [isDragging, measureZones]);

  useEffect(() => {
    measureZones();
  }, [customSlots.length, slotWidth, measureZones]);

  // Smoothly auto-scroll dock to newly dropped page!
  useEffect(() => {
    if (!lastPlacedEvent || lastPlacedEvent.portal !== activePortal || slotWidth <= 0 || effectiveScrollAreaW <= 0) {
      return;
    }
    const targetX = Math.max(
      0,
      lastPlacedEvent.index * slotWidth - effectiveScrollAreaW / 2 + slotWidth / 2
    );
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ x: targetX, animated: true });
    }, 60);
  }, [lastPlacedEvent, activePortal, slotWidth, effectiveScrollAreaW]);

  // Auto-scroll active pinned tab into view when navigating
  useEffect(() => {
    if (!needsHorizontalScroll || activeCustomIndex < 0 || slotWidth <= 0 || effectiveScrollAreaW <= 0) {
      return;
    }
    const targetX = Math.max(
      0,
      activeCustomIndex * slotWidth - effectiveScrollAreaW / 2 + slotWidth / 2
    );
    scrollViewRef.current?.scrollTo({ x: targetX, animated: true });
  }, [needsHorizontalScroll, activeCustomIndex, slotWidth, effectiveScrollAreaW]);

  // Fluid liquid droplet animations
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleX = useRef(new Animated.Value(1)).current;
  const isScrubbingRef = useRef(false);
  const hasInitializedRef = useRef(false);
  const prevModeKeyRef = useRef(`${isCrmMode}_${customSlots.length}`);

  useEffect(() => {
    const modeKey = `${isCrmMode}_${customSlots.length}`;
    if (prevModeKeyRef.current !== modeKey) {
      prevModeKeyRef.current = modeKey;
      hasInitializedRef.current = false;
    }
  }, [isCrmMode, customSlots.length]);

  const visualActiveIndex = isSettingsActive
    ? -1
    : activeCustomIndex >= 0
      ? activeCustomIndex
      : lastCustomIndexRef.current;

  useEffect(() => {
    if (slotWidth > 0 && visualActiveIndex >= 0) {
      const targetX = visualActiveIndex * slotWidth;
      if (!hasInitializedRef.current) {
        translateX.setValue(targetX);
        hasInitializedRef.current = true;
        return;
      }
      if (isScrubbingRef.current) return;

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
            toValue: 1.1,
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
  }, [visualActiveIndex, slotWidth, scaleX, translateX]);

  // Navigation trigger
  const navigateToRoute = useCallback(
    (targetRoute: TabRoute, customParams?: Record<string, string>) => {
      const hasCustomTabSwitch =
        customParams?.tab && customParams.tab !== currentRoute?.params?.tab;
      if (targetRoute.key === currentRoute?.key && !hasCustomTabSwitch) return;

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
        if (customParams && navigation?.navigate) {
          navigation.navigate(targetRoute.name, {
            ...customParams,
            _t: Date.now().toString(),
          });
        } else if (navigateToTab && !hasCustomTabSwitch) {
          navigateToTab(targetRoute.key);
        } else if (navigation?.navigate) {
          navigation.navigate(targetRoute.name, customParams || targetRoute.params);
        }
      }
    },
    [currentRoute?.key, currentRoute?.params?.tab, emitter, navigation, navigateToTab]
  );

  // Horizontal Scrub PanResponder (only active when <= 4 items fit without horizontal scrolling!)
  const visibleAllRoutes = useMemo(
    () => (settingsRoute ? [...customSlots.map((s) => s.route), settingsRoute] : customSlots.map((s) => s.route)),
    [customSlots, settingsRoute]
  );
  const currentFlatIndex = isSettingsActive ? customSlots.length : Math.max(0, visualActiveIndex);
  const currentHoverIndexRef = useRef(currentFlatIndex);

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (needsHorizontalScroll || isDragging) return false;
        return (
          Math.abs(gestureState.dx) > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy)
        );
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        if (needsHorizontalScroll || isDragging) return false;
        return (
          Math.abs(gestureState.dx) > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy)
        );
      },
      onPanResponderGrant: () => {
        isScrubbingRef.current = true;
        currentHoverIndexRef.current = currentFlatIndex;
        measureZones();
      },
      onPanResponderMove: (evt) => {
        const numTabs = visibleAllRoutes.length;
        const currentWidth = rowWidthRef.current || rowWidth;
        if (numTabs <= 0 || currentWidth <= 0) return;

        const innerWidth = Math.max(1, currentWidth - 8);
        const tWidth = innerWidth / numTabs;
        const fallbackPageX = Math.max(14, (Dimensions.get('window').width - currentWidth) / 2);
        const originX = rowPageXRef.current > 0 ? rowPageXRef.current : fallbackPageX;
        const touchX = evt.nativeEvent.pageX - originX - 4;

        const targetIndex = Math.max(0, Math.min(Math.floor(touchX / tWidth), numTabs - 1));
        if (targetIndex !== currentHoverIndexRef.current) {
          currentHoverIndexRef.current = targetIndex;
          hapticFeedback.selection();
        }
        if (targetIndex < customSlots.length) {
          const clampedBubbleX = Math.max(
            0,
            Math.min(touchX - tWidth / 2, (customSlots.length - 1) * slotWidth)
          );
          translateX.setValue(clampedBubbleX);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        isScrubbingRef.current = false;
        const numTabs = visibleAllRoutes.length;
        if (numTabs <= 0) return;
        let finalIndex = currentHoverIndexRef.current;
        if (Math.abs(gestureState.vx) > 0.4) {
          if (gestureState.vx > 0.4 && currentFlatIndex < numTabs - 1) {
            finalIndex = Math.min(currentFlatIndex + 1, numTabs - 1);
          } else if (gestureState.vx < -0.4 && currentFlatIndex > 0) {
            finalIndex = Math.max(currentFlatIndex - 1, 0);
          }
        }
        finalIndex = Math.max(0, Math.min(finalIndex, numTabs - 1));
        const targetRoute = visibleAllRoutes[finalIndex];
        const targetSlot = finalIndex < customSlots.length ? customSlots[finalIndex] : undefined;
        if (targetRoute) {
          navigateToRoute(targetRoute, targetSlot?.params);
        }
      },
      onPanResponderTerminate: () => {
        isScrubbingRef.current = false;
      },
    });
  }, [
    needsHorizontalScroll,
    isDragging,
    visibleAllRoutes,
    customSlots,
    currentFlatIndex,
    rowWidth,
    slotWidth,
    navigateToRoute,
    translateX,
    measureZones,
  ]);

  if (shouldHideTabBar) {
    return null;
  }

  const handleLongPressSlot = (slot: RenderedCustomSlot) => {
    hapticFeedback.medium();
    if (isCustomDockMode && activePortal && slot.config && customSlots.length > 1) {
      const doRemove = () => {
        removeDockTab(activePortal, slot.config!);
      };
      if (Platform.OS === 'web') {
        if (window.confirm(`Remove "${slot.label}" from your Liquid Crystal Glass dock?`)) {
          doRemove();
        }
        return;
      }
      Alert.alert(
        'Remove Shortcut',
        `Unpin "${slot.label}" from your Liquid Crystal Glass dock?`,
        [
          { text: 'Keep', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: doRemove },
        ]
      );
      return;
    }

    if (emitter?.emit) {
      emitter.emit({ type: 'tabLongPress', target: slot.route.key });
    } else if (navigation?.emit) {
      navigation.emit({ type: 'tabLongPress', target: slot.route.key });
    }
  };

  const renderSlotContent = (slot: RenderedCustomSlot, isFocused: boolean) => {
    const descriptor = descriptors[slot.route.key];
    const options = descriptor?.options || {};
    const color = isFocused ? Brand.orange : isDark ? '#94a3b8' : '#64748b';
    const iconSize = 19;

    let iconElement: React.ReactNode = null;
    if (slot.iconName) {
      iconElement = <Feather name={slot.iconName} size={iconSize} color={color} />;
    } else if (options.tabBarIcon) {
      iconElement = options.tabBarIcon({ focused: isFocused, color, size: iconSize });
    } else {
      let iconName: keyof typeof Feather.glyphMap = 'circle';
      if (slot.route.name === 'index') iconName = 'home';
      else if (slot.route.name === 'tasks') iconName = 'check-square';
      else if (slot.route.name === 'calendar') iconName = 'calendar';
      else if (slot.route.name === 'chat') iconName = 'message-square';
      else if (slot.route.name === 'leads') iconName = 'target';
      else if (slot.route.name === 'opportunities') iconName = 'trending-up';
      else if (slot.route.name === 'contacts') iconName = 'book-open';
      else if (slot.route.name === 'followups') iconName = 'phone-call';
      else if (slot.route.name === 'proposals') iconName = 'file-text';
      else if (slot.route.name === 'activities') iconName = 'activity';
      iconElement = <Feather name={iconName} size={iconSize} color={color} />;
    }

    const badge = options.tabBarBadge;

    return (
      <TouchableOpacity
        key={slot.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel || slot.label}
        testID={options.tabBarButtonTestID}
        onPress={() => navigateToRoute(slot.route, slot.params)}
        onLongPress={() => handleLongPressSlot(slot)}
        style={[
          styles.tabButton,
          { width: slotWidth > 0 ? slotWidth : undefined, flex: slotWidth > 0 ? undefined : 1 },
          Platform.OS === 'web' ? ({ outline: 'none', userSelect: 'none' } as any) : null,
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
              fontSize: 9.5,
            },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {slot.label}
        </Text>
      </TouchableOpacity>
    );
  };

  // Insert Live Magnifying Slot Preview inside the dock during active drag!
  const insertPreviewIndex =
    isDragging && dropPreview?.kind === 'insert' ? dropPreview.index : -1;

  const renderMagnifiedInsertSlot = () => {
    if (!isDragging || !dragItem || insertPreviewIndex < 0) return null;
    return (
      <View
        key="magnified-insert-preview"
        style={[
          styles.insertPreviewSlot,
          {
            width: Math.max(58, slotWidth),
            borderColor: Brand.orange,
            backgroundColor: primaryAlpha(0.18),
          },
        ]}
        pointerEvents="none"
      >
        <Feather name={dragItem.icon} size={19} color={Brand.orange} />
        <Text style={[styles.tabLabel, { color: Brand.orange, fontWeight: '800', fontSize: 9.5 }]} numberOfLines={1}>
          {dragItem.label}
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[styles.dockWrapper, { bottom: bottomInset }]}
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
        {/* Dock Chassis */}
        <View style={styles.dockShadowChassis}>
          <View
            style={[
              styles.dockGlassContent,
              {
                backgroundColor: liquidGlassSupported
                  ? isDark
                    ? 'rgba(18, 18, 22, 0.25)'
                    : 'rgba(255, 255, 255, 0.28)'
                  : isDark
                    ? 'rgba(18, 18, 22, 0.72)'
                    : 'rgba(255, 255, 255, 0.74)',
                borderColor: isDragging
                  ? Brand.orange
                  : isDark
                    ? 'rgba(255, 255, 255, 0.18)'
                    : 'rgba(255, 255, 255, 0.65)',
                borderTopColor: isDragging
                  ? Brand.orange
                  : isDark
                    ? 'rgba(255, 255, 255, 0.30)'
                    : 'rgba(255, 255, 255, 0.90)',
                borderTopWidth: isDragging ? 2 : isDark ? 1.2 : 1.5,
              },
              webGlassBackdropStyle,
            ]}
          >
            {liquidGlassSupported ? (
              <GlassView
                style={StyleSheet.absoluteFill}
                glassEffectStyle="regular"
                colorScheme={isDark ? 'dark' : 'light'}
              />
            ) : Platform.OS !== 'web' ? (
              <BlurView
                intensity={isDark ? 68 : 75}
                tint={isDark ? 'dark' : 'light'}
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            {!isDark && (
              <View
                style={[styles.specularSheen, { backgroundColor: 'rgba(255, 255, 255, 0.60)' }]}
                pointerEvents="none"
              />
            )}

            <View
              ref={tabsRowRef}
              collapsable={false}
              style={styles.tabsRow}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - rowWidthRef.current) > 1) {
                  rowWidthRef.current = w;
                  setRowWidth(w);
                  setTimeout(measureZones, 10);
                }
              }}
              {...panResponder.panHandlers}
            >
              {/* Left Scrollable Custom Pages Zone */}
              <View
                ref={scrollAreaRef}
                collapsable={false}
                style={styles.scrollAreaWrapper}
                onLayout={(e) => {
                  const sw = e.nativeEvent.layout.width;
                  if (sw > 0 && Math.abs(sw - scrollAreaWidth) > 1) {
                    setScrollAreaWidth(sw);
                    setTimeout(measureZones, 10);
                  }
                }}
              >
                <ScrollView
                  ref={scrollViewRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  scrollEnabled={!isDragging}
                  scrollEventThrottle={16}
                  onScroll={(evt) => {
                    const ox = evt.nativeEvent.contentOffset.x;
                    scrollOffsetRef.current = ox;
                    updateDockScrollOffset(ox);
                  }}
                  contentContainerStyle={[
                    styles.scrollContentContainer,
                    isDragging && { paddingHorizontal: 2 },
                  ]}
                >
                  {/* Animated Droplet Bubble inside ScrollView */}
                  {!isSettingsActive && slotWidth > 0 && visualActiveIndex >= 0 && (
                    <Animated.View
                      style={[
                        styles.activeDropletBubble,
                        {
                          left: 2,
                          width: Math.max(0, slotWidth - 4),
                          opacity: rowWidth > 0 ? 1 : 0,
                          transform: [{ translateX }, { scaleX }],
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.16)'
                            : 'rgba(255, 255, 255, 0.78)',
                          borderColor: isDark
                            ? 'rgba(255, 255, 255, 0.22)'
                            : 'rgba(255, 255, 255, 0.75)',
                          borderTopColor: isDark
                            ? 'rgba(255, 255, 255, 0.30)'
                            : 'rgba(255, 255, 255, 0.92)',
                          borderTopWidth: isDark ? 1.2 : 1.5,
                        },
                        webDropletBackdropStyle,
                      ]}
                      pointerEvents="none"
                    />
                  )}

                  {customSlots.map((slot, idx) => {
                    const isFocused = !isSettingsActive && activeCustomIndex === idx;
                    return (
                      <React.Fragment key={slot.key}>
                        {insertPreviewIndex === idx ? renderMagnifiedInsertSlot() : null}
                        {renderSlotContent(slot, isFocused)}
                      </React.Fragment>
                    );
                  })}
                  {insertPreviewIndex === customSlots.length ? renderMagnifiedInsertSlot() : null}
                </ScrollView>

                {/* Subtle Scroll Fade Edge Indicator when > 4 custom pages are pinned */}
                {needsHorizontalScroll && !isDragging && (
                  <View
                    style={[
                      styles.scrollHintDotBar,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)' },
                    ]}
                    pointerEvents="none"
                  />
                )}
              </View>

              {/* Right Anchored Permanent NON-REPLACEABLE Settings Slot */}
              {settingsRoute && (
                <View
                  ref={settingsSlotRef}
                  collapsable={false}
                  style={[
                    styles.settingsAnchorWrap,
                    {
                      width: settingsWidth > 0 ? settingsWidth : 70,
                      borderLeftColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                    },
                  ]}
                  onLayout={() => setTimeout(measureZones, 10)}
                >
                  {isSettingsActive && (
                    <View
                      style={[
                        styles.activeSettingsDroplet,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255, 255, 255, 0.16)'
                            : 'rgba(255, 255, 255, 0.78)',
                          borderColor: isDark
                            ? 'rgba(255, 255, 255, 0.22)'
                            : 'rgba(255, 255, 255, 0.75)',
                        },
                      ]}
                      pointerEvents="none"
                    />
                  )}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={isSettingsActive ? { selected: true } : {}}
                    accessibilityLabel="Settings"
                    onPress={() => navigateToRoute(settingsRoute)}
                    style={[
                      styles.settingsTabBtn,
                      isDragging && {
                        opacity: dropPreview?.kind === 'locked' ? 0.95 : 0.48,
                        backgroundColor:
                          dropPreview?.kind === 'locked' ? 'rgba(239,68,68,0.16)' : 'transparent',
                        borderRadius: 24,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <View style={styles.iconContainer}>
                      <Feather
                        name={activePortal === 'admin' ? 'sliders' : 'settings'}
                        size={19}
                        color={
                          isDragging && dropPreview?.kind === 'locked'
                            ? '#ef4444'
                            : isSettingsActive
                              ? Brand.orange
                              : isDark
                                ? '#94a3b8'
                                : '#64748b'
                        }
                      />
                      {isDragging && (
                        <View style={styles.lockOverlayTag}>
                          <Feather name="lock" size={9} color="#ffffff" />
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.tabLabel,
                        {
                          color:
                            isDragging && dropPreview?.kind === 'locked'
                              ? '#ef4444'
                              : isSettingsActive
                                ? Brand.orange
                                : isDark
                                  ? '#94a3b8'
                                  : '#64748b',
                          fontWeight: isSettingsActive ? '800' : '600',
                          fontSize: 9.5,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      Settings
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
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
    paddingHorizontal: 4,
    position: 'relative',
  },
  scrollAreaWrapper: {
    flex: 1,
    height: '100%',
    position: 'relative',
    justifyContent: 'center',
  },
  scrollContentContainer: {
    alignItems: 'center',
    height: '100%',
    position: 'relative',
  },
  scrollHintDotBar: {
    position: 'absolute',
    right: 2,
    top: 20,
    bottom: 20,
    width: 2.5,
    borderRadius: 2,
  },
  tabButton: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 4,
    zIndex: 2,
  },
  insertPreviewSlot: {
    height: 54,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
    paddingHorizontal: 4,
  },
  settingsAnchorWrap: {
    height: '100%',
    borderLeftWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    paddingLeft: 2,
  },
  settingsTabBtn: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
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
  activeSettingsDroplet: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 4,
    right: 2,
    borderRadius: 26,
    borderWidth: 1.2,
    zIndex: 1,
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
  lockOverlayTag: {
    position: 'absolute',
    top: -4,
    right: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
