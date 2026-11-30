// Breadcrumb: bas_mobile/src/components/admin/fms/adminFmsService.ts

import { authFetch } from '../../../utils/authFetch';

export type FmsViewMode = 'ACTIVE' | 'DRAFT';
export type FmsSortOrder = 'desc' | 'asc';

export interface AdminFmsLimits {
  maxLimit: number | null;
  activeCount: number;
}

export interface AdminFmsAutoIdConfig {
  prefix?: string;
  separator?: string;
  startFrom?: number;
  padLength?: number;
}

export interface AdminFmsHeaderField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
  autoIdConfig?: AdminFmsAutoIdConfig;
  showInList?: boolean;
  show?: boolean;
}

export interface AdminFmsStepTimeConfig {
  type?: string;
  field?: string;
  duration?: number;
  unit?: string;
  onBreach?: string;
}

export interface AdminFmsStep {
  id?: string;
  tempId?: string;
  name: string;
  order: number;
  what?: string;
  how?: string;
  assigneeHeaderKey?: string | null;
  statusOptions?: string[] | string;
  timeConfig?: AdminFmsStepTimeConfig | null;
  fields?: any[] | string;
  isScorable?: boolean;
}

export interface AdminFmsTemplate {
  id: string;
  groupId?: string;
  name: string;
  description?: string | null;
  version: number;
  isActive: boolean;
  autoArchive?: boolean;
  archiveAfterDays?: number | null;
  createdBy?: string | null;
  creator?: { username?: string; email?: string } | null;
  createdAt: string;
  updatedAt?: string;
  headerSchema?: AdminFmsHeaderField[] | string;
  cacheableFields?: string[];
  steps?: AdminFmsStep[];
  stepCount?: number;
  taskCount?: number;
}

export interface AdminFmsInstanceRow {
  id: string;
  reference_no?: string | null;
  status: string;
  templateId?: string;
  createdAt: string;
  updatedAt?: string;
  headerData?: Record<string, any> | string;
  tasks?: any[];
}

export interface AdminFmsRefOption {
  id: string;
  userId?: string;
  label: string;
  subtitle?: string;
}

export interface AdminFmsReferenceBundle {
  employees: AdminFmsRefOption[];
  clients: AdminFmsRefOption[];
  departments: AdminFmsRefOption[];
  employeeMap: Record<string, string>;
  clientMap: Record<string, string>;
  departmentMap: Record<string, string>;
  fmsMap: Record<string, string>;
  creatorMap: Record<string, string>;
}

const getHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const normalizeApiBase = (apiUrl: string) => apiUrl.replace(/\/+$/, '');

const extractErrorMessage = async (
  res: Response,
  fallback: string
): Promise<string> => {
  try {
    const json = await res.json();
    return json?.message || json?.error || fallback;
  } catch {
    return fallback;
  }
};

export const parseFmsJson = <T = any>(raw: any, fallback: T): T => {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
};

export const parseFmsHeaderSchema = (
  schema: AdminFmsHeaderField[] | string | undefined
): AdminFmsHeaderField[] => {
  const parsed = parseFmsJson<AdminFmsHeaderField[]>(schema, []);
  return Array.isArray(parsed) ? parsed : [];
};

export const formatFmsDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return 'Date unavailable';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatFmsDateOnly = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(dateStr ? d.getTime() : NaN)) return String(dateStr);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getFmsCreatorName = (
  template: AdminFmsTemplate,
  creatorMap: Record<string, string>
): string => {
  if (template.creator?.username) return template.creator.username;
  if (template.createdBy && creatorMap[template.createdBy]) {
    return creatorMap[template.createdBy];
  }
  if (template.createdBy === 'SYSTEM') return 'System Auto';
  if (template.createdBy && template.createdBy.length <= 20) {
    return template.createdBy;
  }
  return 'Admin';
};

