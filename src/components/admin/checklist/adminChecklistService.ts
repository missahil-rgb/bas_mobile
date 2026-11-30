// Breadcrumb: bas_mobile/src/components/admin/checklist/adminChecklistService.ts

import { authFetch } from '../../../utils/authFetch';

export interface ChecklistConfig {
  frequencies: string[];
  policies: string[];
  fieldTypes: string[];
}

export interface ChecklistDataField {
  id: string;
  label: string;
  type: string;
  required: boolean;
}

export interface ChecklistEmployeeRef {
  id: string;
  firstName: string;
  lastName?: string;
  designation?: string;
  status?: string;
  isActive?: boolean;
}

export interface ChecklistGroup {
  id: string;
  name: string;
  departmentId?: string;
  department?: { id?: string; name: string };
  allowedEmployees: ChecklistEmployeeRef[];
}

export interface ChecklistMaster {
  id: string;
  groupId: string;
  taskName: string;
  description?: string | null;
  frequency: string;
  interval: number;
  weekDay?: number | null;
  monthDay?: number | null;
  plannedTime: string;
  validFrom: string;
  validTo?: string | null;
  holidayPolicy: string;
  weekendPolicy: string;
  requiresProof: boolean;
  requiresApproval: boolean;
  allowLate: boolean;
  bufferMinutes: number;
  weightage: number;
  lateScorePct: number;
  dataFields?: ChecklistDataField[];
  primaryEmpId: string;
  buddyEmpId?: string | null;
  primaryEmp?: ChecklistEmployeeRef | null;
  buddyEmp?: ChecklistEmployeeRef | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateChecklistMasterDTO {
  groupId: string;
  taskName: string;
  description?: string;
  frequency: string;
  interval: number;
  weekDay?: number;
  monthDay?: number;
  plannedTime: string;
  validFrom: string;
  validTo?: string | null;
  holidayPolicy: string;
  weekendPolicy: string;
  requiresProof: boolean;
  requiresApproval: boolean;
  allowLate: boolean;
  bufferMinutes: number;
  weightage: number;
  lateScorePct: number;
  dataFields: Array<{
    id?: string;
    label: string;
    type: string;
    required: boolean;
  }>;
  primaryEmpId: string;
  buddyEmpId?: string;
}

export interface ChecklistTaskInstance {
  id: string;
  status:
    | 'PENDING'
    | 'COMPLETED'
    | 'MISSED'
    | 'TRANSFER_REQUESTED'
    | 'PENDING_REVIEW'
    | 'CANCELLED'
    | string;
  scheduledAt: string;
  completedAt?: string | null;
  createdAt?: string;
  isOnTime?: boolean | null;
  proofUrl?: string | null;
  remarks?: string | null;
  score?: number | null;
  assignedToId?: string;
  master: {
    requiresApproval?: boolean;
    requiresProof?: boolean;
    taskName: string;
    plannedTime: string;
    frequency: string;
    groupId: string;
    group?: { id?: string; name: string };
  };
  assignedTo?: {
    id?: string;
    firstName: string;
    lastName?: string;
  } | null;
}

export interface ChecklistHolidayRef {
  id: string;
  name?: string;
  title?: string;
  date: string;
}

const DEFAULT_CONFIG: ChecklistConfig = {
  frequencies: ['DAILY', 'WEEKLY', 'MONTHLY'],
  policies: ['SKIP', 'NEXT_WORKING_DAY'],
  fieldTypes: ['TEXT', 'NUMBER', 'YES_NO', 'PHOTO'],
};

const getApiRoot = (apiUrl: string): string => {
  const trimmed = apiUrl.replace(/\/+$/, '');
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
    throw new Error(json?.message || json?.error || fallbackMsg);
  }
  return json;
};

const normalizeArray = (json: any): any[] => {
  if (Array.isArray(json)) return json;
  const arr = json?.data?.tasks ?? json?.data ?? json?.items ?? json?.results ?? [];
  return Array.isArray(arr) ? arr : [];
};

export const WEEKDAY_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
];

export const getWeekdayName = (day?: number | null): string => {
  const found = WEEKDAY_OPTIONS.find((d) => d.value === Number(day));
  return found ? found.label : 'Monday';
};

export const toYmdDate = (val?: string | Date | null): string => {
  if (!val) return '';
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
    return val.slice(0, 10);
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const getHolidayYmd = (dateStr: string): string => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return toYmdDate(dateStr);
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(d.getTime() + istOffset).toISOString().slice(0, 10);
};

export const formatDisplayDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getEmployeeFullName = (
  emp?: { firstName?: string; lastName?: string } | null,
  fallback = 'Unassigned'
): string => {
  if (!emp) return fallback;
  const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
  return full || fallback;
};

