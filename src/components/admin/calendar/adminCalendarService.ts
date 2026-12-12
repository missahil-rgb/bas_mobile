// Breadcrumb: bas_mobile/src/components/admin/calendar/adminCalendarService.ts

import { authFetch } from '../../../utils/authFetch';
import { Brand, primaryAlpha } from '@/constants/theme';

export type AdminCalendarView = 'MONTH' | 'WEEK' | 'DAY';

export interface AdminCalendarFilters {
  holidays: boolean;
  leaves: boolean;
  office: boolean;
  personal: boolean;
  birthday: boolean;
}

export const DEFAULT_CALENDAR_FILTERS: AdminCalendarFilters = {
  holidays: true,
  leaves: true,
  office: true,
  personal: true,
  birthday: true,
};

export interface AdminCalendarEvent {
  id: string;
  originalId?: string;
  resourceId?: string;
  memoId?: string;
  memoNo?: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  type: string;
  color?: string;
  editable?: boolean;
  meta?: {
    description?: string;
    meetingLink?: string;
    location?: string;
    link?: string;
    memoId?: string;
    memoNo?: string;
    workType?: string;
    fileNo?: string;
    status?: string;
    priority?: string;
    isMandatory?: boolean;
    [key: string]: any;
  };
}

export interface CalendarEmployeeOption {
  id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  designation?: string | null;
  department?: { id?: string; name?: string } | string | null;
  user?: { id?: string; username?: string; email?: string } | null;
}

export interface CalendarClientOption {
  id: string;
  userId?: string;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  user?: { id?: string; email?: string | null } | null;
}

export interface EventVisualStyle {
  label: string;
  accent: string;
  chipBg: string;
  chipText: string;
  badgeBg: string;
  icon: string;
}

export const formatDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const formatTimeLabel = (date: Date): string =>
  date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

export const formatHourLabel = (hour: number): string => {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
};

