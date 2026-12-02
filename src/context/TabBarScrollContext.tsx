// Breadcrumb: bas_mobile/src/context/TabBarScrollContext.tsx

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';
import { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

const TOP_VISIBLE_OFFSET = 15;
const SCROLL_THRESHOLD = 12;

type VisibilityListener = (visible: boolean) => void;

interface TabBarScrollContextValue {
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  resetTabBar: () => void;
  setTabBarVisible: (visible: boolean) => void;
  subscribe: (listener: VisibilityListener) => () => void;
  getIsVisible: () => boolean;
}

const noop = () => {};

const TabBarScrollContext = createContext<TabBarScrollContextValue>({
  onScroll: noop,
  resetTabBar: noop,
  setTabBarVisible: noop,
  subscribe: () => noop,
  getIsVisible: () => true,
});

export const TabBarScrollProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isVisibleRef = useRef(true);
  const lastYRef = useRef(0);
  const anchorYRef = useRef(0);
  const directionRef = useRef<'up' | 'down' | null>(null);
  const listenersRef = useRef<Set<VisibilityListener>>(new Set());

  const notify = useCallback((visible: boolean) => {
    if (isVisibleRef.current === visible) return;
    isVisibleRef.current = visible;
    listenersRef.current.forEach((cb) => cb(visible));
  }, []);

  const setTabBarVisible = useCallback(
    (visible: boolean) => {
      notify(visible);
    },
    [notify]
  );

  const resetTabBar = useCallback(() => {
    lastYRef.current = 0;
    anchorYRef.current = 0;
    directionRef.current = null;
    notify(true);
  }, [notify]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } =
        event.nativeEvent;
      if (!contentOffset) return;

      const rawY = contentOffset.y;

      // Always keep tab bar visible at the top of the screen (including iOS bounce <= 0)
      if (rawY <= TOP_VISIBLE_OFFSET) {
        const clampedTop = Math.max(0, rawY);
        lastYRef.current = clampedTop;
        anchorYRef.current = clampedTop;
        directionRef.current = null;
        if (!isVisibleRef.current) {
          notify(true);
        }
        return;
      }

      // Clamp to actual scrollable bounds so iOS bottom overscroll bounce doesn't trigger upward show
      const contentHeight = contentSize?.height ?? 0;
      const layoutHeight = layoutMeasurement?.height ?? 0;
      if (contentHeight > 0 && layoutHeight > 0) {
        const maxScrollY = Math.max(0, contentHeight - layoutHeight);
        if (rawY > maxScrollY + 2) {
          lastYRef.current = maxScrollY;
          return;
        }
      }

      const prevY = lastYRef.current;
      const delta = rawY - prevY;

      if (Math.abs(delta) < 0.5) {
        return;
      }

      if (delta > 0) {
        // Scrolling down
        if (directionRef.current !== 'down') {
          directionRef.current = 'down';
          anchorYRef.current = prevY;
        }
        if (
          isVisibleRef.current &&
          rawY - anchorYRef.current >= SCROLL_THRESHOLD
        ) {
          anchorYRef.current = rawY;
          notify(false);
        }
      } else {
        // Scrolling up
        if (directionRef.current !== 'up') {
          directionRef.current = 'up';
          anchorYRef.current = prevY;
        }
        if (
          !isVisibleRef.current &&
          anchorYRef.current - rawY >= SCROLL_THRESHOLD
        ) {
          anchorYRef.current = rawY;
          notify(true);
        }
      }

      lastYRef.current = rawY;
    },
    [notify]
  );

  const subscribe = useCallback((listener: VisibilityListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const getIsVisible = useCallback(() => isVisibleRef.current, []);

  const value = useMemo<TabBarScrollContextValue>(
    () => ({
      onScroll,
      resetTabBar,
      setTabBarVisible,
      subscribe,
      getIsVisible,
    }),
    [onScroll, resetTabBar, setTabBarVisible, subscribe, getIsVisible]
  );

  return (
    <TabBarScrollContext.Provider value={value}>
      {children}
    </TabBarScrollContext.Provider>
  );
};

export const useTabBarScroll = () => useContext(TabBarScrollContext);
