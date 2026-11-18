import { uploadMultipart, FileAttachment } from '../../../utils/uploadHelper';

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isPaid: boolean;
  annualEntitlement?: number | null;
  monthlyEntitlement?: number | null;
  requiresDocument: boolean;
  allowHalfDay: boolean;
  allowLateComing: boolean;
  allowEarlyLeave: boolean;
  minNoticeDays: number;
  maxAdvanceDays?: number | null;
  requiresApproval: boolean;
  approvalLevels: number;
  eligibleRoles?: string[];
  isActive: boolean;
}

export interface LeaveBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  entitled: number;
  used: number;
  pending: number;
  available: number;
  carriedForward?: number;
  adjustments?: number;
  leaveType: {
    id?: string;
    name: string;
    code: string;
    isPaid?: boolean;
    annualEntitlement?: number;
    requiresDocument?: boolean;
    allowHalfDay?: boolean;
  };
}

export interface LeaveApprovalHistoryItem {
  level: number;
  action: 'APPROVE' | 'REJECT' | string;
  note?: string;
  timestamp: string;
  actorName?: string;
  actorId?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  isHalfDay: boolean;
  halfDayType?: 'FIRST_HALF' | 'SECOND_HALF' | null;
  isLateComing: boolean;
  lateComingTime?: string | null;
  isEarlyLeave: boolean;
  earlyLeaveTime?: string | null;
  reason: string;
  documentUrl?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'WITHDRAWN';
  approvalHistory?: LeaveApprovalHistoryItem[];
  isCancelled: boolean;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  leaveType?: {
    id: string;
    name: string;
    code: string;
  };
}

export interface ApplyLeavePayload {
  employeeId?: string;
  leaveTypeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  reason: string;
  isHalfDay?: boolean;
  halfDayType?: 'FIRST_HALF' | 'SECOND_HALF' | null;
  isLateComing?: boolean;
  isEarlyLeave?: boolean;
  file?: FileAttachment | null;
}

export const getDateOnlyString = (dateInput?: string | null): string => {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  try {
    const d = new Date(dateInput as any);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  } catch {}
  return '';
};

export const getTodayDateString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Checks whether a leave request date has already passed (i.e. strictly before today).
 * Returns true if the leave date is in the past, meaning it cannot be cancelled.
 */
export const isLeaveDatePassed = (startDateInput?: string | null, endDateInput?: string | null): boolean => {
  const startStr = getDateOnlyString(startDateInput) || getDateOnlyString(endDateInput);
  if (!startStr) return false;

  const todayStr = getTodayDateString();
  return startStr < todayStr;
};

/**
 * Check if a leave request or balance belongs to the currently logged-in user
 */
export const isUserLeave = (leave?: LeaveRequest | any | null, user?: any | null): boolean => {
  if (!leave || !user) return false;

  // Extract all possible user identifiers
  const userIds = new Set<string>(
    [
      user.id,
      user.userId,
      user.employeeId,
      user.employee?.id,
      user.employee?.userId,
      user.employee?.employeeId,
      (user as any)?._id,
    ]
      .filter((id) => id !== undefined && id !== null && String(id).trim().length > 0)
      .map((id) => String(id).trim().toLowerCase())
  );

  // Extract all possible leave owner identifiers
  const leaveIds = [
    leave.employeeId,
    leave.userId,
    leave.employee?.id,
    leave.employee?.userId,
    leave.employee?.employeeId,
    (leave as any)?._id,
  ]
    .filter((id) => id !== undefined && id !== null && String(id).trim().length > 0)
    .map((id) => String(id).trim().toLowerCase());

  for (const id of leaveIds) {
    if (userIds.has(id)) {
      return true;
    }
  }

  // Fallback 1: match by email
  const userEmail = (user.email || '').trim().toLowerCase();
  const leaveEmail = (leave.employee?.email || leave.email || '').trim().toLowerCase();
  if (userEmail && leaveEmail && userEmail === leaveEmail) {
    return true;
  }

  // Fallback 2: match by username
  const userUsername = (user.username || '').trim().toLowerCase();
  const leaveUsername = (leave.employee?.username || leave.username || '').trim().toLowerCase();
  if (userUsername && leaveUsername && userUsername === leaveUsername) {
    return true;
  }

  return false;
};

// In-memory cache to prevent redundant rapid requests and HTTP 429
let cachedTypes: { data: LeaveType[]; timestamp: number } | null = null;
let cachedBalances: { [key: string]: { data: LeaveBalance[]; timestamp: number } } = {};
let cachedRequests: { [key: string]: { data: LeaveRequest[]; timestamp: number } } = {};

const CACHE_TTL = 15000; // 15 seconds cache TTL

