// Breadcrumb: bas_mobile/src/components/staff/officedoc/officeDocService.ts

import { DocFlow } from './officeDocConstants';

export interface OfficeDoc {
  id: string;
  flow: DocFlow;
  title: string;
  otherParty: string;
  staffId?: string | null;
  staff?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    department?: { name?: string } | null;
  } | null;
  isConfidential: boolean;
  location?: string | null;
  handledById?: string | null;
  handledBy?: {
    id?: string;
    username?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface OfficeDocStats {
  total: number;
  inward: number;
  outward: number;
  confidential: number;
}

export interface OfficeDocFilterParams {
  flow?: string;
  confidential?: boolean;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface EmployeeLite {
  id: string;
  firstName?: string;
  lastName?: string;
  departmentId?: string;
  department?: { id?: string; name?: string } | null;
  username?: string;
}

const getHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

export const officeDocService = {
  getAll: async (
    apiUrl: string,
    token: string | null,
    params: OfficeDocFilterParams = {}
  ): Promise<{ data: OfficeDoc[]; total: number; totalPages: number; page: number }> => {
    try {
      const queryParts: string[] = [];

      if (params.flow && params.flow !== 'ALL') {
        queryParts.push(`flow=${encodeURIComponent(params.flow)}`);
      }
      if (params.confidential !== undefined) {
        queryParts.push(`confidential=${params.confidential ? 'true' : 'false'}`);
      }
      if (params.search && params.search.trim()) {
        queryParts.push(`search=${encodeURIComponent(params.search.trim())}`);
      }
      if (params.startDate) {
        queryParts.push(`startDate=${encodeURIComponent(params.startDate)}`);
      }
      if (params.endDate) {
        queryParts.push(`endDate=${encodeURIComponent(params.endDate)}`);
      }
      if (params.page) {
        queryParts.push(`page=${params.page}`);
      }
      if (params.limit) {
        queryParts.push(`limit=${params.limit}`);
      }

      const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      const res = await fetch(`${apiUrl}/office-docs${queryString}`, {
        method: 'GET',
        headers: getHeaders(token),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch documents (${res.status})`);
      }

      const json = await res.json();

      // Normalize return data
      let docsList: OfficeDoc[] = [];
      let total = 0;
      let totalPages = 1;
      let page = params.page || 1;

      if (Array.isArray(json)) {
        docsList = json;
        total = json.length;
      } else if (json && Array.isArray(json.data)) {
        docsList = json.data;
        total = typeof json.total === 'number' ? json.total : json.data.length;
        totalPages = typeof json.totalPages === 'number' ? json.totalPages : 1;
        page = typeof json.page === 'number' ? json.page : page;
      }

      return {
        data: docsList,
        total,
        totalPages,
        page,
      };
    } catch (err: any) {
      console.warn('officeDocService.getAll error:', err);
      throw err;
    }
  },

  getById: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<OfficeDoc> => {
    const res = await fetch(`${apiUrl}/office-docs/${id}`, {
      method: 'GET',
      headers: getHeaders(token),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch document details`);
    }

    const json = await res.json();
    return json.data || json;
  },

  create: async (
    apiUrl: string,
    token: string | null,
    payload: {
      flow: DocFlow;
      title: string;
      otherParty: string;
      staffId?: string | null;
      location?: string | null;
      isConfidential?: boolean;
    }
  ): Promise<OfficeDoc> => {
    const res = await fetch(`${apiUrl}/office-docs`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to create document`);
    }

    const json = await res.json();
    return json.data || json;
  },

  update: async (
    apiUrl: string,
    token: string | null,
    id: string,
    payload: {
      flow?: DocFlow;
      title?: string;
      otherParty?: string;
      staffId?: string | null;
      location?: string | null;
      isConfidential?: boolean;
    }
  ): Promise<OfficeDoc> => {
    const res = await fetch(`${apiUrl}/office-docs/${id}`, {
      method: 'PATCH',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to update document`);
    }

    const json = await res.json();
    return json.data || json;
  },

  delete: async (
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<boolean> => {
    const res = await fetch(`${apiUrl}/office-docs/${id}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to delete document`);
    }

    return true;
  },

  getEmployeesList: async (
    apiUrl: string,
    token: string | null
  ): Promise<EmployeeLite[]> => {
    try {
      const res = await fetch(`${apiUrl}/employees/list`, {
        method: 'GET',
        headers: getHeaders(token),
      });

      if (!res.ok) return [];

      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || json.employees || [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      console.warn('officeDocService.getEmployeesList error:', e);
      return [];
    }
  },
};

