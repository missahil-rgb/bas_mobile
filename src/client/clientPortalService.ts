import { authFetch } from '../utils/authFetch';

export interface ClientChallanUser {
  username: string;
  employee?: {
    firstName: string;
    lastName: string;
  };
  client?: {
    firstName: string;
    lastName: string;
  };
}

export interface ClientChallan {
  id: string;
  firmName: string;
  fileNo: string;
  taxMonth: string;
  taxYear: number;
  challanType: string;
  amountReceived: number;
  paymentMode: string;
  receivedDate: string;
  challanAmount: number;
  challanDate: string | null;
  challanRefNo: string;
  balance: number;
  createdAt: string;
  challanBy?: ClientChallanUser;
}

export interface ClientChallanStats {
  totalReceived: number;
  totalPaid: number;
  totalBalance: number;
  count: number;
}

export interface ClientChallanResponse {
  data: ClientChallan[];
  total: number;
  page: number;
  totalPages: number;
  stats: ClientChallanStats;
}

export type ClientDelegationStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'COMPLETED'
  | 'RETURNED'
  | 'CANCELLED';

export type ClientDelegationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | 'CRITICAL';

export interface ClientDelegationField {
  key: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'DATE' | 'FILE' | 'DROPDOWN' | 'BOOLEAN';
  required: boolean;
  options?: string[];
}

export interface ClientDelegation {
  id: string;
  title: string;
  description?: string;
  priority: ClientDelegationPriority;
  status: ClientDelegationStatus;
  startDate: string;
  dueDate: string;
  createdAt: string;
  completedAt?: string;
  customData?: Record<string, any>;
  sheet?: {
    name: string;
    description?: string;
    fields?: ClientDelegationField[];
  };
  assignor?: {
    username: string;
    employee?: {
      firstName: string;
      lastName: string;
    };
  };
}

export interface ClientFmsTemplateStep {
  tempId: string;
  order: number;
  name?: string;
  what?: string;
  how?: string;
}

export interface ClientFmsTask {
  id: string;
  stepTempId?: string;
  name: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'SKIPPED' | 'CANCELLED' | string;
  plannedDate?: string;
  actualDate?: string;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  assignedTo?: string;
  assigneeName?: string;
}

export interface ClientFmsInstance {
  id: string;
  templateId: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'ON_HOLD' | string;
  createdAt: string;
  updatedAt: string;
  headerData?: Record<string, any>;
  template?: {
    id: string;
    name: string;
    version: number;
    steps?: ClientFmsTemplateStep[];
  };
  progress?: number;
  tasks?: ClientFmsTask[];
}

export type ClientTicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface ClientGrievanceComment {
  id: string;
  grievanceId: string;
  commenterId: string;
  message: string;
  cleanMessage?: string;
  attachments?: Array<{ name: string; url: string }>;
  createdAt: string;
  commenter?: {
    firstName?: string;
    lastName?: string;
    role?: string;
  };
}

export interface ClientGrievance {
  id: string;
  referenceId?: string;
  title: string;
  description: string;
  cleanDescription?: string;
  category: string;
  subcategory?: string;
  cleanSubcategory?: string;
  priority?: ClientTicketPriority;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REJECTED' | string;
  rating?: number;
  feedbackComment?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
  attachments?: Array<{ name: string; url: string }>;
  comments?: ClientGrievanceComment[];
  handler?: {
    id: string;
    username: string;
    employee?: { firstName: string; lastName: string };
  };
}

export interface CreateClientTicketPayload {
  category: string;
  subcategory?: string;
  title: string;
  description: string;
  priority?: ClientTicketPriority;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactDesignation?: string;
  file?: { uri: string; name: string; mimeType?: string } | null;
}

export interface ClientPaymentUser {
  username: string;
  employee?: {
    firstName: string;
    lastName: string;
  };
}

export interface ClientPayment {
  id: string;
  receiptNo: string;
  amount: number;
  modeOfPayment: string;
  receivingAccount: string;
  purpose: string;
  remark?: string;
  status: 'COMPLETED' | 'CANCELLED' | 'PENDING' | string;
  cancellationReason?: string;
  createdAt: string;
  receivedBy?: ClientPaymentUser;
  cancelledBy?: ClientPaymentUser;
  editedBy?: ClientPaymentUser;
}

export interface ClientPaymentStats {
  totalPaid: number;
  totalCancelled: number;
  totalPending: number;
}

export interface ClientPaymentResponse {
  data: ClientPayment[];
  hasNextPage: boolean;
  nextCursor: string | null;
}

