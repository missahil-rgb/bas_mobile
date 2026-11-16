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
  showInList?: boolean;
  show?: boolean;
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
      headerSchema?: FmsHeaderField[] | string;
      steps?: FmsStepConfig[];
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
  template?: FmsWorkflowTemplate;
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
  currentTask?: any;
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

let cachedEmployeeMap: Record<string, string> = {};
let cachedClientMap: Record<string, string> = {};
let cachedClientContactMap: Record<string, string> = {};
let cachedClientCompanyMap: Record<string, string> = {};
let cachedDepartmentMap: Record<string, string> = {};
let cachedTemplateMap: Record<string, FmsWorkflowTemplate> = {};

const addEmployeeToMap = (emp: any, map: Record<string, string>) => {
  if (!emp) return;
  const name =
    emp.name ||
    `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
    emp.user?.username ||
    emp.username ||
    '';
  if (!name) return;

  const registerKey = (key: any) => {
    if (!key) return;
    const str = String(key).trim();
    if (!str) return;
    map[str] = name;
    map[str.toLowerCase()] = name;
  };

  registerKey(emp.id);
  registerKey(emp._id);
  registerKey(emp.userId);
  registerKey(emp.user_id);
  registerKey(emp.employeeId);
  registerKey(emp.employee_id);
  registerKey(emp.code);
  if (emp.user) {
    registerKey(emp.user.id);
    registerKey(emp.user._id);
    registerKey(emp.user.username);
  }
};

const addClientToMap = (client: any, map: Record<string, string>) => {
  if (!client) return;
  const name =
    client.companyName ||
    client.clientName ||
    `${client.firstName || ''} ${client.lastName || ''}`.trim() ||
    client.name ||
    client.displayId ||
    '';

  const contact =
    client.phoneNumber ||
    client.contactNumber ||
    client.alternatePhoneNumber ||
    client.mobile ||
    client.phone ||
    client.contactPersonName ||
    client.emailId ||
    '';

  const company =
    client.companyName ||
    client.firmName ||
    client.tradeName ||
    client.legalName ||
    '';

  const registerKey = (key: any) => {
    if (!key) return;
    const str = String(key).trim();
    if (!str) return;
    if (name) {
      map[str] = name;
      map[str.toLowerCase()] = name;
    }
    if (contact) {
      cachedClientContactMap[str] = contact;
      cachedClientContactMap[str.toLowerCase()] = contact;
    }
    if (company) {
      cachedClientCompanyMap[str] = company;
      cachedClientCompanyMap[str.toLowerCase()] = company;
    }
  };

  registerKey(client.id);
  registerKey(client._id);
  registerKey(client.clientId);
  registerKey(client.client_id);
  registerKey(client.displayId);
  registerKey(client.display_id);
  registerKey(client.value);
  registerKey(client.key);
  registerKey(client.name);
  registerKey(client.companyName);
  registerKey(client.clientName);
  const fullName = `${client.firstName || ''} ${client.lastName || ''}`.trim();
  if (fullName) registerKey(fullName);
};

const addDepartmentToMap = (dept: any, map: Record<string, string>) => {
  if (!dept) return;
  const name =
    dept.name ||
    dept.departmentName ||
    dept.title ||
    dept.label ||
    '';
  if (!name) return;

  const registerKey = (key: any) => {
    if (!key) return;
    const str = String(key).trim();
    if (!str) return;
    map[str] = name;
    map[str.toLowerCase()] = name;
  };

  registerKey(dept.id);
  registerKey(dept._id);
  registerKey(dept.departmentId);
  registerKey(dept.department_id);
  registerKey(dept.value);
  registerKey(dept.key);
  registerKey(dept.code);
};

const addTemplateToMap = (tpl: any, map: Record<string, FmsWorkflowTemplate>) => {
  if (!tpl) return;
  if (tpl.id) {
    map[String(tpl.id)] = tpl;
    map[String(tpl.id).toLowerCase()] = tpl;
  }
  if (tpl.name) {
    map[tpl.name] = tpl;
    map[tpl.name.toLowerCase()] = tpl;
  }
  if (tpl.groupId) {
    map[String(tpl.groupId)] = tpl;
    map[String(tpl.groupId).toLowerCase()] = tpl;
  }
};

const getHeaders = (token: string, contentType = 'application/json') => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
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
      const res = await fetch(`${apiUrl}/fms/instances/my-tasks?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      list.forEach((item: any) => {
        if (item?.instance?.template) {
          addTemplateToMap(item.instance.template, cachedTemplateMap);
        }
      });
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
      const res = await fetch(`${apiUrl}/fms/instances/my-allocated-tasks?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];

      // Collect unique workflow names that don't have full steps (with `what` or `tempId`) in cachedTemplateMap yet
      const instanceIdByWf = new Map<string, string>();
      list.forEach((item: any) => {
        if (item?.instance?.template) {
          addTemplateToMap(item.instance.template, cachedTemplateMap);
        }
        const wfName = item.workflowName || item.instance?.template?.name;
        if (wfName && item.instanceId) {
          const cached = cachedTemplateMap[wfName] || cachedTemplateMap[wfName.toLowerCase()];
          const hasFullSteps =
            cached?.steps &&
            cached.steps.length > 0 &&
            cached.steps.some((s: any) => Boolean(s.what || s.tempId));
          if (!hasFullSteps && !instanceIdByWf.has(wfName)) {
            instanceIdByWf.set(wfName, item.instanceId);
          }
        }
      });

      // Fetch instance details for unique missing workflows in parallel to get full steps with `what` and `how`
      if (instanceIdByWf.size > 0) {
        await Promise.allSettled(
          Array.from(instanceIdByWf.entries()).map(async ([, instanceId]) => {
            try {
              const detail = await fmsService.getInstanceDetails(apiUrl, token, instanceId);
              if (detail?.template) {
                addTemplateToMap(detail.template, cachedTemplateMap);
              }
            } catch {
              // Ignore failure for individual instance details
            }
          })
        );
      }

      // Attach template from cachedTemplateMap to each allocated item
      return list.map((item: any) => {
        const wfName = item.workflowName || item.instance?.template?.name;
        const tpl = wfName
          ? cachedTemplateMap[wfName] || cachedTemplateMap[wfName.toLowerCase()]
          : null;
        return {
          ...item,
          template: tpl || item.template,
        };
      });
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
      // 1. Try /employees/list (standard staff endpoint used in web frontend)
      let list: any[] = [];
      const res = await fetch(`${apiUrl}/employees/list?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (res.ok) {
        const raw = await res.json();
        list = Array.isArray(raw) ? raw : raw?.data?.data || raw?.data || [];
      } else {
        // Fallback to /employees/active or /employees
        const fallbackRes = await fetch(`${apiUrl}/employees/active?_t=${Date.now()}`, {
          headers: getHeaders(token),
        });
        if (fallbackRes.ok) {
          const rawFallback = await fallbackRes.json();
          list = Array.isArray(rawFallback) ? rawFallback : rawFallback?.data?.data || rawFallback?.data || [];
        } else {
          const allRes = await fetch(`${apiUrl}/employees?limit=1000&_t=${Date.now()}`, {
            headers: getHeaders(token),
          });
          if (allRes.ok) {
            const rawAll = await allRes.json();
            list = Array.isArray(rawAll) ? rawAll : rawAll?.data?.data || rawAll?.data || [];
          }
        }
      }

      list.forEach((e: any) => {
        addEmployeeToMap(e, cachedEmployeeMap);
        if (e.department) {
          addDepartmentToMap(e.department, cachedDepartmentMap);
        }
        if (Array.isArray(e.departments)) {
          e.departments.forEach((d: any) => {
            if (d?.department) addDepartmentToMap(d.department, cachedDepartmentMap);
            else if (d) addDepartmentToMap(d, cachedDepartmentMap);
          });
        }
        if (Array.isArray(e.allDepartments)) {
          e.allDepartments.forEach((d: any) => addDepartmentToMap(d, cachedDepartmentMap));
        }
      });

      return list.map((e: any) => ({
        label: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Staff',
        value: String(e.id || e.userId || e._id),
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
      let list: any[] = [];
      // 1. Fetch with limit=10000 to get all clients (matches bas_frontend clientService.listClients)
      const res = await fetch(`${apiUrl}/clients?limit=10000&_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (res.ok) {
        const raw = await res.json();
        if (Array.isArray(raw)) {
          list = raw;
        } else if (raw?.data && Array.isArray(raw.data)) {
          list = raw.data;
        } else if (raw?.data?.data && Array.isArray(raw.data.data)) {
          list = raw.data.data;
        } else if (raw?.clients && Array.isArray(raw.clients)) {
          list = raw.clients;
        }
      } else {
        // Fallback: simple=true
        const fallbackRes = await fetch(`${apiUrl}/clients?simple=true&limit=10000&_t=${Date.now()}`, {
          headers: getHeaders(token),
        });
        if (fallbackRes.ok) {
          const rawFallback = await fallbackRes.json();
          list = Array.isArray(rawFallback) ? rawFallback : rawFallback?.data || [];
        }
      }

      list.forEach((c: any) => addClientToMap(c, cachedClientMap));
      return list.map((c: any) => ({
        label:
          c.companyName ||
          c.clientName ||
          `${c.firstName || ''} ${c.lastName || ''}`.trim() ||
          c.name ||
          c.displayId ||
          'Client',
        value: String(c.id || c._id || c.clientId),
      }));
    } catch {
      return [];
    }
  },

  /**
   * Fetch departments for DEPARTMENT_SELECT dropdowns
   */
  listDepartments: async (apiUrl: string, token: string): Promise<SimpleOption[]> => {
    try {
      let list: any[] = [];
      // 1. Try /departments?limit=1000
      try {
        const res = await fetch(`${apiUrl}/departments?limit=1000&_t=${Date.now()}`, {
          headers: getHeaders(token),
        });
        if (res.ok) {
          const raw = await res.json();
          list = Array.isArray(raw)
            ? raw
            : raw?.data?.data && Array.isArray(raw.data.data)
            ? raw.data.data
            : Array.isArray(raw?.data)
            ? raw.data
            : [];
        }
      } catch {
        // Fallback below
      }

      // 2. Fallback: /complaints/options (open to all authenticated users, includes departments)
      if (!list || list.length === 0) {
        try {
          const optRes = await fetch(`${apiUrl}/complaints/options?_t=${Date.now()}`, {
            headers: getHeaders(token),
          });
          if (optRes.ok) {
            const optRaw = await optRes.json();
            const depts = optRaw?.data?.departments || optRaw?.departments;
            if (Array.isArray(depts) && depts.length > 0) {
              list = depts;
            }
          }
        } catch {
          // Ignore
        }
      }

      if (Array.isArray(list)) {
        list.forEach((d: any) => addDepartmentToMap(d, cachedDepartmentMap));
      }

      const seen = new Set<string>();
      const options: SimpleOption[] = [];
      list.forEach((d: any) => {
        const id = String(d.id || d._id || d.departmentId || d.value || '');
        const name = d.name || d.departmentName || d.label || '';
        if (id && name && !seen.has(id)) {
          seen.add(id);
          options.push({ label: name, value: id });
        }
      });

      return options;
    } catch {
      return [];
    }
  },

  /**
   * Synchronous getters for cached lookup maps
   */
  getEmployeeMap: (): Record<string, string> => ({ ...cachedEmployeeMap }),
  getClientMap: (): Record<string, string> => ({ ...cachedClientMap }),
  getClientContactMap: (): Record<string, string> => ({ ...cachedClientContactMap }),
  getClientCompanyMap: (): Record<string, string> => ({ ...cachedClientCompanyMap }),
  getDepartmentMap: (): Record<string, string> => ({ ...cachedDepartmentMap }),
  getTemplateMap: (): Record<string, FmsWorkflowTemplate> => ({ ...cachedTemplateMap }),

  /**
   * Pre-load or refresh all lookup data (employees, clients, departments, and active workflow templates)
   */
  loadLookups: async (
    apiUrl: string,
    token: string
  ): Promise<{
    employeeMap: Record<string, string>;
    clientMap: Record<string, string>;
    clientContactMap: Record<string, string>;
    clientCompanyMap: Record<string, string>;
    departmentMap: Record<string, string>;
    templateMap: Record<string, FmsWorkflowTemplate>;
  }> => {
    try {
      await Promise.allSettled([
        fmsService.listActiveEmployees(apiUrl, token),
        fmsService.listClients(apiUrl, token),
        fmsService.listDepartments(apiUrl, token),
        fmsService.getAllTemplates(apiUrl, token).then((templates) => {
          if (Array.isArray(templates)) {
            templates.forEach((t) => addTemplateToMap(t, cachedTemplateMap));
          }
        }),
        fmsService.getMyTasks(apiUrl, token).then((myTasks) => {
          if (Array.isArray(myTasks)) {
            myTasks.forEach((item: any) => {
              if (item?.instance?.template) {
                addTemplateToMap(item.instance.template, cachedTemplateMap);
              }
            });
          }
        }),
      ]);
    } catch (err) {
      console.warn('fmsService.loadLookups error:', err);
    }
    return {
      employeeMap: { ...cachedEmployeeMap },
      clientMap: { ...cachedClientMap },
      clientContactMap: { ...cachedClientContactMap },
      clientCompanyMap: { ...cachedClientCompanyMap },
      departmentMap: { ...cachedDepartmentMap },
      templateMap: { ...cachedTemplateMap },
    };
  },

  /**
   * Fetch all workflow templates (for Make Entry / Start Workflow)
   */
  getAllTemplates: async (apiUrl: string, token: string): Promise<FmsWorkflowTemplate[]> => {
    try {
      const res = await fetch(`${apiUrl}/fms/templates?isActive=true&_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      list.forEach((t: any) => addTemplateToMap(t, cachedTemplateMap));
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

