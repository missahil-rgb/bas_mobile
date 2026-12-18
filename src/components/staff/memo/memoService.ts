import { Brand, primaryAlpha } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/components/staff/memo/memoService.ts

export type MemoStatus =
  | 'ALL'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'OVERDUE'
  | 'CANCELLED';

export type MemoPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface WorkMemoClient {
  id?: string;
  displayId?: string;
  fileNo?: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  contactPersonName?: string;
  contactNumber?: string;
  phoneNumber?: string;
  emailId?: string;
}

export interface WorkMemoInCharge {
  id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

export interface WorkMemoFmsInstance {
  id: string;
  name: string;
  status?: string;
}

export interface WorkMemo {
  id: string;
  memoNo: string;
  fileNo?: string;
  workType: string;
  description?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED';
  priority?: string;
  dueDate?: string;
  createdAt: string;
  clientId?: string;
  client?: WorkMemoClient;
  departmentId?: string;
  department?: { id?: string; name: string };
  primaryInChargeId?: string;
  primaryInCharge?: WorkMemoInCharge;
  secondaryInChargeId?: string;
  secondaryInCharge?: WorkMemoInCharge;
  assignedCrmId?: string;
  assignedCrm?: WorkMemoInCharge;
  assignedPcId?: string;
  assignedPc?: WorkMemoInCharge;
  tentativeFees?: number;
  advance?: number;
  paymentMode?: string;
  specialNotes?: string;
  systemNotes?: string;
  attachments?: string[];
  fmsInstances?: WorkMemoFmsInstance[];
}

export interface MemoStatsSummary {
  total: number;
  active: number;
  completed: number;
  overdue: number;
}

export interface MemoQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export interface MemoFetchResult {
  memos: WorkMemo[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  stats: MemoStatsSummary;
  statusCounts: {
    all: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const memoService = {
  // Fetch staff member's own assigned memos with backend pagination, chunking, and stats
  async fetchMyMemos(
    apiUrl: string,
    token: string,
    params?: MemoQueryParams
  ): Promise<MemoFetchResult> {
    try {
      const q = new URLSearchParams();
      if (params?.page) q.append('page', String(params.page));
      if (params?.limit) q.append('limit', String(params.limit));
      if (params?.search) q.append('search', params.search);
      if (params?.status && params.status !== 'ALL') q.append('status', params.status);
      if (params?.startDate) q.append('startDate', params.startDate);
      if (params?.endDate) q.append('endDate', params.endDate);

      const qs = q.toString() ? `?${q.toString()}` : '';
      const res = await fetch(`${apiUrl}/memos/my-memos${qs}`, {
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to fetch personal memos');
      }

      const memosList: WorkMemo[] = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
        ? data
        : [];

      const total = typeof data?.total === 'number' ? data.total : memosList.length;
      const page = typeof data?.page === 'number' ? data.page : params?.page || 1;
      const limit = typeof data?.limit === 'number' ? data.limit : params?.limit || 20;
      const hasMore =
        typeof data?.hasMore === 'boolean'
          ? data.hasMore
          : page * limit < total;

      const rawStats = data?.stats;
      const stats: MemoStatsSummary = rawStats
        ? {
            total: rawStats.total !== undefined ? rawStats.total : total,
            active: rawStats.active !== undefined ? rawStats.active : 0,
            completed:
              rawStats.completed !== undefined
                ? rawStats.completed
                : rawStats.done !== undefined
                ? rawStats.done
                : 0,
            overdue: rawStats.overdue !== undefined ? rawStats.overdue : 0,
          }
        : {
            total,
            active: memosList.filter(
              (m) => m.status === 'PENDING' || m.status === 'IN_PROGRESS'
            ).length,
            completed: memosList.filter((m) => m.status === 'COMPLETED').length,
            overdue: 0,
          };

      const statusCounts = data?.statusCounts || {
        all: stats.total,
        pending: memosList.filter((m) => m.status === 'PENDING').length,
        inProgress: memosList.filter((m) => m.status === 'IN_PROGRESS').length,
        completed: stats.completed,
        overdue: stats.overdue,
      };

      return {
        memos: memosList,
        total,
        page,
        limit,
        hasMore,
        stats,
        statusCounts,
      };
    } catch (err: any) {
      console.warn('Error fetching my memos:', err.message);
      return {
        memos: [],
        total: 0,
        page: params?.page || 1,
        limit: params?.limit || 20,
        hasMore: false,
        stats: { total: 0, active: 0, completed: 0, overdue: 0 },
        statusCounts: { all: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0 },
      };
    }
  },

  // Fetch all company work memos with pagination, chunking, and backend stats
  async fetchAllMemos(
    apiUrl: string,
    token: string,
    params?: MemoQueryParams
  ): Promise<MemoFetchResult> {
    try {
      const q = new URLSearchParams();
      if (params?.page) q.append('page', String(params.page));
      if (params?.limit) q.append('limit', String(params.limit));
      if (params?.search) q.append('search', params.search);
      if (params?.status && params.status !== 'ALL') q.append('status', params.status);
      if (params?.startDate) q.append('startDate', params.startDate);
      if (params?.endDate) q.append('endDate', params.endDate);

      const qs = q.toString() ? `?${q.toString()}` : '';
      const res = await fetch(`${apiUrl}/memos${qs}`, {
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to fetch company memos');
      }

      const memosList: WorkMemo[] = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
        ? data
        : [];

      const total = typeof data?.total === 'number' ? data.total : memosList.length;
      const page = typeof data?.page === 'number' ? data.page : params?.page || 1;
      const limit = typeof data?.limit === 'number' ? data.limit : params?.limit || 20;
      const hasMore = page * limit < total;

      const rawStats = data?.stats;
      const stats: MemoStatsSummary = rawStats
        ? {
            total: rawStats.total !== undefined ? rawStats.total : total,
            active: rawStats.active !== undefined ? rawStats.active : 0,
            completed:
              rawStats.completed !== undefined
                ? rawStats.completed
                : rawStats.done !== undefined
                ? rawStats.done
                : 0,
            overdue: rawStats.overdue !== undefined ? rawStats.overdue : 0,
          }
        : {
            total,
            active: memosList.filter(
              (m) => m.status === 'PENDING' || m.status === 'IN_PROGRESS'
            ).length,
            completed: memosList.filter((m) => m.status === 'COMPLETED').length,
            overdue: 0,
          };

      const statusCounts = {
        all: stats.total,
        pending: memosList.filter((m) => m.status === 'PENDING').length,
        inProgress: memosList.filter((m) => m.status === 'IN_PROGRESS').length,
        completed: stats.completed,
        overdue: stats.overdue,
      };

      return {
        memos: memosList,
        total,
        page,
        limit,
        hasMore,
        stats,
        statusCounts,
      };
    } catch (err: any) {
      console.warn('Error fetching all memos:', err.message);
      return {
        memos: [],
        total: 0,
        page: params?.page || 1,
        limit: params?.limit || 20,
        hasMore: false,
        stats: { total: 0, active: 0, completed: 0, overdue: 0 },
        statusCounts: { all: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0 },
      };
    }
  },

  // Fetch complete details for a single memo
  async fetchMemoById(
    apiUrl: string,
    token: string,
    memoId: string
  ): Promise<WorkMemo | null> {
    try {
      const res = await fetch(`${apiUrl}/memos/${memoId}`, {
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) return null;
      return data?.data || data || null;
    } catch {
      return null;
    }
  },

  // Mark a memo as completed
  async completeMemo(
    apiUrl: string,
    token: string,
    memoId: string,
    remarks?: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/memos/${memoId}/complete`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ remarks: remarks || 'Completed via BAS Mobile' }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to complete memo.');
    }
    return data;
  },

  // Calculate high-level stats from a list of memos
  calculateStats(memos: WorkMemo[]): MemoStatsSummary {
    const now = new Date();
    let active = 0;
    let completed = 0;
    let overdue = 0;

    for (const m of memos) {
      const st = (m.status || '').toUpperCase();
      if (st === 'COMPLETED') {
        completed++;
      } else {
        if (st === 'PENDING' || st === 'IN_PROGRESS') {
          active++;
        }
        if (m.dueDate) {
          const d = new Date(m.dueDate);
          if (!isNaN(d.getTime()) && d < now) {
            overdue++;
          }
        } else if (st === 'OVERDUE') {
          overdue++;
        }
      }
    }

    return {
      total: memos.length,
      active,
      completed,
      overdue,
    };
  },

  // Format client name cleanly
  formatClientName(memo: WorkMemo): string {
    if (memo.client?.companyName) return memo.client.companyName;
    const name = `${memo.client?.firstName || ''} ${
      memo.client?.lastName || ''
    }`.trim();
    return name || 'Direct Client';
  },

  // Format date display
  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '--';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  },

  // Format priority styling
  getPriorityTheme(priority?: string) {
    const p = (priority || 'MEDIUM').toUpperCase();
    if (p === 'HIGH') {
      return {
        label: 'HIGH',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.3)',
      };
    }
    if (p === 'LOW') {
      return {
        label: 'LOW',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.3)',
      };
    }
    return {
      label: 'MEDIUM',
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.3)',
    };
  },

  // Format status styling
  getStatusTheme(status?: string, dueDate?: string) {
    const st = (status || 'PENDING').toUpperCase();

    // Check overdue condition dynamically
    const now = new Date();
    const isOverdue =
      st !== 'COMPLETED' &&
      dueDate &&
      !isNaN(new Date(dueDate).getTime()) &&
      new Date(dueDate) < now;

    if (isOverdue || st === 'OVERDUE') {
      return {
        label: 'OVERDUE',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.3)',
        icon: 'alert-triangle' as const,
      };
    }

    if (st === 'COMPLETED') {
      return {
        label: 'COMPLETED',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.3)',
        icon: 'check-circle' as const,
      };
    }

    if (st === 'IN_PROGRESS') {
      return {
        label: 'IN PROGRESS',
        color: '#3b82f6',
        bg: 'rgba(59, 130, 246, 0.12)',
        border: 'rgba(59, 130, 246, 0.3)',
        icon: 'activity' as const,
      };
    }

    if (st === 'CANCELLED') {
      return {
        label: 'CANCELLED',
        color: '#94a3b8',
        bg: 'rgba(148, 163, 184, 0.12)',
        border: 'rgba(148, 163, 184, 0.3)',
        icon: 'x-circle' as const,
      };
    }

    return {
      label: 'PENDING',
      color: Brand.orange,
      bg: primaryAlpha(0.12),
      border: primaryAlpha(0.3),
      icon: 'clock' as const,
    };
  },
};

