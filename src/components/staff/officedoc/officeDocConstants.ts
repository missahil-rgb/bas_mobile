// Breadcrumb: bas_mobile/src/components/staff/officedoc/officeDocConstants.ts

export type DocFlow = 'INWARD' | 'OUTWARD';

export const FLOW_OPTIONS: { id: 'ALL' | DocFlow; label: string }[] = [
  { id: 'ALL', label: 'All Docs' },
  { id: 'INWARD', label: 'Inward' },
  { id: 'OUTWARD', label: 'Outward' },
];

export const FLOW_CONFIG: Record<
  DocFlow,
  {
    label: string;
    sublabel: string;
    color: string;
    bgColorLight: string;
    bgColorDark: string;
    borderColorLight: string;
    borderColorDark: string;
    icon: 'arrow-down-left' | 'arrow-up-right';
    partyLabel: string;
  }
> = {
  INWARD: {
    label: 'Inward',
    sublabel: 'Received',
    color: '#10b981',
    bgColorLight: 'rgba(16, 185, 129, 0.10)',
    bgColorDark: 'rgba(16, 185, 129, 0.18)',
    borderColorLight: 'rgba(16, 185, 129, 0.25)',
    borderColorDark: 'rgba(16, 185, 129, 0.35)',
    icon: 'arrow-down-left',
    partyLabel: 'Sender / Received From',
  },
  OUTWARD: {
    label: 'Outward',
    sublabel: 'Sent',
    color: '#3b82f6',
    bgColorLight: 'rgba(59, 130, 246, 0.10)',
    bgColorDark: 'rgba(59, 130, 246, 0.18)',
    borderColorLight: 'rgba(59, 130, 246, 0.25)',
    borderColorDark: 'rgba(59, 130, 246, 0.35)',
    icon: 'arrow-up-right',
    partyLabel: 'Receiver / Sent To',
  },
};

export type DocSortOption = 'NEWEST' | 'OLDEST' | 'TITLE_AZ' | 'TITLE_ZA';

export const SORT_OPTIONS: { id: DocSortOption; label: string }[] = [
  { id: 'NEWEST', label: 'Newest First' },
  { id: 'OLDEST', label: 'Oldest First' },
  { id: 'TITLE_AZ', label: 'Title (A-Z)' },
  { id: 'TITLE_ZA', label: 'Title (Z-A)' },
];

