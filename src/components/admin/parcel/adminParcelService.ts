// Breadcrumb: bas_mobile/src/components/admin/parcel/adminParcelService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  AdminEmployee,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';
import { Brand, primaryAlpha } from '@/constants/theme';

export type ParcelFlow = 'INWARD' | 'OUTWARD';
export type ParcelFlowFilter = 'ALL' | 'INWARD' | 'OUTWARD';
export type ParcelSortKey = 'date' | 'cost' | 'flow' | 'typeOfPost' | 'senderName';

export interface ParcelPersonRef {
  id?: string;
  firstName?: string;
  lastName?: string;
}

export interface Parcel {
  id: string;
  flow: ParcelFlow | string;
  typeOfPost: string;
  trackingNumber?: string | null;
  senderName: string;
  senderId?: string | null;
  sender?: ParcelPersonRef | null;
  receiverName: string;
  receiverId?: string | null;
  receiver?: ParcelPersonRef | null;
  dispatchAddress?: string | null;
  deliveryAddress?: string | null;
  cost: number;
  date: string;
  purpose?: string | null;
  handledById?: string | null;
  handledBy?: { username?: string } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ParcelStats {
  total: number;
  inward: number;
  outward: number;
  cost: number;
}

export interface ParcelPayload {
  flow: ParcelFlow;
  typeOfPost: string;
  trackingNumber?: string;
  senderName: string;
  senderId?: string | null;
  receiverName: string;
  receiverId?: string | null;
  dispatchAddress?: string;
  deliveryAddress?: string;
  cost: number;
  date: string;
  purpose?: string;
}

export const COURIER_OPTIONS = [
  'COURIER',
  'PORTER',
  'SPEED POST',
  'REGISTERED POST',
  'HAND DELIVERY',
  'EXPRESS DELIVERY',
  'LOGISTICS / CARGO',
  'OTHERS',
] as const;

export const COURIER_FILTER_OPTIONS = [
  'ALL',
  'COURIER',
  'PORTER',
  'SPEED POST',
  'REGISTERED POST',
  'HAND DELIVERY',
  'EXPRESS DELIVERY',
  'LOGISTICS / CARGO',
] as const;

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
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
      throw new Error(json?.message || 'Permission denied.');
    }
    throw new Error(json?.message || json?.error || fallbackMsg);
  }
  return json;
};

export const formatParcelInr = (amount?: number | string | null): string => {
  const num = Number(amount || 0);
  if (isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const formatParcelCompactInr = (amount?: number | null): string => {
  const num = Number(amount || 0);
  if (isNaN(num)) return '₹0';
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatParcelInr(num);
};

export const formatParcelDateTime = (dateString?: string): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  const datePart = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
};

export const getParcelRelativeTime = (dateString?: string): string => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const getParcelFlowTheme = (flow?: string) => {
  const upper = (flow || '').toUpperCase();
  if (upper === 'INWARD') {
    return {
      label: 'Inward',
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.28)',
      icon: 'arrow-down-left' as const,
    };
  }
  return {
    label: 'Outward',
    color: Brand.orange,
    bg: primaryAlpha(0.12),
    border: primaryAlpha(0.28),
    icon: 'arrow-up-right' as const,
  };
};

export const getReceiverDisplayName = (parcel: Parcel): string => {
  if (parcel.receiverName?.trim()) return parcel.receiverName.trim();
  if (parcel.receiver) {
    const full = `${parcel.receiver.firstName || ''} ${parcel.receiver.lastName || ''}`.trim();
    if (full) return full;
  }
  return '-';
};

export const getSenderDisplayName = (parcel: Parcel): string => {
  if (parcel.senderName?.trim()) return parcel.senderName.trim();
  if (parcel.sender) {
    const full = `${parcel.sender.firstName || ''} ${parcel.sender.lastName || ''}`.trim();
    if (full) return full;
  }
  return '-';
};

export const calculateParcelStats = (parcels: Parcel[]): ParcelStats => {
  let inward = 0;
  let outward = 0;
  let cost = 0;
  for (const p of parcels) {
    const f = (p.flow || '').toUpperCase();
    if (f === 'INWARD') inward += 1;
    else if (f === 'OUTWARD') outward += 1;
    const val = parseFloat(String(p.cost || 0));
    if (!isNaN(val)) cost += val;
  }
  return {
    total: parcels.length,
    inward,
    outward,
    cost,
  };
};

export const adminParcelService = {
  async getAll(
    apiUrl: string,
    token: string,
    filters?: { flow?: string; typeOfPost?: string }
  ): Promise<Parcel[]> {
    const base = cleanUrl(apiUrl);
    const params = new URLSearchParams();
    if (filters?.flow && filters.flow !== 'ALL') params.set('flow', filters.flow);
    if (filters?.typeOfPost && filters.typeOfPost !== 'ALL') {
      params.set('typeOfPost', filters.typeOfPost);
    }
    params.set('_t', String(Date.now()));

    const res = await authFetch(`${base}/parcels?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch parcels');
    return Array.isArray(json) ? json : json?.data || [];
  },

  async getById(apiUrl: string, token: string, id: string): Promise<Parcel> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/parcels/${id}?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch parcel details');
    return json?.data || json;
  },

  async create(
    apiUrl: string,
    token: string,
    payload: ParcelPayload
  ): Promise<Parcel> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/parcels`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to create parcel entry');
    return json?.data || json;
  },

  async update(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<ParcelPayload>
  ): Promise<Parcel> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/parcels/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update parcel entry');
    return json?.data || json;
  },

  async remove(apiUrl: string, token: string, id: string): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/parcels/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete parcel entry');
  },

  async getEmployees(apiUrl: string, token: string): Promise<AdminEmployee[]> {
    return adminEmployeeService.getAll(apiUrl, token);
  },
};

