// Breadcrumb: bas_mobile/src/components/admin/visitor/adminVisitorService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  AdminEmployee,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';

export interface Visitor {
  id: string;
  name: string;
  mobile: string;
  company?: string | null;
}

export interface VisitorHost {
  id?: string;
  firstName: string;
  lastName: string;
}

export interface VisitorCreator {
  firstName?: string;
  lastName?: string;
  name?: string;
  username?: string;
  email?: string;
  [key: string]: any;
}

export interface Visit {
  id: string;
  purpose: string;
  checkInTime: string; // ISO 8601
  checkOutTime?: string | null; // ISO 8601
  visitorId: string;
  hostId: string;
  visitor: Visitor;
  host: VisitorHost;
  createdById?: string | null;
  createdBy?: VisitorCreator | string | null;
  creator?: VisitorCreator | string | null;
  user?: VisitorCreator | string | null;
}

export interface VisitInput {
  name: string;
  mobile: string;
  company?: string;
  purpose: string;
  hostId: string;
}

export interface VisitorStats {
  total: number;
  active: number;
  today: number;
  checkedOut: number;
}

export type VisitorViewTab = 'active' | 'history';

export type VisitorSortKey = 'checkInTime' | 'name' | 'company' | 'host';

export const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

// ------------------------------------------------------------------
// Robust Creator Extraction matching website
// ------------------------------------------------------------------
export const extractCreatorName = (visit: Visit): string => {
  const creator = visit.createdBy || visit.user || visit.creator;
  if (!creator) return 'System';
  if (typeof creator === 'string') return creator;

  const first = creator.firstName || '';
  const last = creator.lastName || '';
  const fullName = `${first} ${last}`.trim();
  if (fullName) return fullName;

  return creator.username || creator.name || creator.email || 'System';
};

// ------------------------------------------------------------------
// Date & Time Formatting Helpers
// ------------------------------------------------------------------
export const formatVisitDate = (isoString?: string | null): string => {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

export const formatVisitTime = (isoString?: string | null): string => {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
};

export const formatVisitDuration = (
  checkInIso: string,
  checkOutIso?: string | null
): string => {
  try {
    const start = new Date(checkInIso).getTime();
    const end = checkOutIso ? new Date(checkOutIso).getTime() : Date.now();
    if (isNaN(start) || isNaN(end) || end < start) return '—';

    const diffMinutes = Math.floor((end - start) / (1000 * 60));
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m`;

    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  } catch {
    return '—';
  }
};

export const isTodayVisit = (isoString?: string | null): boolean => {
  if (!isoString) return false;
  try {
    const d = new Date(isoString);
    const today = new Date();
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  } catch {
    return false;
  }
};

export const getInitials = (name?: string): string => {
  if (!name) return 'V';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// ------------------------------------------------------------------
// Stats Computation Helper
// ------------------------------------------------------------------
export const calculateVisitorStats = (visits: Visit[]): VisitorStats => {
  let active = 0;
  let today = 0;
  let checkedOut = 0;

  for (const v of visits) {
    if (!v.checkOutTime) {
      active++;
    } else {
      checkedOut++;
    }

    if (isTodayVisit(v.checkInTime)) {
      today++;
    }
  }

  return {
    total: visits.length,
    active,
    today,
    checkedOut,
  };
};

// ------------------------------------------------------------------
// API Service Methods
// ------------------------------------------------------------------
export const adminVisitorService = {
  /**
   * Fetches the history of all visits (newest first)
   */
  async getAll(apiUrl: string, token: string): Promise<Visit[]> {
    const base = cleanUrl(apiUrl);
    const url = `${base}/visitors/history`;

    const res = await authFetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || `Failed to fetch visits (${res.status})`);
    }

    const data = await res.json();
    return Array.isArray(data) ? data : data?.data || [];
  },

  /**
   * Logs a new visitor entry
   */
  async create(
    apiUrl: string,
    token: string,
    payload: VisitInput
  ): Promise<Visit> {
    const base = cleanUrl(apiUrl);
    const url = `${base}/visitors/entry`;

    const res = await authFetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err?.message || `Failed to log visitor entry (${res.status})`
      );
    }

    const data = await res.json();
    return data?.data || data;
  },

  /**
   * Updates an existing visitor entry
   */
  async update(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<VisitInput>
  ): Promise<Visit> {
    const base = cleanUrl(apiUrl);
    const url = `${base}/visitors/${id}`;

    const res = await authFetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err?.message || `Failed to update visitor entry (${res.status})`
      );
    }

    const data = await res.json();
    return data?.data || data;
  },

  /**
   * Checks out a visitor
   */
  async checkOut(apiUrl: string, token: string, id: string): Promise<Visit> {
    const base = cleanUrl(apiUrl);
    const url = `${base}/visitors/${id}/exit`;

    const res = await authFetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err?.message || `Failed to check out visitor (${res.status})`
      );
    }

    const data = await res.json();
    return data?.data || data;
  },

  /**
   * Deletes a visitor log entry
   */
  async delete(apiUrl: string, token: string, id: string): Promise<void> {
    const base = cleanUrl(apiUrl);
    const url = `${base}/visitors/${id}`;

    const res = await authFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err?.message || `Failed to delete visitor log (${res.status})`
      );
    }
  },

  /**
   * Fetches employees list for meeting host selection
   */
  async getEmployees(apiUrl: string, token: string): Promise<AdminEmployee[]> {
    return adminEmployeeService.getAll(apiUrl, token);
  },
};