export const leaveService = {
  /**
   * Invalidate local cache
   */
  invalidateCache() {
    cachedTypes = null;
    cachedBalances = {};
    cachedRequests = {};
  },

  /**
   * Fetch all active leave types
   */
  async getLeaveTypes(apiUrl: string, token: string | null, forceRefresh: boolean = false): Promise<LeaveType[]> {
    if (!forceRefresh && cachedTypes && Date.now() - cachedTypes.timestamp < CACHE_TTL) {
      return cachedTypes.data;
    }

    try {
      const res = await fetch(`${apiUrl}/leave-types`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 429 && cachedTypes) {
          return cachedTypes.data;
        }
        throw new Error(`Failed to fetch leave types: HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      const filtered = list.filter((t: any) => t.isActive);
      cachedTypes = { data: filtered, timestamp: Date.now() };
      return filtered;
    } catch (e: any) {
      if (cachedTypes) {
        return cachedTypes.data;
      }
      console.warn('Error in getLeaveTypes:', e.message || e);
      return [];
    }
  },

  /**
   * Fetch user's leave balances
   */
  async getLeaveBalances(
    apiUrl: string,
    token: string | null,
    year?: number,
    forceRefresh: boolean = false
  ): Promise<LeaveBalance[]> {
    const queryYear = year || new Date().getFullYear();
    const cacheKey = `${queryYear}`;

    if (!forceRefresh && cachedBalances[cacheKey] && Date.now() - cachedBalances[cacheKey].timestamp < CACHE_TTL) {
      return cachedBalances[cacheKey].data;
    }

    try {
      const res = await fetch(`${apiUrl}/leave-balances?year=${queryYear}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 429 && cachedBalances[cacheKey]) {
          return cachedBalances[cacheKey].data;
        }
        throw new Error(`Failed to fetch leave balances: HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      cachedBalances[cacheKey] = { data: list, timestamp: Date.now() };
      return list;
    } catch (e: any) {
      if (cachedBalances[cacheKey]) {
        return cachedBalances[cacheKey].data;
      }
      console.warn('Error in getLeaveBalances:', e.message || e);
      return [];
    }
  },

  /**
   * Fetch user's leave requests history
   */
  async getLeaveRequests(
    apiUrl: string,
    token: string | null,
    filters?: { status?: string; startDate?: string; endDate?: string; employeeId?: string },
    forceRefresh: boolean = false
  ): Promise<LeaveRequest[]> {
    const cacheKey = JSON.stringify(filters || {});

    if (!forceRefresh && cachedRequests[cacheKey] && Date.now() - cachedRequests[cacheKey].timestamp < CACHE_TTL) {
      return cachedRequests[cacheKey].data;
    }

    try {
      const params = new URLSearchParams();
      if (filters?.status && filters.status !== 'ALL') {
        params.append('status', filters.status);
      }
      if (filters?.startDate) {
        params.append('startDate', filters.startDate);
      }
      if (filters?.endDate) {
        params.append('endDate', filters.endDate);
      }
      if (filters?.employeeId) {
        params.append('employeeId', filters.employeeId);
      }

      const url = `${apiUrl}/leave-requests${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 429 && cachedRequests[cacheKey]) {
          return cachedRequests[cacheKey].data;
        }
        throw new Error(`Failed to fetch leave requests: HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      cachedRequests[cacheKey] = { data: list, timestamp: Date.now() };
      return list;
    } catch (e: any) {
      if (cachedRequests[cacheKey]) {
        return cachedRequests[cacheKey].data;
      }
      console.warn('Error in getLeaveRequests:', e.message || e);
      return [];
    }
  },

  /**
   * Submit a new leave request (supporting document attachments via uploadMultipart)
   */
  async applyLeave(
    apiUrl: string,
    token: string | null,
    payload: ApplyLeavePayload
  ): Promise<{ success: boolean; message: string; data?: any }> {
    const fields: Record<string, string | number | boolean | null | undefined> = {
      leaveTypeId: payload.leaveTypeId,
      startDate: payload.startDate,
      endDate: payload.endDate || payload.startDate,
      reason: payload.reason,
      isHalfDay: payload.isHalfDay ? 'true' : 'false',
    };

    if (payload.employeeId) {
      fields.employeeId = payload.employeeId;
    }
    if (payload.isHalfDay && payload.halfDayType) {
      fields.halfDayType = payload.halfDayType;
    }
    if (payload.isLateComing) {
      fields.isLateComing = 'true';
    }
    if (payload.isEarlyLeave) {
      fields.isEarlyLeave = 'true';
    }

    if (payload.file) {
      const uploadRes = await uploadMultipart({
        url: `${apiUrl}/leave-requests`,
        token,
        fileFieldName: 'document',
        file: payload.file,
        fields,
      });
      leaveService.invalidateCache();
      return uploadRes;
    }

    // Direct JSON POST when no document is attached
    const res = await fetch(`${apiUrl}/leave-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        ...(payload.employeeId ? { employeeId: payload.employeeId } : {}),
        leaveTypeId: payload.leaveTypeId,
        startDate: payload.startDate,
        endDate: payload.endDate || payload.startDate,
        reason: payload.reason,
        isHalfDay: !!payload.isHalfDay,
        halfDayType: payload.isHalfDay ? payload.halfDayType : null,
        isLateComing: !!payload.isLateComing,
        isEarlyLeave: !!payload.isEarlyLeave,
      }),
    });

    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (!res.ok) {
      const errMsg =
        json?.error ||
        json?.message ||
        (json?.errors && Array.isArray(json.errors) ? json.errors.join(', ') : null) ||
        `Failed to submit leave request (HTTP ${res.status})`;
      throw new Error(errMsg);
    }
    leaveService.invalidateCache();
    return json;
  },

  /**
   * Cancel an existing pending leave request
   */
  async cancelLeaveRequest(
    apiUrl: string,
    token: string | null,
    leaveId: string,
    reason?: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/leave-requests/${leaveId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ reason: reason || 'Cancelled by staff member' }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = json.error || json.message || `Failed to cancel leave request (HTTP ${res.status})`;
      throw new Error(errMsg);
    }
    leaveService.invalidateCache();
    return json;
  },

  /**
   * Fetch company holidays for leave validation & calendar awareness
   */
  async getHolidays(apiUrl: string, token: string | null, year?: number): Promise<any[]> {
    try {
      const qYear = year || new Date().getFullYear();
      const res = await fetch(`${apiUrl}/holidays?year=${qYear}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : json.data || [];
    } catch {
      return [];
    }
  },
};