export const getAutoIdPreview = (field: AdminFmsHeaderField): string => {
  const cfg = {
    prefix: '',
    separator: '',
    startFrom: 1,
    padLength: 3,
    ...(field?.autoIdConfig || {}),
  };
  const prefix = String(cfg.prefix || '').trim();
  const separator = prefix ? String(cfg.separator ?? '') : '';
  const startFrom = Number(cfg.startFrom ?? 1);
  const padLength = Number(cfg.padLength ?? 3);

  const safeStart = Number.isFinite(startFrom) && startFrom >= 1 ? startFrom : 1;
  const safePad = Number.isFinite(padLength) && padLength >= 0 ? padLength : 3;

  const numPart =
    safePad > 0 ? String(safeStart).padStart(safePad, '0') : String(safeStart);
  return `${prefix}${separator}${numPart}`;
};

export const sanitizeHeaderPayload = (
  row: Record<string, any>,
  headerSchema: AdminFmsHeaderField[] = []
): Record<string, any> => {
  const cleaned = { ...row };
  headerSchema.forEach((field) => {
    if (String(field.type || '').toUpperCase() === 'AUTO_ID') {
      delete cleaned[field.key];
    }
  });
  return cleaned;
};

export const inferFmsFieldType = (field: AdminFmsHeaderField): string => {
  const rawType = String(field.type || 'TEXT').toUpperCase();
  const normKey = (field.key || '').toLowerCase().replace(/[_-\s]/g, '');
  const normLabel = (field.label || '').toLowerCase().replace(/[_-\s]/g, '');

  if (rawType === 'TEXT' || rawType === 'STRING') {
    if (normKey === 'clientid' || normKey === 'client_id') {
      return 'CLIENT_SELECT';
    }
    if (normKey === 'departmentid' || normKey === 'department_id') {
      return 'DEPARTMENT_SELECT';
    }
    if (
      normKey.includes('incharge') ||
      normKey.includes('crm') ||
      normKey.includes('pc') ||
      normKey.includes('employee') ||
      normKey.includes('assignee') ||
      normLabel.includes('incharge') ||
      normLabel.includes('crm') ||
      normLabel.includes('partner') ||
      normLabel.includes('assignee')
    ) {
      return 'EMPLOYEE_SELECT';
    }
  }
  return rawType;
};

