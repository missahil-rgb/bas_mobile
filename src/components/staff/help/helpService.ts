// Breadcrumb: bas_mobile/src/components/staff/help/helpService.ts

export type HelpCategory =
  | 'GENERAL'
  | 'TECHNICAL_SUPPORT'
  | 'CODE_REVIEW'
  | 'DOCUMENTATION'
  | 'CLIENT_HANDLING'
  | 'FINANCE_QUERY'
  | 'HR_QUERY';

export type HelpPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type HelpStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED_PENDING_VERIFICATION'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface HelpUser {
  id?: string;
  username: string;
  email?: string;
  employee?: {
    firstName?: string;
    lastName?: string;
    profilePicture?: string;
  };
}

export interface HelpChatMessage {
  id: string;
  text: string;
  content?: string;
  senderId: string;
  createdAt: string;
  sender?: {
    username?: string;
  };
}

export interface HelpTicket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: HelpCategory;
  priority: HelpPriority;
  status: HelpStatus;
  rejectionReason?: string;
  dueDate?: string;
  acceptedAt?: string;
  completedAt?: string;
  rating?: number;
  feedbackComment?: string;
  feedbackBadge?: string;
  attachmentUrl?: string;
  requesterId: string;
  resolverId: string;
  requester: HelpUser;
  resolver: HelpUser;
  chatMessages?: HelpChatMessage[];
  dynamicFields?: any;
  dynamicAnswers?: any;
  createdAt: string;
  updatedAt: string;
}

export interface HelpBackendStats {
  incomingPending: number;
  incomingAccepted: number;
  incomingCompleted: number;
  myPending: number;
  myAccepted: number;
  myCompleted: number;
  totalTodo: number;
  totalAsked: number;
}

export interface HelpPagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface HelpFetchOptions {
  page?: number;
  limit?: number;
  tab?: 'pending' | 'accepted' | 'completed' | 'all';
  type?: 'asked' | 'todo';
  search?: string;
}

export interface HelpDashboardData {
  asked: HelpTicket[];
  todo: HelpTicket[];
  stats?: HelpBackendStats;
  pagination?: HelpPagination;
}

export interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  profilePicture?: string;
  user?: {
    id: string;
    username: string;
  };
}

