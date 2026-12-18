// Breadcrumb: bas_mobile/src/components/admin/fss/fssService.ts

import { uploadMultipart, FileAttachment } from '../../../utils/uploadHelper';
import { cleanApiBase, tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import { IFssStatement } from './fssTypes';

export const fssService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    try {
      const res = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/finance/fss/companies'
      );
      return res.companies || [];
    } catch {
      const fb = await tallyApiRequest<{ success: boolean; companies: string[] }>(
        apiUrl,
        token,
        '/gp-sheet/companies',
        { fallbackMsg: 'Failed to load FSS companies' }
      );
      return fb.companies || [];
    }
  },

  async getCompanyPeriod(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string
  ): Promise<{ fromDate: string; toDate: string; financialYear: string; formattedRange: string }> {
    const res = await tallyApiRequest<{
      success: boolean;
      period: { fromDate: string; toDate: string; financialYear: string; formattedRange: string };
    }>(apiUrl, token, '/finance/fss/company-period', {
      query: { companyName },
      fallbackMsg: 'Failed to resolve company FY',
    });
    return res.period;
  },

  async getStatement(
    apiUrl: string,
    token: string | null | undefined,
    params: { companyName?: string; fromDate?: string; toDate?: string }
  ): Promise<IFssStatement | null> {
    const res = await tallyApiRequest<{ success: boolean; data: IFssStatement | null }>(
      apiUrl,
      token,
      '/finance/fss/statement',
      { query: params, fallbackMsg: 'Failed to load FSS statement' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    body: { companyName: string; fromDate?: string; toDate?: string }
  ): Promise<{ success: boolean; message: string; statement?: IFssStatement }> {
    return tallyApiRequest(apiUrl, token, '/finance/fss/sync', {
      method: 'POST',
      body,
      fallbackMsg: 'FSS sync failed',
    });
  },

  async uploadExcel(
    apiUrl: string,
    token: string | null | undefined,
    file: FileAttachment,
    companyName?: string
  ): Promise<{ success: boolean; message: string; statement: IFssStatement }> {
    return uploadMultipart({
      url: `${cleanApiBase(apiUrl)}/finance/fss/upload-excel`,
      token,
      fileFieldName: 'file',
      file,
      fields: companyName ? { companyName } : {},
    });
  },
};
