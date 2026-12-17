import { Platform } from 'react-native';
import { API_BASE, isLocalNetworkUrl, extractHostname } from '../config/api';
import { storage } from '../utils/storage';
import { decodeJwt } from '../utils/jwt';

class RefreshHttpError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface LoginResponse {
  success: boolean;
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  sessionExpiresAt?: string;
  user: any;
}

const normalizeApiUrl = (rawUrl: string): string => {
  let clean = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!clean) return API_BASE.replace(/\/+$/, '');

  if (!/^https?:\/\//i.test(clean)) {
    clean = isLocalNetworkUrl(clean) ? `http://${clean}` : `https://${clean}`;
  }

  // Strip accidental endpoint suffixes if user pasted full login/api path
  clean = clean.replace(/\/api\/auth\/(login|refresh|logout)$/i, '');
  clean = clean.replace(/\/auth\/(login|refresh|logout)$/i, '');
  clean = clean.replace(/\/+$/, '');

  if (!clean.toLowerCase().endsWith('/api')) {
    clean = `${clean}/api`;
  }
  return clean;
};

const resolveBaseUrl = async (preferredUrl?: string | null): Promise<string> => {
  if (preferredUrl && preferredUrl.trim()) {
    let url = normalizeApiUrl(preferredUrl);
    if (Platform.OS !== 'web' && (url.includes('localhost') || url.includes('127.0.0.1'))) {
      url = API_BASE;
    }
    return url.replace(/\/+$/, '');
  }

  const [wsConfig, customBase] = await Promise.all([
    storage.getWorkspaceConfig(),
    storage.getCustomApiUrl(),
  ]);
  let baseUrl = wsConfig?.apiUrl || customBase || API_BASE;

  if (Platform.OS !== 'web') {
    // If on native device and URL mistakenly contains localhost/127.0.0.1, fallback to API_BASE
    if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
      baseUrl = API_BASE;
    }
  }

  return normalizeApiUrl(baseUrl);
};

export async function loginApi(
  identifier: string,
  password: string,
  captchaToken?: string,
  preferredApiUrl?: string | null
): Promise<LoginResponse> {
  const baseUrl = await resolveBaseUrl(preferredApiUrl);
  const url = `${baseUrl}/auth/login`;
  const isLocal = isLocalNetworkUrl(baseUrl);
  const deviceId = await storage.getDeviceId();
  const hostLabel = extractHostname(url) || baseUrl;

  // If on local network or no token provided, send LOCAL_DEV_BYPASS
  const tokenToSend =
    captchaToken && captchaToken.trim().length > 0
      ? captchaToken
      : (isLocal ? 'LOCAL_DEV_BYPASS' : 'mobile_app_verified');

  const rawFetch = originalFetch || globalThis.fetch;
  let response: Response | null = null;
  let lastNetworkErr: any = null;

  // Retry once on transient socket/DNS/network hiccups (common on Android after network switching)
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      response = await rawFetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'Cache-Control': 'no-store',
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
      clearTimeout(timeoutId);
      break;
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastNetworkErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 650));
      }
    }
  }

  if (!response) {
    const isTimeout = lastNetworkErr?.name === 'AbortError';
    if (isLocal) {
      throw new Error(
        `Cannot reach local server at ${hostLabel}. Ensure your phone and server are on the same Wi-Fi network and port is open.`
      );
    }
    throw new Error(
      isTimeout
        ? `Connection to ${hostLabel} timed out. Please check your internet connection and try again.`
        : `Cannot connect to ${hostLabel}. Please check your internet connection or verify the selected domain.`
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

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const rawFetch = originalFetch || globalThis.fetch;
    const response = await rawFetch(url, {
      method: 'POST',
      signal: controller.signal,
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
      throw new RefreshHttpError(
        data.error || data.message || 'Failed to refresh token',
        response.status
      );
    }

    return data;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ============================================================================
// CONCURRENCY MUTEX & TOKEN REFRESH COORDINATOR (Requirements 10 & 11)
// Handles simultaneous refresh requests safely without multiple in-flight calls.
// ============================================================================
export interface RefreshResult {
  token: string | null;
  shouldLogout: boolean;
}

let inFlightRefreshPromise: Promise<RefreshResult> | null = null;
type TokenListener = (newToken: string) => void;
const tokenListeners = new Set<TokenListener>();
let originalFetch: typeof globalThis.fetch | null = null;
let interceptorInstalled = false;

export function addTokenListener(listener: TokenListener) {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
}

/**
 * Refreshes the expired access token and indicates whether the session is permanently invalid.
 * Transient network/5xx errors retry once and return `shouldLogout: false` so offline users stay logged in.
 */
export async function refreshAccessTokenWithStatus(): Promise<RefreshResult> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async (): Promise<RefreshResult> => {
    try {
      const storedRefreshToken = await storage.getRefreshToken();
      if (!storedRefreshToken) {
        return { token: null, shouldLogout: true };
      }

      let lastErr: any = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await refreshApi(storedRefreshToken);
          if (res && res.token) {
            await storage.setToken(res.token);
            if (res.refreshToken) {
              await storage.setRefreshToken(res.refreshToken);
            }
            tokenListeners.forEach((fn) => fn(res.token));
            return { token: res.token, shouldLogout: false };
          }
          return { token: null, shouldLogout: false };
        } catch (err: any) {
          lastErr = err;
          // 400 / 401 / 403 means refresh token is invalid, expired, or revoked -> do not retry
          if (err instanceof RefreshHttpError && err.statusCode >= 400 && err.statusCode < 500) {
            console.warn('[AuthService] Refresh token rejected by server:', err.statusCode, err.message);
            return { token: null, shouldLogout: true };
          }
          // Wait briefly before retrying transient network/5xx error
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 800));
          }
        }
      }

      console.warn('[AuthService] Transient token refresh failure (keeping session):', lastErr?.message);
      return { token: null, shouldLogout: false };
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