export interface CreateHelpPayload {
  title: string;
  description: string;
  category: HelpCategory;
  priority: HelpPriority;
  resolverId: string;
  dueDate?: string;
  file?: {
    uri: string;
    name: string;
    type: string;
  } | null;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const helpService = {
  // Fetch Help Desk Dashboard data (tickets asked by me & assigned to me)
  async fetchDashboard(
    apiUrl: string,
    token: string,
    options?: HelpFetchOptions
  ): Promise<HelpDashboardData> {
    try {
      const queryParams = new URLSearchParams();
      if (options?.page) queryParams.append('page', String(options.page));
      if (options?.limit) queryParams.append('limit', String(options.limit));
      if (options?.tab) queryParams.append('tab', options.tab);
      if (options?.type) queryParams.append('type', options.type);
      if (options?.search) queryParams.append('search', options.search.trim());

      const qs = queryParams.toString();
      const url = `${apiUrl}/help/dashboard${qs ? `?${qs}` : ''}`;

      const res = await fetch(url, {
        headers: {
          ...authHeaders(token),
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to fetch help dashboard');
      }
      return {
        asked: data?.asked || [],
        todo: data?.todo || [],
        stats: data?.stats,
        pagination: data?.pagination,
      };
    } catch (err: any) {
      console.warn('Error fetching help dashboard:', err.message);
      return { asked: [], todo: [] };
    }
  },

  // Fetch list of active employees / colleagues for assignment
  async fetchEmployees(apiUrl: string, token: string): Promise<EmployeeOption[]> {
    try {
      const res = await fetch(`${apiUrl}/employees/list`, {
        headers: {
          ...authHeaders(token),
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) return [];
      return Array.isArray(data) ? data : data?.data || [];
    } catch (err) {
      console.warn('Error fetching employees list:', err);
      return [];
    }
  },

  // Create a new Help Request ticket (supports file attachment via FormData)
  async createTicket(
    apiUrl: string,
    token: string,
    payload: CreateHelpPayload
  ): Promise<any> {
    const formData = new FormData();
    formData.append('title', payload.title.trim());
    formData.append('description', payload.description.trim());
    formData.append('category', payload.category);
    formData.append('priority', payload.priority);
    formData.append('resolverId', payload.resolverId);

    if (payload.dueDate) {
      formData.append('dueDate', payload.dueDate);
    }

    if (payload.file) {
      formData.append('file', {
        uri: payload.file.uri,
        name: payload.file.name || 'attachment.pdf',
        type: payload.file.type || 'application/octet-stream',
      } as any);
    }

    const res = await fetch(`${apiUrl}/help`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to create help ticket');
    }
    return data;
  },

  // Accept a ticket (Resolver action)
  async acceptTicket(apiUrl: string, token: string, ticketId: string): Promise<any> {
    const res = await fetch(`${apiUrl}/help/${ticketId}/accept`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to accept ticket');
    }
    return data;
  },

  // Reject a ticket (Resolver action)
  async rejectTicket(
    apiUrl: string,
    token: string,
    ticketId: string,
    reason: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/help/${ticketId}/reject`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to reject ticket');
    }
    return data;
  },

  // Mark ticket done (Resolver action)
  async markDone(
    apiUrl: string,
    token: string,
    ticketId: string,
    dynamicAnswers: any = {}
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/help/${ticketId}/done`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ dynamicAnswers }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to complete ticket');
    }
    return data;
  },

  // Verify, rate, and close ticket (Requester action)
  async submitFeedback(
    apiUrl: string,
    token: string,
    ticketId: string,
    feedback: {
      rating: number;
      badge?: string;
      comment?: string;
      isPublicShoutout?: boolean;
    }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/help/${ticketId}/feedback`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(feedback),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to submit feedback');
    }
    return data;
  },

  // Send a message in ticket chat thread
  async sendMessage(
    apiUrl: string,
    token: string,
    ticketId: string,
    text: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/help/${ticketId}/messages`, {
      method: 'POST',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: text.trim(),
        text: text.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Failed to send message');
    }
    return data;
  },

  // Calculate high-level stats
  calculateStats(tickets: HelpTicket[]) {
    let openCount = 0;
    let inProgressCount = 0;
    let verificationCount = 0;
    let resolvedCount = 0;

    for (const t of tickets) {
      const st = (t.status || '').toUpperCase();
      if (st === 'PENDING') {
        openCount++;
      } else if (st === 'IN_PROGRESS' || st === 'ACCEPTED') {
        inProgressCount++;
      } else if (st === 'COMPLETED_PENDING_VERIFICATION') {
        verificationCount++;
      } else if (st === 'COMPLETED') {
        resolvedCount++;
      }
    }

    return {
      open: openCount,
      inProgress: inProgressCount,
      verification: verificationCount,
      resolved: resolvedCount,
      total: tickets.length,
    };
  },

  // Format category to readable text
  getCategoryLabel(category?: string): string {
    switch ((category || '').toUpperCase()) {
      case 'TECHNICAL_SUPPORT':
        return 'Technical Support';
      case 'CODE_REVIEW':
        return 'Code Review';
      case 'DOCUMENTATION':
        return 'Documentation';
      case 'CLIENT_HANDLING':
        return 'Client Handling';
      case 'FINANCE_QUERY':
        return 'Finance Query';
      case 'HR_QUERY':
        return 'HR Query';
      case 'GENERAL':
      default:
        return 'General Query';
    }
  },

  // Category Icon name
  getCategoryIcon(category?: string) {
    switch ((category || '').toUpperCase()) {
      case 'TECHNICAL_SUPPORT':
        return 'cpu';
      case 'CODE_REVIEW':
        return 'code';
      case 'DOCUMENTATION':
        return 'file-text';
      case 'CLIENT_HANDLING':
        return 'users';
      case 'FINANCE_QUERY':
        return 'dollar-sign';
      case 'HR_QUERY':
        return 'user-check';
      default:
        return 'help-circle';
    }
  },

  // Priority styling
  getPriorityTheme(priority?: string) {
    const p = (priority || 'MEDIUM').toUpperCase();
    if (p === 'URGENT') {
      return {
        label: 'URGENT',
        color: '#dc2626',
        bg: 'rgba(220, 38, 38, 0.12)',
        border: 'rgba(220, 38, 38, 0.3)',
      };
    }
    if (p === 'HIGH') {
      return {
        label: 'HIGH',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.3)',
      };
    }
    if (p === 'LOW') {
      return {
        label: 'LOW',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.3)',
      };
    }
    return {
      label: 'MEDIUM',
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.3)',
    };
  },

  // Status styling
  getStatusTheme(status?: string) {
    const st = (status || 'PENDING').toUpperCase();

    if (st === 'COMPLETED') {
      return {
        label: 'RESOLVED',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.3)',
        icon: 'check-circle' as const,
      };
    }

    if (st === 'COMPLETED_PENDING_VERIFICATION') {
      return {
        label: 'VERIFICATION',
        color: '#8b5cf6',
        bg: 'rgba(139, 92, 246, 0.12)',
        border: 'rgba(139, 92, 246, 0.3)',
        icon: 'shield' as const,
      };
    }

    if (st === 'IN_PROGRESS' || st === 'ACCEPTED') {
      return {
        label: 'IN PROGRESS',
        color: '#3b82f6',
        bg: 'rgba(59, 130, 246, 0.12)',
        border: 'rgba(59, 130, 246, 0.3)',
        icon: 'activity' as const,
      };
    }

    if (st === 'REJECTED') {
      return {
        label: 'REJECTED',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.3)',
        icon: 'x-circle' as const,
      };
    }

    if (st === 'CANCELLED') {
      return {
        label: 'CANCELLED',
        color: '#94a3b8',
        bg: 'rgba(148, 163, 184, 0.12)',
        border: 'rgba(148, 163, 184, 0.3)',
        icon: 'slash' as const,
      };
    }

    return {
      label: 'PENDING',
      color: '#f97316',
      bg: 'rgba(249, 115, 22, 0.12)',
      border: 'rgba(249, 115, 22, 0.3)',
      icon: 'clock' as const,
    };
  },

  // Format person display name
  formatPersonName(userObj?: HelpUser): string {
    if (!userObj) return 'Colleague';
    if (userObj.employee?.firstName) {
      return `${userObj.employee.firstName} ${userObj.employee.lastName || ''}`.trim();
    }
    return userObj.username || 'Colleague';
  },

  // Format date display
  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '--';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  },

  // Format relative time (e.g. 5m ago, 2h ago)
  formatRelativeTime(dateStr?: string | null): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  },

  getRelativeTime(dateStr?: string | null): string {
    return this.formatRelativeTime(dateStr);
  },
};