export interface ClientAppointmentRequest {
  id: string;
  requestNo?: string;
  title: string;
  description?: string;
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'CONFIRMED' | 'RETURNED' | 'REJECTED' | 'CANCELLED' | string;
  preferredStart?: string;
  preferredEnd?: string;
  createdAt: string;
  updatedAt?: string;
  rejectionReason?: string;
  department?: { id?: string; name: string };
  preferredEmployee?: { id?: string; firstName: string; lastName: string };
}

export interface ClientConfirmedAppointment {
  id: string;
  appointmentNo?: string;
  title: string;
  description?: string;
  status: 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | string;
  startTime: string;
  endTime: string;
  location?: string;
  meetingLink?: string;
  notes?: string;
  createdAt: string;
  employee?: { id?: string; firstName: string; lastName: string };
  department?: { id?: string; name: string };
}

export interface CreateClientAppointmentPayload {
  title: string;
  description?: string;
  notes?: string;
  preferredStart: string;
  preferredEnd: string;
}

export interface ClientCalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  type: string;
  color?: string;
  meta?: {
    description?: string;
    meetingLink?: string;
    location?: string;
    status?: string;
    priority?: string;
    memoNo?: string;
    workType?: string;
    [key: string]: any;
  };
}

export interface ClientComplaint {
  id: string;
  ticketNo: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REJECTED' | string;
  createdAt: string;
  targetType?: string;
  fileUrl?: string;
  targetDept?: { name: string };
  targetEmp?: { firstName: string; lastName: string };
}

export interface ClientComplaintOptions {
  departments: { id: string; name: string }[];
  employees: { id: string; name: string }[];
}

export interface ClientMemo {
  id: string;
  memoNo: string;
  workType: string;
  description?: string;
  specialNotes?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'CLOSED' | 'CANCELLED';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  tentativeFees: number;
  advance: number;
  paymentMode: string;
  client?: { firstName: string; lastName: string; companyName?: string };
  department?: { name: string };
  primaryInCharge?: { firstName: string; lastName: string };
  secondaryInCharge?: { firstName: string; lastName: string };
  assignedCrm?: { firstName: string; lastName: string };
  assignedPc?: { firstName: string; lastName: string };
}

export interface ClientMemoFilters {
  status?: string;
  search?: string;
  startDate?: Date | null;
  endDate?: Date | null;
  isOverdue?: boolean;
}

export interface ClientMemoResponse {
  data: ClientMemo[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const cleanApiUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const unwrapArray = <T,>(json: any): T[] => {
  const payload = json?.data ?? json;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(json?.items)) return json.items;
  return [];
};

export const clientPortalService = {
  async getChallans(
    apiUrl: string,
    params: { search?: string; month?: string; year?: string; challanType?: string } = {}
  ): Promise<ClientChallanResponse> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.append('search', params.search.trim());
    if (params.month) query.append('month', params.month);
    if (params.year) query.append('year', params.year);
    if (params.challanType) query.append('challanType', params.challanType);
    const qs = query.toString();
    const url = `${apiUrl}/consumer/tax/challans${qs ? `?${qs}` : ''}`;
    const res = await authFetch(url);
    if (!res.ok) {
      throw new Error('Failed to fetch tax challans');
    }
    const json = await res.json();
    return {
      data: Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [],
      total: json?.total ?? 0,
      page: json?.page ?? 1,
      totalPages: json?.totalPages ?? 1,
      stats: json?.stats ?? {
        totalReceived: 0,
        totalPaid: 0,
        totalBalance: 0,
        count: 0,
      },
    };
  },

