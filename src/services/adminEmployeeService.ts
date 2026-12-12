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
  isScorable?: boolean;
  userId?: string;
}

export interface UpdateEmployeePayload extends Partial<CreateEmployeePayload> {
  status?: 'ACTIVE' | 'INACTIVE';
  isScorable?: boolean;
}

export type AttendanceMode = 'IP_BASED' | 'GEO_FENCE' | 'FIELD_LOCATION';

export interface OfficeLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  isActive: boolean;
  address?: string | null;
}

export interface EmployeeAttendanceConfig {
  id?: string;
  employeeId: string;
  attendanceRequired: boolean;
  allowedModes: AttendanceMode[];
  geofenceLocationId?: string | null;
  geofenceRadius?: number | null;
  requireFaceAuthForGeofence?: boolean;
  requireFaceAuthForField?: boolean;
  defaultMode?: AttendanceMode | null;
  isActive?: boolean;

  useEmployeeShift?: boolean;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  lateGraceMinutes?: number | null;
  halfDayTime?: string | null;
  earlyLeaveTime?: string | null;
  overtimeThresholdHours?: number | null;
}

export interface EmployeeAttendanceConfigPayload {
  employeeId: string;
  attendanceRequired: boolean;
  allowedModes: AttendanceMode[];
  geofenceLocationId?: string | null;
  geofenceRadius?: number | null;
  requireFaceAuthForGeofence?: boolean;
  requireFaceAuthForField?: boolean;
  defaultMode?: AttendanceMode | null;

  useEmployeeShift?: boolean;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  lateGraceMinutes?: number | null;
  halfDayTime?: string | null;
  earlyLeaveTime?: string | null;
  overtimeThresholdHours?: number | null;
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
  fallbackPeers?: { value: string; label: string }[];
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
    isScorable: raw.isScorable ?? true,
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
      fallbackPeers: Array.isArray(data?.fallbackPeers) ? data.fallbackPeers : [],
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

  // 11. Get Employee Attendance Config
  async getEmployeeAttendanceConfig(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<EmployeeAttendanceConfig | null> {
    try {
      const clean = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${clean}/attendance/config/employees/${employeeId}?_t=${Date.now()}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return null;
      const json = await res.json();
      const raw = unwrap<any>(json);
      if (!raw) return null;

      const allowedModes: AttendanceMode[] = [];
      if (raw.allowIpBased) allowedModes.push('IP_BASED');
      if (raw.allowGeoFence) allowedModes.push('GEO_FENCE');
      if (raw.allowFieldLocation) allowedModes.push('FIELD_LOCATION');

      return {
        id: raw.id,
        employeeId: raw.employeeId || employeeId,
        attendanceRequired: raw.isAttendanceRequired ?? raw.attendanceRequired ?? true,
        allowedModes: allowedModes.length ? allowedModes : ['IP_BASED'],
        geofenceLocationId: raw.assignedOfficeLocationId ?? raw.geofenceLocationId ?? null,
        geofenceRadius: raw.assignedOfficeLocation?.radius ?? raw.geofenceRadius ?? null,
        requireFaceAuthForGeofence: raw.requireFaceForGeoFence ?? raw.requireFaceAuthForGeofence ?? false,
        requireFaceAuthForField: raw.requireFaceForField ?? raw.requireFaceAuthForField ?? false,
        defaultMode: raw.defaultMode || 'IP_BASED',
        isActive: raw.isActive ?? true,
        useEmployeeShift: raw.useEmployeeShift ?? false,
        shiftStartTime: raw.shiftStartTime ?? null,
        shiftEndTime: raw.shiftEndTime ?? null,
        lateGraceMinutes: raw.lateGraceMinutes ?? null,
        halfDayTime: raw.halfDayTime ?? null,
        earlyLeaveTime: raw.earlyLeaveTime ?? null,
        overtimeThresholdHours: raw.overtimeThresholdHours ?? null,
      };
    } catch {
      return null;
    }
  },

  // 12. Update Employee Attendance Config
  async updateEmployeeAttendanceConfig(
    apiUrl: string,
    token: string,
    employeeId: string,
    payload: Partial<EmployeeAttendanceConfigPayload>
  ): Promise<any> {
    const clean = apiUrl.replace(/\/+$/, '');
    const requestBody = {
      isAttendanceRequired: payload.attendanceRequired ?? true,
      allowIpBased: payload.allowedModes ? payload.allowedModes.includes('IP_BASED') : true,
      allowGeoFence: payload.allowedModes ? payload.allowedModes.includes('GEO_FENCE') : false,
      allowFieldLocation: payload.allowedModes ? payload.allowedModes.includes('FIELD_LOCATION') : false,
      defaultMode: payload.defaultMode || payload.allowedModes?.[0] || 'IP_BASED',
      assignedOfficeLocationId: payload.geofenceLocationId ?? null,
      geofenceRadius: payload.geofenceRadius ?? null,
      requireFaceForGeoFence: payload.requireFaceAuthForGeofence ?? false,
      requireFaceForField: payload.requireFaceAuthForField ?? false,
      useEmployeeShift: payload.useEmployeeShift ?? false,
      shiftStartTime: payload.useEmployeeShift ? payload.shiftStartTime ?? null : null,
      shiftEndTime: payload.useEmployeeShift ? payload.shiftEndTime ?? null : null,
      lateGraceMinutes: payload.useEmployeeShift ? payload.lateGraceMinutes ?? null : null,
      halfDayTime: payload.useEmployeeShift ? payload.halfDayTime ?? null : null,
      earlyLeaveTime: payload.useEmployeeShift ? payload.earlyLeaveTime ?? null : null,
      overtimeThresholdHours: payload.useEmployeeShift ? payload.overtimeThresholdHours ?? null : null,
    };

    const res = await fetch(`${clean}/attendance/config/employees/${employeeId}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(requestBody),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.details || errJson?.error || errJson?.message || `Failed to update attendance rules (HTTP ${res.status})`);
    }
    return res.json();
  },

  // 13. Get Office Locations for Geofencing
  async getOfficeLocations(
    apiUrl: string,
    token: string
  ): Promise<OfficeLocation[]> {
    try {
      const clean = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${clean}/attendance/policy/locations?_t=${Date.now()}`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = unwrap<any[]>(json);
      return Array.isArray(list) ? list.map((loc: any) => ({
        id: String(loc.id),
        name: String(loc.name || 'Office Location'),
        latitude: Number(loc.latitude || 0),
        longitude: Number(loc.longitude || 0),
        radius: Number(loc.radius || 100),
        isActive: loc.isActive !== false,
        address: loc.address || null,
      })) : [];
    } catch {
      return [];
    }
  },
};
