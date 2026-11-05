// Breadcrumb: bas_mobile/src/staff/chat/chatNotificationHelper.ts

import { Platform, Vibration } from 'react-native';

const NOTIFICATION_SOUND_URL =
  'https://assets.mixkit.co/active_storage/sfx/2346/2346-preview.mp3';

let audioInstance: any = null;

export const playNotificationChime = () => {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Audio' in window) {
      if (!audioInstance) {
        audioInstance = new (window as any).Audio(NOTIFICATION_SOUND_URL);
      }
      audioInstance.currentTime = 0;
      audioInstance.volume = 0.9;
      audioInstance.play().catch(() => {
        // Audio autoplay may be restricted until user interaction
      });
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

export const requestNotificationPermission = async () => {
  try {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      await Notification.requestPermission();
    }
  } catch {}
};

export const triggerSystemShutterNotification = (
  title: string,
  body: string,
  onClick?: () => void
) => {
  try {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      const notif = new Notification(title, {
        body,
        silent: true,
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
  } catch {}
};

