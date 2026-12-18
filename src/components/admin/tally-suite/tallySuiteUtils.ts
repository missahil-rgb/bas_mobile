// Breadcrumb: bas_mobile/src/components/admin/tally-suite/tallySuiteUtils.ts

import { authFetch } from '../../../utils/authFetch';

export const cleanApiBase = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const authHeaders = (token?: string | null, json = false): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
};

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  data?: any;

  constructor(message: string, status = 500, data?: any) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = data?.code;
    this.data = data;
  }
}

export async function parseApiJson<T = any>(res: Response, fallbackMsg: string): Promise<T> {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const msg = json?.error || json?.message || `${fallbackMsg} (${res.status})`;
    throw new ApiRequestError(msg, res.status, json);
  }
  return json as T;
}

export const buildQuery = (params: Record<string, unknown>): string => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.append(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
};

export async function tallyApiRequest<T = any>(
  apiUrl: string,
  token: string | null | undefined,
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    query?: Record<string, unknown>;
    body?: any;
    fallbackMsg?: string;
  }
): Promise<T> {
  const method = options?.method || 'GET';
  const qs = options?.query ? buildQuery(options.query) : '';
  const url = `${cleanApiBase(apiUrl)}${path.startsWith('/') ? path : `/${path}`}${qs}`;
  const hasBody = options?.body !== undefined;
  const res = await authFetch(url, {
    method,
    headers: authHeaders(token, hasBody),
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  return parseApiJson<T>(res, options?.fallbackMsg || 'Request failed');
}

export const formatInrFull = (val?: number | null, decimals = 0): string => {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const sign = n < 0 ? '-' : '';
  return (
    sign +
    '₹' +
    Math.abs(n).toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
};

export const formatInrCompact = (val?: number | null): string => {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

export const formatScaledInr = (
  val?: number | null,
  unit: 'hundreds' | 'inr' | 'lakhs' | 'crores' = 'inr'
): string => {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (unit === 'hundreds') {
    return `${sign}₹${(abs / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (unit === 'lakhs') {
    return `${sign}₹${(abs / 100000).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} L`;
  }
  if (unit === 'crores') {
    return `${sign}₹${(abs / 10000000).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
  }
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const formatDateIn = (dateStr?: string | Date | null): string => {
  if (!dateStr) return '—';
  const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDateTimeIn = (dateStr?: string | Date | null): string => {
  if (!dateStr) return 'Never';
  const d = dateStr instanceof Date ? dateStr : new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const pickDefaultTallyCompany = (companies: string[], current?: string): string => {
  if (current && companies.includes(current)) return current;
  if (companies.includes('RACA (FY 2025-2026)')) return 'RACA (FY 2025-2026)';
  return companies[0] || '';
};
