import { storage } from './storage';
import { refreshAccessToken } from '../services/authService';

/**
 * 🔒 SECURE AUTHENTICATED FETCH WRAPPER (Requirement 11)
 * Automatically attaches Authorization header and transparently handles 401 token refresh.
 * If a 15-minute access token expires, it silently uses the 30-day refresh token in SecureStore
 * to rotate credentials and replay the request without user interruption.
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  let token = await storage.getToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token && !headers['Authorization'] && !headers['authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  headers['x-client-platform'] = 'mobile';

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (err) {
    throw err;
  }

  // If response is 401 Unauthorized (e.g. 15-minute access token expired)
  if (response.status === 401) {
    // Attempt automatic silent refresh
    const newToken = await refreshAccessToken();
    if (newToken) {
      // Retry request with fresh access token
      headers['Authorization'] = `Bearer ${newToken}`;
      try {
        response = await fetch(url, { ...options, headers });
      } catch (retryErr) {
        throw retryErr;
      }
    }
  }

  return response;
}
