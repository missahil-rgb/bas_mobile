// Breadcrumb: bas_mobile/src/components/admin/appointment/adminAppointmentService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  AdminEmployee,
  AdminDepartment,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';
import { Brand, primaryAlpha } from '@/constants/theme';

export type { AdminDepartment };

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'
  | 'RESCHEDULED';

export type AppointmentRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'RETURNED'
  | 'REJECTED';

export interface AppointmentRequest {
  id: string;
  title: string;
  description?: string | null;
  preferredStart: string;
  preferredEnd?: string | null;
  status: AppointmentRequestStatus | string;
  clientId?: string | null;
  client?: {
    id: string;
    companyName?: string | null;
    clientName?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  preferredEmployeeId?: string | null;
  preferredEmployee?: AppointmentStaffRef | null;
  createdAt: string;
  updatedAt?: string;
}

export type AppointmentStatusFilter = 'ALL' | AppointmentStatus;

export type AppointmentType =
  | 'CONSULTATION'
  | 'MEETING'
  | 'SERVICE'
  | 'TRAINING'
  | 'CLIENT_VISIT'
  | 'INTERNAL'
  | 'OTHER';

export type AppointmentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AppointmentSortKey =
  | 'date'
  | 'title'
  | 'party'
  | 'status'
  | 'priority';

export interface AppointmentStaffRef {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string | null;
  department?: { id?: string; name?: string } | null;
}

export interface AppointmentClientRef {
  id: string;
  companyName: string;
  clientCode?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface Appointment {
  id: string;
  appointmentNo: string;
  title: string;
  description?: string | null;
  type: AppointmentType | string;
  priority: AppointmentPriority | string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  status: AppointmentStatus | string;
  location?: string | null;
  meetingLink?: string | null;
  employeeId: string;
  employee?: AppointmentStaffRef | null;
  clientId?: string | null;
  client?: AppointmentClientRef | null;
  departmentId?: string | null;
  notes?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
  guestCompany?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AppointmentStats {
  total: number;
  today: number;
  scheduled: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface AppointmentPayload {
  title: string;
  description?: string;
  type?: string;
  priority?: string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  status?: string;
  location?: string | null;
  meetingLink?: string | null;
  employeeId: string;
  clientId?: string | null;
  departmentId?: string | null;
  notes?: string;
  guestName?: string | null;
  guestPhone?: string | null;
  guestEmail?: string | null;
  guestCompany?: string | null;
}

export interface AppointmentFilterParams {
  status?: string;
  priority?: string;
  type?: string;
  employeeId?: string;
  clientId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const FIELD_LABELS: Record<string, string> = {
  title: 'Subject',
  description: 'Description',
  startTime: 'Start Time',
  endTime: 'End Time',
  employeeId: 'Assigned Staff',
  clientId: 'Client',
  departmentId: 'Department',
  location: 'Location',
  meetingLink: 'Meeting Link',
  notes: 'Notes',
  guestName: 'Guest Name',
  guestPhone: 'Guest Phone',
  guestEmail: 'Guest Email',
  guestCompany: 'Guest Company',
};

const extractAppointmentApiError = (json: any, fallback: string): string => {
  if (Array.isArray(json?.details) && json.details.length > 0) {
    const msgs = json.details
      .map((d: any) => {
        const label = FIELD_LABELS[d?.path] || d?.path;
        const msg = d?.message || 'Invalid value';
        return label ? `${label}: ${msg}` : msg;
      })
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join('\n');
  }
  if (Array.isArray(json?.errors) && json.errors.length > 0) {
    return json.errors.join('\n');
  }
  return json?.message || fallback;
};

// ------------------------------------------------------------------
// Theme & Badge Helpers matching App UI
// ------------------------------------------------------------------

export const getAppointmentStatusTheme = (status?: string) => {
  const s = (status || '').toUpperCase();
  switch (s) {
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        icon: 'check-circle' as const,
        color: '#06b6d4',
        bgColorLight: '#ecfeff',
        bgColorDark: 'rgba(6, 182, 212, 0.15)',
        borderColorLight: '#a5f3fc',
        borderColorDark: 'rgba(6, 182, 212, 0.35)',
      };
    case 'IN_PROGRESS':
      return {
        label: 'In Progress',
        icon: 'play-circle' as const,
        color: '#f59e0b',
        bgColorLight: '#fffbeb',
        bgColorDark: 'rgba(245, 158, 11, 0.15)',
        borderColorLight: '#fde68a',
        borderColorDark: 'rgba(245, 158, 11, 0.35)',
      };
    case 'COMPLETED':
      return {
        label: 'Completed',
        icon: 'check' as const,
        color: '#10b981',
        bgColorLight: '#ecfdf5',
        bgColorDark: 'rgba(16, 185, 129, 0.15)',
        borderColorLight: '#a7f3d0',
        borderColorDark: 'rgba(16, 185, 129, 0.35)',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        icon: 'x-circle' as const,
        color: '#ef4444',
        bgColorLight: '#fef2f2',
        bgColorDark: 'rgba(239, 68, 68, 0.15)',
        borderColorLight: '#fecaca',
        borderColorDark: 'rgba(239, 68, 68, 0.35)',
      };
    case 'NO_SHOW':
      return {
        label: 'No Show',
        icon: 'user-x' as const,
        color: '#8b5cf6',
        bgColorLight: '#f5f3ff',
        bgColorDark: 'rgba(139, 92, 246, 0.15)',
        borderColorLight: '#ddd6fe',
        borderColorDark: 'rgba(139, 92, 246, 0.35)',
      };
    case 'RESCHEDULED':
      return {
        label: 'Rescheduled',
        icon: 'clock' as const,
        color: '#ec4899',
        bgColorLight: '#fdf2f8',
        bgColorDark: 'rgba(236, 72, 153, 0.15)',
        borderColorLight: '#fbcfe8',
        borderColorDark: 'rgba(236, 72, 153, 0.35)',
      };
    case 'SCHEDULED':
    default:
      return {
        label: 'Scheduled',
        icon: 'calendar' as const,
        color: '#3b82f6',
        bgColorLight: '#eff6ff',
        bgColorDark: 'rgba(59, 130, 246, 0.15)',
        borderColorLight: '#bfdbfe',
        borderColorDark: 'rgba(59, 130, 246, 0.35)',
      };
  }
};

export const getAppointmentPriorityTheme = (priority?: string) => {
  const p = (priority || '').toUpperCase();
  switch (p) {
    case 'CRITICAL':
      return {
        label: 'Critical',
        color: '#ef4444',
        bgColorLight: '#fef2f2',
        bgColorDark: 'rgba(239, 68, 68, 0.15)',
        borderColorLight: '#fecaca',
        borderColorDark: 'rgba(239, 68, 68, 0.35)',
      };
    case 'HIGH':
      return {
        label: 'High',
        color: Brand.orange,
        bgColorLight: Brand.orangeBg,
        bgColorDark: primaryAlpha(0.15),
        borderColorLight: '#fed7aa',
        borderColorDark: primaryAlpha(0.35),
      };
    case 'MEDIUM':
      return {
        label: 'Medium',
        color: '#3b82f6',
        bgColorLight: '#eff6ff',
        bgColorDark: 'rgba(59, 130, 246, 0.15)',
        borderColorLight: '#bfdbfe',
        borderColorDark: 'rgba(59, 130, 246, 0.35)',
      };
    case 'LOW':
    default:
      return {
        label: 'Low',
        color: '#64748b',
        bgColorLight: '#f8fafc',
        bgColorDark: 'rgba(100, 116, 139, 0.15)',
        borderColorLight: '#e2e8f0',
        borderColorDark: 'rgba(100, 116, 139, 0.35)',
      };
  }
};

export const getAppointmentTypeTheme = (type?: string) => {
  const t = (type || '').toUpperCase();
  switch (t) {
    case 'CONSULTATION':
      return { label: 'Consultation', icon: 'briefcase' as const };
    case 'MEETING':
      return { label: 'Meeting', icon: 'users' as const };
    case 'SERVICE':
      return { label: 'Service', icon: 'tool' as const };
    case 'TRAINING':
      return { label: 'Training', icon: 'book-open' as const };
    case 'CLIENT_VISIT':
      return { label: 'Client Visit', icon: 'map-pin' as const };
    case 'INTERNAL':
      return { label: 'Internal', icon: 'home' as const };
    case 'OTHER':
    default:
      return { label: t ? t.charAt(0) + t.slice(1).toLowerCase() : 'General', icon: 'clock' as const };
  }
};

// ------------------------------------------------------------------
// Date & Time Helpers
// ------------------------------------------------------------------

export const isTodayAppointment = (startIso?: string): boolean => {
  if (!startIso) return false;
  try {
    const d = new Date(startIso);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
};

export const formatAppointmentDate = (isoStr?: string): string => {
  if (!isoStr) return '--';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoStr;
  }
};

export const formatAppointmentTimeOnly = (isoStr?: string): string => {
  if (!isoStr) return '--';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoStr;
  }
};

export const formatAppointmentTimeRange = (
  startIso?: string,
  endIso?: string
): string => {
  if (!startIso) return '--';
  const start = formatAppointmentTimeOnly(startIso);
  const end = endIso ? formatAppointmentTimeOnly(endIso) : null;
  return end ? `${start} - ${end}` : start;
};

export const getAppointmentDuration = (
  startIso?: string,
  endIso?: string
): string => {
  if (!startIso || !endIso) return '';
  try {
    const s = new Date(startIso).getTime();
    const e = new Date(endIso).getTime();
    if (isNaN(s) || isNaN(e) || e <= s) return '';
    const diffMinutes = Math.round((e - s) / (1000 * 60));
    if (diffMinutes < 60) return `${diffMinutes} mins`;
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  } catch {
    return '';
  }
};

export const calculateAppointmentStats = (
  appointments: Appointment[]
): AppointmentStats => {
  let today = 0;
  let scheduled = 0;
  let inProgress = 0;
  let completed = 0;
  let cancelled = 0;

  for (const item of appointments) {
    if (isTodayAppointment(item.startTime)) {
      today += 1;
    }
    const s = (item.status || '').toUpperCase();
    if (s === 'SCHEDULED' || s === 'CONFIRMED' || s === 'RESCHEDULED') {
      scheduled += 1;
    } else if (s === 'IN_PROGRESS') {
      inProgress += 1;
    } else if (s === 'COMPLETED') {
      completed += 1;
    } else if (s === 'CANCELLED' || s === 'NO_SHOW') {
      cancelled += 1;
    }
  }

  return {
    total: appointments.length,
    today,
    scheduled,
    inProgress,
    completed,
    cancelled,
  };
};

// ------------------------------------------------------------------
// API Service Methods
// ------------------------------------------------------------------

export const adminAppointmentService = {
  getAll: async (
    apiUrl: string,
    token: string,
    filters: AppointmentFilterParams = {}
  ): Promise<Appointment[]> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointments`;
      const queryParts: string[] = [];

      if (filters.status && filters.status !== 'ALL') {
        queryParts.push(`status=${encodeURIComponent(filters.status)}`);
      }
      if (filters.priority) {
        queryParts.push(`priority=${encodeURIComponent(filters.priority)}`);
      }
      if (filters.type) {
        queryParts.push(`type=${encodeURIComponent(filters.type)}`);
      }
      if (filters.employeeId) {
        queryParts.push(`employeeId=${encodeURIComponent(filters.employeeId)}`);
      }
      if (filters.clientId) {
        queryParts.push(`clientId=${encodeURIComponent(filters.clientId)}`);
      }
      if (filters.startDate) {
        queryParts.push(`startDate=${encodeURIComponent(filters.startDate)}`);
      }
      if (filters.endDate) {
        queryParts.push(`endDate=${encodeURIComponent(filters.endDate)}`);
      }

      const queryString = queryParts.length ? `?${queryParts.join('&')}` : '';
      const res = await authFetch(`${url}${queryString}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to fetch appointments');
      }

      const list: Appointment[] = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];
      return list;
    } catch (error) {
      console.error('[adminAppointmentService.getAll] Error:', error);
      throw error;
    }
  },

  getById: async (
    apiUrl: string,
    token: string,
    id: string
  ): Promise<Appointment> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointments/${id}`;
      const res = await authFetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to fetch appointment');
      }

      return json.data || json;
    } catch (error) {
      console.error('[adminAppointmentService.getById] Error:', error);
      throw error;
    }
  },

  create: async (
    apiUrl: string,
    token: string,
    payload: AppointmentPayload
  ): Promise<Appointment> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointments`;
      const res = await authFetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          extractAppointmentApiError(json, 'Failed to create appointment')
        );
      }

      return json.data || json;
    } catch (error) {
      console.error('[adminAppointmentService.create] Error:', error);
      throw error;
    }
  },

  update: async (
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<AppointmentPayload>
  ): Promise<Appointment> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointments/${id}`;
      const res = await authFetch(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          extractAppointmentApiError(json, 'Failed to update appointment')
        );
      }

      return json.data || json;
    } catch (error) {
      console.error('[adminAppointmentService.update] Error:', error);
      throw error;
    }
  },

  delete: async (
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointments/${id}`;
      const res = await authFetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to delete appointment');
      }
    } catch (error) {
      console.error('[adminAppointmentService.delete] Error:', error);
      throw error;
    }
  },

  getEmployees: async (
    apiUrl: string,
    token: string
  ): Promise<AdminEmployee[]> => {
    try {
      return await adminEmployeeService.getAll(apiUrl, token);
    } catch (error) {
      console.error('[adminAppointmentService.getEmployees] Error:', error);
      return [];
    }
  },

  getClients: async (
    apiUrl: string,
    token: string
  ): Promise<AppointmentClientRef[]> => {
    try {
      const url = `${cleanUrl(apiUrl)}/clients`;
      const res = await authFetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await res.json();
      if (!res.ok) return [];

      const list = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];
      return list.map((c: any) => ({
        id: c.id,
        companyName: c.companyName || c.clientName || 'Unnamed Client',
        clientCode: c.clientCode || null,
        email: c.email || null,
        phone: c.phone || null,
      }));
    } catch (error) {
      console.error('[adminAppointmentService.getClients] Error:', error);
      return [];
    }
  },

  checkSlot: async (
    apiUrl: string,
    token: string,
    employeeId: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ): Promise<{ available: boolean; reason?: string; message?: string }> => {
    try {
      const queryParts = [
        `employeeId=${encodeURIComponent(employeeId)}`,
        `startTime=${encodeURIComponent(startTime)}`,
        `endTime=${encodeURIComponent(endTime)}`,
      ];
      if (excludeId) {
        queryParts.push(`excludeId=${encodeURIComponent(excludeId)}`);
      }
      const url = `${cleanUrl(apiUrl)}/appointments/availability?${queryParts.join('&')}`;
      const res = await authFetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      return json;
    } catch (error: any) {
      console.error('[adminAppointmentService.checkSlot] Error:', error);
      return { available: false, reason: error?.message || 'Check failed' };
    }
  },

  getDepartments: async (
    apiUrl: string,
    token: string
  ): Promise<AdminDepartment[]> => {
    try {
      return await adminEmployeeService.getDepartments(apiUrl, token);
    } catch (error) {
      console.error('[adminAppointmentService.getDepartments] Error:', error);
      return [];
    }
  },

  getAllRequests: async (
    apiUrl: string,
    token: string,
    filters: any = {}
  ): Promise<AppointmentRequest[]> => {
    try {
      const url = `${cleanUrl(apiUrl)}/appointment-requests/all`;
      const res = await authFetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to fetch appointment requests');
      }
      return Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
    } catch (error) {
      console.error('[adminAppointmentService.getAllRequests] Error:', error);
      return [];
    }
  },

  approveRequest: async (
    apiUrl: string,
    token: string,
    id: string,
    data: {
      employeeId: string;
      startTime: string;
      endTime?: string;
      notes?: string;
    }
  ): Promise<any> => {
    const url = `${cleanUrl(apiUrl)}/appointment-requests/${id}/approve`;
    const res = await authFetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Failed to approve request');
    }
    return json.data || json;
  },

  returnRequest: async (
    apiUrl: string,
    token: string,
    id: string,
    comment?: string
  ): Promise<any> => {
    const url = `${cleanUrl(apiUrl)}/appointment-requests/${id}/return`;
    const res = await authFetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ comment }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Failed to return request');
    }
    return json.data || json;
  },

  rejectRequest: async (
    apiUrl: string,
    token: string,
    id: string,
    comment?: string
  ): Promise<any> => {
    const url = `${cleanUrl(apiUrl)}/appointment-requests/${id}/reject`;
    const res = await authFetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ comment }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Failed to reject request');
    }
    return json.data || json;
  },
};
