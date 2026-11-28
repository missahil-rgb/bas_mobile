// Breadcrumb: bas_mobile/src/components/admin/gst/adminGstService.ts

import { authFetch } from '../../../utils/authFetch';

export type GstStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type GstSortKey = 'createdAt' | 'clientName' | 'gstin' | 'state';

export const GSTIN_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export interface GstLinkedClient {
  id?: string;
  displayId?: string;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  emailId?: string | null;
  city?: string | null;
  state?: string | null;
}

export interface GstProfileRecord {
  id: string;
  clientId: string;
  gstin: string;
  legalName?: string | null;
  tradeName?: string | null;
  state?: string | null;
  registrationDate?: string | null;
  portalUsername?: string | null;
  portalPassword?: string | null;
  contactNumber?: string | null;
  contactEmail?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  client?: GstLinkedClient | null;
}

export interface GstClientOption {
  id: string;
  displayId?: string;
  companyName?: string | null;
  firstName?: string;
  lastName?: string | null;
  phoneNumber?: string | null;
  emailId?: string | null;
  city?: string | null;
  state?: string | null;
}

export interface GstUpsertPayload {
  gstin: string;
  legalName?: string;
  tradeName?: string;
  state?: string;
  registrationDate?: string;
  portalUsername?: string;
  portalPassword?: string;
  contactNumber?: string;
  contactEmail?: string;
  isActive?: boolean;
}

export interface GstStats {
  total: number;
  active: number;
  inactive: number;
  uniqueClients: number;
  uniqueStates: number;
}

export interface GstApiLogItem {
  id: string;
  pageName: string;
  apiName: string;
  endpoint: string;
  method: string;
  statusCode: number;
  status: 'SUCCESS' | 'FAILED';
  gstin?: string | null;
  responseTimeMs?: number | null;
  errorMessage?: string | null;
  calledAt: string;
  client?: {
    displayId?: string;
    companyName?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
}

export interface GstApiLogSummary {
  totalCalls: number;
  todayCalls: number;
  monthCalls: number;
  failedCalls: number;
  successCalls: number;
  successRate: number;
  avgResponseTimeMs: number;
}

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  if (res.status === 204) return null;
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(json?.message || json?.error || 'Permission denied.');
    }
    const detail =
      json?.errors && Array.isArray(json.errors)
        ? json.errors.map((e: any) => e?.message || e).join(', ')
        : null;
    throw new Error(
      detail || json?.message || json?.error || fallbackMsg
    );
  }
  return json;
};

export const isValidGstin = (value: string): boolean => {
  const normalized = (value || '').trim().toUpperCase();
  return normalized.length === 15 && GSTIN_REGEX.test(normalized);
};

export const getGstClientName = (profile: {
  client?: GstLinkedClient | null;
  legalName?: string | null;
  tradeName?: string | null;
}): string => {
  const c = profile.client;
  const company = (c?.companyName || '').trim();
  const full = `${c?.firstName || ''} ${c?.lastName || ''}`.trim();
  return (
    company ||
    full ||
    (profile.legalName || '').trim() ||
    (profile.tradeName || '').trim() ||
    'Unknown Client'
  );
};

export const getGstClientOptionLabel = (c: GstClientOption): string => {
  const company = (c.companyName || '').trim();
  const full = `${c.firstName || ''} ${c.lastName || ''}`.trim();
  return company || full || c.displayId || 'Unnamed Client';
};

export const getGstStatusTheme = (isActive?: boolean) => {
  if (isActive !== false) {
    return {
      label: 'Active',
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.28)',
      icon: 'check-circle' as const,
    };
  }
  return {
    label: 'Inactive',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.28)',
    icon: 'x-circle' as const,
  };
};

export const formatGstDate = (dateString?: string | null): string => {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatGstDateTime = (dateString?: string | null) => {
  if (!dateString) return { date: '--', time: '' };
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return { date: String(dateString), time: '' };
  return {
    date: d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    time: d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
};

export const calculateGstStats = (profiles: GstProfileRecord[]): GstStats => {
  let active = 0;
  let inactive = 0;
  const clientIds = new Set<string>();
  const states = new Set<string>();

  for (const p of profiles) {
    if (p.isActive !== false) active += 1;
    else inactive += 1;
    if (p.clientId) clientIds.add(p.clientId);
    if (p.state?.trim()) states.add(p.state.trim().toLowerCase());
  }

  return {
    total: profiles.length,
    active,
    inactive,
    uniqueClients: clientIds.size,
    uniqueStates: states.size,
  };
};

export const adminGstService = {
  async getAllProfiles(
    apiUrl: string,
    token: string
  ): Promise<GstProfileRecord[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/gst-portal?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch GST profiles');
    const arr = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : [];
    return arr;
  },

  async getClientsList(
    apiUrl: string,
    token: string
  ): Promise<GstClientOption[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(
      `${base}/clients?limit=10000&_t=${Date.now()}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const json = await parseResponse(res, 'Failed to fetch clients');
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json?.data?.data)) return json.data.data;
    if (Array.isArray(json?.clients)) return json.clients;
    return [];
  },

  async createProfile(
    apiUrl: string,
    token: string,
    clientId: string,
    payload: GstUpsertPayload
  ): Promise<GstProfileRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/gst-portal/client/${clientId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to create GST profile');
    return json?.data || json;
  },

  async updateProfile(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<GstUpsertPayload>
  ): Promise<GstProfileRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/gst-portal/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update GST profile');
    return json?.data || json;
  },

  async deleteProfile(apiUrl: string, token: string, id: string): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/gst-portal/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete GST profile');
  },

  async getApiLogs(
    apiUrl: string,
    token: string,
    paramsObj: { page?: number; limit?: number; status?: string; search?: string } = {}
  ): Promise<{ logs: GstApiLogItem[]; summary: GstApiLogSummary | null; total: number }> {
    const base = cleanUrl(apiUrl);
    const params = new URLSearchParams({
      page: String(paramsObj.page ?? 1),
      limit: String(paramsObj.limit ?? 20),
    });
    if (paramsObj.status && paramsObj.status !== 'ALL') {
      params.append('status', paramsObj.status);
    }
    if (paramsObj.search?.trim()) {
      params.append('search', paramsObj.search.trim());
    }

    const qs = params.toString();
    let res = await authFetch(
      `${base}/gst-compliance/admin/api-logs?${qs}&_t=${Date.now()}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (res.status === 404) {
      res = await authFetch(
        `${base}/gst-compliance/api-logs?${qs}&_t=${Date.now()}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    }

    const json = await parseResponse(res, 'Failed to fetch GST API logs');
    const root = json?.data?.logs ? json.data : json;
    return {
      logs: Array.isArray(root?.logs) ? root.logs : [],
      summary: root?.summary || null,
      total: Number(root?.pagination?.total ?? root?.logs?.length ?? 0),
    };
  },
};

