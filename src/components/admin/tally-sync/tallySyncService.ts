// Breadcrumb: bas_mobile/src/components/admin/tally-sync/tallySyncService.ts

import * as FileSystem from 'expo-file-system/legacy';
import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  GstVsTallyContextData,
  TallyCompleteLedgerItem,
  TallyCompleteLedgersSyncResponse,
  TallyCompleteVoucherItem,
  TallyCompleteVouchersSyncResponse,
  TallyLedgerSortField,
  TallyVoucherSortField,
} from './tallySyncTypes';

export const tallySyncService = {
  async getContext(apiUrl: string, token?: string | null): Promise<GstVsTallyContextData> {
    const res = await tallyApiRequest<{ success: boolean; data: GstVsTallyContextData }>(
      apiUrl,
      token,
      '/gst-vs-tally/context',
      { fallbackMsg: 'Failed to load GST vs Tally context' }
    );
    return res.data;
  },

  async lookupSnapshot<T = any>(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      pageType: 'TALLY_LEDGERS' | 'TALLY_VOUCHERS';
      profileId: string;
      companyName: string;
      periodMode?: 'FY' | 'MONTH' | 'CUSTOM';
      year?: string;
      month?: string;
      dataSource?: 'DATABASE' | 'AUTO';
      tolerance?: number;
    }
  ): Promise<{ success: boolean; found: boolean; snapshot?: { payload?: T; result?: T } & T }> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/snapshot/lookup', {
      method: 'POST',
      body: {
        periodMode: 'FY',
        year: 'ALL',
        month: 'ALL',
        tolerance: 0,
        ...body,
      },
      fallbackMsg: 'Snapshot lookup failed',
    });
  },

  async syncLedgers(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      profileId: string;
      companyName?: string;
      dataSource?: 'AUTO' | 'DATABASE' | 'LIVE_TALLY';
      periodMode?: 'FY' | 'MONTH' | 'CUSTOM';
      year?: string;
      month?: string;
      saveSnapshot?: boolean;
    }
  ): Promise<TallyCompleteLedgersSyncResponse> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-ledgers/sync', {
      method: 'POST',
      body: {
        dataSource: 'DATABASE',
        periodMode: 'FY',
        year: 'ALL',
        month: 'ALL',
        saveSnapshot: true,
        ...body,
      },
      fallbackMsg: 'Failed to sync Tally ledgers',
    });
  },

  async fetchLedgersPage(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      profileId: string;
      companyName?: string;
      group?: string;
      activeOnly?: boolean;
      search?: string;
      page?: number;
      pageSize?: number;
      sortBy?: TallyLedgerSortField;
      sortDir?: 'asc' | 'desc';
    }
  ): Promise<{
    ledgers: TallyCompleteLedgerItem[];
    pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
  }> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-ledgers/page', {
      method: 'POST',
      body,
      fallbackMsg: 'Failed to load ledgers page',
    });
  },

  async deleteAllLedgers(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string,
    profileId?: string
  ): Promise<{ deletedCount: number; message: string }> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-ledgers/delete', {
      method: 'POST',
      body: { companyName, profileId },
      fallbackMsg: 'Failed to delete ledgers',
    });
  },

  async importLedgersJsonFile(
    apiUrl: string,
    token: string | null | undefined,
    fileUri: string,
    profileId: string,
    companyName?: string
  ): Promise<TallyCompleteLedgersSyncResponse> {
    const content = await FileSystem.readAsStringAsync(fileUri);
    const parsed = JSON.parse(content);
    const list: any[] = Array.isArray(parsed)
      ? parsed
      : parsed?.BODY?.DATA?.COLLECTION?.LEDGER ||
        parsed?.ledgers ||
        parsed?.data ||
        [];

    const startRes = await tallyApiRequest<{ importId: string }>(
      apiUrl,
      token,
      '/gst-vs-tally/tally-ledgers/import-json/start',
      { method: 'POST', body: { profileId, companyName }, fallbackMsg: 'Import start failed' }
    );

    const CHUNK = 150;
    for (let i = 0; i < list.length; i += CHUNK) {
      await tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-ledgers/import-json/batch', {
        method: 'POST',
        body: { importId: startRes.importId, ledgers: list.slice(i, i + CHUNK) },
        fallbackMsg: 'Import batch failed',
      });
    }

    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-ledgers/import-json/finish', {
      method: 'POST',
      body: { importId: startRes.importId, saveSnapshot: true },
      fallbackMsg: 'Import finish failed',
    });
  },

  async syncVouchers(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      profileId: string;
      companyName?: string;
      dataSource?: 'AUTO' | 'DATABASE' | 'LIVE_TALLY';
      periodMode?: 'FY' | 'MONTH' | 'CUSTOM';
      year?: string;
      month?: string;
      fromDate?: string;
      toDate?: string;
      voucherType?: string;
      saveSnapshot?: boolean;
    }
  ): Promise<TallyCompleteVouchersSyncResponse> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-vouchers/sync', {
      method: 'POST',
      body: {
        dataSource: 'DATABASE',
        periodMode: 'FY',
        year: 'ALL',
        month: 'ALL',
        saveSnapshot: true,
        ...body,
      },
      fallbackMsg: 'Failed to sync Tally vouchers',
    });
  },

  async fetchVouchersPage(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      profileId: string;
      companyName?: string;
      periodMode?: 'FY' | 'MONTH' | 'CUSTOM';
      year?: string;
      month?: string;
      fromDate?: string;
      toDate?: string;
      voucherType?: string;
      statusFilter?: 'ALL' | 'ACTIVE' | 'OPTIONAL' | 'CANCELLED';
      search?: string;
      page?: number;
      pageSize?: number;
      sortBy?: TallyVoucherSortField;
      sortDir?: 'asc' | 'desc';
    }
  ): Promise<{
    vouchers: TallyCompleteVoucherItem[];
    pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
  }> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-vouchers/page', {
      method: 'POST',
      body,
      fallbackMsg: 'Failed to load vouchers page',
    });
  },

  async deleteAllVouchers(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string,
    profileId?: string
  ): Promise<{ deletedCount: number; message: string }> {
    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-vouchers/delete', {
      method: 'POST',
      body: { companyName, profileId },
      fallbackMsg: 'Failed to delete vouchers',
    });
  },

  async importVouchersJsonFile(
    apiUrl: string,
    token: string | null | undefined,
    fileUri: string,
    profileId: string,
    companyName?: string
  ): Promise<TallyCompleteVouchersSyncResponse> {
    const content = await FileSystem.readAsStringAsync(fileUri);
    const parsed = JSON.parse(content);
    const list: any[] = Array.isArray(parsed)
      ? parsed
      : parsed?.BODY?.DATA?.COLLECTION?.VOUCHER ||
        parsed?.vouchers ||
        parsed?.data ||
        [];

    const startRes = await tallyApiRequest<{ importId: string }>(
      apiUrl,
      token,
      '/gst-vs-tally/tally-vouchers/import-json/start',
      {
        method: 'POST',
        body: { profileId, companyName, periodMode: 'FY', year: 'ALL', month: 'ALL' },
        fallbackMsg: 'Voucher import start failed',
      }
    );

    const CHUNK = 120;
    for (let i = 0; i < list.length; i += CHUNK) {
      await tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-vouchers/import-json/batch', {
        method: 'POST',
        body: { importId: startRes.importId, vouchers: list.slice(i, i + CHUNK) },
        fallbackMsg: 'Voucher import batch failed',
      });
    }

    return tallyApiRequest(apiUrl, token, '/gst-vs-tally/tally-vouchers/import-json/finish', {
      method: 'POST',
      body: { importId: startRes.importId, filterToPeriod: false, saveSnapshot: true },
      fallbackMsg: 'Voucher import finish failed',
    });
  },
};
