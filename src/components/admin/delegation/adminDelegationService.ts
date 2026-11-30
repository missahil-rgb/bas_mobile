// Breadcrumb: bas_mobile/src/components/admin/delegation/adminDelegationService.ts

import { authFetch } from '../../../utils/authFetch';

export type DelegationTabScope = 'all' | 'inbox' | 'outbox';

export interface DelegationField {
  name: string;
  key: string;
  type: string;
  required: boolean;
  options?: string[];
  order?: number;
}

export interface DelegationEmployeeRef {
  id: string;
  firstName: string;
  lastName?: string;
  designation?: string;
  status?: string;
  isActive?: boolean;
  userId?: string;
  user?: { id: string };
}

export interface DelegationSheet {
  id: string;
  name: string;
  description?: string;
  fields: DelegationField[];
  isActive?: boolean;
  createdAt?: string;
  allowedEmployees: DelegationEmployeeRef[];
}

export type SubtaskStatus = 'PENDING' | 'COMPLETED' | 'NOT_COMPLETED';

export interface DelegationSubtask {
  id: string;
  title: string;
  status: SubtaskStatus;
  remark?: string | null;
  completedAt?: string | null;
  completedById?: string | null;
  order?: number;
}

export interface DelegationRecord {
  id: string;
  title: string;
  description?: string | null;
  priority: string;
  status: string;
  startDate?: string;
  dueDate?: string;
  acceptedAt?: string | null;
  completedAt?: string | null;
  submittedAt?: string | null;
  assignorId?: string;
  assigneeId: string;
  createdById?: string;
  creator?: { id: string; name?: string; email?: string };
  assignor?: DelegationEmployeeRef | null;
  assignee?: DelegationEmployeeRef | null;
  sheetId?: string | null;
  sheet?: DelegationSheet | null;
  customData?: Record<string, any> | null;
  fieldOverrides?: Record<string, { required: boolean }> | null;
  attachments?: string[];
  completionAttachments?: string[];
  requiresAttachment?: boolean;
  requiresVerification?: boolean;
  verifierIds?: string[];
  verifiers?: DelegationEmployeeRef[];
  verifiedBy?: DelegationEmployeeRef | null;
  subtasks?: DelegationSubtask[];
  returnHistory?: any[];
  remarks?: string | null;
  isEdited?: boolean;
  customNotificationRules?: CustomReminderRule[];
  createdAt?: string;
}

export interface NotificationTemplateRef {
  id: string;
  code?: string;
  name: string;
  channel: string;
  subject?: string;
  body?: string;
  isActive?: boolean;
}

export interface CustomReminderRule {
  id: string;
  value: number;
  unit: 'MINUTES' | 'HOURS' | 'DAYS' | string;
  timing: 'BEFORE_DUE' | 'AFTER_DUE' | 'AFTER_ASSIGN' | 'SPECIFIC_TIME' | string;
  isRecurring: boolean;
  recurringValue: number;
  recurringUnit: 'MINUTES' | 'HOURS' | 'DAYS' | string;
  targetTypes: string[];
  activeChannels: string[];
  inAppTemplateId?: string;
  emailTemplateId?: string;
  whatsappTemplateId?: string;
  variableMapping?: Record<string, string>;
  specificDateTime?: string | null;
  specificEmployeeIds?: string[];
  specificClientIds?: string;
  customNumbers?: string;
  customEmails?: string;
}