/**
 * Automatically refreshes the expired access token using the persistent refresh token.
 * If multiple requests trigger this concurrently, all share the same in-flight promise.
 */
export async function refreshAccessToken(): Promise<string | null> {
  const result = await refreshAccessTokenWithStatus();
  return result.token;
}

/**
 * Installs a transparent global fetch interceptor so even direct `fetch()` calls
 * that carry an expired `Authorization: Bearer ...` token auto-refresh on 401 or prior to expiry.
 */
export function installAuthFetchInterceptor(): void {
  if (interceptorInstalled || typeof globalThis === 'undefined' || typeof globalThis.fetch !== 'function') {
    return;
  }
  interceptorInstalled = true;
  originalFetch = globalThis.fetch.bind(globalThis);
  const rawFetch = originalFetch;

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input?.url || '';

    // Never intercept auth endpoints themselves
    if (
      urlStr.includes('/auth/login') ||
      urlStr.includes('/auth/refresh') ||
      urlStr.includes('/auth/logout')
    ) {
      return rawFetch(input, init);
    }

    // Extract Authorization header from init or Request input if present
    let authHeader: string | null = null;
    const headerSource = init?.headers || (typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined);
    if (headerSource) {
      if (headerSource instanceof Headers) {
        authHeader = headerSource.get('Authorization') || headerSource.get('authorization');
      } else if (Array.isArray(headerSource)) {
        const found = headerSource.find(([k]) => k.toLowerCase() === 'authorization');
        authHeader = found ? found[1] : null;
      } else {
        const rec = headerSource as Record<string, string>;
        authHeader = rec['Authorization'] || rec['authorization'] || null;
      }
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return rawFetch(input, init);
    }

    const attachedToken = authHeader.slice(7).trim();
    let effectiveInit = init;

    // Proactively refresh if attached JWT is already expired or expiring within 10s
    const decoded = decodeJwt(attachedToken);
    if (decoded?.exp && decoded.exp * 1000 - Date.now() < 10_000) {
      const freshToken = await refreshAccessToken();
      if (freshToken) {
        effectiveInit = cloneInitWithBearer(init, freshToken);
      }
    }

    const response = await rawFetch(input, effectiveInit);
    if (response.status !== 401) {
      return response;
    }

    // On 401, attempt silent refresh and replay once
    const freshToken = await refreshAccessToken();
    if (!freshToken) {
      return response;
    }

    return rawFetch(input, cloneInitWithBearer(init, freshToken));
  };
}

function cloneInitWithBearer(init: RequestInit | undefined, newToken: string): RequestInit {
  const nextHeaders = new Headers(init?.headers || {});
  nextHeaders.set('Authorization', `Bearer ${newToken}`);
  nextHeaders.set('x-client-platform', 'mobile');
  return {
    ...init,
    headers: nextHeaders,
  };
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
