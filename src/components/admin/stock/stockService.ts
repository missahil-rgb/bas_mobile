// Breadcrumb: bas_mobile/src/components/admin/stock/stockService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  AbcMethod,
  IStockAbcSummary,
  IStockAgingBucket,
  IStockFsndSummary,
  IStockForecastItem,
  IStockItemRecord,
  IStockOverviewResponse,
  IStockProduct360,
  IStockReorderAlertItem,
} from './stockTypes';

export const stockAnalyticsService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<string[]> {
    const res = await tallyApiRequest<{ success: boolean; data: string[] }>(
      apiUrl,
      token,
      '/stock-analytics/companies',
      { fallbackMsg: 'Failed to load stock companies' }
    );
    return res.data || [];
  },

  async checkAgentStatus(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{ isOnline: boolean; message: string; version?: string }> {
    const res = await tallyApiRequest<{
      success: boolean;
      data: { isOnline: boolean; message: string; version?: string };
    }>(apiUrl, token, '/stock-analytics/agent-status', {
      query: { companyName },
      fallbackMsg: 'Failed to check Tally agent status',
    });
    return res.data;
  },

  async getOverview(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<IStockOverviewResponse> {
    const res = await tallyApiRequest<{ success: boolean; data: IStockOverviewResponse }>(
      apiUrl,
      token,
      '/stock-analytics/overview',
      { query: { companyName }, fallbackMsg: 'Failed to load stock overview' }
    );
    return res.data;
  },

  async getRegister(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      search?: string;
      stockGroup?: string;
      godown?: string;
      status?: string;
      fsnd?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<{
    items: IStockItemRecord[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
    summary: { totalItems: number; totalQty: number; totalValue: number; totalProfit: number };
  }> {
    const res = await tallyApiRequest<{ success: boolean; data: any }>(
      apiUrl,
      token,
      '/stock-analytics/register',
      { query: params, fallbackMsg: 'Failed to load stock register' }
    );
    return res.data;
  },

  async getFsndAgeing(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{
    fsndSummary: IStockFsndSummary;
    ageingSummary: IStockAgingBucket[];
    items: IStockItemRecord[];
  }> {
    const res = await tallyApiRequest<{ success: boolean; data: any }>(
      apiUrl,
      token,
      '/stock-analytics/fsnd-ageing',
      { query: { companyName }, fallbackMsg: 'Failed to load FSND & ageing' }
    );
    return res.data;
  },

  async getAbcProfitability(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string | undefined,
    abcMethod: AbcMethod
  ): Promise<{
    abcSummaries: Record<AbcMethod, IStockAbcSummary>;
    currentMethod: AbcMethod;
    profitabilityRanking: {
      highestRevenue: IStockItemRecord[];
      highestGrossProfit: IStockItemRecord[];
      highestMargin: IStockItemRecord[];
      lowestMargin: IStockItemRecord[];
      negativeMargin?: IStockItemRecord[];
    };
    items: IStockItemRecord[];
  }> {
    const res = await tallyApiRequest<{ success: boolean; data: any }>(
      apiUrl,
      token,
      '/stock-analytics/abc-profitability',
      { query: { companyName, abcMethod }, fallbackMsg: 'Failed to load ABC & profitability' }
    );
    return res.data;
  },

  async getReorderRisk(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{
    reorderAlerts: IStockReorderAlertItem[];
    forecasts: IStockForecastItem[];
    healthScore: number;
    healthBreakdown: {
      deadStockScore: number;
      turnoverVelocityScore: number;
      stockoutBufferScore: number;
      capitalEfficiencyScore: number;
      ageingHealthScore: number;
    };
    recommendedOrdersTotal: number;
  }> {
    const res = await tallyApiRequest<{ success: boolean; data: any }>(
      apiUrl,
      token,
      '/stock-analytics/reorder-risk',
      { query: { companyName }, fallbackMsg: 'Failed to load reorder & risk' }
    );
    return res.data;
  },

  async getItem360(
    apiUrl: string,
    token: string | null | undefined,
    id: string,
    companyName?: string
  ): Promise<IStockProduct360> {
    const res = await tallyApiRequest<{ success: boolean; data: IStockProduct360 }>(
      apiUrl,
      token,
      `/stock-analytics/item/${encodeURIComponent(id)}`,
      { query: { companyName }, fallbackMsg: 'Failed to load item 360 profile' }
    );
    return res.data;
  },

  async syncFromTally(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{ success: boolean; message: string; timestamp: string }> {
    const res = await tallyApiRequest<{ success: boolean; data: any }>(
      apiUrl,
      token,
      '/stock-analytics/sync',
      { method: 'POST', body: { companyName }, fallbackMsg: 'Stock sync failed' }
    );
    return res.data;
  },
};
