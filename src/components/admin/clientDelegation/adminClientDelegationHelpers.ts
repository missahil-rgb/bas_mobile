// Breadcrumb: bas_mobile/src/components/admin/clientDelegation/adminClientDelegationHelpers.ts

import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  ClientItem,
  ConsumerDelegation,
  ConsumerSheet,
} from '../../../services/consumerDelegationService';

export type ClientDelegationTab = 'TASKS' | 'TEMPLATES';

export const getClientDisplayName = (
  client?: Partial<ClientItem> | { companyName?: string; firstName?: string; lastName?: string; email?: string; emailId?: string } | null,
  fallback = 'Unknown Client'
): string => {
  if (!client) return fallback;
  const company = (client.companyName || '').trim();
  const fullName = [client.firstName, client.lastName].filter(Boolean).join(' ').trim();
  if (company && fullName && company.toLowerCase() !== fullName.toLowerCase()) {
    return company;
  }
  if (company) return company;
  if (fullName) return fullName;
  const email = (client as any).emailId || (client as any).email;
  if (email) return email;
  return fallback;
};

export const getClientSubtitle = (
  client?: Partial<ClientItem> | null
): string => {
  if (!client) return '';
  const parts: string[] = [];
  const fullName = [client.firstName, client.lastName].filter(Boolean).join(' ').trim();
  if (fullName && client.companyName && fullName.toLowerCase() !== client.companyName.trim().toLowerCase()) {
    parts.push(fullName);
  }
  if (client.displayId) parts.push(`#${client.displayId}`);
  if (client.emailId) parts.push(client.emailId);
  return parts.join(' • ');
};

export const getAssignorDisplayName = (
  assignor?: { firstName?: string; lastName?: string; email?: string } | null,
  fallback = 'System'
): string => {
  if (!assignor) return fallback;
  const name = [assignor.firstName, assignor.lastName].filter(Boolean).join(' ').trim();
  return name || assignor.email || fallback;
};

export const isClientTaskOverdue = (task: ConsumerDelegation): boolean => {
  if (!task?.dueDate) return false;
  const st = String(task.status || '').toUpperCase();
  if (st === 'COMPLETED' || st === 'CANCELLED') return false;
  const dueMs = new Date(task.dueDate).getTime();
  if (isNaN(dueMs)) return false;
  return dueMs < Date.now();
};

export const formatDateShort = (dateStr?: string | null): string => {
  if (!dateStr) return 'No Date';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'No Date';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTimeShort = (dateStr?: string | null): string => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'N/A';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${datePart}, ${hours}:${mins} ${ampm}`;
};

export const toYmdDate = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const addDaysYmd = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toYmdDate(d);
};

export const ymdToDueIso = (ymd: string): string => {
  if (!ymd) return new Date().toISOString();
  const parts = ymd.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
    // End of business day in local time to prevent false instant overdue on same day
    const d = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 0, 0);
    return d.toISOString();
  }
  const parsed = new Date(ymd);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
};

export interface StatusTheme {
  bg: string;
  border: string;
  color: string;
  icon: string;
  label: string;
}

export const getClientTaskStatusTheme = (
  status: string,
  overdue: boolean,
  isDark: boolean
): StatusTheme => {
  const s = String(status || 'PENDING').toUpperCase();
  if (overdue && s !== 'SUBMITTED') {
    return {
      bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
      border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
      color: '#ef4444',
      icon: 'alert-circle',
      label: 'OVERDUE',
    };
  }
  switch (s) {
    case 'COMPLETED':
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0',
        color: '#10b981',
        icon: 'check-circle',
        label: 'COMPLETED',
      };
    case 'SUBMITTED':
      return {
        bg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#f5f3ff',
        border: isDark ? 'rgba(139, 92, 246, 0.38)' : '#ddd6fe',
        color: '#7c3aed',
        icon: 'shield',
        label: 'NEEDS REVIEW',
      };
    case 'IN_PROGRESS':
      return {
        bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe',
        color: '#2563eb',
        icon: 'activity',
        label: 'IN PROGRESS',
      };
    case 'RETURNED':
      return {
        bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
        border: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
        color: '#ef4444',
        icon: 'rotate-ccw',
        label: 'RETURNED',
      };
    case 'CANCELLED':
      return {
        bg: isDark ? '#262626' : '#f1f5f9',
        border: isDark ? '#333333' : '#e2e8f0',
        color: '#94a3b8',
        icon: 'slash',
        label: 'CANCELLED',
      };
    case 'UPCOMING':
      return {
        bg: isDark ? 'rgba(6, 182, 212, 0.14)' : '#ecfeff',
        border: isDark ? 'rgba(6, 182, 212, 0.35)' : '#a5f3fc',
        color: '#0891b2',
        icon: 'clock',
        label: 'UPCOMING',
      };
    case 'PENDING':
    default:
      return {
        bg: isDark ? primaryAlpha(0.14) : Brand.orangeBg,
        border: isDark ? primaryAlpha(0.35) : '#fed7aa',
        color: Brand.orange,
        icon: 'clock',
        label: 'PENDING',
      };
  }
};

export const getPriorityColor = (priority: string): string => {
  switch (String(priority || '').toUpperCase()) {
    case 'CRITICAL':
      return '#ef4444';
    case 'HIGH':
      return Brand.orange;
    case 'MEDIUM':
      return '#2563eb';
    case 'LOW':
    default:
      return '#10b981';
  }
};

export const formatAuditLogDetail = (details: unknown): string => {
  if (!details) return '';
  if (typeof details === 'string') return details;
  if (typeof details === 'object') {
    const d = details as Record<string, any>;
    const parts: string[] = [];
    if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
    if (typeof d.approved === 'boolean') {
      parts.push(d.approved ? 'Approved submission' : 'Returned to client');
    }
    if (d.feedback) parts.push(`Feedback: "${d.feedback}"`);
    if (d.isBulkUpload) parts.push('Bulk allocation');
    if (parts.length > 0) return parts.join(' • ');
  }
  return '';
};

export const resolveSheetForTask = (
  task: ConsumerDelegation,
  sheets: ConsumerSheet[]
): ConsumerSheet | undefined => {
  if (task.sheet && Array.isArray(task.sheet.fields) && task.sheet.fields.length > 0) {
    return task.sheet;
  }
  if (task.sheetId) {
    return sheets.find((s) => s.id === task.sheetId);
  }
  return task.sheet;
};
