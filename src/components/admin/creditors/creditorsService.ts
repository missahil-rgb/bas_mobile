// Breadcrumb: bas_mobile/src/components/admin/creditors/creditorsService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  ICreditorAnalyticsResult,
  ICreditorDashboardResult,
  ICreditorDetailsResult,
} from './creditorsTypes';

export const creditorsService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    const res = await tallyApiRequest<{ success: boolean; data: string[] }>(
      apiUrl,
      token,
      '/creditors/companies',
      { fallbackMsg: 'Failed to load creditor companies' }
    );
    return res.data || [];
  },

  async checkAgentStatus(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{ isOnline: boolean; method: string; message: string }> {
    const res = await tallyApiRequest<{
      success: boolean;
      data: { isOnline: boolean; method: string; message: string };
    }>(apiUrl, token, '/creditors/agent-status', {
      query: { companyName },
      fallbackMsg: 'Failed to check Tally agent status',
    });
    return res.data;
  },

  async getDashboard(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      search?: string;
      agingBucket?: string;
      riskLevel?: string;
      minAmount?: number;
      maxAmount?: number;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<ICreditorDashboardResult> {
    const res = await tallyApiRequest<{ success: boolean; data: ICreditorDashboardResult }>(
      apiUrl,
      token,
      '/creditors/dashboard',
      {
        query: params,
        fallbackMsg: 'Failed to load creditors dashboard',
      }
    );
    return res.data;
  },

  async getAnalytics(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<ICreditorAnalyticsResult> {
    const res = await tallyApiRequest<{ success: boolean; data: ICreditorAnalyticsResult }>(
      apiUrl,
      token,
      '/creditors/analytics',
      {
        query: { companyName },
        fallbackMsg: 'Failed to load creditors analytics',
      }
    );
    return res.data;
  },

  async getDetails(
    apiUrl: string,
    token: string | null | undefined,
    name: string,
    companyName?: string
  ): Promise<ICreditorDetailsResult> {
    const res = await tallyApiRequest<{ success: boolean; data: ICreditorDetailsResult }>(
      apiUrl,
      token,
      `/creditors/${encodeURIComponent(name)}/details`,
      {
        query: { companyName },
        fallbackMsg: 'Failed to load creditor profile',
      }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{ success: boolean; message: string; timestamp: string; recordsSaved?: number }> {
    const res = await tallyApiRequest<{
      success: boolean;
      data: { success: boolean; message: string; timestamp: string; recordsSaved?: number };
    }>(apiUrl, token, '/creditors/sync', {
      method: 'POST',
      body: { companyName },
      fallbackMsg: 'Tally creditor sync failed',
    });
    return res.data;
  },
};
