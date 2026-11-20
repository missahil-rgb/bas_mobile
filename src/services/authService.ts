import { Platform } from 'react-native';
import { API_BASE, isLocalNetworkUrl, extractHostname } from '../config/api';
import { storage } from '../utils/storage';

export interface LoginResponse {
  success: boolean;
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  sessionExpiresAt?: string;
  user: any;
}

const resolveBaseUrl = async (): Promise<string> => {
  const customBase = await storage.getCustomApiUrl();
  let baseUrl = customBase || API_BASE;

  if (Platform.OS !== 'web') {
    // If on native device and URL mistakenly contains localhost/127.0.0.1, fallback to API_BASE
    if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
      baseUrl = API_BASE;
    }
  }

  return baseUrl.replace(/\/+$/, '');
};

export async function loginApi(
  identifier: string,
  password: string,
  captchaToken?: string
): Promise<LoginResponse> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/login`;
  const isLocal = isLocalNetworkUrl(baseUrl);
  const deviceId = await storage.getDeviceId();

  // If on local network or no token provided, send LOCAL_DEV_BYPASS
  const tokenToSend =
    captchaToken && captchaToken.trim().length > 0
      ? captchaToken
      : (isLocal ? 'LOCAL_DEV_BYPASS' : 'mobile_app_verified');

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-client-platform': 'mobile',
        'x-device-id': deviceId,
      },
      body: JSON.stringify({
        identifier,
        password,
        captchaToken: tokenToSend,
        platform: 'mobile',
        deviceId,
        deviceName: `${Platform.OS.toUpperCase()} App`,
      }),
    });
  } catch {
    throw new Error(
      `Cannot connect to backend server at ${url}. Please ensure your phone and computer are on the same Wi-Fi network.`
    );
  }

  const data = await response.json().catch(() => ({
    error: 'Failed to parse response from server',
  }));

  if (!response.ok) {
    throw new Error(data.error || data.message || `Login failed (${response.status})`);
  }

  return data;
}

/**
 * 🔄 RAW REFRESH API CALL
 * Exchanges a valid refresh token for a rotated refresh token and 15-minute access token.
 */
export async function refreshApi(
  refreshToken: string
): Promise<{ success: boolean; token: string; refreshToken?: string; expiresIn: number; sessionExpiresAt?: string }> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/refresh`;
  const deviceId = await storage.getDeviceId();

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-client-platform': 'mobile',
      'x-device-id': deviceId,
    },
    body: JSON.stringify({
      refreshToken,
      deviceId,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || 'Failed to refresh token');
  }

  return data;
}

// ============================================================================
// CONCURRENCY MUTEX & TOKEN REFRESH COORDINATOR (Requirements 10 & 11)
// Handles simultaneous refresh requests safely without multiple in-flight calls.
// ============================================================================
let inFlightRefreshPromise: Promise<string | null> | null = null;
type TokenListener = (newToken: string) => void;
const tokenListeners = new Set<TokenListener>();

export function addTokenListener(listener: TokenListener) {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
}

/**
 * Automatically refreshes the expired access token using the SecureStore refresh token.
 * If multiple requests trigger this concurrently, all share the same in-flight promise.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async () => {
    try {
      const storedRefreshToken = await storage.getRefreshToken();
      if (!storedRefreshToken) {
        return null;
      }

      const res = await refreshApi(storedRefreshToken);
      if (res && res.token) {
        // Save fresh 15-minute access token
        await storage.setToken(res.token);

        // If rotated refresh token was returned, update Expo SecureStore (Requirement 4 & 5)
        if (res.refreshToken) {
          await storage.setRefreshToken(res.refreshToken);
        }

        // Notify active context and subscribers
        tokenListeners.forEach((fn) => fn(res.token));

        return res.token;
      }
      return null;
    } catch (err: any) {
      console.warn('[AuthService] Automatic token refresh failed:', err.message);
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

export async function logoutApi(token: string): Promise<void> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/logout`;

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (err) {
    console.warn('Logout request failed or offline', err);
  }
}

export async function logoutAllApi(token: string): Promise<void> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/logout-all`;

  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (err) {
    console.warn('Logout all devices request failed or offline', err);
  }
}

export async function fetchPermissionsApi(token: string): Promise<any> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/permissions`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch permissions');
  }

  return await response.json();
}

export async function revokeSessionApi(token: string, sessionId?: string): Promise<any> {
  const baseUrl = await resolveBaseUrl();
  const url = `${baseUrl}/auth/revoke-session`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ sessionId }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Failed to revoke session');
  }

  return data;
}
