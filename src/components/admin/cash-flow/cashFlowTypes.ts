// Breadcrumb: bas_mobile/src/components/admin/cash-flow/cashFlowTypes.ts

export interface ICashFlowBreakdownItem {
  ledgerName: string;
  groupName?: string;
  amount: number;
  type: 'INFLOW' | 'OUTFLOW';
}

export interface ICashFlowLineItem {
  key: string;
  label: string;
  amount: number;
  isSubtotal?: boolean;
  isGrandTotal?: boolean;
  category: 'OPERATING' | 'INVESTING' | 'FINANCING' | 'CASH_EQUIVALENTS';
  breakdown?: ICashFlowBreakdownItem[];
}

export interface ICashBankBalanceItem {
  name: string;
  parent?: string;
  openingBalance: number;
  closingBalance: number;
  inflow: number;
  outflow: number;
  netChange: number;
}

export interface ICashFlowStatement {
  companyName: string;
  period: {
    fromDate: string;
    toDate: string;
    formattedRange: string;
    financialYear: string;
  };
  generatedAt: string;
  isLiveTallyData: boolean;
  cashSummary: {
    openingCash: number;
    closingCash: number;
    netCashFlow: number;
    totalInflows: number;
    totalOutflows: number;
    isPositiveFlow: boolean;
  };
  operatingActivities: { title: string; subtotal: number; items: ICashFlowLineItem[] };
  investingActivities: { title: string; subtotal: number; items: ICashFlowLineItem[] };
  financingActivities: { title: string; subtotal: number; items: ICashFlowLineItem[] };
  bankAndCashAccounts: ICashBankBalanceItem[];
}
