// Breadcrumb: bas_mobile/src/components/admin/officedoc/adminOfficeDocService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  AdminEmployee,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';

export type OfficeDocFlow = 'INWARD' | 'OUTWARD';
export type OfficeDocFlowFilter = 'ALL' | 'INWARD' | 'OUTWARD';
export type OfficeDocSortKey = 'date' | 'title' | 'otherParty' | 'flow';

export interface OfficeDocStaffRef {
  id?: string;
  firstName?: string;
  lastName?: string;
  department?: { name?: string } | null;
}

export interface OfficeDoc {
  id: string;
  flow: OfficeDocFlow | string;
  title: string;
  otherParty: string; // Sender if INWARD, Recipient if OUTWARD
  staffId?: string | null;
  staff?: OfficeDocStaffRef | null;
  isConfidential: boolean;
  location?: string | null; // Physical archive / rack / room
  handledById?: string | null;
  handledBy?: {
    id?: string;
    username?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface OfficeDocStats {
  total: number;
  inward: number;
  outward: number;
  confidential: number;
}

export interface OfficeDocPayload {
  flow: OfficeDocFlow;
  title: string;
  otherParty: string;
  staffId?: string | null;
  location?: string | null;
  isConfidential?: boolean;
}

export interface OfficeDocFilterParams {
  flow?: string;
  confidential?: boolean;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const getOfficeDocFlowTheme = (flow?: string) => {
  const f = (flow || '').toUpperCase();
  if (f === 'INWARD') {
    return {
      label: 'Inward',
      icon: 'arrow-down-left' as const,
      color: '#10b981',
      bgColorLight: '#ecfdf5',
      bgColorDark: 'rgba(16, 185, 129, 0.15)',
      borderColorLight: '#a7f3d0',
      borderColorDark: 'rgba(16, 185, 129, 0.35)',
    };
  }
  return {
    label: 'Outward',
    icon: 'arrow-up-right' as const,
    color: '#3b82f6',
    bgColorLight: '#eff6ff',
    bgColorDark: 'rgba(59, 130, 246, 0.15)',
    borderColorLight: '#bfdbfe',
    borderColorDark: 'rgba(59, 130, 246, 0.35)',
  };
};

export const calculateOfficeDocStats = (docs: OfficeDoc[]): OfficeDocStats => {
  let inward = 0;
  let outward = 0;
  let confidential = 0;

  for (const doc of docs) {
    const f = (doc.flow || '').toUpperCase();
    if (f === 'INWARD') inward += 1;
    else if (f === 'OUTWARD') outward += 1;
    if (doc.isConfidential) confidential += 1;
  }

  return {
    total: docs.length,
    inward,
    outward,
    confidential,
  };
};

export const getOfficeDocRelativeTime = (isoString?: string): string => {
  if (!isoString) return 'N/A';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'N/A';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return 'N/A';
  }
};

export const formatOfficeDocDateTime = (isoString?: string): string => {
  if (!isoString) return 'N/A';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'N/A';

    const datePart = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart}, ${timePart}`;
  } catch {
    return 'N/A';
  }
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(json?.message || 'Permission denied. Office Doc access required.');
    }
    if (res.status === 401) {
      throw new Error('Session expired. Please log in again.');
    }
    throw new Error(json?.message || `${fallbackMsg} (Status ${res.status})`);
  }
  return json;
};

export const adminOfficeDocService = {
  getAll: async (
    apiUrl: string,
    token: string | null,
    params: OfficeDocFilterParams = {}
  ): Promise<{ data: OfficeDoc[]; total: number; totalPages: number; page: number }> => {
    const base = cleanUrl(apiUrl);
    const queryParts: string[] = [];

    if (params.flow && params.flow !== 'ALL') {
      queryParts.push(`flow=${encodeURIComponent(params.flow)}`);
    }
    if (params.confidential !== undefined) {
      queryParts.push(`confidential=${params.confidential ? 'true' : 'false'}`);
    }
    if (params.search && params.search.trim()) {
      queryParts.push(`search=${encodeURIComponent(params.search.trim())}`);
    }
    if (params.startDate) {
      queryParts.push(`startDate=${encodeURIComponent(params.startDate)}`);
    }
    if (params.endDate) {
      queryParts.push(`endDate=${encodeURIComponent(params.endDate)}`);
    }
    if (params.page) {
      queryParts.push(`page=${params.page}`);
    }
    if (params.limit) {
      queryParts.push(`limit=${params.limit}`);
    }

    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    const res = await authFetch(`${base}/office-docs${queryString}`, {
      method: 'GET',
    });

    const json = await parseResponse(res, 'Failed to fetch office documents');

    let docsList: OfficeDoc[] = [];
    let total = 0;
    let totalPages = 1;
    let page = params.page || 1;

    if (Array.isArray(json)) {
      docsList = json;
      total = json.length;
    } else if (json && Array.isArray(json.data)) {
      docsList = json.data;
      total = typeof json.total === 'number' ? json.total : json.data.length;
      totalPages = typeof json.totalPages === 'number' ? json.totalPages : 1;
      page = typeof json.page === 'number' ? json.page : page;
    }

    return {
      data: docsList,
      total,
      totalPages,
      page,
    };
  },

  getById: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<OfficeDoc> => {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/office-docs/${id}`, {
      method: 'GET',
    });
    const json = await parseResponse(res, 'Failed to fetch document details');
    return json.data || json;
  },

  create: async (
    apiUrl: string,
    token: string | null,
    payload: OfficeDocPayload
  ): Promise<OfficeDoc> => {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/office-docs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to create document log');
    return json.data || json;
  },

  update: async (
    apiUrl: string,
    token: string | null,
    id: string,
    payload: Partial<OfficeDocPayload>
  ): Promise<OfficeDoc> => {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/office-docs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update document log');
    return json.data || json;
  },

  delete: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<boolean> => {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/office-docs/${id}`, {
      method: 'DELETE',
    });
    await parseResponse(res, 'Failed to delete document');
    return true;
  },

  getEmployees: async (
    apiUrl: string,
    token: string | null
  ): Promise<AdminEmployee[]> => {
    try {
      if (!token) return [];
      return await adminEmployeeService.getAll(apiUrl, token);
    } catch {
      return [];
    }
  },
};

