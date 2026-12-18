// Breadcrumb: bas_mobile/src/components/admin/creditors/creditorsTypes.ts

export type AgingBucketName =
  | '0-30 Days'
  | '31-60 Days'
  | '61-90 Days'
  | '91-180 Days'
  | '180+ Days';
export type AgingRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ICreditorBill {
  billRef: string;
  billDate: string | null;
  dueDate: string | null;
  overdueDays: number;
  amount: number;
  voucherType: string;
  voucherNumber: string;
  billType: string;
  status: 'current' | 'due_soon' | 'overdue' | 'critical';
}

export interface ICreditorItem {
  id: string;
  name: string;
  companyName: string;
  parentGroup: string;
  totalPayable: number;
  closingBalance: number;
  openingBalance?: number;
  pendingBillsCount: number;
  maxAgingDays: number;
  avgAgingDays: number;
  agingBucket: AgingBucketName;
  agingRisk: AgingRiskLevel;
  oldestBillDate: string | null;
  newestBillDate: string | null;
  bucketBreakdown: {
    b0_30: number;
    b31_60: number;
    b61_90: number;
    b91_180: number;
    b180Plus: number;
  };
  contactPerson?: string;
  mobileNo?: string;
  email?: string;
  gstin?: string;
  address?: string;
  bankAccount?: string;
  bills?: ICreditorBill[];
  isAdvance?: boolean;
  advanceAmount?: number;
  status?: string;
}

export interface ICreditorsAgingBucket {
  bucket: AgingBucketName;
  label: string;
  amount: number;
  count: number;
  percentage: number;
  riskLevel: AgingRiskLevel;
  color: string;
}

export interface ICashOutflowForecastItem {
  timeframe: string;
  label: string;
  amount: number;
  billsCount: number;
  riskTier: AgingRiskLevel;
}

export interface ICreditorsKpiData {
  totalCreditors: number;
  totalPayableAmount: number;
  totalAdvanceAmount?: number;
  netPayableAmount?: number;
  totalOverdueAmount: number;
  dueWithin30Days: number;
  criticalOverdueAmount: number;
  averageDpo: number;
  topCreditorExposureAmount: number;
  topCreditorName: string;
  top5ExposureShare: number;
  lastSyncTimestamp: string | null;
  advanceCount?: number;
}

export interface ICreditorDashboardResult {
  kpi: ICreditorsKpiData;
  agingSchedule: ICreditorsAgingBucket[];
  creditors: ICreditorItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  companyName?: string;
  availableCompanies: string[];
}

export interface ICreditorAnalyticsResult {
  kpi: ICreditorsKpiData;
  agingSchedule: ICreditorsAgingBucket[];
  outflowForecast: ICashOutflowForecastItem[];
  topCreditors: Array<{
    name: string;
    amount: number;
    percentage: number;
    agingBucket: AgingBucketName;
    agingRisk: AgingRiskLevel;
    pendingBills: number;
  }>;
  riskDistribution: Array<{
    level: AgingRiskLevel;
    label: string;
    count: number;
    amount: number;
    percentage: number;
  }>;
}

export interface ICreditorDetailsResult {
  creditor: ICreditorItem;
  bills: ICreditorBill[];
  recentVouchers: Array<{
    id: string;
    date: string | null;
    voucherNumber: string;
    voucherType: string;
    amount: number;
    narration?: string;
  }>;
  agingSummary: {
    maxDays: number;
    avgDays: number;
    risk: AgingRiskLevel;
    breakdown: {
      b0_30: number;
      b31_60: number;
      b61_90: number;
      b91_180: number;
      b180Plus: number;
    };
  };
}
