import React, { useMemo, useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { hapticFeedback } from '../../utils/haptics';

const EDGE_WIDTH = 28;
const TRIGGER_DISTANCE = 68;
const TRIGGER_VELOCITY = 0.45;
const ROOT_PATHS = new Set(['/', '/admin', '/staff', '/client']);

export interface EdgeSwipeBackWrapperProps {
  children: React.ReactNode;
}

export const EdgeSwipeBackWrapper: React.FC<EdgeSwipeBackWrapperProps> = ({
  children,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const thresholdHitRef = useRef(false);

  const isRootScreen = ROOT_PATHS.has(pathname || '/');

  const navigateBack = useMemo(
    () => () => {
      if (router.canGoBack()) {
        router.back();
        return;
      }
      if (pathname?.startsWith('/admin')) {
        router.replace('/admin' as any);
      } else if (pathname?.startsWith('/staff')) {
        router.replace('/staff' as any);
      } else if (pathname?.startsWith('/client')) {
        router.replace('/client' as any);
      }
    },
    [router, pathname]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) => {
          if (Platform.OS === 'web' || isRootScreen) return false;
          return (
            gs.x0 <= EDGE_WIDTH &&
            gs.dx > 10 &&
            gs.dx > Math.abs(gs.dy) * 1.5
          );
        },
        onPanResponderGrant: () => {
          thresholdHitRef.current = false;
        },
        onPanResponderMove: (_, gs) => {
          if (!thresholdHitRef.current && gs.dx >= TRIGGER_DISTANCE) {
            thresholdHitRef.current = true;
            hapticFeedback.selection();
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dx >= TRIGGER_DISTANCE || gs.vx >= TRIGGER_VELOCITY) {
            if (!thresholdHitRef.current) hapticFeedback.selection();
            navigateBack();
          }
        },
      }),
    [isRootScreen, navigateBack]
  );

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
