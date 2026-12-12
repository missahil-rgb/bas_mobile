// Breadcrumb: bas_mobile/src/components/admin/grievance/adminGrievanceService.ts

import { uploadMultipart } from '../../../utils/uploadHelper';
import { Brand } from '@/constants/theme';

export type GrievanceStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

export type GrievancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type GrievanceCategory =
  | 'HR'
  | 'PAYROLL'
  | 'FINANCE'
  | 'IT'
  | 'WORKPLACE'
  | 'OTHER';

export interface TicketAttachment {
  name: string;
  url: string;
}

export interface GrievanceComment {
  id: string;
  grievanceId?: string;
  message: string;
  cleanMessage?: string;
  attachments?: TicketAttachment[];
  createdAt: string;
  commenterId: string;
  commenter?: {
    firstName?: string;
    lastName?: string;
    role?: string;
    username?: string;
  };
}

export interface GrievanceEmployee {
  id?: string;
  firstName?: string;
  lastName?: string;
  employeeId?: string;
  designation?: string;
  department?: string;
  profilePicture?: string | null;
  avatar?: string | null;
  username?: string;
}

export interface GrievanceHandler {
  id?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  employee?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    designation?: string;
    profilePicture?: string | null;
  };
}

export interface AdminGrievance {
  id: string;
  referenceId?: string;
  title: string;
  description: string;
  cleanDescription?: string;
  category: GrievanceCategory | string;
  subcategory?: string;
  cleanSubcategory?: string;
  priority?: GrievancePriority;
  status: GrievanceStatus;
  rating?: number;
  feedbackComment?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
  employeeId?: string;
  employee?: GrievanceEmployee;
  clientId?: string;
  client?: {
    id?: string;
    companyName?: string;
    name?: string;
  };
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  comments?: GrievanceComment[];
  commentsCount?: number;
  attachments?: TicketAttachment[];
  handlerId?: string;
  handler?: GrievanceHandler;
}

