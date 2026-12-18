// Breadcrumb: bas_mobile/src/components/admin/help/adminHelpService.ts

import { Platform } from 'react-native';
import { authFetch } from '../../../utils/authFetch';
import { uploadMultipart, FileAttachment } from '../../../utils/uploadHelper';
import { Brand, primaryAlpha } from '@/constants/theme';

export type HelpFieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'BOOLEAN'
  | 'FILE'
  | 'DROPDOWN'
  | 'CHECKLIST'
  | 'QA'
  | 'DATE';

export interface HelpTemplateField {
  id: string;
  type: HelpFieldType | string;
  label: string;
  required?: boolean;
  options?: string;
  maxAnswers?: number;
}

export interface AdminHelpTemplate {
  id: string;
  name: string;
  isDefault: boolean;
  fields: HelpTemplateField[];
  createdAt?: string;
  updatedAt?: string;
}

export interface HelpUserRef {
  id?: string;
  username?: string;
  email?: string;
  name?: string;
  employee?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    profilePicture?: string;
    department?: string;
  } | null;
}

export interface HelpChatMessage {
  id: string;
  ticketId?: string;
  senderId: string;
  content?: string;
  text?: string;
  createdAt: string;
  sender?: HelpUserRef | null;
}

export interface AdminHelpRequest {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  requesterId: string;
  resolverId?: string | null;
  requester?: HelpUserRef | null;
  resolver?: HelpUserRef | null;
  dueDate?: string | null;
  acceptedAt?: string | null;
  completedAt?: string | null;
  resolvedAt?: string | null;
  attachmentUrl?: string | null;
  rejectionReason?: string | null;
  rejectReason?: string | null;
  remark?: string | null;
  rating?: number | null;
  feedbackBadge?: string | null;
  feedbackComment?: string | null;
  isPublicShoutout?: boolean;
  dynamicFields?: HelpTemplateField[] | null;
  dynamicAnswers?: Record<string, any> | null;
  chatMessages?: HelpChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminHelpStats {
  total: number;
  pending: number;
  inProgress: number;
  verification: number;
  completed: number;
  rejected: number;
}

export interface HelpEmployeeOption {
  id: string;
  userId: string;
  name: string;
  username: string;
  department?: string;
}

export interface UserFilterOption {
  id: string;
  name: string;
  username: string;
  count: number;
}

export interface CreateAdminHelpPayload {
  title: string;
  description: string;
  category: string;
  priority: string;
  resolverId: string;
  dueDate?: string | null;
  dynamicFields?: HelpTemplateField[];
  file?: FileAttachment | null;
}

export const ALL_STATUS_OPTIONS = [
  { id: 'PENDING', label: 'Pending', dotColor: '#f59e0b' },
  { id: 'ACCEPTED', label: 'Accepted', dotColor: '#0ea5e9' },
  { id: 'IN_PROGRESS', label: 'In Progress', dotColor: '#3b82f6' },
  {
    id: 'COMPLETED_PENDING_VERIFICATION',
    label: 'Pending Verification',
    dotColor: '#a855f7',
  },
  { id: 'COMPLETED', label: 'Completed', dotColor: '#10b981' },
  { id: 'REJECTED', label: 'Rejected', dotColor: '#f43f5e' },
  { id: 'CANCELLED', label: 'Cancelled', dotColor: '#94a3b8' },
] as const;

export const HELP_CATEGORIES = [
  { key: 'GENERAL', label: 'General', icon: 'help-circle' as const },
  { key: 'TECHNICAL_SUPPORT', label: 'Tech Support', icon: 'cpu' as const },
  { key: 'CODE_REVIEW', label: 'Code Review', icon: 'code' as const },
  { key: 'DOCUMENTATION', label: 'Docs', icon: 'file-text' as const },
  { key: 'CLIENT_HANDLING', label: 'Client Handling', icon: 'users' as const },
  { key: 'FINANCE_QUERY', label: 'Finance Query', icon: 'dollar-sign' as const },
  { key: 'HR_QUERY', label: 'HR Query', icon: 'user-check' as const },
];

export const HELP_PRIORITIES = [
  { key: 'LOW', label: 'Low', color: '#10b981' },
  { key: 'MEDIUM', label: 'Medium', color: '#3b82f6' },
  { key: 'HIGH', label: 'High', color: Brand.orange },
  { key: 'CRITICAL', label: 'Critical', color: '#ef4444' },
];

export const TEMPLATE_FIELD_TYPES: { label: string; value: HelpFieldType }[] = [
  { label: 'Text Input', value: 'TEXT' },
  { label: 'Number Input', value: 'NUMBER' },
  { label: 'Yes/No (Boolean)', value: 'BOOLEAN' },
  { label: 'File Upload', value: 'FILE' },
  { label: 'Dropdown', value: 'DROPDOWN' },
  { label: 'Checklist', value: 'CHECKLIST' },
  { label: 'Q&A', value: 'QA' },
  { label: 'Date/Time Picker', value: 'DATE' },
];

export const FEEDBACK_BADGES: Record<string, { label: string; icon: string }> = {
  SPEEDY: { label: 'Speedy', icon: '⚡' },
  LIFESAVER: { label: 'Lifesaver', icon: '🛟' },
  MENTOR: { label: 'Mentor', icon: '🧠' },
  TEAM_PLAYER: { label: 'Team Player', icon: '🤝' },
  GENIUS: { label: 'Genius', icon: '💡' },
};

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.message || data?.error || fallbackMsg);
  }
  return data;
};

