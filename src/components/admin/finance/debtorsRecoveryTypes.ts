// Breadcrumb: bas_mobile/src/components/admin/finance/debtorsRecoveryTypes.ts

export type DebtorPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type DebtorStatus =
  | 'PENDING'
  | 'FOLLOW_UP'
  | 'PROMISED'
  | 'PARTIAL_PAID'
  | 'RECOVERED'
  | 'DISPUTED'
  | 'ADVANCE';

export type FollowUpMode = 'CALL' | 'WHATSAPP' | 'EMAIL' | 'VISIT' | 'LETTER';
export type FollowUpOutcome =
  | 'SPOKE'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'PROMISED_TO_PAY'
  | 'PARTIAL_PAID'
  | 'DISPUTED'
  | 'SENT_REMINDER';

export type DebtorFilterTab =
  | 'ALL'
  | 'DUE_TODAY'
  | 'OVERDUE'
  | 'NO_DATE'
  | 'DISPUTED'
  | 'ADVANCE';

export type DebtorSortField =
  | 'debitAmount'
  | 'partyName'
  | 'nextFollowUpDate'
  | 'lastSyncDate'
  | 'priority'
  | 'agingDays';

export type AnalyticsTimeRange = '15D' | '30D' | '90D' | '1Y' | 'ALL' | 'CUSTOM';
export type RecoveryPresetRange = 'ALL' | '15D' | '30D' | '1Y' | 'CUSTOM';

export interface DebtorFollowUpLog {
  id: number;
  debtorId: number;
  companyName: string;
  partyName: string;
  followUpDate: string;
  mode: FollowUpMode;
  followedBy: string;
  followedByName?: string | null;
  outcome: FollowUpOutcome;
  nextFollowUpDate?: string | null;
  promisedDate?: string | null;
  promisedAmount?: number | null;
  remarks?: string | null;
  createdAt: string;
}

export interface DebtorRecord {
  id: number;
  companyName: string;
  partyName: string;
  parentGroup?: string | null;
  mobileNo?: string | null;
  email?: string | null;
  address?: string | null;

  openingAmount: number;
  debitAmount: number;
  totalRecovered: number;
  lastSyncedDebit: number;

  oldestDueDate?: string | null;
  agingDays?: number | null;
  agingBucket?: string | null;
  unpaidBillsCount?: number | null;

  status: DebtorStatus;
  priority: DebtorPriority;
  nextFollowUpDate?: string | null;
  promisedDate?: string | null;
  promisedAmount?: number | null;

  lastFollowUpDate?: string | null;
  lastFollowUpBy?: string | null;
  lastFollowUpRemark?: string | null;
  lastWhatsAppSentAt?: string | null;
  remarks?: string | null;

  lastSyncDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;

  followUps?: DebtorFollowUpLog[];
}

export interface DebtorKPIStats {
  totalDebtors: number;
  allDebtorsCount?: number;
  totalDebitAmount: number;
  totalOutstanding?: number;
  netDebitAmount?: number;
  totalDebtorsAmount?: number;
  firstSyncTotalDebt?: number;
  expectedRemainingDebt?: number;
  totalDebtIncrease?: number;
  netDebtChange?: number;
  totalCreditAmount?: number;
  todayFollowUps: number;
  overdueFollowUps: number;
  noDateFollowUps: number;
  totalRecovered: number;
  recovered15Days?: number;
  recovered30Days?: number;
  recovered1Year?: number;
  customRangeRecovered?: number;
  debtIncrease15Days?: number;
  debtIncrease30Days?: number;
  debtIncrease1Year?: number;
  customRangeDebtIncrease?: number;
  customRangeDebt?: number;
  fromDate?: string | null;
  toDate?: string | null;
  disputedCount: number;
  advanceCount?: number;
  lastSyncTimestamp: string | null;
}

export interface DebtorPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DebtorDashboardResponse {
  success: boolean;
  kpi: DebtorKPIStats;
  pagination: DebtorPagination;
  debtors: DebtorRecord[];
}

export interface DebtorMessageTemplate {
  id: number;
  title: string;
  category: string;
  body: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface WhatsAppMetaTemplate {
  id: string;
  name: string;
  waTemplateName: string;
  waTemplateLanguage: string;
  category: string;
  body: string;
  headerFormat?: string | null;
  headerText?: string | null;
  isSystemDefault?: boolean;
  isActive?: boolean;
}

export interface DebtorsAgingBucket {
  bucket: string;
  range?: string;
  count: number;
  amount: number;
  percentage: number;
  color?: string;
}

export interface DebtorsFunnelStage {
  stage: number;
  name: string;
  count: number;
  amount: number;
  conversionRate: number;
  dropOffRate?: number;
  description?: string;
  color?: string;
}

export interface DebtorsTrendPoint {
  date: string;
  formattedDate: string;
  debtAmount: number;
  recoveredAmount: number;
  dailyChange?: number;
}

export interface TopDebtorItem {
  id: number | string;
  partyName: string;
  companyName?: string;
  debitAmount: number;
  openingAmount?: number;
  totalRecovered: number;
  status: string;
  priority: string;
  agingDays: number;
  agingBucket?: string;
  sharePercentage?: number;
  mobileNo?: string | null;
  nextFollowUpDate?: string | null;
  lastFollowUpDate?: string | null;
}

export interface StatusDistributionItem {
  status: string;
  label: string;
  count: number;
  amount: number;
  color: string;
}

export interface FollowUpChannelItem {
  channel: string;
  label: string;
  count: number;
  successCount: number;
  conversionRate: number;
}

export interface DebtorsAnalyticsKPI {
  totalOutstanding: number;
  totalRecovered: number;
  totalPortfolio?: number;
  recoveryRate: number;
  totalDebtors: number;
  clearedDebtors: number;
  avgOverdueDays: number;
  criticalRiskAmount: number;
  criticalRiskCount: number;
  totalFollowUps: number;
  collectionEfficiency: number;
}

export interface DebtorsAnalyticsResponse {
  success?: boolean;
  kpi: DebtorsAnalyticsKPI;
  agingBuckets: DebtorsAgingBucket[];
  funnelStages: DebtorsFunnelStage[];
  trend: DebtorsTrendPoint[];
  topDebtors: TopDebtorItem[];
  statusDistribution: StatusDistributionItem[];
  followUpChannels: FollowUpChannelItem[];
  companies?: string[];
  selectedCompany?: string;
  timeRange?: string;
}

export interface FollowUpFormPayload {
  debtorId: number;
  mode: FollowUpMode;
  followedBy: string;
  outcome: FollowUpOutcome;
  nextFollowUpDate?: string | null;
  promisedDate?: string | null;
  promisedAmount?: number | null;
  priority?: DebtorPriority;
  remarks?: string;
}

export interface DebtorSocketPayload {
  companyName?: string;
  tableName?: string;
  action?: string;
  debtorId?: number;
  partyName?: string;
  timestamp?: string;
  affectedCount?: number;
  updatedDebtor?: Partial<DebtorRecord> & { id: number };
  followUpLog?: DebtorFollowUpLog;
}
