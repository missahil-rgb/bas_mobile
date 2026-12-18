// Breadcrumb: bas_mobile/src/components/admin/tally-agent/tallyAgentTypes.ts

export type TallyAgentQueryType =
  | 'daybook'
  | 'vouchers'
  | 'ledger_statement'
  | 'ledgers'
  | 'cash_bank'
  | 'bills_receivable'
  | 'bills_payable'
  | 'payment_discipline'
  | 'voucher_summary'
  | 'stock_summary'
  | 'trial_balance'
  | 'profit_and_loss'
  | 'balance_sheet'
  | 'company_overview'
  | 'company_info'
  | 'groups'
  | 'voucher_types'
  | 'cash_flow'
  | 'funds_flow';

export interface TallyAgentConversationTurn {
  role: 'user' | 'assistant';
  text: string;
  queryType?: TallyAgentQueryType;
  companyName?: string;
  ledgerName?: string;
  voucherType?: string;
  fromDate?: string;
  toDate?: string;
  summary?: string;
}

export interface TallyAgentIntent {
  queryType: TallyAgentQueryType;
  fromDate: string;
  toDate: string;
  dateLabel: string;
  dateSpecified?: boolean;
  voucherType?: string;
  ledgerName?: string;
  limit: number;
  countOnly?: boolean;
  plannerSource: 'deterministic' | 'llm';
}

export interface ITallyAgentPacketMeta {
  enabled: boolean;
  isLarge: boolean;
  countOnly?: boolean;
  packetNumber: number;
  packetSize: number;
  offset: number;
  loadedCount: number;
  totalCount: number;
  hasMore: boolean;
  nextOffset: number;
  cursor?: Record<string, any>;
}

export interface ITallyAgentKpi {
  label: string;
  value: string;
  tone?: 'default' | 'emerald' | 'rose' | 'indigo' | 'amber';
  subtext?: string;
}

export interface ITallyAgentColumn {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  format?: 'text' | 'currency' | 'date' | 'badge' | 'number';
}

export interface ITallyAgentVoucherRow {
  guid?: string;
  date: string;
  voucherType: string;
  voucherNumber: string;
  partyLedgerName: string;
  reference?: string;
  narration?: string;
  amount: number;
  entries: { ledgerName: string; amount: number; drCr: 'Dr' | 'Cr' }[];
  inventory?: { itemName: string; quantity: string | number; rate: string | number; amount: number }[];
}

export interface ITallyAgentQueryResponse {
  success: boolean;
  query: string;
  companyName: string;
  source: 'LIVE_TALLY' | 'POSTGRES_CACHE';
  aiModel: 'ai-engine' | 'analytical-engine';
  tallyReachable: boolean;
  agentReachable: boolean;
  intent: TallyAgentIntent;
  title: string;
  answer: string;
  highlights: string[];
  reasoningSteps: string[];
  kpis: ITallyAgentKpi[];
  columns: ITallyAgentColumn[];
  rows: Record<string, any>[];
  vouchers?: ITallyAgentVoucherRow[];
  totalCount: number;
  packet?: ITallyAgentPacketMeta;
  warnings: string[];
  followUpSuggestions: { label: string; query: string; fromDate?: string; toDate?: string }[];
  executionMs: number;
  executedAt: string;
}

export interface ITallyAgentContextResponse {
  success: boolean;
  tallyReachable: boolean;
  agentReachable: boolean;
  companies: string[];
  openCompanies: string[];
  activeCompany: string;
  selectedCompany: string;
  stats: {
    ledgerCount: number;
    voucherCount: number;
    stockCount: number;
    latestVoucherDate: string | null;
  };
  todayIso: string;
  suggestedPrompts: string[];
}

export interface ITallyAgentHistoryItem {
  id: string;
  companyName: string;
  queryText: string;
  queryType: string;
  source: string;
  totalCount: number;
  answerPreview: string;
  createdAt: string;
}
