import { Brand, primaryAlpha } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/components/calendarTab/calendarTabService.ts

export type CalendarEventType =
  | 'HOLIDAY'
  | 'WEEKEND'
  | 'OPTIONAL'
  | 'LEAVE'
  | 'DELEGATION'
  | 'FMS_TASK'
  | 'CHECKLIST_TASK'
  | 'WORK_MEMO'
  | 'APPOINTMENT'
  | 'BIRTHDAY'
  | 'PERSONAL'
  | 'RESOURCE_BOOKING'
  | string;

export interface CalendarEventItem {
  id: string;
  originalId?: string;
  title: string;
  description?: string;
  start: string | Date;
  end?: string | Date;
  allDay?: boolean;
  type: CalendarEventType;
  color?: string;
  editable?: boolean;
  meta?: {
    status?: string;
    priority?: string;
    leaveType?: string;
    link?: string;
    isMandatory?: boolean;
    description?: string;
    notes?: string;
    clientName?: string;
    meetingLink?: string;
    [key: string]: any;
  };
}

export interface AttendanceDayRecord {
  id: string;
  date: string;
  status: string; // 'PRESENT' | 'ABSENT' | 'ON_LEAVE' | 'LATE' | 'HALF_DAY' | 'EARLY_LEAVE' | 'WFH' | string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  remarks?: string | null;
}

export type DayAttendanceCircleType = 'PRESENT' | 'ABSENT' | 'LEAVE' | null;

export interface CreatePersonalEventPayload {
  title: string;
  description?: string;
  startDate: string; // ISO
  endDate: string; // ISO
  isAllDay?: boolean;
  color?: string;
  meetingLink?: string;
}

const getHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

/**
 * Formats a Date object to YYYY-MM-DD local key for date lookups
 */
export const formatDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Normalizes ISO date string as LOCAL time (removes UTC 'Z' shift)
 */
export const parseAsLocal = (iso: string | Date | undefined): Date => {
  if (!iso) return new Date();
  if (iso instanceof Date) return iso;
  return new Date(iso.replace(/Z$/, ''));
};

/**
 * Checks if two dates are the same calendar day (Year, Month, Date)
 */
export const isSameDay = (d1: Date, d2: Date): boolean => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

/**
 * Checks if a date falls between start and end (inclusive of day boundaries)
 */
export const isDateInRange = (date: Date, start: Date, end?: Date): boolean => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const e = end
    ? new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime()
    : s;
  return d >= s && d <= e;
};

/**
 * Formats time in 12-hour AM/PM format (e.g. 10:30 AM)
 */
