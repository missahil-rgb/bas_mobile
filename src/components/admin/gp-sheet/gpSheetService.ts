// Breadcrumb: bas_mobile/src/components/admin/gp-sheet/gpSheetService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import { IGpSheetStatement } from './gpSheetTypes';

export const gpSheetService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    try {
      const res = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/gp-sheet/companies'
      );
      return res.companies || [];
    } catch {
      const fb = await tallyApiRequest<{ success: boolean; data: string[] }>(
        apiUrl,
        token,
        '/stock-analytics/companies',
        { fallbackMsg: 'Failed to load companies' }
      );
      return fb.data || [];
    }
  },

  async getCompanyPeriod(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string
  ): Promise<{
    fromDate: string;
    toDate: string;
    financialYear: string;
    formattedRange: string;
    totalVouchers: number;
  }> {
    return tallyApiRequest(apiUrl, token, '/gp-sheet/company-period', {
      query: { companyName },
      fallbackMsg: 'Failed to resolve company FY',
    });
  },

  async getStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      fromDate?: string;
      toDate?: string;
      periodPreset?: string;
    }
  ): Promise<IGpSheetStatement> {
    const res = await tallyApiRequest<{ success: boolean; data: IGpSheetStatement }>(
      apiUrl,
      token,
      '/gp-sheet/statement',
      { query: params, fallbackMsg: 'Failed to load GP statement' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      companyName: string;
      fromDate?: string;
      toDate?: string;
      periodPreset?: string;
    }
  ): Promise<{ success: boolean; message: string; data?: IGpSheetStatement }> {
    return tallyApiRequest(apiUrl, token, '/gp-sheet/sync', {
      method: 'POST',
      body,
      fallbackMsg: 'GP Sheet sync failed',
    });
  },
};
