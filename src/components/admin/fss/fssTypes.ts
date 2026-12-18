// Breadcrumb: bas_mobile/src/components/admin/fss/fssTypes.ts

export type FssDisplayUnit = 'hundreds' | 'inr' | 'lakhs' | 'crores';

export interface IFssAuditWarning {
  code: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
}

export interface IFssKPIs {
  revenueFromOperations: number;
  prevRevenueFromOperations: number;
  otherIncome: number;
  totalIncome: number;
  prevTotalIncome: number;
  totalExpenses: number;
  prevTotalExpenses: number;
  ebitda: number;
  prevEbitda: number;
  ebitdaMargin: number;
  profitBeforeTax: number;
  prevProfitBeforeTax: number;
  profitAfterTax: number;
  prevProfitAfterTax: number;
  netProfitMargin: number;
  totalAssets: number;
  prevTotalAssets: number;
  totalLiabilities: number;
  prevTotalLiabilities: number;
  shareholdersEquity: number;
  prevShareholdersEquity: number;
  workingCapital: number;
  prevWorkingCapital: number;
  currentRatio: number;
  prevCurrentRatio: number;
  debtToEquity: number;
  prevDebtToEquity: number;
  roe: number;
  roce: number;
  reconciliationDiffCY: number;
  reconciliationDiffPY: number;
  isReconciledCY: boolean;
  isReconciledPY: boolean;
  varianceAlertCount: number;
  auditWarnings: IFssAuditWarning[];
}

export interface IFssStatementRow {
  id: string;
  section: 'EQUITY_LIABILITIES' | 'ASSETS' | 'INCOME' | 'EXPENSES' | 'PROFIT_TAX' | 'EPS';
  particulars: string;
  noteNo?: number | null;
  level?: 0 | 1 | 2 | 3;
  isHeading?: boolean;
  isTotal?: boolean;
  isPerShare?: boolean;
  currentYear: number;
  previousYear: number;
  changeAmount: number;
  changePercent: number | null;
}

export interface IFssRegulatoryRatioRow {
  key: string;
  srNo: number;
  name: string;
  numeratorLabel: string;
  denominatorLabel: string;
  numeratorCY: number;
  denominatorCY: number;
  ratioCY: number;
  numeratorPY: number;
  denominatorPY: number;
  ratioPY: number;
  changePct: number | null;
  requiresExplanation: boolean;
  reasonForVariance: string;
  autoSuggestedReason: string;
  unit: 'x' | '%';
}

export interface IFssClause44Row {
  id: string;
  noteRef: string;
  natureOfExpenditure: string;
  totalAmount: number;
  registeredExempt: number;
  registeredComposition: number;
  registeredOther: number;
  totalRegistered: number;
  unregistered: number;
  description?: string;
}

export interface IFssStatement {
  metadata: {
    companyName: string;
    cin: string;
    registeredAddress: string;
    financialYear: string;
    currentReportingDate: string;
    previousReportingDate: string;
    fromDate: string;
    toDate: string;
    comparativeFromDate: string;
    comparativeToDate: string;
    sourceType: 'TALLY_SYNC' | 'EXCEL_IMPORT' | 'HYBRID';
    sourceFileName?: string;
    defaultDisplayUnit: FssDisplayUnit;
    generatedAt: string;
    auditor: any;
    directors: Array<{ name: string; designation: string; din: string }>;
  };
  kpis: IFssKPIs;
  balanceSheet: {
    rows: IFssStatementRow[];
    totalEquityAndLiabilitiesCY: number;
    totalEquityAndLiabilitiesPY: number;
    totalAssetsCY: number;
    totalAssetsPY: number;
    shareholdersFundsCY: number;
    shareholdersFundsPY: number;
    nonCurrentLiabilitiesCY: number;
    nonCurrentLiabilitiesPY: number;
    currentLiabilitiesCY: number;
    currentLiabilitiesPY: number;
    nonCurrentAssetsCY: number;
    nonCurrentAssetsPY: number;
    currentAssetsCY: number;
    currentAssetsPY: number;
    reconciliationDiffCY: number;
    reconciliationDiffPY: number;
  };
  profitAndLoss: {
    rows: IFssStatementRow[];
    revenueFromOperationsCY: number;
    revenueFromOperationsPY: number;
    otherIncomeCY: number;
    otherIncomePY: number;
    totalIncomeCY: number;
    totalIncomePY: number;
    totalExpensesCY: number;
    totalExpensesPY: number;
    pbtCY: number;
    pbtPY: number;
    patCY: number;
    patPY: number;
    basicEpsCY: number;
    basicEpsPY: number;
    dilutedEpsCY: number;
    dilutedEpsPY: number;
  };
  notes: Record<string, any>;
  epsWorking: any;
  grouping: {
    mappings: Array<{
      id: string;
      tallyGroup: string;
      tallyLedger: string;
      noteNo: number;
      noteTitle: string;
      subHead: string;
      side: string;
      currentYear: number;
      previousYear: number;
      isOverridden?: boolean;
    }>;
    unmappedLedgers: any[];
  };
  fixedAssets: {
    companiesAct: any[];
    companiesActTotals: any;
    incomeTaxAct: any[];
    incomeTaxActTotals: any;
  };
  deferredTax: {
    closingNetBlockCoAct: number;
    closingNetBlockItAct: number;
    depreciationTimingDiff: number;
    items: Array<{
      id: string;
      particulars: string;
      timingDiffDueTo: string;
      asPerBooks: number;
      asPerItAct: number;
      timingDifference: number;
    }>;
    totalTimingDifference: number;
    effectiveTaxRatePct: number;
    dtaFromTimingDiff: number;
    matCredit115JAA: number;
    netDtaOrDtl: number;
    deferredTaxChargeToPnl: number;
  };
  auditWorking: {
    clause40: Array<{
      particulars: string;
      pyPercentage: number;
      prevPyPercentage: number;
    }>;
    clause44: {
      rows: IFssClause44Row[];
      totals: {
        totalAmount: number;
        totalRegistered: number;
        unregistered: number;
        reconciliationDiff: number;
      };
    };
  };
  additionalRegulatory: {
    relatedParties: Array<{ id: string; name: string; relationship: string }>;
    relatedPartyTransactions: Array<{
      id: string;
      name: string;
      natureOfTransaction: string;
      amount: number;
      closingOutstanding: number;
    }>;
    indexOfCharges: {
      registrationOfCharges: string;
      currentAssetsSecurityAgreement: string;
    };
    ratios: IFssRegulatoryRatioRow[];
  };
  partySchedules: {
    creditors: any[];
    advancesToParties: any[];
    advancesFromCustomers: any[];
    debtors: any[];
  };
  accountingPolicies: {
    corporateInfo: string;
    clauses: Array<{ code: string; title: string; content: string }>;
  };
}
