// Breadcrumb: bas_mobile/src/components/admin/complaint/adminComplaintService.ts

import { authFetch } from '../../../utils/authFetch';

export type AdminComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type AdminComplaintSortKey = 'date' | 'ticketNo' | 'client' | 'status';

export interface AdminComplaint {
  id: string;
  ticketNo: string;
  clientId?: string;
  clientName: string;
  phoneNumber: string;
  description: string;
  status: AdminComplaintStatus | string;
  fileUrl?: string | null;
  targetType: 'DEPARTMENT' | 'EMPLOYEE' | string;
  targetDeptId?: string | null;
  targetEmpId?: string | null;
  loggedById?: string | null;
  createdAt: string;
  updatedAt?: string;
  client?: {
    id?: string;
    companyName?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    phoneNumber?: string | null;
  } | null;
  targetDept?: {
    id?: string;
    name?: string | null;
  } | null;
  targetEmp?: {
    id?: string;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  loggedBy?: {
    id?: string;
    username?: string | null;
  } | null;
}

export interface AdminComplaintOption {
  id: string;
  name: string;
  designation?: string;
}

/**
 * Matches bas_backend listComplaints globalStats ({ open, resolved })
 * plus pagination.total for the active query — exact bas_frontend ComplaintPage parity.
 */
export interface AdminComplaintStats {
  total: number;
  open: number;
  resolved: number;
  allTotal: number;
}

export interface AdminComplaintPageResult {
  items: AdminComplaint[];
  stats: AdminComplaintStats;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface AdminComplaintQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  targetDeptId?: string;
  targetEmpId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const parseComplaintAttachments = (fileUrl?: string | null): string[] => {
  if (!fileUrl || typeof fileUrl !== 'string') return [];
  const trimmed = fileUrl.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
      }
    } catch {
      // Fallback to treating as single URL string
    }
  }
  return [trimmed];
};

const toLocalBoundaryIso = (dateStr: string, endOfDay: boolean): string => {
  const parts = dateStr.trim().split('-');
  if (parts.length === 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    if (![y, m, d].some(Number.isNaN)) {
      const dt = endOfDay
        ? new Date(y, m, d, 23, 59, 59, 999)
        : new Date(y, m, d, 0, 0, 0, 0);
      return dt.toISOString();
    }
  }
  return dateStr.trim();
};

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.message || data?.error || fallbackMsg);
  }
  return data;
};

export const adminComplaintService = {
  async getAllComplaints(
    apiUrl: string,
    token: string,
    params: AdminComplaintQueryParams = {}
  ): Promise<AdminComplaintPageResult> {
    const base = cleanUrl(apiUrl);
    const safePage = Math.max(params.page || 1, 1);
    const safeLimit = Math.min(Math.max(params.limit || 20, 1), 100);

    const qs = new URLSearchParams();
    qs.append('page', String(safePage));
    qs.append('limit', String(safeLimit));
    if (params.status && params.status !== 'ALL') {
      qs.append('status', params.status);
    }
    if (params.targetDeptId && params.targetDeptId !== 'ALL') {
      qs.append('targetDeptId', params.targetDeptId);
    }
    if (params.targetEmpId && params.targetEmpId !== 'ALL') {
      qs.append('targetEmpId', params.targetEmpId);
    }
    if (params.search?.trim()) {
      qs.append('search', params.search.trim());
    }
    if (params.startDate?.trim()) {
      qs.append('startDate', toLocalBoundaryIso(params.startDate, false));
    }
    if (params.endDate?.trim()) {
      qs.append('endDate', toLocalBoundaryIso(params.endDate, true));
    }
    qs.append('_t', String(Date.now()));

    const res = await authFetch(`${base}/complaints?${qs.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseResponse(res, 'Failed to fetch complaints');

    const rawItems: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.data)
        ? data.data
        : [];

    const items: AdminComplaint[] = rawItems.map((c: any) => ({
      ...c,
      id: String(c.id || c._id),
    }));

    const total = data?.pagination?.total ?? data?.total ?? items.length;
    const totalPages =
      data?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / safeLimit));

    const openTotal = Number(data?.globalStats?.open ?? 0);
    const resolvedTotal = Number(data?.globalStats?.resolved ?? 0);
    const allTotal = openTotal + resolvedTotal;

    return {
      items,
      stats: {
        total,
        open: openTotal,
        resolved: resolvedTotal,
        allTotal: allTotal > 0 ? allTotal : total,
      },
      pagination: {
        page: data?.pagination?.page ?? safePage,
        limit: data?.pagination?.limit ?? safeLimit,
        total,
        totalPages,
        hasMore: safePage < totalPages && items.length > 0,
      },
    };
  },

  async getOptions(
    apiUrl: string,
    token: string
  ): Promise<{
    departments: AdminComplaintOption[];
    employees: AdminComplaintOption[];
  }> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/complaints/options?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseResponse(res, 'Failed to load complaint options');
    const payload = data?.data || data || {};
    return {
      departments: Array.isArray(payload.departments) ? payload.departments : [],
      employees: Array.isArray(payload.employees) ? payload.employees : [],
    };
  },

  async updateStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: AdminComplaintStatus
  ): Promise<AdminComplaint> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/complaints/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });
    const data = await parseResponse(res, 'Failed to update complaint status');
    const updated = data?.data || data;
    return { ...updated, id: String(updated?.id || updated?._id || id) };
  },

  getStatusTheme(status: string) {
    const s = (status || 'OPEN').toUpperCase();
    switch (s) {
      case 'OPEN':
        return {
          label: 'Open',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
          icon: 'alert-circle' as const,
        };
      case 'IN_PROGRESS':
        return {
          label: 'In Progress',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          icon: 'clock' as const,
        };
      case 'RESOLVED':
        return {
          label: 'Resolved',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
          icon: 'check-circle' as const,
        };
      case 'CLOSED':
        return {
          label: 'Closed',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
          icon: 'archive' as const,
        };
      default:
        return {
          label: s.replace(/_/g, ' '),
          color: '#64748b',
          bg: 'rgba(148, 163, 184, 0.12)',
          border: 'rgba(148, 163, 184, 0.28)',
          icon: 'info' as const,
        };
    }
  },

  getTargetLabel(complaint: AdminComplaint): string {
    if (complaint.targetType === 'DEPARTMENT' && complaint.targetDept?.name) {
      return `${complaint.targetDept.name} Dept`;
    }
    if (complaint.targetEmp) {
      const empName = `${complaint.targetEmp.firstName || ''} ${
        complaint.targetEmp.lastName || ''
      }`.trim();
      if (empName) return empName;
    }
    if (complaint.targetDept?.name) {
      return `${complaint.targetDept.name} Dept`;
    }
    return 'General Desk';
  },

  getInitials(name?: string): string {
    if (!name) return 'C';
    const trimmed = name.trim();
    if (!trimmed) return 'C';
    return trimmed.charAt(0).toUpperCase();
  },

  getRelativeTime(dateString?: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffSecs < 60) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  },

  formatDate(dateString?: string): string {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '-';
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
      return dateString;
    }
  },
};
