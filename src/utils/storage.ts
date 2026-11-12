import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'bas_auth_token';
const USER_KEY = 'bas_auth_user';
const PORTAL_KEY = 'bas_active_portal';
const API_URL_KEY = 'bas_custom_api_url';
const THEME_PREF_KEY = 'bas_theme_preference';
const LOGOUT_REASON_KEY = 'bas_logout_reason';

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

  async clearAuth(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, PORTAL_KEY]);
    } catch (e) {
      console.error('Failed to clear auth storage', e);
    }
  },
};
