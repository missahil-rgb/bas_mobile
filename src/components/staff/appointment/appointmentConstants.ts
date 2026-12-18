import { Brand, primaryAlpha } from '@/constants/theme';
export const APPOINTMENT_STATUS = {
  SCHEDULED: 'SCHEDULED',
  CONFIRMED: 'CONFIRMED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
  RESCHEDULED: 'RESCHEDULED',
} as const;

export type AppointmentStatusKey = keyof typeof APPOINTMENT_STATUS;

export const APPOINTMENT_TYPE = {
  CONSULTATION: 'CONSULTATION',
  MEETING: 'MEETING',
  SERVICE: 'SERVICE',
  TRAINING: 'TRAINING',
  CLIENT_VISIT: 'CLIENT_VISIT',
  INTERNAL: 'INTERNAL',
  OTHER: 'OTHER',
} as const;

export type AppointmentTypeKey = keyof typeof APPOINTMENT_TYPE;

export const APPOINTMENT_PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;

export type AppointmentPriorityKey = keyof typeof APPOINTMENT_PRIORITY;

export interface StatusStyleConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: string;
}

export const STATUS_CONFIG: Record<string, StatusStyleConfig> = {
  SCHEDULED: {
    label: 'Scheduled',
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: 'rgba(59, 130, 246, 0.25)',
    icon: 'calendar',
  },
  CONFIRMED: {
    label: 'Confirmed',
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
    icon: 'check-circle',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.25)',
    icon: 'activity',
  },
  COMPLETED: {
    label: 'Completed',
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
    icon: 'check',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.25)',
    icon: 'x-circle',
  },
  NO_SHOW: {
    label: 'No Show',
    color: Brand.orange,
    bgColor: primaryAlpha(0.1),
    borderColor: primaryAlpha(0.25),
    icon: 'user-x',
  },
  RESCHEDULED: {
    label: 'Rescheduled',
    color: '#8b5cf6',
    bgColor: 'rgba(139, 92, 246, 0.1)',
    borderColor: 'rgba(139, 92, 246, 0.25)',
    icon: 'refresh-cw',
  },
};

export const TYPE_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  CONSULTATION: { label: 'Consultation', color: '#9333ea', bgColor: 'rgba(147, 51, 234, 0.1)' },
  MEETING: { label: 'Meeting', color: '#2563eb', bgColor: 'rgba(37, 99, 235, 0.1)' },
  SERVICE: { label: 'Service', color: '#ec4899', bgColor: 'rgba(236, 72, 153, 0.1)' },
  TRAINING: { label: 'Training', color: Brand.darkOrange, bgColor: 'rgba(234, 88, 12, 0.1)' },
  CLIENT_VISIT: { label: 'Client Visit', color: '#059669', bgColor: 'rgba(5, 150, 105, 0.1)' },
  INTERNAL: { label: 'Internal', color: '#64748b', bgColor: 'rgba(100, 116, 139, 0.1)' },
  OTHER: { label: 'Other', color: '#71717a', bgColor: 'rgba(113, 113, 122, 0.1)' },
};

export const PRIORITY_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  LOW: { label: 'Low', color: '#64748b', bgColor: 'rgba(100, 116, 139, 0.1)' },
  MEDIUM: { label: 'Medium', color: '#3b82f6', bgColor: 'rgba(59, 130, 246, 0.1)' },
  HIGH: { label: 'High', color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)' },
  CRITICAL: { label: 'Critical', color: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
};