export const formatTime = (d: Date): string => {
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Formats event time span or "All Day"
 */
export const formatEventTimeSpan = (
  start: Date,
  end?: Date,
  allDay?: boolean
): { timeDisplay: string; isAllDay: boolean } => {
  if (allDay) {
    return { timeDisplay: 'All Day', isAllDay: true };
  }
  const startStr = formatTime(start);
  if (!end || start.getTime() === end.getTime()) {
    return { timeDisplay: startStr, isAllDay: false };
  }
  const endStr = formatTime(end);
  return { timeDisplay: `${startStr} – ${endStr}`, isAllDay: false };
};

/**
 * Resolves theme badge and display details for different event types
 */
export const getEventTypeInfo = (
  type: string,
  isDark = false
): {
  label: string;
  color: string;
  bg: string;
  icon: string;
} => {
  const normalized = (type || '').toUpperCase();
  switch (normalized) {
    case 'HOLIDAY':
      return {
        label: 'Holiday',
        color: '#10b981',
        bg: isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5',
        icon: 'sun',
      };
    case 'WEEKEND':
      return {
        label: 'Weekly Off',
        color: '#f43f5e',
        bg: isDark ? 'rgba(244,63,94,0.18)' : '#fff1f2',
        icon: 'coffee',
      };
    case 'OPTIONAL':
      return {
        label: 'Optional Holiday',
        color: '#0d9488',
        bg: isDark ? 'rgba(13,148,136,0.18)' : '#f0fdfa',
        icon: 'compass',
      };
    case 'LEAVE':
      return {
        label: 'Leave',
        color: '#6366f1',
        bg: isDark ? 'rgba(99,102,241,0.18)' : '#eef2ff',
        icon: 'briefcase',
      };
    case 'DELEGATION':
      return {
        label: 'Delegation',
        color: Brand.orange,
        bg: isDark ? primaryAlpha(0.18) : Brand.orangeBg,
        icon: 'check-square',
      };
    case 'FMS_TASK':
    case 'FMS':
      return {
        label: 'FMS Task',
        color: '#06b6d4',
        bg: isDark ? 'rgba(6,182,212,0.18)' : '#ecfeff',
        icon: 'layers',
      };
    case 'CHECKLIST_TASK':
    case 'CHECKLIST':
      return {
        label: 'Checklist',
        color: '#eab308',
        bg: isDark ? 'rgba(234,179,8,0.18)' : '#fefce8',
        icon: 'check-circle',
      };
    case 'WORK_MEMO':
    case 'MEMO':
      return {
        label: 'Work Memo',
        color: '#14b8a6',
        bg: isDark ? 'rgba(20,184,166,0.18)' : '#f0fdf4',
        icon: 'file-text',
      };
    case 'APPOINTMENT':
      return {
        label: 'Appointment',
        color: '#3b82f6',
        bg: isDark ? 'rgba(59,130,246,0.18)' : '#eff6ff',
        icon: 'users',
      };
    case 'BIRTHDAY':
      return {
        label: 'Birthday 🎂',
        color: '#ec4899',
        bg: isDark ? 'rgba(236,72,153,0.18)' : '#fdf2f8',
        icon: 'gift',
      };
    case 'PERSONAL':
      return {
        label: 'Personal',
        color: '#8b5cf6',
        bg: isDark ? 'rgba(139,92,246,0.18)' : '#f5f3ff',
        icon: 'user',
      };
    case 'RESOURCE_BOOKING':
    case 'BOOKING':
      return {
        label: 'Booking',
        color: '#a855f7',
        bg: isDark ? 'rgba(168,85,247,0.18)' : '#faf5ff',
        icon: 'clock',
      };
    default:
      return {
        label: type || 'Event',
        color: '#64748b',
        bg: isDark ? 'rgba(100,116,139,0.18)' : '#f1f5f9',
        icon: 'calendar',
      };
  }
};

export const calendarTabService = {
  /**
   * Fetches employee attendance history to render Present/Absent days
   */
  getAttendanceRecords: async (
    apiUrl: string,
    token: string | null,
    employeeId?: string
  ): Promise<AttendanceDayRecord[]> => {
    try {
      const query = employeeId ? `?employeeId=${employeeId}&limit=1000` : `?limit=1000`;
      const res = await fetch(`${apiUrl}/attendance${query}`, {
        headers: getHeaders(token),
      });

      if (!res.ok) {
        console.warn(`Attendance API failed with status ${res.status}`);
        return [];
      }

      const json = await res.json();
      const list = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];

      return list.map((item: any) => ({
        id: item.id,
        date: item.date,
        status: item.status || 'PRESENT',
        checkInTime: item.checkInTime,
        checkOutTime: item.checkOutTime,
        remarks: item.remarks,
      }));
    } catch (e) {
      console.warn('API getAttendanceRecords error:', e);
      return [];
    }
  },

  /**
   * Fetches calendar events in range [startIso, endIso]
   */
  getCalendarEvents: async (
    apiUrl: string,
    token: string | null,
    startIso: string,
    endIso: string
  ): Promise<CalendarEventItem[]> => {
    try {
      const res = await fetch(
        `${apiUrl}/calendar?start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`,
        { headers: getHeaders(token) }
      );

      if (!res.ok) {
        console.warn(`Calendar API failed with status ${res.status}`);
        return [];
      }

      const json = await res.json();
      const list = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];

      return list.map((item: any) => {
        const startLocal = parseAsLocal(item.start);
        const endLocal = item.end ? parseAsLocal(item.end) : undefined;
        const isBirthday = item.type === 'BIRTHDAY';

        return {
          ...item,
          start: startLocal,
          end: endLocal ?? startLocal,
          allDay: isBirthday ? true : !!item.allDay,
          title: item.title || 'Untitled Event',
          type: item.type || 'PERSONAL',
        };
      });
    } catch (e) {
      console.warn('API getCalendarEvents error:', e);
      return [];
    }
  },

  /**
   * Creates a new personal calendar event
   */
  createPersonalEvent: async (
    apiUrl: string,
    token: string | null,
    payload: CreatePersonalEventPayload
  ): Promise<any> => {
    try {
      const res = await fetch(`${apiUrl}/calendar/personal`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `Failed with status ${res.status}`);
      }

      const json = await res.json();
      return json.data || json;
    } catch (e: any) {
      console.error('API createPersonalEvent error:', e);
      throw e;
    }
  },

  /**
   * Deletes a personal calendar event
   */
  deletePersonalEvent: async (
    apiUrl: string,
    token: string | null,
    eventId: string
  ): Promise<boolean> => {
    try {
      // Clean prefix if it is PERSONAL-xxx
      const cleanId = eventId.replace(/^PERSONAL-/, '');
      const res = await fetch(`${apiUrl}/calendar/personal/${cleanId}`, {
        method: 'DELETE',
        headers: getHeaders(token),
      });

      if (!res.ok) {
        throw new Error(`Delete failed with status: ${res.status}`);
      }
      return true;
    } catch (e) {
      console.error('API deletePersonalEvent error:', e);
      throw e;
    }
  },
};

