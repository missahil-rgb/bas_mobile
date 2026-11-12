import { Platform } from 'react-native';
import { API_BASE, isLocalNetworkUrl, extractHostname } from '../config/api';
import { storage } from '../utils/storage';

export interface LoginResponse {
  success: boolean;
  token: string;
  user: any;
}

const resolveBaseUrl = async (): Promise<string> => {
  const customBase = await storage.getCustomApiUrl();
  let baseUrl = customBase || API_BASE;

  if (Platform.OS !== 'web') {
    if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
      baseUrl = API_BASE;
    } else if (customBase && isLocalNetworkUrl(customBase) && isLocalNetworkUrl(API_BASE)) {
      const customHost = extractHostname(customBase);
      const activeHost = extractHostname(API_BASE);
      if (customHost !== activeHost) {
        baseUrl = API_BASE;
      }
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
      },
      body: JSON.stringify({
        identifier,
        password,
        captchaToken: tokenToSend,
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
