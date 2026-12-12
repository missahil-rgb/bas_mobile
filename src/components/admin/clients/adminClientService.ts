// Breadcrumb: bas_mobile/src/components/admin/clients/adminClientService.ts

import { authFetch } from '../../../utils/authFetch';
import { Brand, primaryAlpha } from '@/constants/theme';

export type ClientStatusType = 'ACTIVE' | 'INACTIVE';
export type ClientStatusFilter = 'ACTIVE' | 'INACTIVE' | 'ALL';
export type ClientSortKey =
  | 'createdAt'
  | 'companyName'
  | 'firstName'
  | 'clientStatus';

export const CLIENT_TYPE_OPTIONS = [
  'INDIVIDUAL',
  'PROPRIETORSHIP',
  'HUF',
  'PARTNERSHIP_FIRM',
  'LLP',
  'PVT_LTD',
  'PUBLIC_LTD',
  'TRUST',
  'SOCIETY',
  'OTHER',
] as const;

export const CLIENT_LEVEL_OPTIONS = [
  'SILVER',
  'GOLD',
  'PLATINUM',
  'ENTERPRISE',
  'BRONZE',
  'BLACKLISTED',
] as const;

export interface ClientGstProfile {
  id?: string;
  clientId?: string;
  gstin: string;
  legalName?: string;
  tradeName?: string;
  state?: string;
  registrationDate?: string | null;
  portalUsername?: string;
  portalPassword?: string | null;
  contactNumber?: string;
  contactEmail?: string;
  isActive?: boolean;
}

