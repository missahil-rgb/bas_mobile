// Breadcrumb: bas_mobile/src/services/adminEmployeeService.ts

export interface AdminDepartment {
  id: string;
  name: string;
  description?: string;
  code?: string;
}

export interface AdminEmployee {
  id: string;
  firstName: string;
  lastName: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  profilePicture?: string;
  dateOfBirth?: string;
  dateOfJoining?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | string;
  address?: string;
  status: 'ACTIVE' | 'INACTIVE';
  isScorable?: boolean;
  designation?: string;
  departmentId?: string;
  department?: {
    id: string;
    name: string;
  } | string;
  user?: {
    id?: string;
    email: string;
    username: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEmployeePayload {
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  dateOfJoining?: string;
  address?: string;
  departmentId?: string;
  designation?: string;
  userId?: string;
}

export interface UpdateEmployeePayload extends Partial<CreateEmployeePayload> {
  status?: 'ACTIVE' | 'INACTIVE';
  isScorable?: boolean;
}

export interface EmployeeDocumentItem {
  id: string;
  documentType: string;
  fileUrl?: string;
  fileName?: string;
  filePath?: string;
  notes?: string;
  status: 'VALID' | 'PENDING' | 'REJECTED' | 'EXPIRED' | string;
  expiryDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DeactivationSummary {
  employeeId?: string;
  employeeName?: string;
  hasDependencies: boolean;
  totalDependencies: number;
  dependencies: {
    checklists?: any[];
    memos?: any[];
    delegations?: any[];
    fmsTasks?: any[];
    appointments?: any[];
    helpRequests?: any[];
    grievances?: any[];
    assets?: any[];
    penalties?: any[];
    leaves?: any[];
  };
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

const unwrap = <T>(responseData: any): T => {
  if (responseData && typeof responseData === 'object') {
    if ('data' in responseData && responseData.data !== undefined) {
      return responseData.data as T;
    }
    if ('employee' in responseData && responseData.employee !== undefined) {
      return responseData.employee as T;
    }
  }
  return responseData as T;
};

export const normalizeEmployee = (raw: any): AdminEmployee => {
  if (!raw || typeof raw !== 'object') {
    return raw as AdminEmployee;
  }
  const id = raw.id ?? raw.employeeId ?? '';
  const firstName = raw.firstName || '';
  const lastName = raw.lastName || '';
  const name = raw.name || `${firstName} ${lastName}`.trim() || 'Employee';
  const email = raw.email || raw.user?.email || '';
  const dept = typeof raw.department === 'object' ? raw.department : raw.department ? { id: raw.departmentId || '', name: String(raw.department) } : undefined;

  return {
    ...raw,
    id: String(id),
    firstName,
    lastName,
    name,
    email,
    department: dept,
    departmentId: raw.departmentId ?? (dept ? dept.id : undefined),
    status: (raw.status ? String(raw.status).toUpperCase() : 'ACTIVE') as 'ACTIVE' | 'INACTIVE',
  };
};

export const adminEmployeeService = {
  // 1. Fetch All Employees
  async getAll(apiUrl: string, token: string): Promise<AdminEmployee[]> {
    const res = await fetch(`${apiUrl}/employees?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch employees (HTTP ${res.status})`);
    }
    const json = await res.json();
    const data = unwrap<any[]>(json);
    if (!Array.isArray(data)) return [];
    return data.map(normalizeEmployee);
  },

  // 2. Fetch Active Employees
  async getActive(apiUrl: string, token: string): Promise<AdminEmployee[]> {
    const res = await fetch(`${apiUrl}/employees/active?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) {
      // Fallback to getAll and filter
      const all = await this.getAll(apiUrl, token);
      return all.filter((e) => e.status === 'ACTIVE');
    }
    const json = await res.json();
    const data = unwrap<any[]>(json);
    if (!Array.isArray(data)) return [];
    return data.map(normalizeEmployee);
  },

  // 3. Fetch Departments
  async getDepartments(apiUrl: string, token: string): Promise<AdminDepartment[]> {
    try {
      const res = await fetch(`${apiUrl}/departments?_t=${Date.now()}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = unwrap<any[]>(json);
      if (!Array.isArray(list)) return [];
      return list.map((d: any) => ({
        id: String(d.id),
        name: d.name || 'General',
        description: d.description,
        code: d.code,
      }));
    } catch {
      return [];
    }
  },

  // 4. Get Single Employee Details
  async getEmployeeById(apiUrl: string, token: string, id: string): Promise<AdminEmployee> {
    const res = await fetch(`${apiUrl}/employees/${id}?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to load employee details (HTTP ${res.status})`);
    }
    const json = await res.json();
    const data = unwrap<any>(json);
    return normalizeEmployee(data);
  },

  // 5. Create Employee
  async createEmployee(
    apiUrl: string,
    token: string,
    payload: CreateEmployeePayload
  ): Promise<AdminEmployee> {
    const res = await fetch(`${apiUrl}/employees`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.details || errJson?.error || errJson?.message || `Failed to create employee (HTTP ${res.status})`);
    }
    const json = await res.json();
    return normalizeEmployee(unwrap(json));
  },

  // 6. Update Employee
  async updateEmployee(
    apiUrl: string,
    token: string,
    id: string,
    payload: UpdateEmployeePayload
  ): Promise<AdminEmployee> {
    const bodyPayload: any = { ...payload };
    delete bodyPayload.id;
    delete bodyPayload.createdAt;
    delete bodyPayload.updatedAt;

    const res = await fetch(`${apiUrl}/employees/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(bodyPayload),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.details || errJson?.error || errJson?.message || `Failed to update employee (HTTP ${res.status})`);
    }
    const json = await res.json();
    return normalizeEmployee(unwrap(json));
  },

  // 7. Delete Employee
  async deleteEmployee(apiUrl: string, token: string, id: string): Promise<void> {
    const res = await fetch(`${apiUrl}/employees/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.details || errJson?.error || errJson?.message || `Failed to delete employee (HTTP ${res.status})`);
    }
  },

