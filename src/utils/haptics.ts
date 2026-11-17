import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Safe platform check: Only iOS and Android support native Taptic Engine & Haptic actuators.
 * Explicitly ignores Web as requested.
 */
const isHapticsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export const hapticFeedback = {
  /**
   * Liquid Glass Tab Press:
   * Triggers a subtle tactile selection tick on iOS & Android.
   */
  selection: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        // Direct physical vibration pulse for Android so it's 100% felt on all OEM devices
        Vibration.vibrate(20);
      }
      await Haptics.selectionAsync();
    } catch {
      // Ignore gracefully
    }
  },

  /**
   * Immediate Press: Punch In
   * Triggers Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium) before the API call starts.
   */
  punchIn: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        // Crisp 50ms tactile punch pulse for Android
        Vibration.vibrate(50);
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Ignore gracefully
    }
  },

  /**
   * Immediate Press: Punch Out
   * Triggers Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy) before the API call starts.
   */
  punchOut: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        // Heavy 85ms tactile punch pulse for Android
        Vibration.vibrate(85);
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {
      // Ignore gracefully
    }
  },

  /**
   * Confirmation Result: Success
   * Once the punch API succeeds, triggers Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).
   */
  success: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        // Distinct two-pulse success confirmation: buzz(40ms) - pause(60ms) - buzz(50ms)
        Vibration.vibrate([0, 40, 60, 50]);
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Ignore gracefully
    }
  },

  /**
   * Confirmation Result: Error
   * If the API or validation fails, triggers Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).
   */
  error: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        // Distinctive error triple-buzz: buzz(50ms) - pause(40ms) - buzz(50ms) - pause(40ms) - buzz(70ms)
        Vibration.vibrate([0, 50, 40, 50, 40, 70]);
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {
      // Ignore gracefully
    }
  },

  /**
   * Medium impact (for long press on tabs or general tactile clicks)
   */
  medium: async () => {
    if (!isHapticsSupported) return;
    try {
      if (Platform.OS === 'android') {
        Vibration.vibrate(45);
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Ignore gracefully
    }
  },
};
