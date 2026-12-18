// Breadcrumb: bas_mobile/src/components/admin/auto-entry/autoEntryTypes.ts

export type AutoEntryClassification = 'PERFECT' | 'NEEDS_REVIEW' | 'DUPLICATE';
export type VoucherType = 'Payment' | 'Receipt' | 'Contra' | 'Journal' | 'Purchase' | 'Sales';
export type BankEntrySide = 'debit' | 'credit' | 'both';
export type RuleOrigin = 'SYSTEM' | 'MANUAL' | 'AUTO_TRAINED';

export interface ITallyMasterLedger {
  name: string;
  parent: string;
  primaryGroup?: string;
  gstin?: string;
  state?: string;
  closingBalance?: number;
}

export interface ITallyMastersSnapshot {
  tallyReachable: boolean;
  companyName: string;
  companies: string[];
  openCompanies?: string[];
  educationalModeLikely: boolean;
  ledgers: ITallyMasterLedger[];
  groups: { name: string; parent: string; primaryGroup?: string }[];
  bankLedgers: ITallyMasterLedger[];
  source: 'LIVE_TALLY' | 'POSTGRES_CACHE' | 'EMPTY';
}

export interface IVoucherEntryLine {
  ledger: string;
  amount: number; // Negative = Debit, Positive = Credit
  group?: string;
  isParty?: boolean;
  exists?: boolean;
}

export interface IPlannedLedgerCreate {
  name: string;
  parent: string;
  exists: boolean;
  reason?: string;
}

export interface IPlannedVoucher {
  id: string;
  dedupKey: string;
  vtype: VoucherType;
  date: string;
  party: string;
  bankLedger: string;
  docNo: string;
  ref: string;
  rawNarration: string;
  narration: string;
  side: 'deposit' | 'withdrawal';
  amount: number;
  balanceAfter?: number | null;
  source: string;
  entries: IVoucherEntryLine[];
  warnings: string[];
  classification: AutoEntryClassification;
  classificationReason: string;
  matchMethod: string;
  matchedRuleName?: string;
  confidence: number;
  duplicate: boolean;
  alreadyPostedMeta?: { postedAt: string; tallyDate: string; vtype: string };
  postedInTally?: boolean;
  postedAt?: string;
  postedTallyDate?: string;
  include: boolean;
  isBalanced: boolean;
}

export interface IStatementBalanceCheck {
  bankLedger: string;
  sourceFile: string;
  accountNumber: string;
  openingBalance: number | null;
  totalDeposits: number;
  totalWithdrawals: number;
  computedClosing: number | null;
  statementClosing: number | null;
  difference: number | null;
  ok: boolean;
  transactionCount: number;
}

export interface IAutoEntryPlan {
  companyName: string;
  bankLedger: string;
  checks: IStatementBalanceCheck[];
  warnings: string[];
  ledgersToCreate: IPlannedLedgerCreate[];
  vouchers: IPlannedVoucher[];
  summary: {
    total: number;
    perfect: number;
    needsReview: number;
    duplicates: number;
    posted: number;
    selectedToPost: number;
    totalDeposits: number;
    totalWithdrawals: number;
    newLedgersCount: number;
  };
}

export interface IAutoEntryBatchSummary {
  id: string;
  companyName: string;
  bankLedger?: string;
  sourceFiles: { name: string; size: number; kind: string }[];
  totalEntries: number;
  readyCount: number;
  reviewCount: number;
  duplicateCount: number;
  postedCount: number;
  status: string;
  createdAt: string;
}

export interface IPostResultPayload {
  postedAt: string;
  companyName: string;
  attempted: number;
  succeeded: number;
  failed: number;
  masters: { name: string; parent: string; ok: boolean; msg: string }[];
  results: {
    id: string;
    ok: boolean;
    actualDate: string;
    eduShifted: boolean;
    msg: string;
    vtype: string;
    date: string;
    docNo: string;
    amount: number;
    partyOrLedger: string;
  }[];
}

export interface IAutoEntryBatchFull extends IAutoEntryBatchSummary {
  planData: IAutoEntryPlan;
  lastPostResult?: IPostResultPayload | null;
}

export interface IPostedRegisterRow {
  id: string;
  dedupKey: string;
  companyName: string;
  batchId?: string | null;
  vtype: string;
  docNo: string;
  partyLedger?: string | null;
  amount: number;
  txnDate: string;
  tallyDate: string;
  narration?: string | null;
  postedAt: string;
}

export interface IBankRuleDTO {
  id?: string;
  companyName?: string;
  name: string;
  matchRegex: string;
  side: BankEntrySide;
  targetLedger: string;
  targetGroup: string;
  vtypeOverride?: VoucherType | '' | null;
  warningText?: string | null;
  origin?: RuleOrigin;
  learnedFrom?: string | null;
  hitCount?: number;
  priority: number;
  isActive: boolean;
}

export interface IAgentTrainingEvent {
  learned: boolean;
  updatedExisting: boolean;
  ruleId?: string;
  ruleName: string;
  keyword: string;
  matchRegex: string;
  targetLedger: string;
  targetGroup: string;
  vtype: VoucherType;
  appliedToSiblings: number;
}
