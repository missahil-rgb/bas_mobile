/**
 * Universal Safe Polyfill for Expo Native Modules
 *
 * Prevents "Cannot find native module '...'" top-level crashes in Expo Go,
 * development clients, web browsers, and pre-built binaries.
 *
 * Ensures that ANY missing native module (such as ExpoNotificationCategoriesModule,
 * ExpoBackgroundNotificationTasksModule, ExpoUI, ExpoGlassEffect, ExpoUpdates, ExpoSecureStore)
 * returns a resilient, safe mock object instead of throwing an unhandled exception that kills Expo Go.
 */

const setupNativePolyfills = () => {
  if (typeof globalThis === 'undefined') return;

  const g = globalThis as any;

  // In-memory key-value store for SecureStore polyfill
  const secureMemoryStore = new Map<string, string>();

  // Cache of mock modules
  const mockModulesCache = new Map<string, any>();

  /**
   * Creates a self-healing mock module proxy that returns safe no-op methods and promises
   * for any requested property or method call.
   */
  const createMockModule = (moduleName: string): any => {
    // 1. Module-specific smart implementations:

    if (moduleName === 'ExpoSecureStore') {
      return {
        __isPolyfill: true,
        AFTER_FIRST_UNLOCK: 0,
        AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
        ALWAYS: 2,
        WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 3,
        ALWAYS_THIS_DEVICE_ONLY: 4,
        WHEN_UNLOCKED: 5,
        WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
        getValueWithKeyAsync: async (key: string) => secureMemoryStore.get(key) ?? null,
        setValueWithKeyAsync: async (value: string, key: string) => {
          secureMemoryStore.set(key, String(value));
          return true;
        },
        deleteValueWithKeyAsync: async (key: string) => {
          secureMemoryStore.delete(key);
          return true;
        },
        getValueWithKeySync: (key: string) => secureMemoryStore.get(key) ?? null,
        setValueWithKeySync: (value: string, key: string) => {
          secureMemoryStore.set(key, String(value));
          return true;
        },
        canUseBiometricAuthentication: () => false,
        isAvailableAsync: async () => true,
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoApplication') {
      return {
        applicationId: 'com.bizzomationapp',
        applicationName: 'Bizzomation',
        nativeApplicationVersion: '1.0.0',
        nativeBuildVersion: '2',
        getAndroidId: () => null,
        getInstallReferrerAsync: async () => '',
        getInstallationTimeAsync: async () => Date.now(),
        getLastUpdateTimeAsync: async () => Date.now(),
        getIosPushNotificationServiceEnvironmentAsync: async () => 'production',
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationCategoriesModule') {
      return {
        setNotificationCategoryAsync: async () => [],
        getNotificationCategoriesAsync: async () => [],
        deleteNotificationCategoryAsync: async () => true,
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationChannelManager') {
      return {
        setNotificationChannelAsync: async () => null,
        getNotificationChannelAsync: async () => null,
        deleteNotificationChannelAsync: async () => {},
        getNotificationChannelsAsync: async () => [],
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationChannelGroupManager') {
      return {
        setNotificationChannelGroupAsync: async () => null,
        getNotificationChannelGroupAsync: async () => null,
        deleteNotificationChannelGroupAsync: async () => {},
        getNotificationChannelGroupsAsync: async () => [],
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationPresenter') {
      return {
        presentNotificationAsync: async () => '',
        dismissNotificationAsync: async () => {},
        dismissAllNotificationsAsync: async () => {},
        getPresentedNotificationsAsync: async () => [],
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationScheduler') {
      return {
        scheduleNotificationAsync: async () => '',
        cancelScheduledNotificationAsync: async () => {},
        cancelAllScheduledNotificationsAsync: async () => {},
        getAllScheduledNotificationsAsync: async () => [],
        getNextTriggerDateAsync: async () => null,
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationsEmitter') {
      return {
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
        emit: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationsHandlerModule') {
      return {
        handleNotificationAsync: async () => ({}),
        registerType: () => {},
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoNotificationPermissionsModule') {
      return {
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
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoPushTokenManager') {
      return {
        getDevicePushTokenAsync: async () => 'mock-device-push-token',
        unregisterForNotificationsAsync: async () => {},
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'NotificationsServerRegistrationModule') {
      return {
        getRegistrationInfoAsync: async () => null,
        setRegistrationInfoAsync: async () => {},
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoBadgeModule') {
      return {
        getBadgeCountAsync: async () => 0,
        setBadgeCountAsync: async () => true,
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoBackgroundNotificationTasksModule') {
      return {
        registerTaskAsync: async () => {},
        unregisterTaskAsync: async () => {},
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoGlassEffect') {
      return {
        isLiquidGlassAvailable: false,
        isGlassEffectAPIAvailable: false,
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    if (moduleName === 'ExpoUpdates') {
      return {
        isEmbeddedLaunch: true,
        isEnabled: false,
        isEmergencyLaunch: false,
        manifest: {},
        updateId: null,
        channel: null,
        runtimeVersion: null,
        reloadAsync: async () => {},
        checkForUpdateAsync: async () => ({ isAvailable: false }),
        fetchUpdateAsync: async () => ({ isNew: false }),
        addListener: () => ({ remove: () => {} }),
        removeListeners: () => {},
      };
    }

    // 2. Generic Proxy for any other missing native module
    const target: any = {
      __isMock: true,
      __moduleName: moduleName,
      addListener: () => ({ remove: () => {} }),
      removeListeners: () => {},
      removeAllListeners: () => {},
    };

    return new Proxy(target, {
      get(t, prop, receiver) {
        if (prop in t) {
          return t[prop];
        }
        if (prop === 'then') {
          // Avoid making the mock appear like a Promise
          return undefined;
        }
        if (typeof prop === 'symbol') {
          return undefined;
        }
        // Return a mock function that safely resolves or returns empty
        const mockFn = (..._args: any[]) => {
          return Promise.resolve(null);
        };
        mockFn.addListener = () => ({ remove: () => {} });
        mockFn.remove = () => {};
        return mockFn;
      },
      set(t, prop, value) {
        t[prop] = value;
        return true;
      },
    });
  };

  const getOrCreateSafeMock = (moduleName: string) => {
    if (!mockModulesCache.has(moduleName)) {
      mockModulesCache.set(moduleName, createMockModule(moduleName));
    }
    return mockModulesCache.get(moduleName);
  };

  // Ensure g.expo exists
  if (!g.expo) {
    g.expo = {};
  }

  // Intercept g.expo.modules with a dynamic fallback Proxy
  const realModules = g.expo.modules || {};
  const modulesProxy = new Proxy(realModules, {
    get(target, prop, receiver) {
      if (typeof prop !== 'string') {
        return Reflect.get(target, prop, receiver);
      }

      // Check if real native module exists in current runtime
      try {
        const real = target[prop];
        if (real !== undefined && real !== null) {
          return real;
        }
      } catch (_) {}

      // Special case: ExpoGo is intentionally null outside Expo Go
      if (prop === 'ExpoGo') {
        try {
          return target.ExpoGo ?? null;
        } catch {
          return null;
        }
      }

      // Fall back to safe mock so requireNativeModule never throws in Expo Go!
      return getOrCreateSafeMock(prop);
    },
    has(_target, prop) {
      if (typeof prop === 'string' && prop === 'ExpoGo') {
        try {
          return prop in realModules;
        } catch {
          return false;
        }
      }
      return true;
    },
  });

  try {
    Object.defineProperty(g.expo, 'modules', {
      get: () => modulesProxy,
      set: (_val) => {
        // preserve proxy
      },
      configurable: true,
      enumerable: true,
    });
  } catch {
    try {
      g.expo.modules = modulesProxy;
    } catch {}
  }

  // Also hook into React Native NativeModules for legacy modules
  try {
    const { NativeModules } = require('react-native');
    if (NativeModules && !NativeModules.ExpoSecureStore) {
      NativeModules.ExpoSecureStore = getOrCreateSafeMock('ExpoSecureStore');
    }
  } catch {}

  // Monkey-patch requireNativeModule on expo-modules-core if present
  try {
    const expoCore = require('expo-modules-core');
    if (expoCore) {
      if (typeof expoCore.requireNativeModule === 'function') {
        const origReq = expoCore.requireNativeModule;
        expoCore.requireNativeModule = (modName: string) => {
          try {
            const m = origReq(modName);
            if (m) return m;
          } catch (_) {}
          // ExpoGo must remain null outside Expo Go so isRunningInExpoGo() stays accurate
          if (modName === 'ExpoGo') return null;
          return getOrCreateSafeMock(modName);
        };
      }
      if (typeof expoCore.requireOptionalNativeModule === 'function') {
        const origOpt = expoCore.requireOptionalNativeModule;
        expoCore.requireOptionalNativeModule = (modName: string) => {
          try {
            const m = origOpt(modName);
            if (m) return m;
          } catch (_) {}
          if (modName === 'ExpoGo') return null;
          return getOrCreateSafeMock(modName);
        };
      }
    }
  } catch {}

  // Monkey-patch requireNativeModule on expo package exports if present
  try {
    const expoPkg = require('expo');
    if (expoPkg) {
      if (typeof expoPkg.requireNativeModule === 'function') {
        const origReq = expoPkg.requireNativeModule;
        expoPkg.requireNativeModule = (modName: string) => {
          try {
            const m = origReq(modName);
            if (m) return m;
          } catch (_) {}
          if (modName === 'ExpoGo') return null;
          return getOrCreateSafeMock(modName);
        };
      }
      if (typeof expoPkg.requireOptionalNativeModule === 'function') {
        const origOpt = expoPkg.requireOptionalNativeModule;
        expoPkg.requireOptionalNativeModule = (modName: string) => {
          try {
            const m = origOpt(modName);
            if (m) return m;
          } catch (_) {}
          if (modName === 'ExpoGo') return null;
          return getOrCreateSafeMock(modName);
        };
      }
    }
  } catch {}
};

setupNativePolyfills();

export default setupNativePolyfills;
