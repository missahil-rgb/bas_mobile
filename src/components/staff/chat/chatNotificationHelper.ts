// Breadcrumb: bas_mobile/src/components/staff/chat/chatNotificationHelper.ts

import '../../../utils/nativePolyfills';
import { Platform, Vibration } from 'react-native';
import { isRunningInExpoGo as checkExpoGoRuntime } from 'expo';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Brand } from '@/constants/theme';

const NOTIFICATION_SOUND_URL =
  'https://assets.mixkit.co/active_storage/sfx/2346/2346-preview.mp3';

let audioInstance: any = null;
let activeChatScreenId: string | null = null;
const recentlyHandledNotificationIds = new Set<string>();
const handledResponseIds = new Set<string>();
let channelSetupPromise: Promise<void> | null = null;
let channelsInitialized = false;
let inFlightPushTokenPromise: Promise<string | null> | null = null;

const DEFAULT_EAS_PROJECT_ID = '3eea5a1d-6d44-45f9-bcbf-de834ec53249';

const getEasProjectId = (): string =>
  Constants?.expoConfig?.extra?.eas?.projectId ??
  Constants?.easConfig?.projectId ??
  DEFAULT_EAS_PROJECT_ID;

const isRunningInExpoGo = (): boolean => {
  try {
    if (typeof checkExpoGoRuntime === 'function' && checkExpoGoRuntime()) {
      return true;
    }
  } catch {}
  const execEnv = (Constants as any).executionEnvironment;
  const storeClient = (Constants as any).ExecutionEnvironment?.StoreClient ?? 'storeClient';
  return execEnv === storeClient || Constants.appOwnership === 'expo';
};

export const setActiveChatScreen = (conversationId: string | null) => {
  activeChatScreenId = conversationId ? String(conversationId) : null;
};

export const markForegroundNotificationHandled = (id?: string | null) => {
  if (!id) return;
  const key = String(id);
  recentlyHandledNotificationIds.add(key);
  if (recentlyHandledNotificationIds.size > 200) {
    const arr = Array.from(recentlyHandledNotificationIds);
    recentlyHandledNotificationIds.clear();
    arr.slice(arr.length - 100).forEach((item) => recentlyHandledNotificationIds.add(item));
  }
};

export const wasNotificationHandledRecently = (id?: string | null): boolean => {
  if (!id) return false;
  return recentlyHandledNotificationIds.has(String(id));
};

export const claimNotificationResponse = (
  response: Notifications.NotificationResponse | null | undefined
): boolean => {
  if (!response) return false;
  const reqId = response.notification?.request?.identifier;
  const actionId = response.actionIdentifier || 'default';
  const key = reqId ? `${reqId}:${actionId}` : null;
  if (key) {
    if (handledResponseIds.has(key)) return false;
    handledResponseIds.add(key);
    if (handledResponseIds.size > 100) {
      const arr = Array.from(handledResponseIds);
      handledResponseIds.clear();
      arr.slice(arr.length - 50).forEach((item) => handledResponseIds.add(item));
    }
  }
  return true;
};