export const formatPolicyLabel = (policy: string): string =>
  String(policy || 'SKIP')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const adminChecklistService = {
  async getConfig(apiUrl: string, token: string): Promise<ChecklistConfig> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/checklist/meta/enums`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return DEFAULT_CONFIG;
      const json = await res.json();
      const data = json?.data || json || {};
      return {
        frequencies:
          Array.isArray(data.frequencies) && data.frequencies.length > 0
            ? data.frequencies
            : DEFAULT_CONFIG.frequencies,
        policies:
          Array.isArray(data.policies) && data.policies.length > 0
            ? data.policies
            : DEFAULT_CONFIG.policies,
        fieldTypes:
          Array.isArray(data.fieldTypes) && data.fieldTypes.length > 0
            ? data.fieldTypes
            : DEFAULT_CONFIG.fieldTypes,
      };
    } catch {
      return DEFAULT_CONFIG;
    }
  },

  async getGroups(apiUrl: string, token: string): Promise<ChecklistGroup[]> {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/groups`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch checklist groups.');
    return normalizeArray(json).map((g: any) => ({
      ...g,
      allowedEmployees: Array.isArray(g.allowedEmployees) ? g.allowedEmployees : [],
    }));
  },

  async createGroup(
    apiUrl: string,
    token: string,
    data: { name: string; allowedEmployeeIds: string[] }
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/groups`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to create checklist group.');
  },

  async updateGroup(
    apiUrl: string,
    token: string,
    id: string,
    data: { name: string; allowedEmployeeIds: string[] }
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/groups/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to update checklist group.');
  },

  async deleteGroup(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/groups/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res, 'Failed to delete checklist group.');
  },

  async getMasters(
    apiUrl: string,
    token: string,
    groupId?: string
  ): Promise<ChecklistMaster[]> {
    const base = getApiRoot(apiUrl);
    const q = groupId ? `?groupId=${encodeURIComponent(groupId)}` : '';
    const res = await authFetch(`${base}/checklist/masters${q}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch checklist masters.');
    return normalizeArray(json);
  },

  async createMaster(
    apiUrl: string,
    token: string,
    data: CreateChecklistMasterDTO
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/masters`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to create checklist task.');
  },

  async updateMaster(
    apiUrl: string,
    token: string,
    id: string,
    data: Partial<CreateChecklistMasterDTO>
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/masters/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to update checklist task.');
  },

  async deleteMaster(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/masters/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res, 'Failed to delete checklist task.');
  },

  async generateTasks(
    apiUrl: string,
    token: string,
    filters: { employeeId?: string; groupId?: string }
  ) {
    const base = getApiRoot(apiUrl);
    const payload: Record<string, string> = {};
    if (filters.employeeId && filters.employeeId !== 'ALL') {
      payload.employeeId = filters.employeeId;
    }
    if (filters.groupId && filters.groupId !== 'ALL') {
      payload.groupId = filters.groupId;
    }
    const res = await authFetch(`${base}/checklist/generate-now`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, 'Scheduler generation failed.');
  },

  async getAllTasks(
    apiUrl: string,
    token: string,
    filters: {
      page?: number;
      limit?: number;
      status?: string;
      groupId?: string;
      search?: string;
    } = {}
  ): Promise<{ tasks: ChecklistTaskInstance[]; totalCount: number }> {
    const base = getApiRoot(apiUrl);
    const params = new URLSearchParams();
    params.set('page', String(filters.page ?? 1));
    params.set('limit', String(filters.limit ?? 40));
    if (filters.status && filters.status !== 'ALL') {
      params.set('status', filters.status);
    }
    if (filters.groupId && filters.groupId !== 'ALL') {
      params.set('groupId', filters.groupId);
    }
    if (filters.search?.trim()) {
      params.set('search', filters.search.trim());
    }
    const res = await authFetch(`${base}/checklist/tasks?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to load checklist runs.');
    const rawData = json?.data !== undefined ? json.data : json;
    if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
      const list = Array.isArray(rawData.tasks) ? rawData.tasks : [];
      return {
        tasks: list,
        totalCount: Number(rawData.totalCount ?? list.length),
      };
    }
    const list = Array.isArray(rawData) ? rawData : [];
    return { tasks: list, totalCount: list.length };
  },

  async approveTask(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/tasks/${id}/approve`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    return parseResponse(res, 'Failed to approve task.');
  },

  async cancelTask(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/tasks/${id}/cancel`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    return parseResponse(res, 'Failed to cancel task.');
  },

  async deleteTaskInstance(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/checklist/tasks/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res, 'Failed to delete task entry.');
  },

  async getEmployees(
    apiUrl: string,
    token: string
  ): Promise<ChecklistEmployeeRef[]> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/employees/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return [];
      const json = await res.json();
      return normalizeArray(json);
    } catch {
      return [];
    }
  },

  async getHolidays(
    apiUrl: string,
    token: string,
    year = new Date().getFullYear()
  ): Promise<ChecklistHolidayRef[]> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/holidays?year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return [];
      const json = await res.json();
      return normalizeArray(json);
    } catch {
      return [];
    }
  },
};

