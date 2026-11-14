/**
 * Safe Polyfill for Expo Native Modules
 *
 * Prevents "Cannot find native module 'ExpoApplication'" and missing notifications
 * module crashes when running in development environments, custom bundles, or
 * pre-built binaries that do not have the native package compiled in.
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
      applicationName: 'BAS Mobile',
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

  // 2. Fallbacks for ExpoNotifications native modules in case they are missing in the runtime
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

