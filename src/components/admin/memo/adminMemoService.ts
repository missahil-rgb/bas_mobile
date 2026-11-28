// Breadcrumb: bas_mobile/src/components/admin/memo/adminMemoService.ts

import { authFetch } from '../../../utils/authFetch';
import { FileAttachment, uploadMultipart } from '../../../utils/uploadHelper';
import {
  WorkMemo,
  MemoStatsSummary,
  memoService as staffMemoService,
} from '../../staff/memo/memoService';

export type AdminMemoTab = 'ALL' | 'NOT_TRANSFERRED';

export type AdminMemoStatusFilter =
  | 'ALL'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'OVERDUE'
  | 'COMPLETED'
  | 'CANCELLED';

export type AdminMemoPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type AdminMemoPaymentMode = 'CASH' | 'CHEQUE' | 'NEFT' | 'PENDING';

export interface AdminMemoStats {
  total: number;
  fees: number;
  active: number;
  done: number;
  cancelled: number;
  cancelledFees: number;
  notTransferred: number;
  overdue: number;
}

export interface AdminMemoRecord extends WorkMemo {
  clientName?: string;
  firmName?: string;
  clientContact?: string;
  updatedAt?: string;
  allocatedBy?: { id?: string; username?: string } | null;
  fmsNames?: string[];
  fmsInstanceIds?: string[];
  metadata?: any;
}

export interface AdminMemoListResponse {
  data: AdminMemoRecord[];
  total: number;
  page: number;
  limit: number;
  stats: AdminMemoStats;
}

export interface AdminMemoClientOption {
  id: string;
  displayId?: string;
  fileNo?: string;
  companyName?: string | null;
  firstName?: string;
  lastName?: string | null;
  phoneNumber?: string | null;
  emailId?: string | null;
}

export interface AdminMemoEmployeeOption {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  designation?: string;
  status?: string;
}

export interface AdminMemoDepartmentOption {
  id: string;
  name: string;
}

export interface AdminWorkTypeOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface AdminFmsTemplateOption {
  id: string;
  name: string;
  groupId?: string;
  version?: number;
  isActive?: boolean;
  headerSchema?: any[];
}

export interface MemoFilterQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string[];
  priority?: string[];
  workType?: string[];
  clientId?: string[];
  primaryInChargeId?: string;
  secondaryInChargeId?: string;
  departmentId?: string;
  fmsTemplateIds?: string[];
  startDate?: string;
  endDate?: string;
  isNotTransferred?: boolean;
  isOverdue?: boolean;
  isExport?: boolean;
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
    throw new Error(json?.message || json?.error || fallbackMsg);
  }
  return json;
};

const normalizeArray = (json: any): any[] => {
  if (Array.isArray(json)) return json;
  const arr =
    json?.data?.data ??
    json?.data?.clients ??
    json?.data ??
    json?.items ??
    json?.result ??
    [];
  return Array.isArray(arr) ? arr : [];
};

export const getMemoClientDisplay = (memo: AdminMemoRecord): string => {
  const firm = (memo.firmName || memo.client?.companyName || '').trim();
  const cName =
    (memo.clientName || '').trim() ||
    `${memo.client?.firstName || ''} ${memo.client?.lastName || ''}`.trim();
  return firm || cName || 'Direct Client';
};

export const getMemoPersonName = (
  person?: { firstName?: string; lastName?: string; name?: string } | null
): string => {
  if (!person) return '';
  const full = `${person.firstName || ''} ${person.lastName || ''}`.trim();
  return full || person.name || '';
};

export const formatMemoCurrency = (amount?: number | null): string => {
  const val = Number(amount || 0);
  return `₹${val.toLocaleString('en-IN')}`;
};