  // 8. Get Deactivation Summary
  async getDeactivationSummary(apiUrl: string, token: string, id: string): Promise<DeactivationSummary> {
    const res = await fetch(`${apiUrl}/employees/${id}/deactivation-summary?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch deactivation summary (HTTP ${res.status})`);
    }
    const json = await res.json();
    const data = unwrap<any>(json);
    const deps = data?.dependencies || {};

    const totalCount =
      (deps.checklists?.length || 0) +
      (deps.memos?.length || 0) +
      (deps.delegations?.length || 0) +
      (deps.fmsTasks?.length || 0) +
      (deps.appointments?.length || 0) +
      (deps.helpRequests?.length || 0) +
      (deps.grievances?.length || 0) +
      (deps.assets?.length || 0);

    return {
      employeeId: data?.employeeId || id,
      employeeName: data?.employeeName || '',
      hasDependencies: totalCount > 0,
      totalDependencies: totalCount,
      dependencies: deps,
    };
  },

  // 9. Process Deactivation (with reassignments or forced)
  async processDeactivation(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      isForced?: boolean;
      forceReason?: string;
      reassignments?: Record<string, any>;
    }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/employees/${id}/process-deactivation`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.details || errJson?.error || errJson?.message || `Failed to process deactivation (HTTP ${res.status})`);
    }
    return res.json();
  },

  // 10. Fetch Documents for an Employee
  async getEmployeeDocuments(apiUrl: string, token: string, employeeId: string): Promise<EmployeeDocumentItem[]> {
    try {
      const res = await fetch(`${apiUrl}/documents/admin/all?employeeId=${employeeId}&_t=${Date.now()}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = unwrap<any[]>(json);
      if (!Array.isArray(list)) return [];
      return list.map((doc: any) => ({
        id: String(doc.id),
        documentType: doc.documentType || 'OTHER',
        fileUrl: doc.fileUrl || doc.filePath,
        fileName: doc.fileName || doc.title || `${doc.documentType || 'Document'}`,
        filePath: doc.filePath,
        notes: doc.notes,
        status: (doc.status ? String(doc.status).toUpperCase() : 'VALID') as any,
        expiryDate: doc.expiryDate,
        createdAt: doc.createdAt || new Date().toISOString(),
        updatedAt: doc.updatedAt,
      }));
    } catch {
      return [];
    }
  },
};
