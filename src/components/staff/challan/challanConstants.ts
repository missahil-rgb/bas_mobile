// Breadcrumb: bas_mobile/src/components/staff/challan/challanConstants.ts

export const CHALLAN_TYPES = [
  'GST',
  'TDS',
  'Income Tax',
  'PF',
  'ESI',
  'Professional Tax',
] as const;

export type ChallanType = (typeof CHALLAN_TYPES)[number];

export const PAYMENT_MODES = [
  'Bank Transfer',
  'UPI',
  'Cheque',
  'Cash',
] as const;

export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const TYPE_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string; borderColor: string }
> = {
  GST: {
    label: 'GST',
    color: '#0284c7',
    bgColor: 'rgba(2, 132, 199, 0.1)',
    borderColor: 'rgba(2, 132, 199, 0.25)',
  },
  TDS: {
    label: 'TDS',
    color: '#8b5cf6',
    bgColor: 'rgba(139, 92, 246, 0.1)',
    borderColor: 'rgba(139, 92, 246, 0.25)',
  },
  'Income Tax': {
    label: 'Income Tax',
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  PF: {
    label: 'PF',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  ESI: {
    label: 'ESI',
    color: '#ec4899',
    bgColor: 'rgba(236, 72, 153, 0.1)',
    borderColor: 'rgba(236, 72, 153, 0.25)',
  },
  'Professional Tax': {
    label: 'Prof. Tax',
    color: '#06b6d4',
    bgColor: 'rgba(6, 182, 212, 0.1)',
    borderColor: 'rgba(6, 182, 212, 0.25)',
  },
};

