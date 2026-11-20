/**
 * Safe Polyfill for Expo Native Modules
 *
 * Prevents "Cannot find native module 'ExpoApplication'", missing notifications,
 * and missing 'ExpoSecureStore' module crashes when running in development environments,
 * custom bundles, OTA updates, or pre-built binaries that do not have the native package compiled in.
 */

const setupNativePolyfills = () => {
  if (typeof globalThis === 'undefined') return;

  const g = globalThis as any;

  if (!g.expo) {
    g.expo = { modules: {} };
  } else if (!g.expo.modules) {
    g.expo.modules = {};
  }

  // 1. Fallback for ExpoApplication
  if (!g.expo.modules.ExpoApplication) {
    const fallbackExpoApplication = {
      applicationId: 'com.finwellsahil.bas_mobile',
      applicationName: 'Bizzomation',
      nativeApplicationVersion: '1.0.0',
      nativeBuildVersion: '2',
      getAndroidId: () => null,
      getInstallReferrerAsync: async () => '',
      getInstallationTimeAsync: async () => Date.now(),
      getLastUpdateTimeAsync: async () => Date.now(),
      getIosPushNotificationServiceEnvironmentAsync: async () => 'production',
    };

    try {
      g.expo.modules.ExpoApplication = fallbackExpoApplication;
    } catch {
      try {
        Object.defineProperty(g.expo.modules, 'ExpoApplication', {
          value: fallbackExpoApplication,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } catch {}
    }
  }

  // 2. Fallback for ExpoSecureStore (prevents crash when prebuilt APK lacks native module)
  if (!g.expo.modules.ExpoSecureStore) {
    const memoryStore = new Map<string, string>();
    const fallbackExpoSecureStore = {
      AFTER_FIRST_UNLOCK: 0,
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
      ALWAYS: 2,
      WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 3,
      ALWAYS_THIS_DEVICE_ONLY: 4,
      WHEN_UNLOCKED: 5,
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
      getValueWithKeyAsync: async (key: string) => {
        return memoryStore.has(key) ? (memoryStore.get(key) as string) : null;
      },
      setValueWithKeyAsync: async (value: string, key: string) => {
        memoryStore.set(key, String(value));
        return true;
      },
      deleteValueWithKeyAsync: async (key: string) => {
        memoryStore.delete(key);
        return true;
      },
      getValueWithKeySync: (key: string) => {
        return memoryStore.has(key) ? (memoryStore.get(key) as string) : null;
      },
      setValueWithKeySync: (value: string, key: string) => {
        memoryStore.set(key, String(value));
        return true;
      },
      canUseBiometricAuthentication: () => false,
      isAvailableAsync: async () => true,
    };

    try {
      g.expo.modules.ExpoSecureStore = fallbackExpoSecureStore;
    } catch {
      try {
        Object.defineProperty(g.expo.modules, 'ExpoSecureStore', {
          value: fallbackExpoSecureStore,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } catch {}
    }

    try {
      const { NativeModules } = require('react-native');
      if (NativeModules && !NativeModules.ExpoSecureStore) {
        NativeModules.ExpoSecureStore = fallbackExpoSecureStore;
      }
    } catch {}
  }

  // 3. Fallbacks for ExpoNotifications native modules in case they are missing in the runtime
  const notificationModules: Record<string, any> = {
    ExpoNotificationCategoriesModule: {
      setNotificationCategoryAsync: async () => [],
      deleteNotificationCategoryAsync: async () => true,
      getNotificationCategoriesAsync: async () => [],
    },
    ExpoNotificationChannelManager: {
      setNotificationChannelAsync: async () => null,
      getNotificationChannelAsync: async () => null,
      deleteNotificationChannelAsync: async () => {},
      getNotificationChannelsAsync: async () => [],
    },
    ExpoNotificationChannelGroupManager: {
      setNotificationChannelGroupAsync: async () => null,
      getNotificationChannelGroupAsync: async () => null,
      deleteNotificationChannelGroupAsync: async () => {},
      getNotificationChannelGroupsAsync: async () => [],
    },
    ExpoNotificationPresenter: {
      presentNotificationAsync: async () => '',
      dismissNotificationAsync: async () => {},
      dismissAllNotificationsAsync: async () => {},
      getPresentedNotificationsAsync: async () => [],
    },
    ExpoNotificationPermissionsModule: {
      getPermissionsAsync: async () => ({
        status: 'granted',
        granted: true,
        canAskAgain: true,
        expires: 'never',
      }),
      requestPermissionsAsync: async () => ({
        status: 'granted',
        granted: true,
        canAskAgain: true,
        expires: 'never',
      }),
    },
    ExpoBadgeModule: {
      getBadgeCountAsync: async () => 0,
      setBadgeCountAsync: async () => true,
    },
    ExpoBackgroundNotificationTasksModule: {
      registerTaskAsync: async () => {},
      unregisterTaskAsync: async () => {},
    },
  };

  Object.entries(notificationModules).forEach(([modName, fallbackObj]) => {
    if (!g.expo.modules[modName]) {
      try {
        g.expo.modules[modName] = fallbackObj;
      } catch {
        try {
          Object.defineProperty(g.expo.modules, modName, {
            value: fallbackObj,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        } catch {}
      }
    }
  });
};

setupNativePolyfills();

export default setupNativePolyfills;

