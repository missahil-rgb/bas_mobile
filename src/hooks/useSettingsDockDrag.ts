// Breadcrumb: bas_mobile/src/hooks/useSettingsDockDrag.ts

import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  DockPortal,
  DockTabConfig,
  MAX_NEW_USER_HOLD_HINTS,
  isSameDockItem,
  useDockCustomization,
} from '../context/DockCustomizationContext';

export function useSettingsDockDrag(portal: DockPortal) {
  const {
    getSlotsForPortal,
    removeDockTab,
    resetDockToDefaults,
    isDragging,
    startDrag,
    moveDrag,
    endDrag,
    cancelDrag,
    hintCounts,
    hintsLoaded,
    consumeHintImpression,
  } = useDockCustomization();

  const [bannerVisible, setBannerVisible] = useState(false);
  const [bannerTipNumber, setBannerTipNumber] = useState(1);
  const consumedThisFocusRef = useRef(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'warning'>('success');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slots = getSlotsForPortal(portal);
  const currentHintCount = hintCounts[portal] ?? MAX_NEW_USER_HOLD_HINTS;

  const showToast = useCallback((msg: string, type: 'success' | 'warning' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Show Hold & Drop onboarding message up to 3 times for new users (once per visit)
  useFocusEffect(
    useCallback(() => {
      consumedThisFocusRef.current = false;
      return () => {
        if (isDragging) cancelDrag();
      };
    }, [isDragging, cancelDrag])
  );

  useEffect(() => {
    if (!hintsLoaded || consumedThisFocusRef.current) return;
    if (currentHintCount < MAX_NEW_USER_HOLD_HINTS) {
      consumedThisFocusRef.current = true;
      setBannerTipNumber(currentHintCount + 1);
      setBannerVisible(true);
      consumeHintImpression(portal).catch(() => {});
    }
  }, [hintsLoaded, currentHintCount, portal, consumeHintImpression]);

  const finishDragSession = useCallback(async () => {
    const outcome = await endDrag();
    if (outcome.status === 'placed') {
      showToast(`Placed "${outcome.item.label}" in Liquid Crystal Glass!`, 'success');
    } else if (outcome.status === 'locked') {
      showToast('Settings tab is locked and cannot be replaced.', 'warning');
    }
  }, [endDrag, showToast]);

  // Web pointer tracking fallback while dragging
  useEffect(() => {
    if (Platform.OS !== 'web' || !isDragging || typeof window === 'undefined') return;

    const handleMove = (ev: MouseEvent | TouchEvent) => {
      const point = 'touches' in ev && ev.touches.length > 0 ? ev.touches[0] : (ev as MouseEvent);
      if (point) {
        moveDrag(point.clientX, point.clientY);
      }
    };
    const handleUp = () => {
      finishDragSession();
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchend', handleUp);
    window.addEventListener('touchcancel', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchend', handleUp);
      window.removeEventListener('touchcancel', handleUp);
    };
  }, [isDragging, moveDrag, finishDragSession]);

  const beginHold = useCallback(
    (evt: any, candidate: DockTabConfig) => {
      const e = evt?.nativeEvent || {};
      const pageX =
        typeof e.pageX === 'number'
          ? e.pageX
          : typeof e.clientX === 'number'
            ? e.clientX
            : 180;
      const pageY =
        typeof e.pageY === 'number'
          ? e.pageY
          : typeof e.clientY === 'number'
            ? e.clientY
            : 260;
      startDrag(portal, candidate, pageX, pageY);
    },
    [portal, startDrag]
  );

  const isRoutePinned = useCallback(
    (candidate: DockTabConfig) => slots.some((slot) => isSameDockItem(slot, candidate)),
    [slots]
  );

  const handleUnpinCandidate = useCallback(
    async (candidate: DockTabConfig) => {
      const ok = await removeDockTab(portal, candidate);
      if (ok) {
        showToast(`Removed "${candidate.label}" from Liquid Crystal Glass.`, 'success');
      } else {
        showToast('At least one shortcut must stay beside Settings.', 'warning');
      }
    },
    [portal, removeDockTab, showToast]
  );

  const handleResetDefaults = useCallback(async () => {
    await resetDockToDefaults(portal);
    showToast('Liquid Crystal Glass reset to default tabs.', 'success');
  }, [portal, resetDockToDefaults, showToast]);

  const containerTouchProps = {
    onTouchMove: (evt: any) => {
      if (!isDragging) return;
      const touch = evt?.nativeEvent?.touches?.[0] || evt?.nativeEvent;
      if (touch && typeof touch.pageX === 'number' && typeof touch.pageY === 'number') {
        moveDrag(touch.pageX, touch.pageY);
      }
    },
    onTouchEnd: () => {
      if (isDragging) {
        finishDragSession();
      }
    },
    onTouchCancel: () => {
      if (isDragging) {
        finishDragSession();
      }
    },
  };

  return {
    isDragging,
    bannerVisible,
    bannerTipNumber,
    dismissBanner: () => setBannerVisible(false),
    handleUnpinCandidate,
    handleResetDefaults,
    beginHold,
    isRoutePinned,
    containerTouchProps,
    toastMessage,
    toastType,
    showHoldPillOnRows: bannerVisible,
  };
}
