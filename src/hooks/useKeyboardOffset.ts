// Breadcrumb: bas_mobile/src/hooks/useKeyboardOffset.ts

import { useState, useEffect, useRef, useCallback, ComponentRef } from 'react';
import {
  Keyboard,
  Platform,
  LayoutChangeEvent,
  ScrollView,
  KeyboardEvent,
} from 'react-native';

/**
 * Tracks soft keyboard height inside bottom-sheet Modals (especially Android translucent Modals
 * where system window resizing is disabled), avoids double-padding if the Modal Dialog already
 * resizes, and scrolls focused TextInputs into view within the modal's ScrollView.
 */
export function useKeyboardOffset(visible: boolean) {
  const [rawKeyboardHeight, setRawKeyboardHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  const idleHeightRef = useRef(0);
  const isKeyboardVisibleRef = useRef(false);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const fieldYMapRef = useRef<Record<string, number>>({});
  const activeFieldRef = useRef<string | null>(null);

  const scrollToField = useCallback((fieldKey?: string | null) => {
    const key = fieldKey ?? activeFieldRef.current;
    if (!key) return;
    const y = fieldYMapRef.current[key];
    if (typeof y === 'number') {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, y - 16),
          animated: true,
        });
      }, 80);
    }
  }, []);

  useEffect(() => {
    if (!visible) {
      isKeyboardVisibleRef.current = false;
      activeFieldRef.current = null;
      setRawKeyboardHeight(0);
      return;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e: KeyboardEvent) => {
      isKeyboardVisibleRef.current = true;
      setRawKeyboardHeight(e.endCoordinates?.height || 0);
      scrollToField();
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      isKeyboardVisibleRef.current = false;
      setRawKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible, scrollToField]);

  const handleContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setContainerHeight(h);
    if (!isKeyboardVisibleRef.current && h > 0) {
      idleHeightRef.current = h;
    }
  }, []);

  const registerFieldY = useCallback((key: string, y: number) => {
    fieldYMapRef.current[key] = y;
  }, []);

  const handleFieldFocus = useCallback(
    (key: string) => {
      activeFieldRef.current = key;
      if (isKeyboardVisibleRef.current) {
        scrollToField(key);
      }
    },
    [scrollToField]
  );

  // Subtract any height reduction Android already applied to avoid double-offsetting the sheet
  const alreadyShrunk =
    Platform.OS === 'android' &&
    idleHeightRef.current > 0 &&
    containerHeight > 0
      ? Math.max(0, idleHeightRef.current - containerHeight)
      : 0;

  const androidPaddingBottom =
    Platform.OS === 'android' && rawKeyboardHeight > 0
      ? Math.max(0, rawKeyboardHeight - alreadyShrunk)
      : 0;

  return {
    keyboardHeight: rawKeyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  };
}