export const resolveFmsFieldDisplay = (
  row: AdminFmsInstanceRow,
  field: AdminFmsHeaderField,
  maps: {
    employeeMap: Record<string, string>;
    clientMap: Record<string, string>;
    departmentMap: Record<string, string>;
    fmsMap: Record<string, string>;
  }
): { text: string; semanticType: string; isFile: boolean } => {
  const headerData = parseFmsJson<Record<string, any>>(row.headerData, {});
  let val = headerData?.[field.key];

  if ((val === undefined || val === null) && field.label) {
    const labelKey = Object.keys(headerData || {}).find(
      (k) => k.toLowerCase() === field.label.toLowerCase()
    );
    if (labelKey) val = headerData[labelKey];
  }

  const semanticType = inferFmsFieldType(field);

  if (val === undefined || val === null || val === '') {
    return { text: '—', semanticType, isFile: false };
  }

  let lookupId = val;
  let fallback = String(val);

  if (typeof val === 'object' && val !== null) {
    if (Array.isArray(val)) {
      return {
        text: val.join(', ') || '—',
        semanticType,
        isFile: false,
      };
    }
    lookupId = val.id || val._id || val.value || fallback;
    fallback =
      val.name ||
      val.companyName ||
      val.clientName ||
      val.firstName ||
      JSON.stringify(val);
  }

  const keyStr = String(lookupId);

  if (semanticType === 'EMPLOYEE_SELECT') {
    return {
      text: maps.employeeMap[keyStr] || fallback,
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'CLIENT_SELECT') {
    return {
      text: maps.clientMap[keyStr] || fallback,
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'DEPARTMENT_SELECT') {
    return {
      text: maps.departmentMap[keyStr] || fallback,
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'FMS_SELECT') {
    return {
      text: maps.fmsMap[keyStr] || fallback,
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'BOOLEAN') {
    const truthy = val === true || String(val).toLowerCase() === 'true' || val === 'Yes';
    return {
      text: truthy ? 'Yes' : 'No',
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'TIMESTAMP') {
    return {
      text: formatFmsDateTime(String(val)),
      semanticType,
      isFile: false,
    };
  }
  if (semanticType === 'DATE') {
    return {
      text: formatFmsDateOnly(String(val)),
      semanticType,
      isFile: false,
    };
  }

  const strVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
  const isFile =
    semanticType === 'FILE' ||
    strVal.startsWith('/uploads/') ||
    strVal.startsWith('http://') ||
    strVal.startsWith('https://');

  return { text: strVal, semanticType, isFile };
};

export const adminFmsService = {
  getAllTemplates: async (
    apiUrl: string,
    token: string | null
  ): Promise<AdminFmsTemplate[]> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/templates?_t=${Date.now()}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    const list = Array.isArray(json) ? json : json?.data || [];
    return Array.isArray(list) ? list : [];
  },

  getLimits: async (
    apiUrl: string,
    token: string | null
  ): Promise<AdminFmsLimits> => {
    try {
      const base = normalizeApiBase(apiUrl);
      const res = await authFetch(`${base}/fms/templates/limits?_t=${Date.now()}`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return { maxLimit: null, activeCount: 0 };
      const json = await res.json();
      const data = json?.data || json;
      return {
        maxLimit:
          typeof data?.maxLimit === 'number' ? data.maxLimit : null,
        activeCount:
          typeof data?.activeCount === 'number' ? data.activeCount : 0,
      };
    } catch {
      return { maxLimit: null, activeCount: 0 };
    }
  },

  getTemplateById: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<AdminFmsTemplate> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/templates/${id}?_t=${Date.now()}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return json?.data || json;
  },

  toggleTemplateStatus: async (
    apiUrl: string,
    token: string | null,
    id: string,
    isActive: boolean
  ): Promise<AdminFmsTemplate> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/templates/${id}`, {
      method: 'PATCH',
      headers: getHeaders(token),
      body: JSON.stringify({ isActive }),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return json?.data || json;
  },

  deleteTemplate: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<void> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/templates/${id}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
  },

  purgeTestData: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<{ deletedCount: number; message?: string }> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/templates/${id}/purge-test-data`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return {
      deletedCount: json?.data?.deletedCount ?? json?.deletedCount ?? 0,
      message: json?.message,
    };
  },

  searchInstances: async (
    apiUrl: string,
    token: string | null,
    params: {
      templateId?: string;
      status?: string;
      keyword?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<AdminFmsInstanceRow[]> => {
    const base = normalizeApiBase(apiUrl);
    const qs = new URLSearchParams();
    if (params.templateId) qs.append('templateId', params.templateId);
    if (params.status) qs.append('status', params.status);
    if (params.keyword) qs.append('keyword', params.keyword);
    if (params.limit !== undefined) qs.append('limit', String(params.limit));
    if (params.offset !== undefined) qs.append('offset', String(params.offset));
    qs.append('_t', String(Date.now()));

    const res = await authFetch(`${base}/fms/instances/search?${qs.toString()}`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    const list = Array.isArray(json) ? json : json?.data || [];
    return Array.isArray(list) ? list : [];
  },

  startInstance: async (
    apiUrl: string,
    token: string | null,
    templateId: string,
    headerData: Record<string, any>
  ): Promise<any> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/instances/start`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ templateId, headerData }),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return json?.data || json;
  },

  updateInstanceHeader: async (
    apiUrl: string,
    token: string | null,
    instanceId: string,
    headerData: Record<string, any>
  ): Promise<any> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/instances/${instanceId}`, {
      method: 'PATCH',
      headers: getHeaders(token),
      body: JSON.stringify({ headerData }),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return json?.data || json;
  },

  cancelInstance: async (
    apiUrl: string,
    token: string | null,
    instanceId: string,
    reason?: string
  ): Promise<any> => {
    const base = normalizeApiBase(apiUrl);
    const res = await authFetch(`${base}/fms/instances/${instanceId}/cancel`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res, `HTTP ${res.status}`));
    }
    const json = await res.json();
    return json?.data || json;
  },

  loadReferenceData: async (
    apiUrl: string,
    token: string | null,
    templates: AdminFmsTemplate[] = []
  ): Promise<AdminFmsReferenceBundle> => {
    const base = normalizeApiBase(apiUrl);

    const safeGet = async (path: string) => {
      try {
        const r = await authFetch(`${base}${path}`, {
          headers: getHeaders(token),
        });
        if (!r.ok) return [];
        const j = await r.json();
        if (Array.isArray(j)) return j;
        if (Array.isArray(j?.data?.data)) return j.data.data;
        if (Array.isArray(j?.data?.clients)) return j.data.clients;
        if (Array.isArray(j?.data?.departments)) return j.data.departments;
        if (Array.isArray(j?.data)) return j.data;
        if (Array.isArray(j?.clients)) return j.clients;
        if (Array.isArray(j?.departments)) return j.departments;
        return [];
      } catch {
        return [];
      }
    };

    const [empList, clientList, deptList] = await Promise.all([
      safeGet('/employees?limit=1000&status=ACTIVE').then((arr) =>
        arr.length > 0 ? arr : safeGet('/employees/active')
      ),
      safeGet('/clients?limit=10000').then((arr) =>
        arr.length > 0 ? arr : safeGet('/clients?simple=true&limit=10000')
      ),
      safeGet('/departments?limit=1000'),
    ]);

    const employeeMap: Record<string, string> = {};
    const creatorMap: Record<string, string> = {};
    const employees: AdminFmsRefOption[] = [];

    empList.forEach((e: any) => {
      const empId = String(e.id || e._id || '');
      const uId = e.userId ? String(e.userId) : undefined;
      const fullName =
        `${e.firstName || ''} ${e.lastName || ''}`.trim() ||
        e.name ||
        e.user?.username ||
        e.username ||
        'Staff';

      if (empId) {
        employeeMap[empId] = fullName;
        creatorMap[empId] = fullName;
        employees.push({
          id: empId,
          userId: uId,
          label: fullName,
          subtitle: e.designation || e.employeeCode || undefined,
        });
      }
      if (uId) {
        employeeMap[uId] = fullName;
        creatorMap[uId] = fullName;
      }
    });

    const clientMap: Record<string, string> = {};
    const clients: AdminFmsRefOption[] = [];
    clientList.forEach((c: any) => {
      const cid = String(c.id || c._id || '');
      const cname =
        c.companyName ||
        c.clientName ||
        `${c.firstName || ''} ${c.lastName || ''}`.trim() ||
        c.name ||
        c.displayId ||
        'Client';
      if (cid) {
        clientMap[cid] = cname;
        clients.push({
          id: cid,
          label: cname,
          subtitle: c.displayId || c.phoneNumber || undefined,
        });
      }
    });

    const departmentMap: Record<string, string> = {};
    const departments: AdminFmsRefOption[] = [];
    deptList.forEach((d: any) => {
      const did = String(d.id || d._id || '');
      const dname = d.name || d.departmentName || 'Department';
      if (did) {
        departmentMap[did] = dname;
        departments.push({ id: did, label: dname });
      }
    });

    const fmsMap: Record<string, string> = {};
    templates.forEach((t) => {
      if (t.id && t.name) fmsMap[t.id] = t.name;
    });

    return {
      employees,
      clients,
      departments,
      employeeMap,
      clientMap,
      departmentMap,
      fmsMap,
      creatorMap,
    };
  },
};

