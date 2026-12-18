// Breadcrumb: bas_mobile/src/components/admin/auto-entry/autoEntryService.ts

import { FileAttachment, uploadMultipart } from '../../../utils/uploadHelper';
import { cleanApiBase, tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  IAgentTrainingEvent,
  IAutoEntryBatchFull,
  IAutoEntryBatchSummary,
  IAutoEntryPlan,
  IBankRuleDTO,
  IPlannedVoucher,
  IPostResultPayload,
  IPostedRegisterRow,
  ITallyMastersSnapshot,
} from './autoEntryTypes';

export const autoEntryService = {
  async getStatus(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<ITallyMastersSnapshot> {
    return tallyApiRequest(apiUrl, token, '/finance/tally-auto-entry/status', {
      query: { companyName },
      fallbackMsg: 'Failed to load Tally masters status',
    });
  },

  async getBatches(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<IAutoEntryBatchSummary[]> {
    const res = await tallyApiRequest<{ success: boolean; batches: IAutoEntryBatchSummary[] }>(
      apiUrl,
      token,
      '/finance/tally-auto-entry/batches',
      { query: { companyName }, fallbackMsg: 'Failed to load batches' }
    );
    return res.batches || [];
  },

  async getBatch(
    apiUrl: string,
    token: string | null | undefined,
    id: string
  ): Promise<{ batch: IAutoEntryBatchFull; masters: ITallyMastersSnapshot }> {
    return tallyApiRequest(apiUrl, token, `/finance/tally-auto-entry/batches/${id}`, {
      fallbackMsg: 'Failed to load batch',
    });
  },

  async extractStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      files?: FileAttachment[];
      companyName?: string;
      preferredBankLedger?: string;
      rawText?: string;
      useSample?: boolean;
      password?: string;
      passwords?: Record<string, string>;
    }
  ): Promise<{ batch: IAutoEntryBatchFull; masters: ITallyMastersSnapshot }> {
    if (params.files && params.files.length > 0) {
      return uploadMultipart({
        url: `${cleanApiBase(apiUrl)}/finance/tally-auto-entry/extract`,
        token,
        fileFieldName: 'files',
        files: params.files,
        fields: {
          companyName: params.companyName,
          preferredBankLedger: params.preferredBankLedger,
          rawText: params.rawText,
          password: params.password,
          passwords: params.passwords ? JSON.stringify(params.passwords) : undefined,
        },
      });
    }
    return tallyApiRequest(apiUrl, token, '/finance/tally-auto-entry/extract', {
      method: 'POST',
      body: {
        companyName: params.companyName,
        preferredBankLedger: params.preferredBankLedger,
        rawText: params.rawText,
        useSample: params.useSample,
      },
      fallbackMsg: 'Extraction failed',
    });
  },

  async rebuildBatch(
    apiUrl: string,
    token: string | null | undefined,
    batchId: string,
    body: { companyName?: string; preferredBankLedger?: string }
  ): Promise<{ batch: IAutoEntryBatchFull; masters: ITallyMastersSnapshot }> {
    return tallyApiRequest(apiUrl, token, `/finance/tally-auto-entry/batches/${batchId}/rebuild`, {
      method: 'POST',
      body,
      fallbackMsg: 'Rebuild failed',
    });
  },

  async updateVoucher(
    apiUrl: string,
    token: string | null | undefined,
    batchId: string,
    voucherId: string,
    patch: Partial<IPlannedVoucher>
  ): Promise<{
    batch: IAutoEntryBatchFull;
    masters: ITallyMastersSnapshot;
    training?: IAgentTrainingEvent | null;
  }> {
    return tallyApiRequest(
      apiUrl,
      token,
      `/finance/tally-auto-entry/batches/${batchId}/vouchers/${voucherId}`,
      { method: 'PUT', body: patch, fallbackMsg: 'Failed to update voucher' }
    );
  },

  async bulkSelect(
    apiUrl: string,
    token: string | null | undefined,
    batchId: string,
    mode: 'ALL_READY' | 'ALL_NON_DUPLICATE' | 'NONE' | 'IDS',
    ids?: string[]
  ): Promise<{ planData: IAutoEntryPlan }> {
    return tallyApiRequest(
      apiUrl,
      token,
      `/finance/tally-auto-entry/batches/${batchId}/bulk-select`,
      { method: 'PUT', body: { mode, ids }, fallbackMsg: 'Bulk selection failed' }
    );
  },

  async createRuleFromVoucher(
    apiUrl: string,
    token: string | null | undefined,
    batchId: string,
    voucherId: string,
    body: {
      name: string;
      keyword: string;
      targetLedger: string;
      targetGroup: string;
      side?: 'debit' | 'credit' | 'both';
    }
  ): Promise<{ batch: IAutoEntryBatchFull; masters: ITallyMastersSnapshot }> {
    return tallyApiRequest(
      apiUrl,
      token,
      `/finance/tally-auto-entry/batches/${batchId}/vouchers/${voucherId}/create-rule`,
      { method: 'POST', body, fallbackMsg: 'Create rule failed' }
    );
  },

  async postBatch(
    apiUrl: string,
    token: string | null | undefined,
    batchId: string,
    voucherIds?: string[]
  ): Promise<{ postResult: IPostResultPayload; batch: IAutoEntryBatchFull }> {
    return tallyApiRequest(apiUrl, token, `/finance/tally-auto-entry/batches/${batchId}/post`, {
      method: 'POST',
      body: { voucherIds, allowCreateMissingMasters: true },
      fallbackMsg: 'Posting to Tally failed',
    });
  },

  async getRegister(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<IPostedRegisterRow[]> {
    const res = await tallyApiRequest<{ success: boolean; rows: IPostedRegisterRow[] }>(
      apiUrl,
      token,
      '/finance/tally-auto-entry/register',
      { query: { companyName }, fallbackMsg: 'Failed to load register' }
    );
    return res.rows || [];
  },

  async deleteRegisterEntry(
    apiUrl: string,
    token: string | null | undefined,
    entryId: string
  ): Promise<void> {
    await tallyApiRequest(apiUrl, token, `/finance/tally-auto-entry/register/${entryId}`, {
      method: 'DELETE',
      fallbackMsg: 'Failed to remove register entry',
    });
  },

  async getRules(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<IBankRuleDTO[]> {
    const res = await tallyApiRequest<{ success: boolean; rules: IBankRuleDTO[] }>(
      apiUrl,
      token,
      '/finance/tally-auto-entry/rules',
      { query: { companyName }, fallbackMsg: 'Failed to load rules' }
    );
    return res.rules || [];
  },

  async saveRule(
    apiUrl: string,
    token: string | null | undefined,
    rule: IBankRuleDTO
  ): Promise<IBankRuleDTO> {
    const path = rule.id
      ? `/finance/tally-auto-entry/rules/${rule.id}`
      : '/finance/tally-auto-entry/rules';
    const res = await tallyApiRequest<{ success: boolean; rule: IBankRuleDTO }>(
      apiUrl,
      token,
      path,
      { method: rule.id ? 'PUT' : 'POST', body: rule, fallbackMsg: 'Failed to save rule' }
    );
    return res.rule;
  },

  async deleteRule(apiUrl: string, token: string | null | undefined, ruleId: string): Promise<void> {
    await tallyApiRequest(apiUrl, token, `/finance/tally-auto-entry/rules/${ruleId}`, {
      method: 'DELETE',
      fallbackMsg: 'Failed to delete rule',
    });
  },
};
