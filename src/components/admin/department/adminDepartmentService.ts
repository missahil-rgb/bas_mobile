// Breadcrumb: bas_mobile/src/components/admin/department/adminDepartmentService.ts

export interface DepartmentHead {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string;
  profilePicture?: string;
  email?: string;
}

export interface DepartmentEmployee {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string;
  profilePicture?: string;
  email?: string;
  status?: string;
  isActive?: boolean;
}

export interface AdminDepartment {
  id: string;
  name: string;
  description?: string;
  headEmployeeId?: string;
  parentDepartmentId?: string;
  headEmployee?: DepartmentHead;
  parentDepartment?: {
    id: string;
    name: string;
  };
  employees?: DepartmentEmployee[];
  subDepartments?: {
    id: string;
    name: string;
  }[];
  _count?: {
    employees: number;
    subDepartments: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface DepartmentStats {
  total: number;
  totalMembers: number;
  hasHeadCount: number;
  unassignedHeadCount: number;
}

export interface CreateDepartmentPayload {
  name: string;
  description?: string;
  headEmployeeId?: string;
  parentDepartmentId?: string;
  employeeIds?: string[];
}

export interface UpdateDepartmentPayload {
  name?: string;
  description?: string;
  headEmployeeId?: string;
  parentDepartmentId?: string;
  employeeIds?: string[];
}

export const adminDepartmentService = {
  // GET /departments
  async getAllDepartments(
    apiUrl: string,
    token: string,
    params?: { search?: string; limit?: number }
  ): Promise<AdminDepartment[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const queryParams = new URLSearchParams();
    queryParams.append('limit', (params?.limit || 1000).toString());
    if (params?.search) queryParams.append('search', params.search);

    const res = await fetch(`${cleanUrl}/departments?${queryParams.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch departments (${res.status})`);
    }

    const json = await res.json();
    const list: any[] = Array.isArray(json) ? json : json.data?.data || json.data || [];

    return list.map((dept: any) => ({
      ...dept,
      _count: {
        employees: dept._count?.employees ?? (dept.employees?.length || 0),
        subDepartments: dept._count?.subDepartments ?? (dept.subDepartments?.length || 0),
      },
    }));
  },

  // GET /departments/:id
  async getDepartmentById(apiUrl: string, token: string, id: string): Promise<AdminDepartment> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/departments/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch department details (${res.status})`);
    }

    const json = await res.json();
    return json.data?.data || json.data || json;
  },

  // POST /departments
  async createDepartment(
    apiUrl: string,
    token: string,
    payload: CreateDepartmentPayload
  ): Promise<AdminDepartment> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/departments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create department (${res.status})`);
    }

    const json = await res.json();
    return json.data?.data || json.data || json;
  },

  // PUT /departments/:id
  async updateDepartment(
    apiUrl: string,
    token: string,
    id: string,
    payload: UpdateDepartmentPayload
  ): Promise<AdminDepartment> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/departments/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update department (${res.status})`);
    }

    const json = await res.json();
    return json.data?.data || json.data || json;
  },

  // DELETE /departments/:id
  async deleteDepartment(apiUrl: string, token: string, id: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/departments/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete department (${res.status})`);
    }
  },

  // GET /employees (for head & member selection)
  async fetchActiveEmployees(apiUrl: string, token: string): Promise<DepartmentEmployee[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/employees`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];
      const json = await res.json();
      const list: any[] = Array.isArray(json) ? json : json.data || [];
      return list.map((e: any) => ({
        id: e.id,
        firstName: e.firstName || '',
        lastName: e.lastName || '',
        designation: e.designation || 'Staff',
        profilePicture: e.profilePicture,
        email: e.email,
        status: e.status || (e.isActive ? 'ACTIVE' : 'INACTIVE'),
        isActive: e.isActive ?? e.status === 'ACTIVE',
      }));
    } catch {
      return [];
    }
  },
};
