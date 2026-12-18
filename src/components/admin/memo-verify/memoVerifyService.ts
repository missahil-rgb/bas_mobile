// Breadcrumb: bas_mobile/src/components/admin/memo-verify/memoVerifyService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  BulkVerifyPayload,
  BulkVerifyResponse,
  MemoTallyDashboardResponse,
  MemoTallyTrainingRule,
  MemoTallyVerificationItem,
  VerifyEntryPayload,
} from './memoVerifyTypes';

export const memoVerifyService = {
  async getDashboard(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      status?: string;
      eventType?: string;
      search?: string;
      sortBy?: 'seq_asc' | 'seq_desc' | 'latest';
      page?: number;
      limit?: number;
      skipMeta?: '1' | '0';
      refresh?: '1' | '0';
    }
  ): Promise<MemoTallyDashboardResponse> {
    return tallyApiRequest(apiUrl, token, '/finance/memo-tally-verification/dashboard', {
      query: params,
      fallbackMsg: 'Failed to load Memo Tally verification queue',
    });
  },

  async verifyEntry(
    apiUrl: string,
    token: string | null | undefined,
    id: string,
    payload: VerifyEntryPayload
  ): Promise<{ success: boolean; data: MemoTallyVerificationItem }> {
    return tallyApiRequest(apiUrl, token, `/finance/memo-tally-verification/${id}/verify`, {
      method: 'POST',
      body: payload,
      fallbackMsg: 'Verification failed',
    });
  },

  async bulkVerify(
    apiUrl: string,
    token: string | null | undefined,
    payload: BulkVerifyPayload
  ): Promise<BulkVerifyResponse> {
    return tallyApiRequest(apiUrl, token, '/finance/memo-tally-verification/bulk-verify', {
      method: 'POST',
      body: payload,
      fallbackMsg: 'Bulk verification failed',
    });
  },

  async rejectEntry(
    apiUrl: string,
    token: string | null | undefined,
    id: string,
    remarks?: string
  ): Promise<{ success: boolean; data: MemoTallyVerificationItem }> {
    return tallyApiRequest(apiUrl, token, `/finance/memo-tally-verification/${id}/reject`, {
      method: 'POST',
      body: { remarks },
      fallbackMsg: 'Reject failed',
    });
  },

  async reopenEntry(
    apiUrl: string,
    token: string | null | undefined,
    id: string
  ): Promise<{ success: boolean; data: MemoTallyVerificationItem }> {
    return tallyApiRequest(apiUrl, token, `/finance/memo-tally-verification/${id}/reopen`, {
      method: 'POST',
      body: {},
      fallbackMsg: 'Reopen failed',
    });
  },

  async mapLedger(
    apiUrl: string,
    token: string | null | undefined,
    id: string,
    body: {
      companyName?: string;
      tallyLedgerName: string;
      tallyLedgerGroup?: string;
      applyToMatchingPending?: boolean;
    }
  ): Promise<{
    success: boolean;
    item: MemoTallyVerificationItem;
    appliedCount: number;
    trainingRule: MemoTallyTrainingRule | null;
  }> {
    return tallyApiRequest(apiUrl, token, `/finance/memo-tally-verification/${id}/map-ledger`, {
      method: 'POST',
      body,
      fallbackMsg: 'Failed to map ledger',
    });
  },

  async saveTrainingRule(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      companyName?: string;
      memoPartyLabel: string;
      tallyLedgerName: string;
      tallyLedgerGroup?: string;
      applyToPending?: boolean;
    }
  ): Promise<{ success: boolean; rule: MemoTallyTrainingRule | null; appliedCount: number }> {
    return tallyApiRequest(apiUrl, token, '/finance/memo-tally-verification/training', {
      method: 'POST',
      body,
      fallbackMsg: 'Failed to save training rule',
    });
  },

  async deleteTrainingRule(
    apiUrl: string,
    token: string | null | undefined,
    ruleId: string
  ): Promise<{ success: boolean }> {
    return tallyApiRequest(apiUrl, token, `/finance/memo-tally-verification/training/${ruleId}`, {
      method: 'DELETE',
      fallbackMsg: 'Failed to delete rule',
    });
  },
};