export interface CreateAdminGrievancePayload {
  employeeId?: string;
  category: string;
  subcategory?: string;
  title: string;
  description: string;
  priority?: GrievancePriority;
  file?: {
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null;
}

export interface AdminGrievanceStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  closed: number;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const adminGrievanceService = {
  /**
   * Fetch all grievances for Admin/HR review
   */
  async fetchAllGrievances(
    apiUrl: string,
    token: string,
    filters?: {
      status?: string;
      category?: string;
      employeeId?: string;
    }
  ): Promise<AdminGrievance[]> {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== 'ALL') {
      params.append('status', filters.status);
    }
    if (filters?.category && filters.category !== 'ALL') {
      params.append('category', filters.category);
    }
    if (filters?.employeeId) {
      params.append('employeeId', filters.employeeId);
    }

    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${apiUrl}/grievances${qs}`, {
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to fetch grievances');
    }

    if (data.success && Array.isArray(data.data)) {
      return data.data;
    }
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  },

  /**
   * Fetch a single grievance with full comments thread and relations
   */
  async getGrievanceById(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<AdminGrievance> {
    const res = await fetch(`${apiUrl}/grievances/${id}`, {
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to fetch grievance details');
    }

    return data.data || data;
  },

  /**
   * Update grievance status (Admin/HR action)
   */
  async updateStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: GrievanceStatus,
    handlerId?: string
  ): Promise<AdminGrievance> {
    const body: Record<string, any> = { status };
    if (handlerId) {
      body.handlerId = handlerId;
    }

    const res = await fetch(`${apiUrl}/grievances/${id}`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to update grievance status');
    }

    return data.data || data;
  },

  /**
   * Assign or Reassign Handler (Admin/HR action)
   */
  async assignHandler(
    apiUrl: string,
    token: string,
    id: string,
    handlerUserId: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/grievances/${id}/assign`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ handlerUserId }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to assign handler');
    }

    return data.data || data;
  },

  /**
   * Post response/comment in discussion thread
   */
  async addComment(
    apiUrl: string,
    token: string,
    id: string,
    message: string,
    file?: { uri: string; name: string; type: string } | null
  ): Promise<GrievanceComment> {
    if (file) {
      const result = await uploadMultipart({
        url: `${apiUrl}/grievances/${id}/comments`,
        method: 'POST',
        token,
        fileFieldName: 'file',
        file,
        fields: { message: message.trim() },
      });
      return result.data || result;
    }

    const res = await fetch(`${apiUrl}/grievances/${id}/comments`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: message.trim() }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to post comment');
    }

    return data.data || data;
  },

  /**
   * Create grievance (Admin on behalf of employee or self)
   */
  async createGrievance(
    apiUrl: string,
    token: string,
    payload: CreateAdminGrievancePayload
  ): Promise<any> {
    const fields: Record<string, any> = {
      category: payload.category,
      title: payload.title.trim(),
      description: payload.description.trim(),
    };

    if (payload.subcategory && payload.subcategory.trim()) {
      fields.subcategory = payload.subcategory.trim();
    }

    if (payload.priority) {
      fields.priority = payload.priority;
    }

    if (payload.employeeId) {
      fields.employeeId = payload.employeeId;
    }

    return await uploadMultipart({
      url: `${apiUrl}/grievances`,
      method: 'POST',
      token,
      fileFieldName: 'file',
      file: payload.file || null,
      fields,
    });
  },

  /**
   * Fetch active employees for handler assignment / submitter selection
   */
  async getActiveEmployees(
    apiUrl: string,
    token: string
  ): Promise<any[]> {
    try {
      const res = await fetch(`${apiUrl}/employees?limit=200`, {
        headers: {
          ...authHeaders(token),
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];
      const json = await res.json();
      const list = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
        ? json.data
        : [];

      return list.filter((emp: any) => !emp.status || emp.status === 'ACTIVE');
    } catch {
      return [];
    }
  },

  /**
   * Calculate summary statistics for grievances
   */
  calculateStats(list: AdminGrievance[]): AdminGrievanceStats {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let rejected = 0;
    let closed = 0;

    for (const item of list) {
      const s = (item.status || '').toUpperCase();
      if (s === 'OPEN') open++;
      else if (s === 'IN_PROGRESS') inProgress++;
      else if (s === 'RESOLVED') resolved++;
      else if (s === 'REJECTED') rejected++;
      else if (s === 'CLOSED') closed++;
    }

    return {
      total: list.length,
      open,
      inProgress,
      resolved,
      rejected,
      closed,
    };
  },

  /**
   * Status Visual Theme
   */
  getStatusTheme(status?: GrievanceStatus | string) {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'OPEN':
        return {
          label: 'Open',
          color: '#f59e0b',
          bg: '#fffbeb',
          darkBg: 'rgba(245, 158, 11, 0.15)',
          border: '#fde68a',
          darkBorder: 'rgba(245, 158, 11, 0.3)',
          icon: 'alert-circle',
        };
      case 'IN_PROGRESS':
        return {
          label: 'In Progress',
          color: '#3b82f6',
          bg: '#eff6ff',
          darkBg: 'rgba(59, 130, 246, 0.15)',
          border: '#bfdbfe',
          darkBorder: 'rgba(59, 130, 246, 0.3)',
          icon: 'clock',
        };
      case 'RESOLVED':
        return {
          label: 'Resolved',
          color: '#10b981',
          bg: '#ecfdf5',
          darkBg: 'rgba(16, 185, 129, 0.15)',
          border: '#a7f3d0',
          darkBorder: 'rgba(16, 185, 129, 0.3)',
          icon: 'check-circle',
        };
      case 'CLOSED':
        return {
          label: 'Closed',
          color: '#64748b',
          bg: '#f8fafc',
          darkBg: 'rgba(100, 116, 139, 0.15)',
          border: '#e2e8f0',
          darkBorder: 'rgba(100, 116, 139, 0.3)',
          icon: 'archive',
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: '#fef2f2',
          darkBg: 'rgba(239, 68, 68, 0.15)',
          border: '#fecaca',
          darkBorder: 'rgba(239, 68, 68, 0.3)',
          icon: 'x-circle',
        };
      default:
        return {
          label: status || 'Unknown',
          color: '#6b7280',
          bg: '#f3f4f6',
          darkBg: 'rgba(107, 114, 128, 0.15)',
          border: '#e5e7eb',
          darkBorder: 'rgba(107, 114, 128, 0.3)',
          icon: 'help-circle',
        };
    }
  },

  /**
   * Priority Visual Theme
   */
  getPriorityTheme(priority?: GrievancePriority | string) {
    const p = (priority || 'MEDIUM').toUpperCase();
    switch (p) {
      case 'URGENT':
        return {
          label: 'Urgent',
          color: '#dc2626',
          bg: '#fef2f2',
          darkBg: 'rgba(220, 38, 38, 0.15)',
          border: '#fecaca',
          dot: '#dc2626',
        };
      case 'HIGH':
        return {
          label: 'High',
          color: Brand.darkOrange,
          bg: Brand.orangeBg,
          darkBg: 'rgba(234, 88, 12, 0.15)',
          border: Brand.orangeBorder,
          dot: Brand.darkOrange,
        };
      case 'MEDIUM':
        return {
          label: 'Medium',
          color: '#d97706',
          bg: '#fffbeb',
          darkBg: 'rgba(217, 119, 6, 0.15)',
          border: '#fde68a',
          dot: '#d97706',
        };
      case 'LOW':
      default:
        return {
          label: 'Low',
          color: '#16a34a',
          bg: '#f0fdf4',
          darkBg: 'rgba(22, 163, 74, 0.15)',
          border: '#bbf7d0',
          dot: '#16a34a',
        };
    }
  },

  /**
   * Category Visual Theme
   */
  getCategoryTheme(cat?: string) {
    const c = (cat || 'OTHER').toUpperCase();
    switch (c) {
      case 'HR':
        return { label: 'HR & People', icon: 'users', color: '#6366f1' };
      case 'PAYROLL':
        return { label: 'Payroll & Salary', icon: 'dollar-sign', color: '#10b981' };
      case 'FINANCE':
        return { label: 'Finance & Claims', icon: 'credit-card', color: '#0ea5e9' };
      case 'IT':
        return { label: 'IT & Hardware', icon: 'monitor', color: '#8b5cf6' };
      case 'WORKPLACE':
        return { label: 'Workplace & Facility', icon: 'briefcase', color: '#f59e0b' };
      case 'OTHER':
      default:
        return { label: 'General / Other', icon: 'help-circle', color: '#64748b' };
    }
  },

  /**
   * Format relative timestamp
   */
  getRelativeTime(isoString: string): string {
    if (!isoString) return '';
    const now = Date.now();
    const created = new Date(isoString).getTime();
    if (isNaN(created)) return '';

    const diffSec = Math.floor((now - created) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays < 7) return `${diffDays}d ago`;

    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  },

  /**
   * Format human readable date
   */
  formatDate(isoString: string): string {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  },
};
