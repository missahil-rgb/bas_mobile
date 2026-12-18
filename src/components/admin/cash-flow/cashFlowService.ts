// Breadcrumb: bas_mobile/src/components/admin/cash-flow/cashFlowService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import { ICashFlowStatement } from './cashFlowTypes';

export const cashFlowService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    try {
      const res = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/finance/cash-flow/companies'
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
    }>(apiUrl, token, '/finance/cash-flow/company-period', {
      query: { companyName },
      fallbackMsg: 'Failed to resolve Cash Flow FY',
    });
    return res.period;
  },

  async getStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: { companyName?: string; fromDate?: string; toDate?: string }
  ): Promise<ICashFlowStatement> {
    const res = await tallyApiRequest<{ success: boolean; data: ICashFlowStatement }>(
      apiUrl,
      token,
      '/finance/cash-flow/statement',
      { query: params, fallbackMsg: 'Failed to load Cash Flow statement' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    body: { companyName: string; fromDate?: string; toDate?: string }
  ): Promise<{ success: boolean; message: string; statement?: ICashFlowStatement }> {
    return tallyApiRequest(apiUrl, token, '/finance/cash-flow/sync', {
      method: 'POST',
      body,
      fallbackMsg: 'Cash Flow sync failed',
    });
  },
};
