// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/adminAttendanceControlService.ts

import { authFetch } from '../../../utils/authFetch';

export interface IpEntry {
  id: string;
  label: string;
  ip: string;
  type?: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface OfficeLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  isActive: boolean;
  address?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DetectedSessionNetwork {
  ip: string;
  city: string;
}

export interface AttendanceControlStats {
  totalIps: number;
  isCurrentIpWhitelisted: boolean;
  totalLocations: number;
  activeLocations: number;
  avgRadius: number;
}

const IPV4_REGEX =
  /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

function cleanUrl(apiUrl: string): string {
  const trimmed = (apiUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return trimmed;
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      json?.message ||
      json?.error ||
      `${fallbackMsg} (HTTP ${res.status})`;
    const err = new Error(res.status === 403 ? `[403] ${msg}` : msg);
    (err as any).status = res.status;
    throw err;
  }
  return json;
}

export const adminAttendanceControlService = {
  // ── IP Formatting & Validation (matches web IpModal) ──
  formatIpInput: (val: string): string => {
    if (!val) return '';
    let clean = val.replace(/[^0-9.]/g, '');
    const parts = clean.split('.');
    if (parts.length > 4) clean = parts.slice(0, 4).join('.');

    const finalParts = clean.split('.').map((part) => {
      if (part === '') return '';
      let p = part.slice(0, 3);
      if (parseInt(p, 10) > 255) p = '255';
      return p;
    });

    let result = finalParts.join('.');
    if (val.endsWith('.') && finalParts.length < 4 && !result.endsWith('.')) {
      result += '.';
    }
    return result;
  },

  isValidIpv4: (ip: string): boolean => IPV4_REGEX.test((ip || '').trim()),

  validateLocationInput: (input: {
    name: string;
    latitude: string;
    longitude: string;
    radius: number;
  }): string | null => {
    const name = input.name.trim();
    const lat = Number(input.latitude);
    const lon = Number(input.longitude);
    const radius = Number(input.radius);

    if (!name) return 'Location name is required.';
    if (!input.latitude.trim()) return 'Latitude is required.';
    if (!input.longitude.trim()) return 'Longitude is required.';
    if (!Number.isFinite(lat)) return 'Latitude must be a valid number.';
    if (!Number.isFinite(lon)) return 'Longitude must be a valid number.';
    if (lat < -90 || lat > 90) return 'Latitude must be between -90 and 90.';
    if (lon < -180 || lon > 180)
      return 'Longitude must be between -180 and 180.';
    if (!Number.isFinite(radius) || radius < 10) {
      return 'Radius must be at least 10 meters.';
    }
    return null;
  },

  // ── Detect Current Public IP (ipapi.co -> api.ipify.org fallback) ──
  detectCurrentPublicIp: async (): Promise<DetectedSessionNetwork | null> => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = await res.json();
        if (data?.ip) {
          return {
            ip: String(data.ip),
            city: String(data.city || 'Current Location'),
          };
        }
      }
    } catch {}

    try {
      const res = await fetch('https://api.ipify.org?format=json');
      if (res.ok) {
        const data = await res.json();
        if (data?.ip) {
          return {
            ip: String(data.ip),
            city: 'Current Location',
          };
        }
      }
    } catch {}

    return null;
  },

  // ── GET /api/allowed-ips ──
  getAllIps: async (apiUrl: string, token: string): Promise<IpEntry[]> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/allowed-ips?_t=${Date.now()}`,
      { headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow(res, 'Failed to load allowed IPs');
    const data = json?.data?.data ?? json?.data ?? json;
    return Array.isArray(data) ? data : [];
  },

  // ── POST /api/allowed-ips ──
  addIp: async (
    apiUrl: string,
    token: string,
    label: string,
    ip: string
  ): Promise<IpEntry> => {
    const res = await authFetch(`${cleanUrl(apiUrl)}/allowed-ips`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ label: label.trim(), ip: ip.trim() }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to add allowed IP');
    return (json?.data ?? json) as IpEntry;
  },

  // ── PATCH /api/allowed-ips/:id ──
  updateIp: async (
    apiUrl: string,
    token: string,
    id: string,
    label: string,
    ip: string
  ): Promise<IpEntry> => {
    const res = await authFetch(`${cleanUrl(apiUrl)}/allowed-ips/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ label: label.trim(), ip: ip.trim() }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update allowed IP');
    return (json?.data ?? json) as IpEntry;
  },

  // ── DELETE /api/allowed-ips/:id ──
  deleteIp: async (
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> => {
    const res = await authFetch(`${cleanUrl(apiUrl)}/allowed-ips/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    await parseJsonOrThrow(res, 'Failed to delete IP entry');
  },

  // ── GET /api/attendance/policy/locations ──
  getLocations: async (
    apiUrl: string,
    token: string
  ): Promise<OfficeLocation[]> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/attendance/policy/locations?_t=${Date.now()}`,
      { headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow(
      res,
      'Failed to load office geofence locations'
    );
    const data = json?.data ?? json;
    return Array.isArray(data) ? data : [];
  },

  // ── POST /api/attendance/policy/locations ──
  addLocation: async (
    apiUrl: string,
    token: string,
    payload: {
      name: string;
      latitude: number;
      longitude: number;
      radius: number;
    }
  ): Promise<OfficeLocation> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/attendance/policy/locations`,
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          name: payload.name.trim(),
          latitude: Number(payload.latitude),
          longitude: Number(payload.longitude),
          radius: Math.round(Number(payload.radius) || 50),
        }),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to add office location');
    return (json?.data ?? json) as OfficeLocation;
  },

  // ── DELETE /api/attendance/policy/locations/:id ──
  deleteLocation: async (
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> => {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/attendance/policy/locations/${id}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    );
    await parseJsonOrThrow(res, 'Failed to delete office location');
  },

  calculateStats: (
    ips: IpEntry[],
    locations: OfficeLocation[],
    detectedIp: string
  ): AttendanceControlStats => {
    const isCurrentIpWhitelisted = Boolean(
      detectedIp && ips.some((i) => i.ip === detectedIp)
    );
    const activeLocations = locations.filter((l) => l.isActive).length;
    const avgRadius =
      locations.length > 0
        ? Math.round(
            locations.reduce((s, l) => s + Number(l.radius || 0), 0) /
              locations.length
          )
        : 0;

    return {
      totalIps: ips.length,
      isCurrentIpWhitelisted,
      totalLocations: locations.length,
      activeLocations,
      avgRadius,
    };
  },

  formatDate: (dateValue?: string | null): string => {
    if (!dateValue) return '--';
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return '--';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  },

  formatTime: (dateValue?: string | null): string => {
    if (!dateValue) return '--:--';
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  },
};

