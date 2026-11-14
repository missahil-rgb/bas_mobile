// Breadcrumb: bas_mobile/src/components/staff/grievance/grievanceService.ts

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

export interface Grievance {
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
  employee?: {
    firstName?: string;
    lastName?: string;
    username?: string;
  };
  comments?: GrievanceComment[];
  commentsCount?: number;
  attachments?: TicketAttachment[];
  handlerId?: string;
  handler?: {
    id?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    employee?: {
      firstName?: string;
      lastName?: string;
    };
  };
}

export interface CreateGrievancePayload {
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

export interface GrievanceStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  rejected: number;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const grievanceService = {
  // Fetch grievances filed by current employee
  async fetchMyGrievances(
    apiUrl: string,
    token: string
  ): Promise<Grievance[]> {
    const res = await fetch(`${apiUrl}/grievances/mine`, {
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

  // Submit a new grievance (supports attachment via FormData)
  async createGrievance(
    apiUrl: string,
    token: string,
    payload: CreateGrievancePayload
  ): Promise<any> {
    const formData = new FormData();
    formData.append('category', payload.category);
    formData.append('title', payload.title.trim());
    formData.append('description', payload.description.trim());

    if (payload.subcategory && payload.subcategory.trim()) {
      formData.append('subcategory', payload.subcategory.trim());
    }

    if (payload.priority) {
      formData.append('priority', payload.priority);
    }

    if (payload.file) {
      formData.append('file', {
        uri: payload.file.uri,
        name: payload.file.name || 'attachment.pdf',
        type: payload.file.type || 'application/octet-stream',
      } as any);
    }

    const res = await fetch(`${apiUrl}/grievances`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to file grievance');
    }
    return data;
  },

  // Add comment / message in grievance conversation
  async addComment(
    apiUrl: string,
    token: string,
    grievanceId: string,
    message: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/grievances/${grievanceId}/comments`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: message.trim() }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to send comment');
    }
    return data;
  },

  // Submit resolution review / satisfaction rating
  async submitReview(
    apiUrl: string,
    token: string,
    grievanceId: string,
    rating: number,
    feedbackComment?: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/grievances/${grievanceId}/review`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        rating,
        feedbackComment: feedbackComment?.trim() || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to submit review');
    }
    return data;
  },

  // Visual status theme
  getStatusTheme(status?: GrievanceStatus | string) {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'OPEN':
        return {
          label: 'Open',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          icon: 'clock',
        };
      case 'IN_PROGRESS':
        return {
          label: 'In Progress',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.28)',
          icon: 'refresh-cw',
        };
      case 'RESOLVED':
        return {
          label: 'Resolved',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
          icon: 'check-circle',
        };
      case 'CLOSED':
        return {
          label: 'Closed',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
          icon: 'lock',
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
          icon: 'x-circle',
        };
      default:
        return {
          label: 'Pending',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          icon: 'alert-circle',
        };
    }
  },

  // Priority theme
  getPriorityTheme(priority?: GrievancePriority | string) {
    const p = (priority || 'MEDIUM').toUpperCase();
    switch (p) {
      case 'URGENT':
        return {
          label: 'Urgent',
          color: '#dc2626',
          bg: 'rgba(220, 38, 38, 0.12)',
          border: 'rgba(220, 38, 38, 0.28)',
        };
      case 'HIGH':
        return {
          label: 'High',
          color: '#ea580c',
          bg: 'rgba(234, 88, 12, 0.12)',
          border: 'rgba(234, 88, 12, 0.28)',
        };
      case 'LOW':
        return {
          label: 'Low',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
        };
      case 'MEDIUM':
      default:
        return {
          label: 'Medium',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.28)',
        };
    }
  },

  // Category label and icon
  getCategoryTheme(category?: GrievanceCategory | string) {
    const c = (category || 'OTHER').toUpperCase();
    switch (c) {
      case 'HR':
        return { label: 'HR Policies', icon: 'users', color: '#6366f1' };
      case 'PAYROLL':
        return { label: 'Payroll & Salary', icon: 'dollar-sign', color: '#10b981' };
      case 'FINANCE':
        return { label: 'Expenses & Finance', icon: 'credit-card', color: '#06b6d4' };
      case 'IT':
        return { label: 'IT & Equipment', icon: 'cpu', color: '#3b82f6' };
      case 'WORKPLACE':
        return { label: 'Workplace & Safety', icon: 'shield', color: '#f59e0b' };
      case 'OTHER':
      default:
        return { label: 'General Concern', icon: 'help-circle', color: '#8b5cf6' };
    }
  },

  // Calculate stats for header
  calculateStats(grievances: Grievance[]): GrievanceStats {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let rejected = 0;

    for (const g of grievances) {
      const s = (g.status || '').toUpperCase();
      if (s === 'OPEN') {
        open++;
      } else if (s === 'IN_PROGRESS') {
        inProgress++;
      } else if (s === 'RESOLVED' || s === 'CLOSED') {
        resolved++;
      } else if (s === 'REJECTED') {
        rejected++;
      }
    }

    return {
      total: grievances.length,
      open,
      inProgress,
      resolved,
      rejected,
    };
  },

  // Format date readable
  formatDate(dateString?: string): string {
    if (!dateString) return 'Recent';
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return 'Recent';
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Recent';
    }
  },

  // Relative time format
  getRelativeTime(dateString?: string): string {
    if (!dateString) return '';
    try {
      const diffMs = Date.now() - new Date(dateString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      const diffWeeks = Math.floor(diffDays / 7);
      if (diffWeeks < 4) return `${diffWeeks}w ago`;
      return this.formatDate(dateString);
    } catch {
      return '';
    }
  },
};

