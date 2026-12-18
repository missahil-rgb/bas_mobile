// Breadcrumb: bas_mobile/src/components/admin/tally-sync/tallySyncTypes.ts

export type TallyLedgerSortField =
  | 'name'
  | 'parent'
  | 'gstin'
  | 'openingBalance'
  | 'periodDebit'
  | 'periodCredit'
  | 'closingBalance'
  | 'voucherCount';

export type TallyVoucherSortField =
  | 'date'
  | 'voucherType'
  | 'voucherNumber'
  | 'partyLedgerName'
  | 'amount';

export interface TallyCompleteLedgerItem {
  guid: string;
  masterId?: number;
  name: string;
  mailingName?: string;
  parent: string;
  primaryGroup?: string;
  openingBalance: number;
  periodDebit: number;
  periodCredit: number;
  closingBalance: number;
  voucherCount: number;
  isDeemedPositive?: boolean;
  gstin?: string;
  gstins?: string[];
  gstRegDetails?: Array<{
    applicableFrom: string;
    gstin: string;
    gstRegistrationType?: string;
    placeOfSupply?: string;
  }>;
  pan?: string;
  state?: string;
  pincode?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstRegistrationType?: string;
  gstDutyHead?: string;
  taxRate?: number;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  creditLimit?: string;
  creditPeriod?: string;
  isBillWiseOn?: boolean;
  isCostCentresOn?: boolean;
  rawFields?: Record<string, any>;
}

export interface TallyCompleteLedgersSyncResponse {
  success: boolean;
  profile: any;
  companyName: string;
  openCompanies?: string[];
  dataSourceUsed: 'LIVE_TALLY' | 'DATABASE';
  period: { label?: string; periodLabel?: string; fromDate: string; toDate: string };
  warningMessage?: string;
  summary: {
    totalLedgers: number;
    activeInPeriodCount: number;
    debtorsCount: number;
    creditorsCount: number;
    gstTaxCount: number;
    totalOpeningDr: number;
    totalOpeningCr: number;
    totalPeriodDebit: number;
    totalPeriodCredit: number;
    totalClosingDr: number;
    totalClosingCr: number;
  };
  groupBreakdown: Array<{
    groupName: string;
    count: number;
    totalDr: number;
    totalCr: number;
    closingNet: number;
  }>;
  ledgers: TallyCompleteLedgerItem[];
}

export interface TallyVoucherDeepLedgerEntry {
  ledgerName: string;
  amount: number;
  absAmount?: number;
  drCr: 'Dr' | 'Cr';
  isDeemedPositive?: boolean;
  isPartyLedger?: boolean;
  methodType?: string;
  gstClass?: string;
  narration?: string;
  billAllocations?: Array<{
    billName: string;
    billType: string;
    billCreditPeriod?: string;
    amount: number;
    drCr: 'Dr' | 'Cr';
  }>;
  bankAllocations?: Array<{
    transactionType?: string;
    paymentMode?: string;
    instrumentNumber?: string;
    instrumentDate?: string;
    bankName?: string;
    ifscCode?: string;
    favouringName?: string;
    transferMode?: string;
    uniqueRefNumber?: string;
    amount: number;
  }>;
  costCentreAllocations?: Array<{
    costCategoryName?: string;
    costCentreName: string;
    amount: number;
  }>;
  rateDetails?: Array<{ dutyHead?: string; valuationType?: string; rate: number }>;
  taxDetails?: any[];
  nestedLists?: Record<string, any[]>;
  rawFields?: Record<string, any>;
}

export interface TallyVoucherDeepInventoryEntry {
  stockItemName: string;
  godownName?: string;
  hsnCode?: string;
  gstRate?: number;
  actualQty?: string;
  billedQty?: string;
  unit?: string;
  rate?: string;
  discount?: number;
  amount: number;
  descriptionLines?: string[];
  batchAllocations?: Array<{
    godownName?: string;
    batchName?: string;
    mfgDate?: string;
    expDate?: string;
    actualQty?: string;
    billedQty?: string;
    rate?: string;
    amount: number;
  }>;
  accountingAllocations?: Array<{
    ledgerName: string;
    amount: number;
    drCr: 'Dr' | 'Cr';
  }>;
  rawFields?: Record<string, any>;
}

export interface TallyCompleteVoucherItem {
  guid: string;
  masterId?: number;
  date: string;
  effectiveDate?: string;
  voucherType: string;
  voucherNumber: string;
  reference?: string;
  referenceDate?: string;
  partyLedgerName?: string;
  partyName?: string;
  partyGstin?: string;
  partyState?: string;
  placeOfSupply?: string;
  gstRegistrationType?: string;
  irn?: string;
  irnAckNo?: string;
  eWayBillNo?: string;
  vehicleNo?: string;
  dispatchDocNo?: string;
  dispatchedThrough?: string;
  destination?: string;
  basicOrderRef?: string;
  narration?: string;
  amount: number;
  isInvoice?: boolean;
  isCanceled?: boolean;
  isOptional?: boolean;
  isInventoryVoucher?: boolean;
  isReverseChargeApplicable?: boolean;
  vchEntryMode?: string;
  ledgerEntries: TallyVoucherDeepLedgerEntry[];
  inventoryEntries: TallyVoucherDeepInventoryEntry[];
  eWayBillDetails?: any[];
  employeeEntries?: any[];
  otherNestedLists?: Record<string, any[]>;
  headerFields?: Record<string, any>;
}

export interface TallyCompleteVouchersSyncResponse {
  success: boolean;
  profile: any;
  companyName: string;
  openCompanies?: string[];
  dataSourceUsed: 'LIVE_TALLY' | 'DATABASE';
  period: { label?: string; periodLabel?: string; fromDate: string; toDate: string };
  truncated?: boolean;
  warningMessage?: string;
  summary: {
    totalVouchers: number;
    activeCount: number;
    canceledCount: number;
    optionalCount: number;
    invoiceCount: number;
    inventoryVoucherCount: number;
    totalAmount: number;
    voucherTypeCounts: Record<string, number>;
  };
  voucherTypes: string[];
  vouchers: TallyCompleteVoucherItem[];
}

export interface GstVsTallyContextData {
  gstProfiles: Array<{
    id: string;
    gstin: string;
    tradeName?: string;
    legalName?: string;
    clientId?: string;
    client?: { companyName?: string };
  }>;
  tallyStatus?: {
    allCompanies?: string[];
    openCompanies?: string[];
    activeCompany?: string;
    agentOnline?: boolean;
    tallyReachable?: boolean;
    dbCompanies?: Array<{
      companyName: string;
      clientId?: string;
      ledgerCount?: number;
      voucherCount?: number;
      isOpen?: boolean;
    }>;
  };
  companies?: string[];
  openCompanies?: string[];
  dbCompanies?: Array<{
    companyName: string;
    clientId?: string;
    ledgerCount?: number;
    voucherCount?: number;
    isOpen?: boolean;
  }>;
}