  async getDelegations(apiUrl: string): Promise<ClientDelegation[]> {
    const res = await authFetch(`${apiUrl}/consumer/delegations/received`);
    if (!res.ok) {
      throw new Error('Failed to fetch delegations');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  async updateDelegationStatus(
    apiUrl: string,
    id: string,
    status: ClientDelegationStatus
  ): Promise<ClientDelegation> {
    const res = await authFetch(`${apiUrl}/consumer/delegations/received/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to update delegation status');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async submitDelegationTask(
    apiUrl: string,
    id: string,
    customData?: Record<string, any>,
    file?: { uri: string; name: string; mimeType?: string }
  ): Promise<ClientDelegation> {
    const formData = new FormData();
    formData.append('status', 'SUBMITTED');
    if (customData && Object.keys(customData).length > 0) {
      formData.append('customData', JSON.stringify(customData));
    }
    if (file) {
      formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
      } as any);
    }

    const res = await authFetch(`${apiUrl}/consumer/delegations/received/${id}/status`, {
      method: 'PATCH',
      body: formData as any,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to submit delegation task');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async getMemos(
    apiUrl: string,
    filters: ClientMemoFilters = {},
    page = 1,
    limit = 20
  ): Promise<ClientMemoResponse> {
    const query = new URLSearchParams();
    if (filters.status && filters.status !== 'ALL') {
      if (filters.status === 'OVERDUE') {
        query.append('isOverdue', 'true');
      } else {
        query.append('status', filters.status);
      }
    }
    if (filters.search?.trim()) query.append('search', filters.search.trim());
    if (filters.isOverdue) query.append('isOverdue', 'true');
    if (filters.startDate) query.append('startDate', filters.startDate.toISOString());
    if (filters.endDate) query.append('endDate', filters.endDate.toISOString());
    query.append('page', String(page));
    query.append('limit', String(limit));

    const res = await authFetch(`${apiUrl}/consumer/memos?${query.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to fetch work memos');
    }
    const json = await res.json();
    const list: ClientMemo[] = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
        ? json
        : [];
    return {
      data: list,
      pagination: json?.pagination ?? {
        total: list.length,
        page,
        limit,
        totalPages: 1,
      },
    };
  },

  async getMemoById(apiUrl: string, id: string): Promise<ClientMemo> {
    const res = await authFetch(`${apiUrl}/consumer/memos/${id}`);
    if (!res.ok) {
      throw new Error('Failed to fetch memo details');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async getCalendarEvents(
    apiUrl: string,
    start: Date,
    end: Date
  ): Promise<ClientCalendarEvent[]> {
    const query = new URLSearchParams({
      start: start.toISOString(),
      end: end.toISOString(),
    });
    const res = await authFetch(`${apiUrl}/calendar?${query.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to fetch calendar events');
    }
    const json = await res.json();
    const raw: any[] = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
        ? json
        : [];
    return raw
      .map((e) => {
        const s = new Date(e.start || e.date || e.startTime);
        const en = new Date(e.end || e.endTime || e.start || e.date || s);
        if (Number.isNaN(s.getTime())) return null;
        return {
          id: String(e.id || `${s.getTime()}-${e.title || 'evt'}`),
          title: e.title || 'Event',
          start: s,
          end: Number.isNaN(en.getTime()) ? s : en,
          allDay: Boolean(e.allDay),
          type: String(e.type || e.category || 'EVENT').toUpperCase(),
          color: e.color,
          meta: e.meta || e,
        } as ClientCalendarEvent;
      })
      .filter(Boolean) as ClientCalendarEvent[];
  },

  async getAppointmentRequests(apiUrl: string): Promise<ClientAppointmentRequest[]> {
    const res = await authFetch(`${apiUrl}/consumer/appointment-requests`);
    if (!res.ok) {
      throw new Error('Failed to fetch appointment requests');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  async createAppointmentRequest(
    apiUrl: string,
    payload: CreateClientAppointmentPayload
  ): Promise<ClientAppointmentRequest> {
    const res = await authFetch(`${apiUrl}/consumer/appointment-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to book appointment');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async cancelAppointmentRequest(apiUrl: string, id: string): Promise<void> {
    const res = await authFetch(`${apiUrl}/consumer/appointment-requests/${id}/cancel`, {
      method: 'PATCH',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to cancel appointment request');
    }
  },

  async getConfirmedAppointments(apiUrl: string): Promise<ClientConfirmedAppointment[]> {
    const res = await authFetch(`${apiUrl}/appointments/consumer/me`);
    if (!res.ok) {
      throw new Error('Failed to fetch confirmed appointments');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  async getPayments(
    apiUrl: string,
    params: {
      startDate?: string;
      endDate?: string;
      mode?: string;
      status?: string;
      limit?: number;
      cursor?: string;
    } = {},
    token?: string | null
  ): Promise<ClientPaymentResponse> {
    const query = new URLSearchParams();
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.mode && params.mode !== 'ALL') query.append('mode', params.mode);
    if (params.status && params.status !== 'ALL') query.append('status', params.status);
    query.append('limit', String(params.limit ?? 20));
    if (params.cursor) query.append('cursor', params.cursor);

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await authFetch(
      `${cleanApiUrl(apiUrl)}/consumer/payments?${query.toString()}`,
      { headers }
    );
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(
        errBody?.message ||
          errBody?.error ||
          `Failed to fetch payments (HTTP ${res.status})`
      );
    }
    const json = await res.json();
    const list: ClientPayment[] = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
        ? json
        : [];
    return {
      data: list,
      hasNextPage: Boolean(json?.page?.hasNextPage),
      nextCursor: json?.page?.nextCursor ?? null,
    };
  },

  async getPaymentStats(
    apiUrl: string,
    token?: string | null
  ): Promise<ClientPaymentStats> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/payments/stats`, {
      headers,
    });
    if (!res.ok) {
      return { totalPaid: 0, totalCancelled: 0, totalPending: 0 };
    }
    const json = await res.json();
    const d = json?.data || json || {};
    return {
      totalPaid: Number(d.totalPaid || 0),
      totalCancelled: Number(d.totalCancelled || 0),
      totalPending: Number(d.totalPending || 0),
    };
  },

  // --- Workflows (FMS) ---
  async getWorkflowInstances(
    apiUrl: string,
    status?: string,
    token?: string | null
  ): Promise<ClientFmsInstance[]> {
    const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/fms/instances${query}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error('Failed to fetch workflows');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  async getWorkflowTasks(
    apiUrl: string,
    instanceId: string,
    token?: string | null
  ): Promise<ClientFmsTask[]> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(
      `${cleanApiUrl(apiUrl)}/consumer/fms/instances/${instanceId}/tasks`,
      { headers }
    );
    if (!res.ok) {
      throw new Error('Failed to fetch workflow tasks');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  // --- Support Tickets (Grievances) ---
  async getGrievances(
    apiUrl: string,
    token?: string | null
  ): Promise<ClientGrievance[]> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/grievances`, {
      headers,
    });
    if (!res.ok) {
      throw new Error('Failed to fetch support tickets');
    }
    const json = await res.json();
    return unwrapArray(json);
  },

  async getGrievanceById(
    apiUrl: string,
    id: string,
    token?: string | null
  ): Promise<ClientGrievance> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/grievances/${id}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error('Failed to fetch ticket details');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async createGrievance(
    apiUrl: string,
    payload: CreateClientTicketPayload,
    token?: string | null
  ): Promise<ClientGrievance> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (payload.file) {
      const formData = new FormData();
      formData.append('category', payload.category);
      if (payload.subcategory) formData.append('subcategory', payload.subcategory);
      formData.append('title', payload.title);
      formData.append('description', payload.description);
      if (payload.priority) formData.append('priority', payload.priority);
      if (payload.contactName) formData.append('contactName', payload.contactName);
      if (payload.contactPhone) formData.append('contactPhone', payload.contactPhone);
      if (payload.contactEmail) formData.append('contactEmail', payload.contactEmail);
      if (payload.contactDesignation) {
        formData.append('contactDesignation', payload.contactDesignation);
      }
      formData.append('file', {
        uri: payload.file.uri,
        name: payload.file.name,
        type: payload.file.mimeType || 'application/octet-stream',
      } as any);
      const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/grievances`, {
        method: 'POST',
        headers,
        body: formData as any,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || err?.error || 'Failed to create ticket');
      }
      const json = await res.json();
      return json?.data || json;
    }

    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/grievances`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: payload.category,
        subcategory: payload.subcategory,
        title: payload.title,
        description: payload.description,
        priority: payload.priority,
        contactName: payload.contactName,
        contactPhone: payload.contactPhone,
        contactEmail: payload.contactEmail,
        contactDesignation: payload.contactDesignation,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || err?.error || 'Failed to create ticket');
    }
    const json = await res.json();
    return json?.data || json;
  },

  async addGrievanceComment(
    apiUrl: string,
    id: string,
    message: string,
    token?: string | null
  ): Promise<void> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/grievances/${id}/comments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ message }),
    });
    if (!res.ok) {
      throw new Error('Failed to post comment');
    }
  },

  async getComplaints(
    apiUrl: string,
    params?: { status?: string; search?: string; limit?: number },
    token?: string | null
  ): Promise<ClientComplaint[]> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.search?.trim()) query.set('search', params.search.trim());
    query.set('limit', String(params?.limit || 50));
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/complaints?${query.toString()}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch complaints (HTTP ${res.status})`);
    }
    const json = await res.json();
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json)) return json;
    return [];
  },

  async getComplaintOptions(
    apiUrl: string,
    token?: string | null
  ): Promise<ClientComplaintOptions> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/complaints/options`, { headers });
    if (!res.ok) return { departments: [], employees: [] };
    const json = await res.json();
    const data = json?.data || json;
    return {
      departments: Array.isArray(data?.departments) ? data.departments : [],
      employees: Array.isArray(data?.employees) ? data.employees : [],
    };
  },

  async createComplaint(
    apiUrl: string,
    payload: {
      description: string;
      targetDeptId?: string;
      targetEmpId?: string;
      fileUrl?: string;
    },
    token?: string | null
  ): Promise<ClientComplaint> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await authFetch(`${cleanApiUrl(apiUrl)}/consumer/complaints`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || err?.error || 'Failed to submit complaint');
    }
    const json = await res.json();
    return json?.data || json;
  },
};
