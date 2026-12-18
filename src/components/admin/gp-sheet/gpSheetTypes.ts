// Breadcrumb: bas_mobile/src/components/admin/gp-sheet/gpSheetTypes.ts

export interface IGpBreakdownItem {
  ledgerName: string;
  groupName?: string;
  amount: number;
  voucherCount?: number;
}

export interface IGpLineItem {
  key: string;
  label: string;
  amount: number;
  isNegative?: boolean;
  isSubtotal?: boolean;
  isGrandTotal?: boolean;
  isPercentage?: boolean;
  percentage?: number;
  formulaNote?: string;
  breakdown?: IGpBreakdownItem[];
}

export interface IGpSheetStatement {
  companyName: string;
  period: {
    fromDate: string;
    toDate: string;
    formattedRange: string;
    financialYear: string;
  };
  generatedAt: string;
  isLiveTallyData: boolean;
  sourceType: 'tally_direct' | 'tally_vouchers' | 'tally_hybrid';
  revenue: {
    grossSales: number;
    salesReturns: number;
    discountsAllowed: number;
    netSales: number;
    items: IGpLineItem[];
  };
  cogs: {
    openingStock: number;
    purchases: number;
    purchaseReturns: number;
    directExpenses: number;
    goodsAvailableForSale: number;
    closingStock: number;
    costOfGoodsSold: number;
    items: IGpLineItem[];
  };
  profit: {
    grossProfit: number;
    grossProfitMarginPct: number;
    isProfitable: boolean;
    status: 'High Margin' | 'Healthy Margin' | 'Low Margin' | 'Loss';
  };
  kpi: {
    netSales: number;
    costOfGoodsSold: number;
    grossProfit: number;
    grossProfitMarginPct: number;
    goodsAvailableForSale: number;
    directExpensesRatioPct: number;
  };
  ledgerDetails: {
    grossSales: IGpBreakdownItem[];
    salesReturns: IGpBreakdownItem[];
    discountsAllowed: IGpBreakdownItem[];
    purchases: IGpBreakdownItem[];
    purchaseReturns: IGpBreakdownItem[];
    directExpenses: IGpBreakdownItem[];
  };
}