// Initialize native notification presentation behavior
if (Platform.OS !== 'web') {
  try {
    if (Notifications && typeof Notifications.setNotificationHandler === 'function') {
      Notifications.setNotificationHandler({
        handleNotification: async (notification) => {
          const data = notification?.request?.content?.data as Record<string, any> | undefined;
          const trigger = notification?.request?.trigger as Record<string, any> | undefined;
          const isRemotePush = trigger?.type === 'push';

          // Silence chat notifications when user is already viewing that conversation
          const isViewingActiveChat = Boolean(
            data?.isChat &&
              data?.conversationId &&
              activeChatScreenId &&
              String(data.conversationId) === activeChatScreenId
          );

          // Prevent double banner if Socket.IO already rendered & scheduled this event
          const eventId = data?.messageId || data?.id;
          const alreadyHandledBySocket = Boolean(
            isRemotePush && eventId && wasNotificationHandledRecently(String(eventId))
          );

          const shouldShow = !isViewingActiveChat && !alreadyHandledBySocket;

          return {
            shouldShowBanner: shouldShow,
            shouldShowList: shouldShow,
            shouldPlaySound: shouldShow,
            shouldSetBadge: true,
            priority: (Notifications as any).AndroidNotificationPriority?.MAX ?? 'max',
          };
        },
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
  if (channelsInitialized) {
    return;
  }
  if (channelSetupPromise) {
    return channelSetupPromise;
  }

  channelSetupPromise = (async () => {
    if (Platform.OS === 'android') {
      try {
        if (Notifications && typeof Notifications.setNotificationChannelAsync === 'function') {
          // Omit `sound` so Android uses the built-in default notification sound cleanly
          const channelConfig = {
            importance: (Notifications as any).AndroidImportance?.MAX ?? 7,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: Brand.orange,
            enableLights: true,
            enableVibrate: true,
            showBadge: true,
            lockscreenVisibility: (Notifications as any).AndroidNotificationVisibility?.PUBLIC ?? 1,
            bypassDnd: false,
          };

          await Notifications.setNotificationChannelAsync('chat_messages', {
            name: 'Chat & Direct Messages',
            ...channelConfig,
          });

          await Notifications.setNotificationChannelAsync('action_notifications', {
            name: 'Action & System Alerts',
            ...channelConfig,
          });

          await Notifications.setNotificationChannelAsync('default', {
            name: 'General Notifications',
            ...channelConfig,
          });
        }
      } catch (e) {
        if (!isRunningInExpoGo()) {
          console.warn('Failed to set up Android notification channels:', e);
        }
      }
    }

    // Register interactive actions: "Reply" with inline input and "Mark as read"
    await setupNotificationCategories();
    channelsInitialized = true;
  })().finally(() => {
    channelSetupPromise = null;
  });

  return channelSetupPromise;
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

    // 2. Action notifications must NOT pass `[]` to setNotificationCategoryAsync (native throws InvalidArgumentException).
    // Delete any previously set category instead so action/default notifications show clean without chat buttons.
    if (typeof Notifications.deleteNotificationCategoryAsync === 'function') {
      await Notifications.deleteNotificationCategoryAsync('action_notifications').catch(() => {});
      await Notifications.deleteNotificationCategoryAsync('default').catch(() => {});
    }
  } catch (e) {
    if (!isRunningInExpoGo()) {
      console.warn('Failed to set up notification categories:', e);
    }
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
    const inExpoGo = isRunningInExpoGo();

    markForegroundNotificationHandled(data?.messageId || data?.id);

    // Native Android / iOS - Schedule immediate system notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: {
          ...(data || {}),
          isChat,
        },
        ...(isChat ? { categoryIdentifier: 'chat_messages' } : {}),
        sound: true,
        badge: 1,
        priority: (Notifications as any).AndroidNotificationPriority?.MAX ?? 'max',
        vibrate: [0, 250, 250, 250],
        color: Brand.orange,
        subtitle: isChat ? data?.senderName || undefined : 'Bizzomation',
      },
      trigger:
        Platform.OS === 'android' && !inExpoGo ? { channelId: targetChannel } : null,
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

  if (inFlightPushTokenPromise) {
    return inFlightPushTokenPromise;
  }

  inFlightPushTokenPromise = (async () => {
    try {
      // Expo Go does not support remote push tokens on Android (SDK 53+)
      if (isRunningInExpoGo()) {
        console.log('[Push] Running inside Expo Go: remote push token generation skipped safely.');
        return null;
      }

      if (!Device.isDevice) {
        console.warn('[Push] Non-physical device detected: FCM tokens require Google Play Services / real device.');
      }

      await setupNotificationChannels();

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

      if (finalStatus !== 'granted') {
        console.log('[Push] Notification permission not granted.');
        return null;
      }

      const projectId = getEasProjectId();
      const tokenResponse = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      const expoToken = tokenResponse?.data;
      if (!expoToken || typeof expoToken !== 'string' || expoToken.includes('mock')) {
        console.warn('[Push] Received invalid or mocked push token, skipping registration.');
        return null;
      }

      console.log('[Push] Expo push token obtained:', expoToken);
      return expoToken;
    } catch (err: any) {
      console.warn('[Push] Error obtaining Expo push token:', err?.message || err);
      return null;
    }
  })().finally(() => {
    inFlightPushTokenPromise = null;
  });

  return inFlightPushTokenPromise;
};

/**
 * Subscribe to native FCM / APNs token rotation events and translate to Expo Push Token
 * without calling getDevicePushTokenAsync() inside the listener (avoids infinite loop).
 */
export const subscribeToPushTokenUpdates = (
  onToken: (expoPushToken: string) => void
): (() => void) => {
  if (Platform.OS === 'web' || isRunningInExpoGo()) {
    return () => {};
  }

  try {
    if (typeof Notifications.addPushTokenListener !== 'function') {
      return () => {};
    }

    const sub = Notifications.addPushTokenListener(async (devicePushToken) => {
      try {
        const tokenResponse = await Notifications.getExpoPushTokenAsync({
          projectId: getEasProjectId(),
          devicePushToken,
        });
        if (tokenResponse?.data && !tokenResponse.data.includes('mock')) {
          onToken(tokenResponse.data);
        }
      } catch (err: any) {
        console.warn('[Push] Failed to sync rotated push token:', err?.message || err);
      }
    });

    return () => {
      try {
        sub?.remove?.();
      } catch {}
    };
  } catch {
    return () => {};
  }
};
