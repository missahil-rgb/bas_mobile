import { Platform } from 'react-native';
import Constants from 'expo-constants';

const DEFAULT_PORT = process.env.EXPO_PUBLIC_DEFAULT_PORT || '8000';
// Active LAN IP of the development PC
const DEFAULT_LAN_IP = process.env.EXPO_PUBLIC_DEFAULT_LAN_IP || '192.168.1.97';

/**
 * Extracts clean hostname from URL, host, or IP string.
 */
export function extractHostname(urlOrHost: string): string {
  let cleaned = (urlOrHost || '').trim();
  // Strip protocol
  cleaned = cleaned.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
  // Strip credentials
  cleaned = cleaned.replace(/^[^/@]+@/, '');
  // Strip path, query, hash
  cleaned = cleaned.split('/')[0].split('?')[0].split('#')[0];
  // Strip port (handle IPv6 in brackets e.g. [::1]:8000)
  if (cleaned.startsWith('[') && cleaned.includes(']')) {
    cleaned = cleaned.substring(1, cleaned.indexOf(']'));
  } else {
    cleaned = cleaned.split(':')[0];
  }
  return cleaned.replace(/^::ffff:/, '').trim().toLowerCase();
}

/**
 * Checks if a given host is a local or intranet network address
 * (e.g. localhost, 127.0.0.1, 10.x.x.x, 192.168.x.x, 172.16-31.x.x, 10.0.2.2).
 */
export function isLocalNetworkHost(host: string): boolean {
  const clean = host.replace(/^::ffff:/, '').trim().toLowerCase();
  if (
    clean === 'localhost' ||
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === '0.0.0.0' ||
    clean === '10.0.2.2' || // Android emulator loopback
    clean === '10.0.3.2' || // Genymotion loopback
    clean.endsWith('.local')
  ) {
    return true;
  }

  // 192.168.0.0 - 192.168.255.255
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(clean)) {
    return true;
  }

  // 10.0.0.0 - 10.255.255.255
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(clean)) {
    return true;
  }

  // 172.16.0.0 - 172.31.255.255
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(clean)) {
    return true;
  }

  return false;
}

/**
 * Checks if a URL or hostname is on a local network.
 */
export function isLocalNetworkUrl(urlOrHost?: string): boolean {
  if (!urlOrHost) return false;
  const host = extractHostname(urlOrHost);
  return isLocalNetworkHost(host);
}

export function getDetectedHostIp(): string {
  // 1. Try to auto-detect host IP from Expo Metro server
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any).manifest?.debuggerHost;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return ip;
    }
  }

  // 2. Fallback based on platform
  if (Platform.OS === 'web') {
    return 'localhost';
  }

  // Physical Android/iOS devices must use the PC's LAN IP
  return DEFAULT_LAN_IP;
}

export function getApiBaseUrl(): string {
  const host = getDetectedHostIp();

  const configuredUrl =
    process.env.EXPO_PUBLIC_API_URL ||
    (process.env.EXPO_PUBLIC_API_BASE_URL ? `${process.env.EXPO_PUBLIC_API_BASE_URL}/api` : '');

  if (configuredUrl) {
    const envUrl = configuredUrl.trim();
    // If on native device and URL mistakenly contains localhost/127.0.0.1, swap to active host IP
    if (Platform.OS !== 'web' && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
      return envUrl.replace(/localhost|127\.0\.0\.1/, host);
    }

    // If on native device and URL contains a local/LAN IP and host is detected from Metro,
    // swap to active host IP to prevent stale IP issues across Wi-Fi reconnects
    if (Platform.OS !== 'web' && isLocalNetworkUrl(envUrl) && host && host !== 'localhost') {
      const envHost = extractHostname(envUrl);
      if (envHost && envHost !== host) {
        return envUrl.replace(envHost, host);
      }
    }

    return envUrl;
  }

  return `http://${host}:${DEFAULT_PORT}/api`;
}

export const API_BASE = getApiBaseUrl();

// Cloudflare Turnstile Site Key
export const TURNSTILE_SITE_KEY =
  process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAADwb-tyyLQNGLRIM';

// Cloudflare Turnstile Domain for WebView baseUrl
export const TURNSTILE_DOMAIN =
  process.env.EXPO_PUBLIC_TURNSTILE_DOMAIN || 'https://finwellgrowth.cloud';

// Company Details
export const COMPANY_NAME =
  process.env.EXPO_PUBLIC_COMPANY_NAME || 'Finwell';

export const COMPANY_FULL_NAME =
  process.env.EXPO_PUBLIC_COMPANY_FULL_NAME || 'Finwell Growth Solutions Pvt. Ltd';

export const COMPANY_ADDRESS =
  process.env.EXPO_PUBLIC_COMPANY_ADDRESS ||
  '992, BASEMENT, PASHUPATI DA GRANDS, CIVIL LINES, JHANSI';

export const COMPANY_CONTACT_NUMBER =
  process.env.EXPO_PUBLIC_COMPANY_CONTACT_NUMBER || '+918808192939 , +91 7348192939';

export const COMPANY_CONTACT_EMAIL =
  process.env.EXPO_PUBLIC_COMPANY_CONTACT_EMAIL || 'info@finwellgrowth.com';

export const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || 'Bizzomation';

/**
 * Determines whether Cloudflare Turnstile captcha verification should be shown and required.
 * Returns false when:
 * 1. TURNSTILE_SITE_KEY is not configured
 * 2. Accessing locally (running on web on local host, or target API is a local/private network IP e.g. 192.168.x.x, 127.0.0.1)
 * Returns true when:
 * 1. Connected to live production server (finwellgrowth.cloud domain)
 * 2. Workspace config explicitly enables Turnstile
 * 3. EXPO_PUBLIC_ENABLE_TURNSTILE is true and accessing a remote network
 */
export function isTurnstileVerificationRequired(
  apiUrl?: string,
  workspaceConfig?: { enableTurnstile?: boolean } | null
): boolean {
  if (!TURNSTILE_SITE_KEY) {
    return false;
  }

  const target = apiUrl || API_BASE;
  const isLocal = isLocalNetworkUrl(target);

  // 1. If accessing a local/private network IP (192.168.x.x, 127.0.0.1, localhost), bypass captcha
  if (isLocal) {
    return false;
  }

  // 2. Check if running in web browser on a local IP/host
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    if (isLocalNetworkHost(window.location.hostname)) {
      return false;
    }
  }

  // 3. If connected to live server (finwellgrowth.cloud domain), ALWAYS require captcha!
  // The live backend enforces Cloudflare Turnstile on all non-local logins.
  const host = extractHostname(target);
  if (host === 'finwellgrowth.cloud' || host.endsWith('.finwellgrowth.cloud')) {
    return true;
  }

  // 4. If workspace config explicitly specifies enableTurnstile, respect it
  if (workspaceConfig && typeof workspaceConfig.enableTurnstile === 'boolean') {
    return workspaceConfig.enableTurnstile;
  }

  // 5. Check environment variable override
  if (process.env.EXPO_PUBLIC_ENABLE_TURNSTILE === 'false') {
    return false;
  }

  return true;
}
