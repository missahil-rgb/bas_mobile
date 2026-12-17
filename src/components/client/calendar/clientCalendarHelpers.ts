import { ClientCalendarEvent } from '../../../client';
import { Brand } from '../../../constants/theme';

export type ClientCalendarView = 'MONTH' | 'WEEK' | 'DAY';

export interface ClientCalendarLayers {
  appointments: boolean;
  holidays: boolean;
  fms: boolean;
  tasks: boolean;
}

export const DEFAULT_CLIENT_LAYERS: ClientCalendarLayers = {
  appointments: true,
  holidays: true,
  fms: true,
  tasks: true,
};

export type ClientEventBucket = 'APPOINTMENT' | 'HOLIDAY' | 'WEEKLY_OFF' | 'FMS' | 'TASK';

export function classifyClientEvent(evt: ClientCalendarEvent): ClientEventBucket {
  const t = (evt.type || '').toUpperCase();
  const title = (evt.title || '').toUpperCase();
  if (t.includes('WEEKEND') || t.includes('WEEKLY_OFF') || title.includes('WEEKLY OFF')) {
    return 'WEEKLY_OFF';
  }
  if (t.includes('HOLIDAY') || t.includes('OPTIONAL')) {
    return 'HOLIDAY';
  }
  if (t.includes('APPOINTMENT') || t.includes('MEETING') || t.includes('BOOKING')) {
    return 'APPOINTMENT';
  }
  if (t.includes('FMS') || t.includes('PROJECT') || t.includes('WORKFLOW') || t.includes('MEMO')) {
    return 'FMS';
  }
  return 'TASK';
}

export function isClientEventVisible(
  evt: ClientCalendarEvent,
  layers: ClientCalendarLayers
): boolean {
  const bucket = classifyClientEvent(evt);
  if (bucket === 'APPOINTMENT') return layers.appointments;
  if (bucket === 'HOLIDAY' || bucket === 'WEEKLY_OFF') return layers.holidays;
  if (bucket === 'FMS') return layers.fms;
  return layers.tasks;
}

export function getClientEventStyle(evt: ClientCalendarEvent, isDark: boolean) {
  const bucket = classifyClientEvent(evt);
  switch (bucket) {
    case 'APPOINTMENT':
      return {
        label: 'Appointment',
        accent: '#8b5cf6',
        chipBg: isDark ? 'rgba(139, 92, 246, 0.2)' : '#ede9fe',
        chipText: isDark ? '#ddd6fe' : '#5b21b6',
        icon: 'clock',
      };
    case 'HOLIDAY':
      return {
        label: 'Holiday',
        accent: '#10b981',
        chipBg: isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7',
        chipText: isDark ? '#a7f3d0' : '#065f46',
        icon: 'sun',
      };
    case 'WEEKLY_OFF':
      return {
        label: 'Weekly Off',
        accent: '#ef4444',
        chipBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ffe4e6',
        chipText: isDark ? '#6ee7b7' : '#9f1239',
        icon: 'coffee',
      };
    case 'FMS':
      return {
        label: 'Projects / FMS',
        accent: '#6366f1',
        chipBg: isDark ? 'rgba(99, 102, 241, 0.2)' : '#e0e7ff',
        chipText: isDark ? '#c7d2fe' : '#3730a3',
        icon: 'git-branch',
      };
    case 'TASK':
    default:
      return {
        label: 'Task',
        accent: Brand.orange,
        chipBg: isDark ? 'rgba(249, 115, 22, 0.2)' : '#ffedd5',
        chipText: isDark ? '#fed7aa' : '#9a3412',
        icon: 'check-square',
      };
  }
}

export const formatDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const formatTimeLabel = (d: Date): string =>
  d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

export const COLOR_GUIDE_ITEMS = [
  { label: 'Appointments', color: '#8b5cf6' },
  { label: 'Holidays', color: '#10b981' },
  { label: 'Weekly Offs', color: '#ef4444' },
  { label: 'Projects', color: '#6366f1' },
  { label: 'Tasks', color: Brand.orange },
];
