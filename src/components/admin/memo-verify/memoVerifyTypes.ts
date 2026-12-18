// Breadcrumb: bas_mobile/src/components/admin/memo-verify/memoVerifyTypes.ts

export type MemoTallyEventType = 'MEMO_CREATED' | 'CLIENT_EDITED' | 'MEMO_CANCELLED';
export type MemoTallyVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUPERSEDED';
export type MemoTallyPostMode =
  | 'LIVE_TALLY_PUSH'
  | 'MANUAL_VERIFIED'
  | 'CANCELLED_BEFORE_POST';
export type LedgerMatchSource = 'TRAINED' | 'EXACT' | 'FUZZY' | 'NONE';

export interface ChangedFieldDiff {
  field: string;
  label: string;
  oldValue: string;
  newValue: string;
}

export interface LedgerCandidateMatch {
  name: string;
  parent: string | null;
  score: number;
}

export interface MemoTallyTrainingRule {
  id: string;
  companyName: string;
  clientId: string | null;
  memoPartyKey: string;
  memoPartyLabel: string;
  tallyLedgerName: string;
  tallyLedgerGroup: string | null;
  hitCount: number;
  successCount: number;
  lastUsedBy: string | null;
  lastUsedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoTallyVerificationItem {
  id: string;
  eventType: MemoTallyEventType;
  sourceType: 'MEMO' | 'CLIENT';
  verificationStatus: MemoTallyVerificationStatus;
  tallyPostMode: MemoTallyPostMode | null;
  memoId: string | null;
  memoNo: string | null;
  memoSeq: number;
  clientId: string | null;
  clientDisplayId: string | null;
  clientName: string | null;
  firmName: string | null;
  partyLedgerName: string | null;
  previousPartyLedgerName: string | null;
  matchedTallyLedger?: string | null;
  matchScore?: number;
  matchSource?: LedgerMatchSource;
  topCandidates?: LedgerCandidateMatch[];
  incomeLedgerName: string;
  incomeMatchScore?: number;
  incomeMatchSource?: LedgerMatchSource;
  topIncomeCandidates?: LedgerCandidateMatch[];
  receiptLedgerName: string | null;
  voucherType: string;
  voucherDate: string | null;
  workType: string | null;
  description: string | null;
  tentativeFees: number;
  advance: number;
  paymentMode: string | null;
  fileNo: string | null;
  targetCompanyName: string | null;
  previousSnapshot: Record<string, any> | null;
  currentSnapshot: Record<string, any> | null;
  changedFields: ChangedFieldDiff[];
  narration: string | null;
  remarks: string | null;
  triggeredById: string | null;
  triggeredByName: string | null;
  verifiedById: string | null;
  verifiedByName: string | null;
  verifiedAt: string | null;
  tallyResponse: Record<string, any> | null;
  tallyError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MemoTallyKpi {
  totalCount: number;
  pendingCount: number;
  pendingNewMemos: number;
  pendingClientEdits: number;
  pendingCancellations: number;
  verifiedCount: number;
  postedInTallyCount: number;
  rejectedCount: number;
  pendingFeesTotal: number;
}

export interface MemoTallyDashboardResponse {
  success: boolean;
  companies: string[];
  selectedCompany: string;
  ledgersOmitted?: boolean;
  agentStatus: {
    agentReachable: boolean;
    tallyReachable: boolean;
    openCompanies: string[];
    activeCompany: string;
  };
  ledgers: Array<{ name: string; parent: string | null }>;
  trainingRules?: MemoTallyTrainingRule[];
  matchStats?: {
    avgMatchScore: number;
    readyMatchCount: number;
    trainedRulesCount: number;
    totalSuccesses: number;
    totalUses: number;
  };
  kpi: MemoTallyKpi;
  items: MemoTallyVerificationItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface VerifyEntryPayload {
  companyName?: string;
  mode: 'LIVE_TALLY_PUSH' | 'MANUAL_VERIFIED';
  partyLedgerName?: string;
  partyGroup?: string;
  incomeLedgerName?: string;
  incomeGroup?: string;
  receiptLedgerName?: string;
  voucherType?: string;
  voucherDate?: string;
  tentativeFees?: number;
  advance?: number;
  narration?: string;
  remarks?: string;
  createReceiptForAdvance?: boolean;
  postFeeAdjustmentVoucher?: boolean;
  adjustmentAmount?: number;
  postReversalInTally?: boolean;
  reversalAmount?: number;
  allowEduDateShift?: boolean;
}

export interface BulkVerifyPayload {
  ids?: string[];
  sendAllPending?: boolean;
  companyName?: string;
  mode: 'LIVE_TALLY_PUSH' | 'MANUAL_VERIFIED';
  partyGroup?: string;
  incomeLedgerName?: string;
  incomeGroup?: string;
  receiptLedgerName?: string;
  voucherType?: string;
  voucherDate?: string;
  createReceiptForAdvance?: boolean;
  allowEduDateShift?: boolean;
  stopOnError?: boolean;
  remarks?: string;
}

export interface BulkVerifyResponse {
  success: boolean;
  total: number;
  succeeded: number;
  failed: number;
  stoppedOnError?: boolean;
  results: Array<{
    id: string;
    memoNo: string | null;
    memoSeq: number;
    eventType: string;
    workType?: string | null;
    partyLedgerName: string | null;
    ok: boolean;
    message: string;
  }>;
}
