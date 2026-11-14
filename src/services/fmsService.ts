import { Platform } from 'react-native';
import { uploadMultipart } from '../utils/uploadHelper';

// ---------- TypeScript Interfaces ----------

export type FmsStepFieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'DATE'
  | 'BOOLEAN'
  | 'FILE'
  | 'DROPDOWN'
  | 'CHECKLIST'
  | 'CALCULATED'
  | 'CLIENT_SELECT'
  | 'EMPLOYEE_SELECT';

export interface FmsStepField {
  key: string;
  type: FmsStepFieldType | string;
  label: string;
  required?: boolean;
  options?: string[];
  formula?: string;
  visibilityCondition?: {
    status?: string | string[];
    [key: string]: any;
  };
}

export interface FmsDocumentTemplate {
  id: string;
  type?: 'HTML' | 'DOCX' | string;
  name?: string;
  title?: string;
  htmlTemplate?: string;
  docxTemplateUrl?: string;
  outputFileNamePattern?: string;
}

export interface FmsAutoCreateConfig {
  enabled: boolean;
  templates?: FmsDocumentTemplate[];
  type?: string;
  htmlTemplate?: string;
  docxTemplateUrl?: string;
  [key: string]: any;
}

export interface FmsStepConfig {
  tempId: string;
  name: string;
  order: number;
  what?: string;
  how?: string;
  statusOptions?: string[] | string;
  fields?: FmsStepField[] | string;
  autoCreateConfig?: FmsAutoCreateConfig | string | null;
  [key: string]: any;
}

export interface FmsHeaderField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
}

export interface FmsWorkflowTemplate {
  id: string;
  name: string;
  description?: string;
  version?: number;
  isActive?: boolean;
  headerSchema?: FmsHeaderField[] | string;
  steps?: FmsStepConfig[];
}

export interface FmsTaskItem {
  id: string;
  instanceId: string;
  stepTempId?: string;
  name: string;
  status: string;
  plannedDate?: string | null;
  actualDate?: string | null;
  completedAt?: string | null;
  createdAt: string;
  assigneeName?: string | null;
  instance?: {
    id: string;
    status: string;
    template?: {
      id?: string;
      name?: string;
      description?: string;
      version?: number;
    };
    headerData?: Record<string, any>;
  };
}

export interface AllocatedInstanceRow {
  instanceId: string;
  workflowName: string;
  workflowVersion: number;
  instanceStatus: string;
  headerData: Record<string, any>;
  headerSchema?: FmsHeaderField[];
  myStatus: 'PENDING_WITH_ME' | 'COMPLETED' | 'PENDING_ON_OTHERS' | 'CANCELLED' | string;
  myTaskCount: number;
  myPendingTask: {
    id: string;
    name: string;
    rawStatus: string;
    plannedDate?: string | null;
    createdAt: string;
    stepTempId: string;
  } | null;
  myLastCompletedTask: {
    id: string;
    name: string;
    rawStatus: string;
    actualDate?: string | null;
    completedAt?: string | null;
    createdAt: string;
    stepTempId: string;
  } | null;
  lastActivityAt: string;
}

export interface FmsTaskDetailsResponse {
  task: any;
  stepDefinition: FmsStepConfig;
  headerData: Record<string, any>;
  historyContext?: any[];
  templateName?: string;
  draftData?: Record<string, any>;
  outputData?: Record<string, any>;
}

export interface FmsTimelineItem {
  id: string;
  type: 'TASK' | 'UPCOMING';
  step: FmsStepConfig;
  task?: any;
  round: number;
  status: 'COMPLETED' | 'INPROGRESS' | 'PENDING' | 'SKIPPED' | 'REJECTED' | 'UPCOMING' | string;
  assigneeDisplay: string;
  assigneeId: string | null;
  decisionDisplay: string | null;
  actualDate?: string | null;
  plannedDate?: string | null;
  completedAt?: string | null;
  outputData?: Record<string, any>;
}

export interface FmsInstanceDetail {
  id: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  headerData?: Record<string, any>;
  template?: {
    id: string;
    name: string;
    description?: string;
    version?: number;
    steps?: FmsStepConfig[];
    headerSchema?: FmsHeaderField[] | string;
  };
  tasks?: any[];
  history?: any[];
}

