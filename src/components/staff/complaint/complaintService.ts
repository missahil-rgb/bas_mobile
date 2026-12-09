// Breadcrumb: bas_mobile/src/components/staff/complaint/complaintService.ts

import { authFetch } from '../../../utils/authFetch';
import { uploadMultipart } from '../../../utils/uploadHelper';

export type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface Complaint {
  id: string;
  ticketNo: string;
  clientId?: string;
  clientName: string;
  phoneNumber: string;
  description: string;
  status: ComplaintStatus;
  fileUrl?: string;
  targetType: 'DEPARTMENT' | 'EMPLOYEE' | string;
  targetDeptId?: string;
  targetEmpId?: string;
  loggedById?: string;
  createdAt: string;
  updatedAt?: string;
  client?: {
    id?: string;
    companyName?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  };
  targetDept?: {
    id?: string;
    name?: string;
  };
  targetEmp?: {
    id?: string;
    firstName?: string;
    lastName?: string;
  };
  loggedBy?: {
    id?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface ComplaintOptionItem {
  id: string;
  name: string;
  designation?: string;
}

export interface ComplaintOptions {
  departments: ComplaintOptionItem[];
  employees: ComplaintOptionItem[];
  clients?: ClientItem[];
}

export interface ClientItem {
  id: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  alternatePhoneNumber?: string;
  displayId?: string;
  clientName?: string;
  personName?: string;
  displayName?: string;
  name?: string;
}

export interface ComplaintStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

export interface CreateComplaintPayload {
  clientId: string;
  clientName: string;
  phoneNumber: string;
  description: string;
  targetType: 'DEPARTMENT' | 'EMPLOYEE';
  targetDeptId?: string;
  targetEmpId?: string;
  fileUrl?: string;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

const cleanBaseUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const sortClientsAlpha = (list: ClientItem[]): ClientItem[] =>
  list.sort((a, b) =>
    (a.displayName || a.name || '').localeCompare(
      b.displayName || b.name || '',
      undefined,
      { sensitivity: 'base' }
    )
  );

export const complaintService = {
  // 1. Fetch complaints for staff member
  async fetchComplaints(
    apiUrl: string,
    token: string,
    options: {
      mode: 'assigned' | 'raised';
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<{
    complaints: Complaint[];
    total: number;
    globalStats?: { open: number; resolved: number };
  }> {
    const params = new URLSearchParams();

    if (options.mode === 'raised') {
      params.append('createdById', 'true');
    }

    if (options.status && options.status !== 'ALL') {
      params.append('status', options.status);
    }

    if (options.search && options.search.trim()) {
      params.append('search', options.search.trim());
    }

    if (options.page) {
      params.append('page', String(options.page));
    }

    if (options.limit) {
      params.append('limit', String(options.limit));
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    const base = cleanBaseUrl(apiUrl);
    const res = await authFetch(`${base}/complaints/my${query}`, {
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to fetch complaints');
    }

    let list: Complaint[] = [];
    let total = 0;

    if (Array.isArray(data)) {
      list = data;
      total = data.length;
    } else if (data?.data && Array.isArray(data.data)) {
      list = data.data;
      total = data.pagination?.total ?? data.total ?? data.data.length;
    }

    return {
      complaints: list,
      total,
      globalStats: data?.globalStats,
    };
  },

  // 2. Fetch dropdown options (Departments, Active Employees & Clients)
  async fetchOptions(
    apiUrl: string,
    token: string
  ): Promise<ComplaintOptions> {
    try {
      const base = cleanBaseUrl(apiUrl);
      const res = await authFetch(`${base}/complaints/options`, {
        headers: {
          ...authHeaders(token),
          'Content-Type': 'application/json',
        },
      });

      const data = await res.json();
      if (res.ok && data?.data) {
        const rawClients = Array.isArray(data.data.clients) ? data.data.clients : [];
        const mappedClients: ClientItem[] = rawClients.map((c: any) => {
          const personName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
          const comp = (c.companyName || '').trim();
          let displayName = personName;
          if (comp && personName) {
            displayName = `${comp} (${personName})`;
          } else if (comp) {
            displayName = comp;
          } else if (!displayName) {
            displayName = c.clientName || 'Unnamed Client';
          }
          return {
            id: String(c.id),
            firstName: c.firstName || '',
            lastName: c.lastName || '',
            personName: personName || comp || 'Client',
            companyName: comp,
            displayId: c.displayId || '',
            phoneNumber: c.phoneNumber || c.alternatePhoneNumber || '',
            alternatePhoneNumber: c.alternatePhoneNumber || '',
            clientName: personName || comp || 'Client',
            displayName,
            name: displayName,
          };
        });

        return {
          departments: Array.isArray(data.data.departments)
            ? data.data.departments
            : [],
          employees: Array.isArray(data.data.employees)
            ? data.data.employees
            : [],
          clients: sortClientsAlpha(mappedClients),
        };
      }
      return { departments: [], employees: [], clients: [] };
    } catch {
      return { departments: [], employees: [], clients: [] };
    }
  },

  // 3. Fast Client Directory Loader (limit 1000, pre-mapped & A-Z sorted)
  async fetchClients(
    apiUrl: string,
    token: string,
    search?: string
  ): Promise<ClientItem[]> {
    try {
      const base = cleanBaseUrl(apiUrl);
      const params = new URLSearchParams({ limit: '1000' });
      if (search && search.trim()) {
        params.append('search', search.trim());
      }

      const res = await authFetch(`${base}/clients?${params.toString()}`, {
        headers: {
          ...authHeaders(token),
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json)
          ? json
          : json.data?.clients || json.data || json.clients || [];

        const mapped: ClientItem[] = (Array.isArray(rawList) ? rawList : []).map((c: any) => {
          const personName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
          const comp = (c.companyName || '').trim();
          let displayName = personName;
          if (comp && personName) {
            displayName = `${comp} (${personName})`;
          } else if (comp) {
            displayName = comp;
          } else if (!displayName) {
            displayName = c.clientName || 'Unnamed Client';
          }

          return {
            id: String(c.id || c.value || ''),
            firstName: c.firstName || '',
            lastName: c.lastName || '',
            personName: personName || comp || 'Client',
            companyName: comp,
            displayId: c.displayId || '',
            phoneNumber:
              c.phoneNumber ||
              c.alternatePhoneNumber ||
              c.phone ||
              c.contactNumber ||
              '',
            alternatePhoneNumber: c.alternatePhoneNumber || '',
            clientName: personName || comp || 'Client',
            displayName,
            name: displayName,
          };
        });

        // Sort alphabetically (A to Z) by displayName
        return mapped.sort((a, b) =>
          (a.displayName || a.name || '').localeCompare(
            b.displayName || b.name || '',
            undefined,
            { sensitivity: 'base' }
          )
        );
      }
    } catch (err) {
      console.warn('Failed to load clients:', err);
    }
    return [];
  },

  // 4. Update status (e.g. IN_PROGRESS, RESOLVED, CLOSED, OPEN)
  async updateStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: ComplaintStatus
  ): Promise<Complaint> {
    const base = cleanBaseUrl(apiUrl);
    const res = await authFetch(`${base}/complaints/${id}`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to update complaint status');
    }
    return data?.data || data;
  },

  // 5. Create new complaint
  async createComplaint(
    apiUrl: string,
    token: string,
    payload: CreateComplaintPayload
  ): Promise<Complaint> {
    const base = cleanBaseUrl(apiUrl);
    const res = await authFetch(`${base}/complaints`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to log complaint');
    }
    return data?.data || data;
  },

  // 6. Universal file upload helper
  async uploadFile(
    apiUrl: string,
    token: string,
    file: { uri: string; name: string; type: string }
  ): Promise<string> {
    const base = cleanBaseUrl(apiUrl);
    const data = await uploadMultipart<{ url?: string; fileUrl?: string; data?: any }>({
      url: `${base}/upload`,
      method: 'POST',
      token,
      fileFieldName: 'file',
      file: {
        uri: file.uri,
        name: file.name || 'complaint_document.pdf',
        type: file.type || 'application/octet-stream',
      },
    });

    const url = data?.url || data?.fileUrl || data?.data?.url || data?.data?.fileUrl;
    if (!url) {
      throw new Error((data as any)?.error || (data as any)?.message || 'Failed to upload attachment');
    }
    return url;
  },

  // Helper: Theme by Status
  getStatusTheme(status: ComplaintStatus | string) {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'OPEN':
        return {
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
          text: '#ef4444',
          label: 'Open',
        };
      case 'IN_PROGRESS':
        return {
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          text: '#d97706',
          label: 'In Progress',
        };
      case 'RESOLVED':
        return {
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
          text: '#10b981',
          label: 'Resolved',
        };
      case 'CLOSED':
        return {
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
          text: '#64748b',
          label: 'Closed',
        };
      default:
        return {
          bg: 'rgba(148, 163, 184, 0.12)',
          border: 'rgba(148, 163, 184, 0.28)',
          text: '#64748b',
          label: status,
        };
    }
  },

  // Helper: Calculate stats
  calculateStats(complaints: Complaint[]): ComplaintStats {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;

    for (const c of complaints) {
      const s = (c.status || '').toUpperCase();
      if (s === 'OPEN') open++;
      else if (s === 'IN_PROGRESS') inProgress++;
      else if (s === 'RESOLVED') resolved++;
      else if (s === 'CLOSED') closed++;
    }

    return {
      total: complaints.length,
      open,
      inProgress,
      resolved,
      closed,
    };
  },

  // Helper: Relative time string
  getRelativeTime(dateString?: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffSecs < 60) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  },

  // Helper: Format full date
  formatDate(dateString?: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  },
};

