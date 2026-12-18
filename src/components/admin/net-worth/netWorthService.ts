// Breadcrumb: bas_mobile/src/components/admin/net-worth/netWorthService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import { INetWorthStatement } from './netWorthTypes';

export const netWorthService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    try {
      const res = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/finance/net-worth/companies'
      );
      return res.companies || [];
    } catch {
      const fb = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/gp-sheet/companies',
        { fallbackMsg: 'Failed to load companies' }
      );
      return fb.companies || [];
    }
  },

  async getCompanyPeriod(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string
  ): Promise<{ fromDate: string; toDate: string; financialYear: string }> {
    const res = await tallyApiRequest<{
      success: boolean;
      period: { fromDate: string; toDate: string; financialYear: string };
    }>(apiUrl, token, '/finance/net-worth/company-period', {
      query: { companyName },
      fallbackMsg: 'Failed to resolve Net Worth FY',
    });
    return res.period;
  },

  async getStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: { companyName?: string; fromDate?: string; toDate?: string }
  ): Promise<INetWorthStatement> {
    const res = await tallyApiRequest<{ success: boolean; data: INetWorthStatement }>(
      apiUrl,
      token,
      '/finance/net-worth/statement',
      { query: params, fallbackMsg: 'Failed to load Net Worth statement' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    body: { companyName: string; fromDate?: string; toDate?: string }
  ): Promise<{ success: boolean; message: string; statement?: INetWorthStatement }> {
    return tallyApiRequest(apiUrl, token, '/finance/net-worth/sync', {
      method: 'POST',
      body,
      fallbackMsg: 'Net Worth sync failed',
    });
  },
};