export const getEmployeeDisplayName = (emp: CalendarEmployeeOption): string =>
  `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unnamed Employee';

export const getClientDisplayName = (cli: CalendarClientOption): string => {
  if (cli.companyName && cli.companyName.trim()) return cli.companyName.trim();
  const person = `${cli.firstName || ''} ${cli.lastName || ''}`.trim();
  return person || 'Unnamed Client';
};

/**
 * Classifies an event into one of the 5 portal CalendarSidebar filter buckets.
 */
export const getEventFilterBucket = (
  evt: Pick<AdminCalendarEvent, 'id' | 'type'>
): keyof AdminCalendarFilters | 'OTHER' => {
  const t = String(evt.type || '').toUpperCase();
  if (t === 'BIRTHDAY') return 'birthday';
  if (t === 'LEAVE') return 'leaves';
  if (['HOLIDAY', 'WEEKEND', 'OPTIONAL'].includes(t)) return 'holidays';
  if (
    [
      'DELEGATION',
      'WORK_MEMO',
      'MEMO',
      'APPOINTMENT',
      'FMS',
      'FMS_TASK',
      'CHECKLIST',
      'CHECKLIST_TASK',
    ].includes(t)
  ) {
    return 'office';
  }
  if (
    ['PERSONAL', 'MEETING', 'WORK'].includes(t) ||
    String(evt.id || '').startsWith('PERSONAL-')
  ) {
    return 'personal';
  }
  return 'OTHER';
};

export const isAllowedByFilters = (
  evt: Pick<AdminCalendarEvent, 'id' | 'type'>,
  filters: AdminCalendarFilters
): boolean => {
  const bucket = getEventFilterBucket(evt);
  if (bucket === 'OTHER') return true;
  return filters[bucket] !== false;
};

export const getFilterCounts = (
  events: AdminCalendarEvent[]
): Record<keyof AdminCalendarFilters, number> => {
  const counts: Record<keyof AdminCalendarFilters, number> = {
    holidays: 0,
    leaves: 0,
    office: 0,
    personal: 0,
    birthday: 0,
  };

  for (const evt of events) {
    const bucket = getEventFilterBucket(evt);
    if (bucket !== 'OTHER') {
      counts[bucket] += 1;
    }
  }
  return counts;
};

export const getEventVisuals = (
  evt: Partial<AdminCalendarEvent>,
  isDark = false
): EventVisualStyle => {
  const type = String(evt.type || '').toUpperCase();

  switch (type) {
    case 'DELEGATION':
      return {
        label: 'Delegation',
        accent: '#f59e0b',
        chipBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7',
        chipText: isDark ? '#fde68a' : '#92400e',
        badgeBg: isDark ? 'rgba(245, 158, 11, 0.24)' : 'rgba(245, 158, 11, 0.18)',
        icon: 'zap',
      };
    case 'FMS':
    case 'FMS_TASK':
      return {
        label: 'FMS Task',
        accent: '#8b5cf6',
        chipBg: isDark ? 'rgba(139, 92, 246, 0.18)' : '#ede9fe',
        chipText: isDark ? '#ddd6fe' : '#5b21b6',
        badgeBg: isDark ? 'rgba(139, 92, 246, 0.26)' : 'rgba(139, 92, 246, 0.16)',
        icon: 'layers',
      };
    case 'MEMO':
    case 'WORK_MEMO':
      return {
        label: 'Work Memo',
        accent: '#0ea5e9',
        chipBg: isDark ? 'rgba(14, 165, 233, 0.18)' : '#e0f2fe',
        chipText: isDark ? '#bae6fd' : '#075985',
        badgeBg: isDark ? 'rgba(14, 165, 233, 0.26)' : 'rgba(14, 165, 233, 0.16)',
        icon: 'file-text',
      };
    case 'CHECKLIST':
    case 'CHECKLIST_TASK':
      return {
        label: 'Checklist',
        accent: '#10b981',
        chipBg: isDark ? 'rgba(16, 185, 129, 0.18)' : '#d1fae5',
        chipText: isDark ? '#a7f3d0' : '#065f46',
        badgeBg: isDark ? 'rgba(16, 185, 129, 0.26)' : 'rgba(16, 185, 129, 0.16)',
        icon: 'check-square',
      };
    case 'APPOINTMENT':
      return {
        label: 'Appointment',
        accent: '#f43f5e',
        chipBg: isDark ? 'rgba(244, 63, 94, 0.18)' : '#ffe4e6',
        chipText: isDark ? '#fecdd3' : '#9f1239',
        badgeBg: isDark ? 'rgba(244, 63, 94, 0.26)' : 'rgba(244, 63, 94, 0.16)',
        icon: 'clock',
      };
    case 'LEAVE':
      return {
        label: 'Leave',
        accent: '#ef4444',
        chipBg: isDark ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2',
        chipText: isDark ? '#fecaca' : '#991b1b',
        badgeBg: isDark ? 'rgba(239, 68, 68, 0.26)' : 'rgba(239, 68, 68, 0.16)',
        icon: 'calendar',
      };
    case 'HOLIDAY':
      return {
        label: 'Holiday',
        accent: '#22c55e',
        chipBg: isDark ? 'rgba(34, 197, 94, 0.18)' : '#dcfce7',
        chipText: isDark ? '#bbf7d0' : '#166534',
        badgeBg: isDark ? 'rgba(34, 197, 94, 0.26)' : 'rgba(34, 197, 94, 0.16)',
        icon: 'sun',
      };
    case 'WEEKEND':
      return {
        label: 'Weekly Off',
        accent: '#fb7185',
        chipBg: isDark ? 'rgba(251, 113, 133, 0.18)' : '#ffe4e6',
        chipText: isDark ? '#fecdd3' : '#9f1239',
        badgeBg: isDark ? 'rgba(251, 113, 133, 0.26)' : 'rgba(251, 113, 133, 0.16)',
        icon: 'coffee',
      };
    case 'OPTIONAL':
      return {
        label: 'Optional',
        accent: '#14b8a6',
        chipBg: isDark ? 'rgba(20, 184, 166, 0.18)' : '#ccfbf1',
        chipText: isDark ? '#99f6e4' : '#115e59',
        badgeBg: isDark ? 'rgba(20, 184, 166, 0.26)' : 'rgba(20, 184, 166, 0.16)',
        icon: 'compass',
      };
    case 'BIRTHDAY':
      return {
        label: 'Birthday',
        accent: '#ec4899',
        chipBg: isDark ? 'rgba(236, 72, 153, 0.2)' : '#fce7f3',
        chipText: isDark ? '#fbcfe8' : '#9d174d',
        badgeBg: isDark ? 'rgba(236, 72, 153, 0.28)' : 'rgba(236, 72, 153, 0.18)',
        icon: 'gift',
      };
    case 'MEETING':
      return {
        label: 'Meeting',
        accent: '#3b82f6',
        chipBg: isDark ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe',
        chipText: isDark ? '#bfdbfe' : '#1e40af',
        badgeBg: isDark ? 'rgba(59, 130, 246, 0.26)' : 'rgba(59, 130, 246, 0.16)',
        icon: 'briefcase',
      };
    case 'WORK':
      return {
        label: 'Work',
        accent: Brand.orange,
        chipBg: isDark ? primaryAlpha(0.18) : Brand.orangeBorder,
        chipText: isDark ? '#fed7aa' : '#9a3412',
        badgeBg: isDark ? primaryAlpha(0.26) : primaryAlpha(0.16),
        icon: 'globe',
      };
    case 'PERSONAL':
      return {
        label: 'Personal',
        accent: '#6366f1',
        chipBg: isDark ? 'rgba(99, 102, 241, 0.18)' : '#e0e7ff',
        chipText: isDark ? '#c7d2fe' : '#3730a3',
        badgeBg: isDark ? 'rgba(99, 102, 241, 0.26)' : 'rgba(99, 102, 241, 0.16)',
        icon: 'user',
      };
    case 'RESOURCE_BOOKING':
    case 'BOOKING':
      return {
        label: 'Booking',
        accent: '#a855f7',
        chipBg: isDark ? 'rgba(168, 85, 247, 0.18)' : '#f3e8ff',
        chipText: isDark ? '#e9d5ff' : '#6b21a8',
        badgeBg: isDark ? 'rgba(168, 85, 247, 0.26)' : 'rgba(168, 85, 247, 0.16)',
        icon: 'bookmark',
      };
    default: {
      const accent =
        evt.color && /^#[0-9A-Fa-f]{3,8}$/.test(evt.color)
          ? evt.color
          : '#64748b';
      return {
        label: evt.type || 'Event',
        accent,
        chipBg: isDark ? 'rgba(100, 116, 139, 0.2)' : '#f1f5f9',
        chipText: isDark ? '#e2e8f0' : '#334155',
        badgeBg: isDark ? 'rgba(100, 116, 139, 0.28)' : '#e2e8f0',
        icon: 'calendar',
      };
    }
  }
};

export interface CreateCalendarEventPayload {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isAllDay?: boolean;
  color?: string;
  assigneeId?: string;
  assigneeType?: 'CLIENT';
  target?: 'ALL_EMPLOYEES';
}

export interface CreateCalendarDelegationPayload {
  title: string;
  priority: 'MEDIUM';
  assigneeId: string;
  startDate: string;
  specificDueDate: string;
  description: string;
}

export const adminCalendarService = {
  async getEmployees(apiUrl: string): Promise<CalendarEmployeeOption[]> {
    const res = await authFetch(`${apiUrl}/employees/list`);
    if (!res.ok) return [];
    const json = await res.json().catch(() => []);
    const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
    return list;
  },

  async getClients(apiUrl: string): Promise<CalendarClientOption[]> {
    const res = await authFetch(`${apiUrl}/clients?limit=1000`);
    if (!res.ok) return [];
    const json = await res.json().catch(() => []);
    const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
    return list;
  },

  async getCalendarEvents(
    apiUrl: string,
    startIso: string,
    endIso: string,
    targetUserId?: string | null,
    targetClientId?: string | null
  ): Promise<AdminCalendarEvent[]> {
    const params = new URLSearchParams({
      start: startIso,
      end: endIso,
    });
    if (targetUserId) params.set('targetUserId', targetUserId);
    if (targetClientId) params.set('targetClientId', targetClientId);

    const res = await authFetch(`${apiUrl}/calendar?${params.toString()}`);
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.message || `Failed to load calendar (${res.status})`);
    }

    const json = await res.json().catch(() => ({}));
    const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];

    return list.map((e: any) => {
      const startLocal = new Date(e.start || e.date);
      const endLocal = e.end ? new Date(e.end) : new Date(startLocal);
      return {
        ...e,
        id: String(e.id || `${e.type || 'EVT'}-${startLocal.getTime()}-${e.title || ''}`),
        title: e.title || 'Untitled Event',
        type: e.type || 'EVENT',
        start: isNaN(startLocal.getTime()) ? new Date() : startLocal,
        end: isNaN(endLocal.getTime()) ? new Date() : endLocal,
        allDay: Boolean(e.allDay),
      } as AdminCalendarEvent;
    });
  },

  async createPersonalEvent(
    apiUrl: string,
    payload: CreateCalendarEventPayload
  ): Promise<any> {
    const res = await authFetch(`${apiUrl}/calendar/personal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || `Failed to create event (${res.status})`);
    }
    return json?.data || json;
  },

  async createDelegation(
    apiUrl: string,
    payload: CreateCalendarDelegationPayload
  ): Promise<any> {
    const res = await authFetch(`${apiUrl}/delegation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || `Failed to delegate task (${res.status})`);
    }
    return json?.data || json;
  },

  async deletePersonalEvent(apiUrl: string, eventId: string): Promise<void> {
    const cleanId = eventId.replace(/^PERSONAL-/, '');
    const res = await authFetch(`${apiUrl}/calendar/personal/${cleanId}`, {
      method: 'DELETE',
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json?.message || `Failed to delete event (${res.status})`);
    }
  },
};
