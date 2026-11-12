// Breadcrumb: bas_mobile/src/hooks/useBottomSheetDismiss.ts

import { useRef, useMemo, useCallback, useEffect } from 'react';
import {
  Animated,
  PanResponder,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Dimensions,
  Easing,
} from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
// Ensure dismiss distance completely clears the tallest modal off-screen on all devices
const DISMISS_DISTANCE = Math.max(SCREEN_HEIGHT, 900) + 120;

export interface UseBottomSheetDismissOptions {
  visible: boolean;
  onClose: () => void;
  dismissThreshold?: number; // default: 75 px downward drag
  velocityThreshold?: number; // default: 0.5 px/ms velocity flick
  scrollDismissThreshold?: number; // default: -35 px top overscroll
  closeDuration?: number; // default: 200ms
}

export function useBottomSheetDismiss({
  visible,
  onClose,
  dismissThreshold = 75,
  velocityThreshold = 0.5,
  scrollDismissThreshold = -35,
  closeDuration = 200,
}: UseBottomSheetDismissOptions) {
  const translateY = useRef(new Animated.Value(DISMISS_DISTANCE)).current;
  const isClosingRef = useRef(false);
  const modalOpenedAtRef = useRef(0);
  const scrollOffsetRef = useRef(0);

  const closeWithAnimation = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Animated.timing(translateY, {
      toValue: DISMISS_DISTANCE,
      duration: closeDuration,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      isClosingRef.current = false;
      onClose();
    });
  }, [onClose, translateY, closeDuration]);

  const handleBackdropPress = useCallback(() => {
    if (Date.now() - modalOpenedAtRef.current < 450) {
      return;
    }
    closeWithAnimation();
  }, [closeWithAnimation]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return (
            scrollOffsetRef.current <= 0 &&
            gestureState.dy > 8 &&
            gestureState.dy > Math.abs(gestureState.dx) * 1.5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dy > dismissThreshold || gestureState.vy > velocityThreshold) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              bounciness: 3,
              speed: 16,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 3,
            speed: 16,
            useNativeDriver: true,
          }).start();
        },
      }),
    [closeWithAnimation, translateY, dismissThreshold, velocityThreshold]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
    },
    []
  );

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (Date.now() - modalOpenedAtRef.current < 450) return;
      const y = e.nativeEvent.contentOffset.y;
      if (y < scrollDismissThreshold) {
        closeWithAnimation();
      }
    },
    [closeWithAnimation, scrollDismissThreshold]
  );

  useEffect(() => {
    if (visible) {
      modalOpenedAtRef.current = Date.now();
      isClosingRef.current = false;
      translateY.setValue(DISMISS_DISTANCE);
      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 2,
        speed: 16,
        useNativeDriver: true,
      }).start();
    } else {
      isClosingRef.current = false;
      translateY.setValue(DISMISS_DISTANCE);
    }
  }, [visible, translateY]);

  const backdropOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, Math.min(SCREEN_HEIGHT * 0.45, 380)],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [translateY]
  );

  return {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    scrollOffsetRef,
    backdropOpacity,
  };
}