export interface SimpleOption {
  label: string;
  value: string;
}

// ---------- Helper Functions ----------

const getHeaders = (token: string, contentType = 'application/json') => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  return headers;
};

export const parseJsonSafely = <T = any>(val: any, fallback: any = {}): T => {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

export const formatDateLocal = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isHolidayOrWeekend = (dateStr: string, dbHolidays: string[] = []): boolean => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const dayOfWeek = d.getDay(); // 0 = Sunday, 6 = Saturday
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return true;
  }
  const cleanDateStr = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  return dbHolidays.includes(cleanDateStr);
};

export const getPreviousWorkingDay = (targetDate: Date, dbHolidays: string[] = []): string => {
  const current = new Date(targetDate);
  current.setDate(current.getDate() - 1);

  while (true) {
    const dateStr = formatDateLocal(current);
    if (!isHolidayOrWeekend(dateStr, dbHolidays)) {
      return dateStr;
    }
    current.setDate(current.getDate() - 1);
  }
};

export const getTimeLeft = (targetDate?: string | null): { text: string; isOverdue: boolean } | null => {
  if (!targetDate) return null;
  const target = new Date(targetDate).getTime();
  if (isNaN(target)) return null;

  const diff = target - Date.now();
  const isOverdue = diff < 0;
  const absDiff = Math.abs(diff);

  const days = Math.floor(absDiff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((absDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

  let timeString = '';
  if (days > 0) timeString += `${days}d `;
  if (hours > 0) timeString += `${hours}h `;
  if (minutes > 0 || timeString === '') timeString += `${minutes}m`;

  return {
    text: isOverdue ? `${timeString.trim()} overdue` : `${timeString.trim()} left`,
    isOverdue,
  };
};

// ---------- API Service Implementation ----------

export const fmsService = {
  /**
   * Fetch individual actionable tasks assigned to current user (My Tasks tab)
   */
  getMyTasks: async (apiUrl: string, token: string): Promise<FmsTaskItem[]> => {
    try {
      const res = await fetch(`${apiUrl}/fms/instances/my-tasks`, {
        headers: getHeaders(token),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      return list;
    } catch (err) {
      console.warn('fmsService.getMyTasks error:', err);
      return [];
    }
  },

  /**
   * Fetch tracked / allocated workflows owned by or involving the current user (Allocated tab)
   */
  getMyAllocatedTasks: async (apiUrl: string, token: string): Promise<AllocatedInstanceRow[]> => {
    try {
      const res = await fetch(`${apiUrl}/fms/instances/my-allocated-tasks`, {
        headers: getHeaders(token),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      return list;
    } catch (err) {
      console.warn('fmsService.getMyAllocatedTasks error:', err);
      return [];
    }
  },

  /**
   * Fetch full task definition, schema, current headerData, and draftData
   */
  getTaskDetails: async (apiUrl: string, token: string, taskId: string): Promise<FmsTaskDetailsResponse> => {
    const res = await fetch(`${apiUrl}/fms/execution/${taskId}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Failed to load task details (HTTP ${res.status})`);
    }
    const raw = await res.json();
    return raw?.data || raw;
  },

  /**
   * Fetch complete instance details and history timeline
   */
  getInstanceDetails: async (apiUrl: string, token: string, instanceId: string): Promise<FmsInstanceDetail> => {
    const res = await fetch(`${apiUrl}/fms/instances/${instanceId}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Failed to load instance details (HTTP ${res.status})`);
    }
    const raw = await res.json();
    return raw?.data || raw;
  },

  /**
   * Submit task execution with action status and form data
   */
  submitTask: async (
    apiUrl: string,
    token: string,
    taskId: string,
    action: string,
    data: Record<string, any>
  ): Promise<any> => {
    const res = await fetch(`${apiUrl}/fms/instances/tasks/${taskId}/submit`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({
        action: action || 'COMPLETE',
        data: {
          ...data,
          submittedVia: 'BAS_MOBILE',
        },
      }),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Task submission failed (HTTP ${res.status})`);
    }
    return await res.json();
  },

  /**
   * Save draft data for task without executing
   */
  saveDraft: async (
    apiUrl: string,
    token: string,
    taskId: string,
    data: Record<string, any>
  ): Promise<any> => {
    const res = await fetch(`${apiUrl}/fms/execution/${taskId}/draft`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({
        action: 'DRAFT',
        data,
      }),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Draft save failed (HTTP ${res.status})`);
    }
    return await res.json();
  },

  /**
   * Upload file to FMS task execution upload endpoint
   */
  uploadTaskFile: async (
    apiUrl: string,
    token: string,
    fileUri: string,
    fileName: string,
    mimeType?: string
  ): Promise<string> => {
    const uploadUrl = `${apiUrl}/fms/execution/upload`;
    const res = await uploadMultipart<{
      url?: string;
      fileUrl?: string;
      filePath?: string;
      data?: { url?: string; filePath?: string };
    }>({
      url: uploadUrl,
      token,
      fileFieldName: 'file',
      file: {
        uri: fileUri,
        name: fileName,
        type: mimeType || 'application/octet-stream',
      },
      fields: {
        module: 'FMS_TASK',
      },
    });

    const fileUrl = res?.url || res?.fileUrl || res?.filePath || res?.data?.url || res?.data?.filePath;
    if (!fileUrl) {
      throw new Error('Upload succeeded but no file URL was returned.');
    }
    return fileUrl;
  },

  /**
   * Generate document preview using current form values
   */
  previewTaskDocument: async (
    apiUrl: string,
    token: string,
    taskId: string,
    payload: { templateId?: string; data: Record<string, any> }
  ): Promise<{ content?: string; fileName?: string }> => {
    const res = await fetch(`${apiUrl}/fms/instances/tasks/${taskId}/preview-document`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Preview generation failed (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json?.data || json;
  },

  /**
   * Fetch company holidays for a given year
   */
  getHolidays: async (apiUrl: string, token: string, year: number): Promise<string[]> => {
    try {
      const res = await fetch(`${apiUrl}/holidays?year=${year}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json?.data || (Array.isArray(json) ? json : []);
      return list.map((h: any) => (h.date ? h.date.split('T')[0] : ''));
    } catch {
      return [];
    }
  },

  /**
   * Fetch active employees for EMPLOYEE_SELECT dropdowns
   */
  listActiveEmployees: async (apiUrl: string, token: string): Promise<SimpleOption[]> => {
    try {
      const res = await fetch(`${apiUrl}/employees/active`, {
        headers: getHeaders(token),
      });
      if (!res.ok) {
        // Fallback to /employees/list or /employees
        const fallbackRes = await fetch(`${apiUrl}/employees/list`, {
          headers: getHeaders(token),
        });
        if (!fallbackRes.ok) return [];
        const rawFallback = await fallbackRes.json();
        const list = Array.isArray(rawFallback) ? rawFallback : rawFallback?.data || [];
        return list.map((e: any) => ({
          label: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Staff',
          value: String(e.id || e.userId),
        }));
      }

      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      return list.map((e: any) => ({
        label: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Staff',
        value: String(e.id || e.userId),
      }));
    } catch {
      return [];
    }
  },

  /**
   * Fetch clients for CLIENT_SELECT dropdowns
   */
  listClients: async (apiUrl: string, token: string): Promise<SimpleOption[]> => {
    try {
      const res = await fetch(`${apiUrl}/clients`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      return list.map((c: any) => ({
        label: c.companyName || `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.clientName || 'Client',
        value: String(c.id),
      }));
    } catch {
      return [];
    }
  },

  /**
   * Fetch all workflow templates (for Make Entry / Start Workflow)
   */
  getAllTemplates: async (apiUrl: string, token: string): Promise<FmsWorkflowTemplate[]> => {
    try {
      const res = await fetch(`${apiUrl}/fms/templates?isActive=true`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      return list;
    } catch {
      return [];
    }
  },

  /**
   * Start a new workflow instance
   */
  startWorkflow: async (
    apiUrl: string,
    token: string,
    templateId: string,
    headerData: Record<string, any>
  ): Promise<any> => {
    const res = await fetch(`${apiUrl}/fms/instances/start`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({
        templateId,
        headerData,
      }),
    });
    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson?.message || `Failed to start workflow (HTTP ${res.status})`);
    }
    return await res.json();
  },
};