export const DELEGATION_TEMPLATE_VARIABLES = [
  { key: 'title', label: 'Task Title' },
  { key: 'status', label: 'Task Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'dueDate', label: 'Due Date' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'assigneeName', label: 'Assignee Name (Assigned To)' },
  { key: 'assignorName', label: 'Assignor Name (Assigned By)' },
  { key: 'description', label: 'Task Description / Notes' },
  { key: 'taskId', label: 'Task ID' },
  { key: 'feedback', label: 'Return/Verification Feedback' },
  { key: 'remarks', label: 'Remarks / Instructions' },
  { key: 'link', label: 'Task Link' },
];

export const GLOBAL_TEMPLATE_VARIABLES = [
  { key: 'recipientName', label: 'Recipient Name' },
  { key: 'companyName', label: 'Company Name' },
  { key: 'currentDate', label: 'Current Date' },
  { key: 'year', label: 'Current Year' },
  { key: 'recipientEmail', label: 'Recipient Email' },
  { key: 'recipientPhone', label: 'Recipient Phone Number' },
];

export interface DelegationConfig {
  statuses: string[];
  priorities: string[];
  fieldTypes: string[];
  shiftEndTime: string;
}

export interface DelegationHolidayRef {
  id: string;
  name?: string;
  title?: string;
  date: string;
}

export interface CreateDelegationDTO {
  title: string;
  description?: string;
  priority: string;
  assigneeId: string;
  assigneeEmployeeId?: string;
  assigneeEmployeeIds?: string[];
  assigneeIds?: string[];
  startDate?: string;
  specificDueDate?: string | null;
  sheetId?: string;
  fieldOverrides?: Record<string, { required: boolean }>;
  requiresVerification?: boolean;
  verifierIds?: string[];
  subtasks?: DelegationSubtask[];
  requiresAttachment?: boolean;
  customNotificationRules?: CustomReminderRule[];
  manualRemark?: string;
}

const DEFAULT_CONFIG: DelegationConfig = {
  statuses: ['UPCOMING', 'PENDING', 'IN_PROGRESS', 'SUBMITTED', 'RETURNED', 'COMPLETED', 'CANCELLED'],
  priorities: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
  fieldTypes: ['TEXT', 'NUMBER', 'DATE', 'DROPDOWN', 'BOOLEAN', 'FILE'],
  shiftEndTime: '19:00',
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
  const arr = json?.data ?? json?.items ?? json?.results ?? [];
  return Array.isArray(arr) ? arr : [];
};

export const getEmployeeDisplayName = (
  emp?: { firstName?: string; lastName?: string; name?: string } | null,
  fallback = 'Unassigned'
): string => {
  if (!emp) return fallback;
  const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
  return full || emp.name || fallback;
};

export const getEffectiveDueDate = (task: DelegationRecord): string | undefined => {
  if (Array.isArray(task.returnHistory) && task.returnHistory.length > 0) {
    const returnsWithDates = task.returnHistory.filter((r: any) =>
      typeof r?.feedback === 'object' ? r.feedback?.newDueDate : r?.newDueDate
    );
    if (returnsWithDates.length > 0) {
      returnsWithDates.sort(
        (a: any, b: any) =>
          new Date(b.returnedAt || 0).getTime() - new Date(a.returnedAt || 0).getTime()
      );
      const latest = returnsWithDates[0];
      const newDate =
        typeof latest.feedback === 'object'
          ? latest.feedback.newDueDate
          : latest.newDueDate;
      if (newDate) return newDate;
    }
  }
  return task.dueDate;
};

export const isTaskOverdue = (task: DelegationRecord): boolean => {
  const st = String(task.status || '').toUpperCase();
  if (st === 'COMPLETED' || st === 'CANCELLED') return false;
  const eff = getEffectiveDueDate(task);
  if (!eff) return false;
  const ms = new Date(eff).getTime();
  return !isNaN(ms) && ms < Date.now();
};

export const isTaskCreator = (task: DelegationRecord | null, user: any): boolean => {
  if (!task || !user) return false;
  const currentUserId = String(user.id || user.userId || '');
  const currentEmpId = String(user.employeeId || user.employee?.id || '');
  const taskCreatorId = String(task.createdById || task.creator?.id || '');
  const taskAssignorId = String(task.assignorId || task.assignor?.id || '');
  const taskAssignorUserId = String(
    task.assignor?.userId || task.assignor?.user?.id || ''
  );

  if (
    currentUserId &&
    (taskCreatorId === currentUserId || taskAssignorUserId === currentUserId)
  ) {
    return true;
  }
  if (currentEmpId && taskAssignorId === currentEmpId) {
    return true;
  }
  return false;
};

export const isTaskVerifier = (
  task: DelegationRecord | null,
  employeeId?: string | null,
  userId?: string | null
): boolean => {
  if (!task) return false;
  const ids = [employeeId, userId].filter(Boolean).map(String);
  if (ids.length === 0) return false;

  const hasIds = Array.isArray(task.verifierIds) && task.verifierIds.length > 0;
  const hasObjs = Array.isArray(task.verifiers) && task.verifiers.length > 0;

  if (hasIds || hasObjs) {
    if (hasIds && task.verifierIds!.some((id) => ids.includes(String(id)))) {
      return true;
    }
    if (
      hasObjs &&
      task.verifiers!.some((v: any) => ids.includes(String(v?.id || v)))
    ) {
      return true;
    }
    return false;
  }

  // Fallback to assignor if no explicit verifiers
  if (task.assignorId && ids.includes(String(task.assignorId))) return true;
  if (task.assignor?.id && ids.includes(String(task.assignor.id))) return true;
  if (task.assignor?.userId && ids.includes(String(task.assignor.userId))) {
    return true;
  }
  if (task.assignor?.user?.id && ids.includes(String(task.assignor.user.id))) {
    return true;
  }
  return false;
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

export const formatDateTimeShort = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const getHolidayYmd = (dateStr: string): string => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return toYmdDate(dateStr);
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(d.getTime() + istOffset).toISOString().slice(0, 10);
};

export const slugifyFieldKey = (name: string): string =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || `field_${Date.now()}`;

export const adminDelegationService = {
  async getConfig(apiUrl: string, token: string): Promise<DelegationConfig> {
    try {
      const base = getApiRoot(apiUrl);
      const [cfgRes, payrollRes] = await Promise.allSettled([
        authFetch(`${base}/delegation/config`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        authFetch(`${base}/payroll/policy`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      let cfg: any = {};
      if (cfgRes.status === 'fulfilled' && cfgRes.value.ok) {
        const j = await cfgRes.value.json();
        cfg = j?.data || j || {};
      }
      let shiftEndTime = cfg.shiftEndTime || DEFAULT_CONFIG.shiftEndTime;
      if (payrollRes.status === 'fulfilled' && payrollRes.value.ok) {
        const pj = await payrollRes.value.json();
        const pData = pj?.data || pj || {};
        if (pData.standardEndTime) {
          shiftEndTime = String(pData.standardEndTime).slice(0, 5);
        }
      }

      return {
        statuses:
          Array.isArray(cfg.statuses) && cfg.statuses.length > 0
            ? cfg.statuses
            : DEFAULT_CONFIG.statuses,
        priorities:
          Array.isArray(cfg.priorities) && cfg.priorities.length > 0
            ? cfg.priorities
            : DEFAULT_CONFIG.priorities,
        fieldTypes:
          Array.isArray(cfg.fieldTypes) && cfg.fieldTypes.length > 0
            ? cfg.fieldTypes
            : DEFAULT_CONFIG.fieldTypes,
        shiftEndTime: String(shiftEndTime).slice(0, 5) || '19:00',
      };
    } catch {
      return DEFAULT_CONFIG;
    }
  },

  async getAllSheets(apiUrl: string, token: string): Promise<DelegationSheet[]> {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/sheets`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch delegation templates.');
    return normalizeArray(json).map((s: any) => ({
      ...s,
      allowedEmployees: Array.isArray(s.allowedEmployees) ? s.allowedEmployees : [],
      fields: Array.isArray(s.fields) ? s.fields : [],
    }));
  },

  async createSheet(
    apiUrl: string,
    token: string,
    data: {
      name: string;
      description: string;
      fields: DelegationField[];
      allowedEmployeeIds?: string[];
    }
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/sheets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to create delegation template.');
  },

  async updateSheet(
    apiUrl: string,
    token: string,
    id: string,
    data: {
      name?: string;
      description?: string;
      fields?: DelegationField[];
      allowedEmployeeIds?: string[];
    }
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/sheets/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to update delegation template.');
  },

  async deleteSheet(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/sheets/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res, 'Failed to delete delegation template.');
  },

  async listDelegations(
    apiUrl: string,
    token: string,
    scope: DelegationTabScope
  ): Promise<DelegationRecord[]> {
    const base = getApiRoot(apiUrl);
    const endpoint =
      scope === 'all'
        ? 'delegation/all'
        : scope === 'outbox'
          ? 'delegation/assigned'
          : 'delegation/received';
    const res = await authFetch(`${base}/${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to load delegations.');
    return normalizeArray(json);
  },

  async getById(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<DelegationRecord | null> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/delegation/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || json || null;
    } catch {
      return null;
    }
  },

  async createDelegation(
    apiUrl: string,
    token: string,
    data: CreateDelegationDTO
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to create delegation task.');
  },

  async updateDelegation(
    apiUrl: string,
    token: string,
    id: string,
    data: Partial<CreateDelegationDTO>,
    useMasterEdit = false
  ) {
    const base = getApiRoot(apiUrl);
    const path = useMasterEdit
      ? `delegation/master/${id}/edit`
      : `delegation/${id}`;
    const res = await authFetch(`${base}/${path}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return parseResponse(res, 'Failed to update delegation task.');
  },

  async updateStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: string,
    options?: {
      customData?: Record<string, any>;
      useMasterSubmit?: boolean;
    }
  ) {
    const base = getApiRoot(apiUrl);
    const isMaster =
      options?.useMasterSubmit &&
      (status === 'COMPLETED' || status === 'SUBMITTED');
    const url = isMaster
      ? `${base}/delegation/master/${id}/submit`
      : `${base}/delegation/${id}/status`;
    const res = await authFetch(url, {
      method: isMaster ? 'POST' : 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status,
        customData: options?.customData,
      }),
    });
    return parseResponse(res, 'Failed to update task status.');
  },

  async verifyDelegation(
    apiUrl: string,
    token: string,
    id: string,
    approved: boolean,
    feedback?: { comment?: string; newDueDate?: string }
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/${id}/verify`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ approved, feedback }),
    });
    return parseResponse(res, 'Failed to verify delegation.');
  },

  async updateSubtasks(
    apiUrl: string,
    token: string,
    id: string,
    subtasks: DelegationSubtask[]
  ) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/${id}/subtasks`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ subtasks }),
    });
    return parseResponse(res, 'Failed to update sub-tasks.');
  },

  async cancelDelegation(
    apiUrl: string,
    token: string,
    id: string,
    useMasterCancel = false
  ) {
    const base = getApiRoot(apiUrl);
    if (useMasterCancel) {
      const res = await authFetch(`${base}/delegation/master/${id}/cancel`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      return parseResponse(res, 'Failed to cancel delegation.');
    }
    return adminDelegationService.updateStatus(apiUrl, token, id, 'CANCELLED');
  },

  async deleteDelegation(apiUrl: string, token: string, id: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res, 'Failed to delete delegation.');
  },

  async runScheduler(apiUrl: string, token: string) {
    const base = getApiRoot(apiUrl);
    const res = await authFetch(`${base}/delegation/run-scheduler`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    return parseResponse(res, 'Failed to run delegation scheduler.');
  },

  async getLogs(apiUrl: string, token: string, id: string): Promise<any[]> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/delegation/${id}/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return [];
      const json = await res.json();
      return normalizeArray(json);
    } catch {
      return [];
    }
  },

  async getEmployees(
    apiUrl: string,
    token: string
  ): Promise<DelegationEmployeeRef[]> {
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
  ): Promise<DelegationHolidayRef[]> {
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

  async getNotificationTemplates(
    apiUrl: string,
    token: string
  ): Promise<NotificationTemplateRef[]> {
    try {
      const base = getApiRoot(apiUrl);
      const res = await authFetch(`${base}/notifications/templates`, {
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