export const formatCompactCurrency = (amount?: number | null): string => {
  const val = Number(amount || 0);
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${Math.round(val)}`;
};

export const isMemoOverdue = (memo: AdminMemoRecord): boolean => {
  const st = (memo.status || '').toUpperCase();
  if (st === 'COMPLETED' || st === 'CANCELLED') return false;
  if (st === 'OVERDUE') return true;
  if (!memo.dueDate) return false;
  const d = new Date(memo.dueDate);
  return !isNaN(d.getTime()) && d.getTime() < Date.now();
};

export const getMemoStatusTheme = (status?: string, dueDate?: string) => {
  return staffMemoService.getStatusTheme(status, dueDate);
};

export const getMemoPriorityTheme = (priority?: string) => {
  return staffMemoService.getPriorityTheme(priority);
};

export const formatMemoDate = (dateStr?: string | null): string => {
  return staffMemoService.formatDate(dateStr);
};

export const toStaffMemoStats = (s: AdminMemoStats): MemoStatsSummary => ({
  total: s.total,
  active: s.active,
  completed: s.done,
  overdue: s.overdue,
});

export const adminMemoService = {
  async listMemos(
    apiUrl: string,
    token: string,
    filters: MemoFilterQuery = {}
  ): Promise<AdminMemoListResponse> {
    const base = cleanUrl(apiUrl);
    const params = new URLSearchParams({
      page: String(filters.page ?? 1),
      limit: String(filters.limit ?? 20),
    });

    if (filters.search?.trim()) params.append('search', filters.search.trim());
    if (filters.status && filters.status.length > 0) {
      params.append('status', filters.status.join(','));
    }
    if (filters.priority && filters.priority.length > 0) {
      params.append('priority', filters.priority.join(','));
    }
    if (filters.workType && filters.workType.length > 0) {
      params.append('workType', filters.workType.join(','));
    }
    if (filters.clientId && filters.clientId.length > 0) {
      params.append('clientId', filters.clientId.join(','));
    }
    if (filters.primaryInChargeId) {
      params.append('primaryInChargeId', filters.primaryInChargeId);
    }
    if (filters.secondaryInChargeId) {
      params.append('secondaryInChargeId', filters.secondaryInChargeId);
    }
    if (filters.departmentId) {
      params.append('departmentId', filters.departmentId);
    }
    if (filters.fmsTemplateIds && filters.fmsTemplateIds.length > 0) {
      params.append('fmsTemplateIds', filters.fmsTemplateIds.join(','));
    }
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.isNotTransferred) params.append('isNotTransferred', 'true');
    if (filters.isOverdue) params.append('isOverdue', 'true');
    if (filters.isExport) params.append('isExport', 'true');
    params.append('_t', String(Date.now()));

    const res = await authFetch(`${base}/memos?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch work memos');
    const payload = json?.stats !== undefined ? json : json?.data || {};
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    const s = payload?.stats || {};

    return {
      data: rows,
      total: Number(payload?.total ?? rows.length),
      page: Number(payload?.page ?? filters.page ?? 1),
      limit: Number(payload?.limit ?? filters.limit ?? 20),
      stats: {
        total: Number(s.total ?? payload?.total ?? rows.length),
        fees: Number(s.fees ?? 0),
        active: Number(s.active ?? 0),
        done: Number(s.done ?? s.completed ?? 0),
        cancelled: Number(s.cancelled ?? 0),
        cancelledFees: Number(s.cancelledFees ?? 0),
        notTransferred: Number(s.notTransferred ?? 0),
        overdue: Number(s.overdue ?? 0),
      },
    };
  },

  async createMemo(
    apiUrl: string,
    token: string,
    fields: Record<string, any>,
    files: FileAttachment[] = []
  ): Promise<AdminMemoRecord> {
    const base = cleanUrl(apiUrl);
    if (files.length > 0) {
      const formFields: Record<string, string | number | boolean> = {};
      Object.entries(fields).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          formFields[k] = typeof v === 'object' ? JSON.stringify(v) : v;
        }
      });
      const json = await uploadMultipart({
        url: `${base}/memos`,
        method: 'POST',
        token,
        fileFieldName: 'attachments',
        files,
        fields: formFields,
      });
      return json?.data || json;
    }

    const res = await authFetch(`${base}/memos`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fields),
    });
    const json = await parseResponse(res, 'Failed to create memo');
    return json?.data || json;
  },

  async updateMemo(
    apiUrl: string,
    token: string,
    id: string,
    fields: Record<string, any>,
    files: FileAttachment[] = []
  ): Promise<AdminMemoRecord> {
    const base = cleanUrl(apiUrl);
    if (files.length > 0) {
      const formFields: Record<string, string | number | boolean> = {};
      Object.entries(fields).forEach(([k, v]) => {
        if (k === 'attachments') {
          formFields[k] = JSON.stringify(Array.isArray(v) ? v : []);
        } else if (v !== undefined && v !== null) {
          formFields[k] = typeof v === 'object' ? JSON.stringify(v) : v;
        }
      });
      const json = await uploadMultipart({
        url: `${base}/memos/${id}`,
        method: 'PATCH',
        token,
        fileFieldName: 'attachments',
        files,
        fields: formFields,
      });
      return json?.data || json;
    }

    const res = await authFetch(`${base}/memos/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fields),
    });
    const json = await parseResponse(res, 'Failed to update memo');
    return json?.data || json;
  },

  async completeMemo(
    apiUrl: string,
    token: string,
    id: string,
    systemNotes: string
  ): Promise<AdminMemoRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/memos/${id}/complete`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ systemNotes }),
    });
    const json = await parseResponse(res, 'Failed to complete memo');
    return json?.data || json;
  },

  async cancelMemo(
    apiUrl: string,
    token: string,
    id: string,
    systemNotes: string
  ): Promise<AdminMemoRecord> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/memos/${id}/cancel`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ systemNotes }),
    });
    const json = await parseResponse(res, 'Failed to cancel memo');
    return json?.data || json;
  },

  async startFmsFromMemo(
    apiUrl: string,
    token: string,
    templateId: string,
    headerData: Record<string, any>
  ): Promise<any> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/fms/instances/start`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ templateId, headerData }),
    });
    return parseResponse(res, 'Failed to start FMS workflow');
  },

  async getDependencies(apiUrl: string, token: string): Promise<{
    clients: AdminMemoClientOption[];
    employees: AdminMemoEmployeeOption[];
    departments: AdminMemoDepartmentOption[];
    workTypes: AdminWorkTypeOption[];
    workflows: AdminFmsTemplateOption[];
  }> {
    const base = cleanUrl(apiUrl);
    const headers = { Authorization: `Bearer ${token}` };

    const [cRes, eRes, dRes, wtRes, wfRes] = await Promise.allSettled([
      authFetch(`${base}/clients?limit=10000&_t=${Date.now()}`, { headers }),
      authFetch(`${base}/employees?limit=1000&_t=${Date.now()}`, { headers }),
      authFetch(`${base}/departments?_t=${Date.now()}`, { headers }),
      authFetch(`${base}/work-types?_t=${Date.now()}`, { headers }),
      authFetch(`${base}/fms/templates?_t=${Date.now()}`, { headers }),
    ]);

    const parseSafe = async (r: PromiseSettledResult<Response>) => {
      if (r.status !== 'fulfilled' || !r.value.ok) return [];
      try {
        const json = await r.value.json();
        return normalizeArray(json);
      } catch {
        return [];
      }
    };

    const [clients, rawEmps, departments, workTypes, workflows] =
      await Promise.all([
        parseSafe(cRes),
        parseSafe(eRes),
        parseSafe(dRes),
        parseSafe(wtRes),
        parseSafe(wfRes),
      ]);

    const employees = rawEmps.filter(
      (e: any) => !e.status || String(e.status).toUpperCase() === 'ACTIVE'
    );

    return { clients, employees, departments, workTypes, workflows };
  },

  async createWorkType(
    apiUrl: string,
    token: string,
    name: string
  ): Promise<AdminWorkTypeOption> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/work-types`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: name.trim() }),
    });
    const json = await parseResponse(res, 'Failed to create work type');
    return json?.data || json;
  },

  async updateWorkType(
    apiUrl: string,
    token: string,
    id: string,
    payload: { name?: string; isActive?: boolean }
  ): Promise<AdminWorkTypeOption> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/work-types/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update work type');
    return json?.data || json;
  },

  async deleteWorkType(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/work-types/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete work type');
  },
};

