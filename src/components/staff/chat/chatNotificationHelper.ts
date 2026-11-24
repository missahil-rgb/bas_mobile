// Breadcrumb: bas_mobile/src/components/staff/chat/chatNotificationHelper.ts

import '../../../utils/nativePolyfills';
import { Platform, Vibration, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Device from 'expo-device';

const NOTIFICATION_SOUND_URL =
  'https://assets.mixkit.co/active_storage/sfx/2346/2346-preview.mp3';

let audioInstance: any = null;

// Initialize native notification presentation behavior
if (Platform.OS !== 'web') {
  try {
    if (Notifications && typeof Notifications.setNotificationHandler === 'function') {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          priority: (Notifications as any).AndroidNotificationPriority?.MAX ?? 'max',
        }),
      });
    }
  } catch (e) {
    console.warn('Failed to set notification handler:', e);
  }
}

/**
 * Configure Android Notification Channels for High Importance (Heads-up banner & Sound)
 * Required for Android 8.0+ (API level 26+)
 */
export const setupNotificationChannels = async () => {
  if (Platform.OS === 'android') {
    try {
      if (Notifications && typeof Notifications.setNotificationChannelAsync === 'function') {
        await Notifications.setNotificationChannelAsync('chat_messages', {
          name: 'Chat & Direct Messages',
          importance: (Notifications as any).AndroidImportance?.MAX ?? 5,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#f97316',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
          sound: 'default',
          lockscreenVisibility: (Notifications as any).AndroidNotificationVisibility?.PUBLIC ?? 1,
          bypassDnd: false,
        });

        await Notifications.setNotificationChannelAsync('action_notifications', {
          name: 'Action & System Alerts',
          importance: (Notifications as any).AndroidImportance?.MAX ?? 5,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#f97316',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
          sound: 'default',
          lockscreenVisibility: (Notifications as any).AndroidNotificationVisibility?.PUBLIC ?? 1,
          bypassDnd: false,
        });

        await Notifications.setNotificationChannelAsync('default', {
          name: 'General Notifications',
          importance: (Notifications as any).AndroidImportance?.MAX ?? 5,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#f97316',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
          sound: 'default',
          lockscreenVisibility: (Notifications as any).AndroidNotificationVisibility?.PUBLIC ?? 1,
          bypassDnd: false,
        });
      }
    } catch (e) {
      console.warn('Failed to set up Android notification channels:', e);
    }
  }

  // Register interactive actions: "Reply" with inline input and "Mark as read"
  await setupNotificationCategories();
};

/**
 * Configure interactive notification action categories:
 * - "Reply" (with inline quick text input)
 * - "Mark as read"
 */
export const setupNotificationCategories = async () => {
  if (Platform.OS === 'web') return;

  try {
    // 1. Chat notifications: allow interactive quick reply and mark as read
    await Notifications.setNotificationCategoryAsync('chat_messages', [
      {
        identifier: 'REPLY_ACTION',
        buttonTitle: 'Reply',
        textInput: {
          submitButtonTitle: 'Send',
          placeholder: 'Type a reply...',
        },
        options: {
          opensAppToForeground: false,
        },
      },
      {
        identifier: 'MARK_READ_ACTION',
        buttonTitle: 'Mark as read',
        options: {
          opensAppToForeground: false,
        },
      },
    ]);

    // 2. Action notifications (Tasks, Announcements, Delegations, FMS): strictly NO chat reply or mark read buttons!
    await Notifications.setNotificationCategoryAsync('action_notifications', []);
    await Notifications.setNotificationCategoryAsync('default', []);
  } catch (e) {
    console.warn('Failed to set up notification categories:', e);
  }
};

export const playNotificationChime = () => {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Audio' in window) {
      if (!audioInstance) {
        audioInstance = new (window as any).Audio(NOTIFICATION_SOUND_URL);
      }
      audioInstance.currentTime = 0;
      audioInstance.volume = 0.9;
      audioInstance.play().catch(() => {});
    }
  } catch {}
};

export const triggerVibration = () => {
  try {
    if (Platform.OS === 'android') {
      Vibration.vibrate([0, 200, 100, 200]);
    } else {
      Vibration.vibrate();
    }
  } catch {}
};

/**
 * Check whether system notification permissions are currently granted
 */
export const checkNotificationPermission = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') {
      return (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      );
    }

    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
};

/**
 * Request notification permission from the OS (Android 13+ POST_NOTIFICATIONS, iOS)
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') return true;
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
      return false;
    }

    // Native Android / iOS
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus === 'granted') {
      await setupNotificationChannels();
      return true;
    }

    return false;
  } catch (err) {
    console.warn('Error requesting notification permission:', err);
    return false;
  }
};

/**
 * Trigger real native system notification on Android/iOS (heads-up banner in notification tray)
 */
export const triggerSystemShutterNotification = async (
  title: string,
  body: string,
  data?: any,
  onClick?: () => void
) => {
  try {
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const notif = new Notification(title, {
          body,
          silent: false,
        });

        notif.onclick = () => {
          try {
            if (typeof window !== 'undefined') {
              window.focus();
            }
          } catch {}
          if (onClick) onClick();
          notif.close();
        };

        setTimeout(() => {
          try {
            notif.close();
          } catch {}
        }, 6000);
      }
      return;
    }

    const isChat = Boolean(data?.isChat || data?.conversationId);
    const targetChannel = isChat ? 'chat_messages' : 'action_notifications';
    const targetCategory = isChat ? 'chat_messages' : 'action_notifications';

    // Native Android / iOS - Schedule immediate system notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: {
          ...(data || {}),
          isChat,
        },
        categoryIdentifier: targetCategory,
        sound: true,
        badge: 1,
        priority: (Notifications as any).AndroidNotificationPriority?.MAX ?? 'max',
        vibrate: [0, 250, 250, 250],
        color: '#f97316',
        subtitle: isChat ? data?.senderName || undefined : 'Bizzomation',
      },
      trigger:
        Platform.OS === 'android' ? { channelId: targetChannel } : null,
    });
  } catch (err) {
    console.warn('Failed to schedule native notification:', err);
  }
};

/**
 * Register device for Remote Push Notifications (returns ExponentPushToken)
 * Used by backend to deliver push notifications when the app is completely closed
 */
export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  if (Platform.OS === 'web') return null;

  try {
    // Expo Go does not support remote push tokens on Android
    if (Constants.appOwnership === 'expo') {
      console.log('[Push] Running inside Expo Go: remote push token generation skipped safely.');
      return null;
    }

    await setupNotificationChannels();

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Push] Notification permission not granted.');
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId ??
      '3eea5a1d-6d44-45f9-bcbf-de834ec53249';

    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    console.log('[Push] Expo push token obtained:', tokenResponse.data);
    return tokenResponse.data;
  } catch (err: any) {
    console.warn('[Push] Error obtaining Expo push token:', err?.message || err);
    return null;
  }
};