export const formatUserName = (userObj?: HelpUserRef | null): string => {
  if (!userObj) return 'Unassigned';
  if (userObj.employee) {
    const fn = userObj.employee.firstName || '';
    const ln = userObj.employee.lastName || '';
    const full = `${fn} ${ln}`.trim();
    if (full) return full;
  }
  return userObj.name || userObj.username || userObj.email || 'Unassigned';
};

export const getInitials = (name: string): string => {
  if (!name || name === 'Unknown' || name === 'Unassigned') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

export const formatShortDate = (dateVal?: string | Date | null): string => {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short' });
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
};

export const formatDateTime = (dateVal?: string | Date | null): string => {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '-';
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${formatShortDate(d)} · ${timeStr}`;
};

export const formatCategoryLabel = (category?: string): string => {
  if (!category) return 'General';
  const found = HELP_CATEGORIES.find((c) => c.key === category.toUpperCase());
  if (found) return found.label;
  return category
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
};

export const getStatusTheme = (status: string, isDark: boolean) => {
  const s = (status || '').toUpperCase();
  switch (s) {
    case 'PENDING':
      return {
        label: 'Pending',
        bg: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
        text: isDark ? '#fbbf24' : '#b45309',
        border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
        dot: '#f59e0b',
      };
    case 'ACCEPTED':
      return {
        label: 'Accepted',
        bg: isDark ? 'rgba(14, 165, 233, 0.14)' : '#f0f9ff',
        text: isDark ? '#38bdf8' : '#0369a1',
        border: isDark ? 'rgba(14, 165, 233, 0.3)' : '#bae6fd',
        dot: '#0ea5e9',
      };
    case 'IN_PROGRESS':
      return {
        label: 'In Progress',
        bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
        text: isDark ? '#60a5fa' : '#1d4ed8',
        border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
        dot: '#3b82f6',
      };
    case 'COMPLETED_PENDING_VERIFICATION':
      return {
        label: 'In Review',
        bg: isDark ? 'rgba(168, 85, 247, 0.14)' : '#faf5ff',
        text: isDark ? '#c084fc' : '#7e22ce',
        border: isDark ? 'rgba(168, 85, 247, 0.3)' : '#e9d5ff',
        dot: '#a855f7',
      };
    case 'COMPLETED':
    case 'RESOLVED':
      return {
        label: 'Completed',
        bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
        text: isDark ? '#34d399' : '#047857',
        border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
        dot: '#10b981',
      };
    case 'REJECTED':
      return {
        label: 'Rejected',
        bg: isDark ? 'rgba(244, 63, 94, 0.14)' : '#fff1f2',
        text: isDark ? '#fb7185' : '#be123c',
        border: isDark ? 'rgba(244, 63, 94, 0.3)' : '#fecdd3',
        dot: '#f43f5e',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        bg: isDark ? 'rgba(148, 163, 184, 0.14)' : '#f1f5f9',
        text: isDark ? '#94a3b8' : '#475569',
        border: isDark ? 'rgba(148, 163, 184, 0.3)' : '#cbd5e1',
        dot: '#94a3b8',
      };
    default:
      return {
        label: s.replace(/_/g, ' ') || 'Unknown',
        bg: isDark ? '#1f1f1f' : '#f1f5f9',
        text: isDark ? '#d4d4d4' : '#475569',
        border: isDark ? '#333333' : '#e2e8f0',
        dot: '#64748b',
      };
  }
};

export const getPriorityTheme = (priority: string, isDark: boolean) => {
  const p = (priority || 'MEDIUM').toUpperCase();
  switch (p) {
    case 'CRITICAL':
    case 'URGENT':
      return {
        label: p,
        bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
        text: isDark ? '#f87171' : '#dc2626',
        border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
        dot: '#ef4444',
      };
    case 'HIGH':
      return {
        label: 'HIGH',
        bg: isDark ? primaryAlpha(0.14) : Brand.orangeBg,
        text: isDark ? Brand.lightOrange : Brand.darkOrange,
        border: isDark ? primaryAlpha(0.3) : '#fed7aa',
        dot: Brand.orange,
      };
    case 'MEDIUM':
      return {
        label: 'MEDIUM',
        bg: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff',
        text: isDark ? '#60a5fa' : '#2563eb',
        border: isDark ? 'rgba(59, 130, 246, 0.28)' : '#bfdbfe',
        dot: '#3b82f6',
      };
    default:
      return {
        label: 'LOW',
        bg: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5',
        text: isDark ? '#34d399' : '#059669',
        border: isDark ? 'rgba(16, 185, 129, 0.28)' : '#a7f3d0',
        dot: '#10b981',
      };
  }
};

export const calculateHelpStats = (requests: AdminHelpRequest[]): AdminHelpStats => {
  let pending = 0;
  let inProgress = 0;
  let verification = 0;
  let completed = 0;
  let rejected = 0;

  for (const r of requests) {
    const s = (r.status || '').toUpperCase();
    if (s === 'PENDING') {
      pending += 1;
    } else if (s === 'IN_PROGRESS' || s === 'ACCEPTED') {
      inProgress += 1;
    } else if (s === 'COMPLETED_PENDING_VERIFICATION') {
      verification += 1;
    } else if (s === 'COMPLETED' || s === 'RESOLVED') {
      completed += 1;
    } else if (s === 'REJECTED' || s === 'CANCELLED') {
      rejected += 1;
    }
  }

  return {
    total: requests.length,
    pending,
    inProgress,
    verification,
    completed,
    rejected,
  };
};

export const adminHelpService = {
  async getAllRequests(
    apiUrl: string,
    token: string,
    status?: string,
    search?: string
  ): Promise<AdminHelpRequest[]> {
    const base = cleanUrl(apiUrl);
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.append('status', status);
    if (search) params.append('search', search);
    params.append('_t', String(Date.now()));

    const res = await authFetch(`${base}/help/admin/all?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseResponse(res, 'Failed to fetch help tickets');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async getEmployees(apiUrl: string, token: string): Promise<HelpEmployeeOption[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/employees/list?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseResponse(res, 'Failed to fetch employees');
    const rawList = Array.isArray(data) ? data : data?.data || [];
    const seen = new Set<string>();
    const options: HelpEmployeeOption[] = [];

    for (const emp of rawList) {
      const userId = String(emp?.user?.id || emp?.userId || emp?.id || '').trim();
      if (!userId || seen.has(userId)) continue;
      seen.add(userId);
      const name =
        emp.name ||
        `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
        emp.user?.username ||
        'Unknown';
      options.push({
        id: String(emp.id || userId),
        userId,
        name,
        username: emp.user?.username || emp.username || '',
        department: emp.department || emp.designation || '',
      });
    }
    return options.sort((a, b) => a.name.localeCompare(b.name));
  },

  async getTemplates(apiUrl: string, token: string): Promise<AdminHelpTemplate[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/templates?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseResponse(res, 'Failed to fetch form templates');
    return Array.isArray(data) ? data : data?.data || [];
  },

  async createTemplate(
    apiUrl: string,
    token: string,
    payload: { name: string; fields: HelpTemplateField[]; isDefault: boolean }
  ): Promise<AdminHelpTemplate> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/templates`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await parseResponse(res, 'Failed to create template');
    return data?.data || data;
  },

  async updateTemplate(
    apiUrl: string,
    token: string,
    id: string,
    payload: { name: string; fields: HelpTemplateField[]; isDefault: boolean }
  ): Promise<AdminHelpTemplate> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/templates/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await parseResponse(res, 'Failed to update template');
    return data?.data || data;
  },

  async deleteTemplate(apiUrl: string, token: string, id: string): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/templates/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete template');
  },

  async createRequest(
    apiUrl: string,
    token: string,
    payload: CreateAdminHelpPayload
  ): Promise<AdminHelpRequest> {
    const base = cleanUrl(apiUrl);
    const fields: Record<string, string | number | boolean | null | undefined> = {
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      priority: payload.priority,
      resolverId: payload.resolverId,
      dynamicFields: JSON.stringify(payload.dynamicFields || []),
    };
    if (payload.dueDate) {
      fields.dueDate = payload.dueDate;
    }

    const res = await uploadMultipart<any>({
      url: `${base}/help`,
      method: 'POST',
      token,
      fileFieldName: 'file',
      file: payload.file || null,
      fields,
    });
    return res?.data || res;
  },

  async sendMessage(
    apiUrl: string,
    token: string,
    ticketId: string,
    content: string
  ): Promise<HelpChatMessage> {
    const base = cleanUrl(apiUrl);
    const trimmed = content.trim();
    const res = await authFetch(`${base}/help/${ticketId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content: trimmed, text: trimmed }),
    });
    const data = await parseResponse(res, 'Failed to send message');
    return data?.data || data;
  },

  async acceptRequest(apiUrl: string, token: string, ticketId: string): Promise<any> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/${ticketId}/accept`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    return parseResponse(res, 'Failed to accept help slip');
  },

  async rejectRequest(
    apiUrl: string,
    token: string,
    ticketId: string,
    reason: string
  ): Promise<any> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/${ticketId}/reject`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason.trim() }),
    });
    return parseResponse(res, 'Failed to reject help slip');
  },

  async markDone(
    apiUrl: string,
    token: string,
    ticketId: string,
    dynamicAnswers: Record<string, any> = {},
    fileUploads: Record<string, FileAttachment> = {}
  ): Promise<any> {
    const base = cleanUrl(apiUrl);
    const entries = Object.entries(fileUploads).filter(([, f]) => Boolean(f?.uri));

    if (entries.length === 0) {
      const res = await authFetch(`${base}/help/${ticketId}/done`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dynamicAnswers }),
      });
      return parseResponse(res, 'Failed to mark help slip as done');
    }

    return new Promise(async (resolve, reject) => {
      try {
        const formData = new FormData();
        formData.append('dynamicAnswers', JSON.stringify(dynamicAnswers));

        for (const [fieldId, file] of entries) {
          if (Platform.OS === 'web') {
            try {
              const resBlob = await fetch(file.uri);
              const rawBlob = await resBlob.blob();
              const blob =
                file.type && file.type !== rawBlob.type
                  ? new Blob([rawBlob], { type: file.type })
                  : rawBlob;
              formData.append(fieldId, blob, file.name);
            } catch {
              formData.append(fieldId, {
                uri: file.uri,
                name: file.name,
                type: file.type || 'application/octet-stream',
              } as any);
            }
          } else {
            formData.append(fieldId, {
              uri: file.uri,
              name: file.name,
              type: file.type || 'application/octet-stream',
            } as any);
          }
          formData.append('fileKeys', fieldId);
        }

        const xhr = new XMLHttpRequest();
        xhr.open('PATCH', `${base}/help/${ticketId}/done`);
        if (token) {
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
        xhr.onload = () => {
          let resJson: any = null;
          try {
            resJson = JSON.parse(xhr.responseText);
          } catch {
            resJson = { message: xhr.responseText || `HTTP ${xhr.status}` };
          }
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(resJson);
          } else {
            reject(
              new Error(
                resJson?.error ||
                resJson?.message ||
                `Failed to mark help slip as done (HTTP ${xhr.status})`
              )
            );
          }
        };
        xhr.onerror = () =>
          reject(new Error('Network error while submitting proof files.'));
        xhr.ontimeout = () =>
          reject(new Error('Upload timed out. Please try again.'));
        xhr.send(formData);
      } catch (err) {
        reject(err);
      }
    });
  },

  async submitFeedback(
    apiUrl: string,
    token: string,
    ticketId: string,
    payload: {
      rating: number;
      badge?: string;
      comment?: string;
      isPublicShoutout?: boolean;
    }
  ): Promise<any> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/help/${ticketId}/feedback`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        rating: payload.rating,
        badge: payload.badge && payload.badge !== 'NONE' ? payload.badge : undefined,
        comment: payload.comment?.trim() || undefined,
        isPublicShoutout: Boolean(payload.isPublicShoutout),
      }),
    });
    return parseResponse(res, 'Failed to submit feedback');
  },
};
