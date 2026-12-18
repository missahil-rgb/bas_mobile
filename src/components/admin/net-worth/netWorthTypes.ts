// Breadcrumb: bas_mobile/src/components/admin/net-worth/netWorthTypes.ts

export interface INetWorthItem {
  key: string;
  label: string;
  groupName: string;
  amount: number;
  sharePercent: number;
  category: 'ASSET' | 'OUTSIDE_LIABILITY' | 'EQUITY';
  ledgers?: { name: string; parent?: string; amount: number }[];
}

export interface INetWorthSection {
  title: string;
  total: number;
  items: INetWorthItem[];
}

export interface INetWorthKPIs {
  netWorth: number;
  totalAssets: number;
  totalOutsideLiabilities: number;
  equityCapital: number;
  reservesAndSurplus: number;
  debtToEquityRatio: number;
  solvencyRatio: number;
  currentRatio: number;
  returnOnEquity: number;
  reconciliationDifference: number;
  isReconciled: boolean;
}

export interface INetWorthStatement {
  companyName: string;
  period: {
    fromDate: string;
    toDate: string;
    formattedRange: string;
    financialYear: string;
  };
  generatedAt: string;
  isLiveTallyData: boolean;
  summary: INetWorthKPIs;
  assetApproach: {
    title: string;
    totalAssets: number;
    totalOutsideLiabilities: number;
    netWorth: number;
    fixedAssets: INetWorthSection;
    investments: INetWorthSection;
    currentAssets: INetWorthSection;
    otherAssets: INetWorthSection;
    securedLoans: INetWorthSection;
    unsecuredLoans: INetWorthSection;
    currentLiabilities: INetWorthSection;
  };
  equityApproach: {
    title: string;
    netWorth: number;
    equityCapital: INetWorthSection;
    reservesAndSurplus: INetWorthSection;
    retainedEarnings: INetWorthSection;
  };
  allLedgers?: {
    name: string;
    group: string;
    amount: number;
    classification: 'ASSET' | 'OUTSIDE_LIABILITY' | 'EQUITY';
  }[];
}
