import './nativePolyfills';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const TOKEN_KEY = 'bas_auth_token';
const REFRESH_TOKEN_KEY = 'bas_refresh_token';
const DEVICE_ID_KEY = 'bas_device_id';
const USER_KEY = 'bas_auth_user';
const PORTAL_KEY = 'bas_active_portal';
const API_URL_KEY = 'bas_custom_api_url';
const THEME_PREF_KEY = 'bas_theme_preference';
const PUSH_NOTIF_PREF_KEY = 'bas_push_notifications_pref';
const LOGOUT_REASON_KEY = 'bas_logout_reason';
const WORKSPACE_CONFIG_KEY = 'bas_workspace_config';
const WORKSPACE_CONFIGURED_FLAG = 'bas_is_workspace_configured';

let cachedDeviceId: string | null = null;
let _secureStore: any = null;
let _secureStoreChecked = false;

function getSecureStore(): any {
  if (_secureStoreChecked) {
    return _secureStore;
  }
  _secureStoreChecked = true;
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const { requireOptionalNativeModule } = require('expo-modules-core');
    const nativeMod = requireOptionalNativeModule?.('ExpoSecureStore');
    if (nativeMod?.__isPolyfill) {
      // Do not use in-memory SecureStore polyfill for persistent tokens; use AsyncStorage instead.
      _secureStore = null;
      return null;
    }
    const store = require('expo-secure-store');
    if (store && typeof store.setItemAsync === 'function' && !(store as any).__isPolyfill) {
      _secureStore = store;
    }
  } catch (err) {
    console.warn('[Storage] ExpoSecureStore native module unavailable, using fallback:', err);
    _secureStore = null;
  }
  return _secureStore;
}

export interface AppWorkspaceConfig {
  apiUrl: string;
  apiBaseUrl?: string;
  appName?: string;
  companyName?: string;
  companyFullName?: string;
  supportEmail?: string;
  supportPhone?: string;
  enableTurnstile?: boolean;
  configuredAt: string;
  source: 'qr_upload' | 'qr_scan' | 'manual' | 'preset';
}

