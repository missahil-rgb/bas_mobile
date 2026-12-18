// Breadcrumb: bas_mobile/src/components/admin/funds-flow/fundsFlowService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import { IFundsFlowStatement } from './fundsFlowTypes';

export const fundsFlowService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    try {
      const res = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/finance/funds-flow/companies'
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
    }>(apiUrl, token, '/finance/funds-flow/company-period', {
      query: { companyName },
      fallbackMsg: 'Failed to resolve Funds Flow FY',
    });
    return res.period;
  },

  async getStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: { companyName?: string; fromDate?: string; toDate?: string }
  ): Promise<IFundsFlowStatement> {
    const res = await tallyApiRequest<{ success: boolean; data: IFundsFlowStatement }>(
      apiUrl,
      token,
      '/finance/funds-flow/statement',
      { query: params, fallbackMsg: 'Failed to load Funds Flow statement' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    body: { companyName: string; fromDate?: string; toDate?: string }
  ): Promise<{ success: boolean; message: string; statement?: IFundsFlowStatement }> {
    return tallyApiRequest(apiUrl, token, '/finance/funds-flow/sync', {
      method: 'POST',
      body,
      fallbackMsg: 'Funds Flow sync failed',
    });
  },
};