export interface ClientRecord {
  id: string;
  displayId: string;
  userId?: string | null;
  user?: {
    id?: string;
    email?: string | null;
    username?: string | null;
  } | null;
  firstName: string;
  lastName?: string | null;
  companyName?: string | null;
  clientType: string;
  clientlevel?: string | null;
  clientStatus: ClientStatusType | string;
  fileNo?: string | null;
  emailId?: string | null;
  alternateEmailId?: string | null;
  phoneNumber: string;
  alternatePhoneNumber?: string | null;
  website?: string | null;
  address?: string | null;
  city: string;
  state: string;
  country: string;
  pinCode?: string | null;
  gstProfiles?: ClientGstProfile[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClientListMeta {
  total: number;
  globalTotal: number;
  activeCount: number;
  inactiveCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ClientListResponse {
  data: ClientRecord[];
  meta: ClientListMeta;
}

export interface ClientUpsertPayload {
  firstName: string;
  lastName?: string;
  companyName?: string;
  clientType: string;
  clientlevel?: string;
  clientStatus?: ClientStatusType;
  fileNo?: string;
  emailId?: string;
  alternateEmailId?: string;
  phoneNumber: string;
  alternatePhoneNumber?: string | null;
  website?: string;
  address?: string;
  city: string;
  state: string;
  country: string;
  pinCode?: string;
  userId?: string;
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
      detail || json?.error || json?.message || fallbackMsg
    );
  }
  return json;
};

export const getClientDisplayTitle = (client: ClientRecord): string => {
  const firm = (client.companyName || '').trim();
  const full = `${client.firstName || ''} ${client.lastName || ''}`.trim();
  return firm || full || 'Unnamed Client';
};

export const getClientFullName = (client: ClientRecord): string => {
  return `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'Client';
};

export const formatClientTypeLabel = (type?: string | null): string => {
  if (!type) return 'INDIVIDUAL';
  return type.replace(/_/g, ' ');
};

export const getClientStatusTheme = (status?: string) => {
  const isActive = (status || '').toUpperCase() === 'ACTIVE';
  if (isActive) {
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

export const getClientLevelTheme = (level?: string | null) => {
  switch ((level || '').toUpperCase()) {
    case 'GOLD':
      return {
        label: 'GOLD',
        color: '#b45309',
        darkColor: '#fbbf24',
        bg: '#fef3c7',
        darkBg: 'rgba(245, 158, 11, 0.14)',
        border: '#fde68a',
        darkBorder: 'rgba(245, 158, 11, 0.3)',
      };
    case 'PLATINUM':
      return {
        label: 'PLATINUM',
        color: '#4338ca',
        darkColor: '#818cf8',
        bg: '#eef2ff',
        darkBg: 'rgba(99, 102, 241, 0.14)',
        border: '#c7d2fe',
        darkBorder: 'rgba(99, 102, 241, 0.3)',
      };
    case 'ENTERPRISE':
      return {
        label: 'ENTERPRISE',
        color: '#7e22ce',
        darkColor: '#c084fc',
        bg: '#faf5ff',
        darkBg: 'rgba(168, 85, 247, 0.14)',
        border: '#e9d5ff',
        darkBorder: 'rgba(168, 85, 247, 0.3)',
      };
    case 'BRONZE':
      return {
        label: 'BRONZE',
        color: '#9a3412',
        darkColor: Brand.lightOrange,
        bg: Brand.orangeBorder,
        darkBg: primaryAlpha(0.14),
        border: '#fed7aa',
        darkBorder: primaryAlpha(0.3),
      };
    case 'BLACKLISTED':
      return {
        label: 'BLACKLISTED',
        color: '#b91c1c',
        darkColor: '#f87171',
        bg: '#fee2e2',
        darkBg: 'rgba(239, 68, 68, 0.14)',
        border: '#fecaca',
        darkBorder: 'rgba(239, 68, 68, 0.3)',
      };
    case 'SILVER':
    default:
      return {
        label: (level || 'SILVER').toUpperCase(),
        color: '#475569',
        darkColor: '#cbd5e1',
        bg: '#f1f5f9',
        darkBg: 'rgba(148, 163, 184, 0.14)',
        border: '#cbd5e1',
        darkBorder: 'rgba(148, 163, 184, 0.3)',
      };
  }
};

export const formatClientDate = (dateString?: string | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatClientDateTime = (dateString?: string | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  const datePart = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
};

export const adminClientService = {
  async listClients(
    apiUrl: string,
    token: string,
    paramsObj: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      type?: string;
      level?: string;
      startDate?: string;
      endDate?: string;
    } = {}
  ): Promise<ClientListResponse> {
    const base = cleanUrl(apiUrl);
    const params = new URLSearchParams({
      page: String(paramsObj.page ?? 1),
      limit: String(paramsObj.limit ?? 20),
    });

    if (paramsObj.search?.trim()) params.append('search', paramsObj.search.trim());
    if (paramsObj.status && paramsObj.status !== 'ALL') {
      params.append('status', paramsObj.status);
    }
    if (paramsObj.type?.trim()) params.append('type', paramsObj.type);
    if (paramsObj.level?.trim()) params.append('level', paramsObj.level);
    if (paramsObj.startDate?.trim()) params.append('startDate', paramsObj.startDate);
    if (paramsObj.endDate?.trim()) params.append('endDate', paramsObj.endDate);
    params.append('_t', String(Date.now()));

    const res = await authFetch(`${base}/clients?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch clients');

    const rows: ClientRecord[] = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : [];
    const rawMeta = json?.meta || {};
    const limitVal = Number(rawMeta.limit ?? paramsObj.limit ?? 20);
    const totalVal = Number(rawMeta.total ?? rows.length);

    return {
      data: rows,
      meta: {
        total: totalVal,
        globalTotal: Number(rawMeta.globalTotal ?? totalVal),
        activeCount: Number(rawMeta.activeCount ?? 0),
        inactiveCount: Number(rawMeta.inactiveCount ?? 0),
        page: Number(rawMeta.page ?? paramsObj.page ?? 1),
        limit: limitVal,
        totalPages: Number(
          rawMeta.totalPages ?? Math.max(1, Math.ceil(totalVal / limitVal))
        ),
      },
    };
  },

  async getClientById(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<ClientRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/clients/${id}?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch client profile');
    return json?.data || json;
  },

  async createClient(
    apiUrl: string,
    token: string,
    payload: ClientUpsertPayload
  ): Promise<ClientRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/clients`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to create client');
    return json?.data || json;
  },

  async updateClient(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<ClientUpsertPayload>
  ): Promise<ClientRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/clients/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update client');
    return json?.data || json;
  },

  async deleteClient(apiUrl: string, token: string, id: string): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/clients/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete client');
  },

  // GST Profiles (/api/gst-portal)
  async getGstProfiles(
    apiUrl: string,
    token: string,
    clientId: string
  ): Promise<ClientGstProfile[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(
      `${base}/gst-portal/client/${clientId}?_t=${Date.now()}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const json = await parseResponse(res, 'Failed to load GST profiles');
    return Array.isArray(json) ? json : json?.data || [];
  },

  async createGstProfile(
    apiUrl: string,
    token: string,
    clientId: string,
    payload: ClientGstProfile
  ): Promise<ClientGstProfile> {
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

  async updateGstProfile(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<ClientGstProfile>
  ): Promise<ClientGstProfile> {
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

  async deleteGstProfile(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/gst-portal/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete GST profile');
  },
};