export const storage = {
  async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
      console.error('Failed to save token', e);
    }
  },

  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to get token', e);
      return null;
    }
  },

  async removeToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to remove token', e);
    }
  },

  async setUser(user: any): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user', e);
    }
  },

  async getUser(): Promise<any | null> {
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to get user', e);
      return null;
    }
  },

  async removeUser(): Promise<void> {
    try {
      await AsyncStorage.removeItem(USER_KEY);
    } catch (e) {
      console.error('Failed to remove user', e);
    }
  },

  async setPortal(portal: string): Promise<void> {
    try {
      await AsyncStorage.setItem(PORTAL_KEY, portal);
    } catch (e) {
      console.error('Failed to save portal', e);
    }
  },

  async getPortal(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(PORTAL_KEY);
    } catch (e) {
      console.error('Failed to get portal', e);
      return null;
    }
  },

  async setCustomApiUrl(url: string): Promise<void> {
    try {
      await AsyncStorage.setItem(API_URL_KEY, url);
    } catch (e) {
      console.error('Failed to save custom API url', e);
    }
  },

  async getCustomApiUrl(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(API_URL_KEY);
    } catch (e) {
      console.error('Failed to get custom API url', e);
      return null;
    }
  },

  async setWorkspaceConfig(config: AppWorkspaceConfig): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.setItem(WORKSPACE_CONFIG_KEY, JSON.stringify(config)),
        AsyncStorage.setItem(WORKSPACE_CONFIGURED_FLAG, 'true'),
        AsyncStorage.setItem(API_URL_KEY, config.apiUrl),
      ]);
    } catch (e) {
      console.error('Failed to save workspace config', e);
    }
  },

  async getWorkspaceConfig(): Promise<AppWorkspaceConfig | null> {
    try {
      const raw = await AsyncStorage.getItem(WORKSPACE_CONFIG_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('Failed to read workspace config', e);
      return null;
    }
  },

  async isWorkspaceConfigured(): Promise<boolean> {
    try {
      const flag = await AsyncStorage.getItem(WORKSPACE_CONFIGURED_FLAG);
      return flag === 'true';
    } catch (e) {
      return false;
    }
  },

  async clearWorkspaceConfig(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        WORKSPACE_CONFIG_KEY,
        WORKSPACE_CONFIGURED_FLAG,
        API_URL_KEY,
      ]);
    } catch (e) {
      console.error('Failed to clear workspace config', e);
    }
  },

  async setThemePreference(pref: string): Promise<void> {
    try {
      await AsyncStorage.setItem(THEME_PREF_KEY, pref);
    } catch (e) {
      console.error('Failed to save theme preference', e);
    }
  },

  async getThemePreference(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(THEME_PREF_KEY);
    } catch (e) {
      console.error('Failed to get theme preference', e);
      return null;
    }
  },

  async setPushNotificationPref(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(PUSH_NOTIF_PREF_KEY, enabled ? 'true' : 'false');
    } catch (e) {
      console.error('Failed to save push notification preference', e);
    }
  },

  async getPushNotificationPref(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(PUSH_NOTIF_PREF_KEY);
      return val !== 'false';
    } catch (e) {
      return true;
    }
  },

  async setLogoutReason(reason: string): Promise<void> {
    try {
      await AsyncStorage.setItem(LOGOUT_REASON_KEY, reason);
    } catch (e) {
      console.error('Failed to save logout reason', e);
    }
  },

  async getLogoutReason(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(LOGOUT_REASON_KEY);
    } catch (e) {
      console.error('Failed to get logout reason', e);
      return null;
    }
  },

  async clearLogoutReason(): Promise<void> {
    try {
      await AsyncStorage.removeItem(LOGOUT_REASON_KEY);
    } catch (e) {
      console.error('Failed to clear logout reason', e);
    }
  },

  /**
   * 🔒 SECURE REFRESH TOKEN STORAGE (Requirement 5)
   * Stored in hardware-backed Expo SecureStore when supported,
   * with seamless, resilient fallback to persistent storage.
   */
  async setRefreshToken(refreshToken: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        try {
          localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        } catch {
          sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        }
        return;
      }
      const secureStore = getSecureStore();
      if (secureStore) {
        try {
          await secureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken, {
            keychainAccessible: secureStore.AFTER_FIRST_UNLOCK,
          });
          // Keep AsyncStorage clean so we never read a stale fallback value
          await AsyncStorage.removeItem('__sec_' + REFRESH_TOKEN_KEY).catch(() => {});
          return;
        } catch {
          // Delete stale SecureStore entry so getRefreshToken won't read an old rotated token
          await secureStore.deleteItemAsync(REFRESH_TOKEN_KEY).catch(() => {});
        }
      }
      // Fallback to AsyncStorage if native SecureStore throws or is unavailable
      await AsyncStorage.setItem('__sec_' + REFRESH_TOKEN_KEY, refreshToken);
    } catch (e) {
      console.warn('Failed to securely save refresh token', e);
      try {
        await AsyncStorage.setItem('__sec_' + REFRESH_TOKEN_KEY, refreshToken);
      } catch {}
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        try {
          return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
        } catch {
          return sessionStorage.getItem(REFRESH_TOKEN_KEY);
        }
      }
      const secureStore = getSecureStore();
      if (secureStore) {
        try {
          const val = await secureStore.getItemAsync(REFRESH_TOKEN_KEY);
          if (val) return val;
        } catch {}
      }
      // Fallback to AsyncStorage if SecureStore throws or returned null
      return await AsyncStorage.getItem('__sec_' + REFRESH_TOKEN_KEY);
    } catch (e) {
      console.warn('Failed to retrieve refresh token', e);
      try {
        return await AsyncStorage.getItem('__sec_' + REFRESH_TOKEN_KEY);
      } catch {
        return null;
      }
    }
  },

  async removeRefreshToken(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        try {
          localStorage.removeItem(REFRESH_TOKEN_KEY);
        } catch {}
        sessionStorage.removeItem(REFRESH_TOKEN_KEY);
        return;
      }
      const secureStore = getSecureStore();
      if (secureStore) {
        try {
          await secureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        } catch {}
      }
      await AsyncStorage.removeItem('__sec_' + REFRESH_TOKEN_KEY);
    } catch (e) {
      console.warn('Failed to securely remove refresh token', e);
      try {
        await AsyncStorage.removeItem('__sec_' + REFRESH_TOKEN_KEY);
      } catch {}
    }
  },

  /**
   * 📱 PERSISTENT SECURE DEVICE IDENTIFIER (Requirement 9)
   */
  async getDeviceId(): Promise<string> {
    if (cachedDeviceId) {
      return cachedDeviceId;
    }

    try {
      if (Platform.OS === 'web') {
        let webId = localStorage.getItem(DEVICE_ID_KEY);
        if (!webId) {
          webId = 'web_' + Math.random().toString(36).substring(2, 15);
          localStorage.setItem(DEVICE_ID_KEY, webId);
        }
        cachedDeviceId = webId;
        return webId;
      }

      const secureStore = getSecureStore();
      let deviceId: string | null = null;
      if (secureStore) {
        try {
          deviceId = await secureStore.getItemAsync(DEVICE_ID_KEY);
        } catch {}
      }

      if (!deviceId) {
        try {
          deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
        } catch {}
      }

      if (!deviceId) {
        const hex = '0123456789abcdef';
        let uuid = '';
        for (let i = 0; i < 36; i++) {
          if (i === 8 || i === 13 || i === 18 || i === 23) uuid += '-';
          else if (i === 14) uuid += '4';
          else uuid += hex[Math.floor(Math.random() * hex.length)];
        }
        deviceId = 'mob_' + uuid;
        if (secureStore) {
          try {
            await secureStore.setItemAsync(DEVICE_ID_KEY, deviceId, {
              keychainAccessible: secureStore.AFTER_FIRST_UNLOCK,
            });
          } catch {}
        }
        try {
          await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
        } catch {}
      }

      cachedDeviceId = deviceId;
      return deviceId;
    } catch {
      const fallbackId = 'mob_' + Date.now().toString(36);
      cachedDeviceId = fallbackId;
      return fallbackId;
    }
  },

  async clearAuth(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, PORTAL_KEY]),
        this.removeRefreshToken(),
      ]);
    } catch (e) {
      console.error('Failed to clear auth storage', e);
    }
  },
};
