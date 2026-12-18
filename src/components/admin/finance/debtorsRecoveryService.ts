// Breadcrumb: bas_mobile/src/components/admin/finance/debtorsRecoveryService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  DebtorDashboardResponse,
  DebtorFollowUpLog,
  DebtorMessageTemplate,
  DebtorRecord,
  DebtorsAnalyticsResponse,
  FollowUpFormPayload,
  WhatsAppMetaTemplate,
} from './debtorsRecoveryTypes';

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const authHeaders = (token?: string | null, json = false): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
};

async function parseJsonOrThrow<T = any>(res: Response, fallbackMsg: string): Promise<T> {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `${fallbackMsg} (${res.status})`);
  }
  return json as T;
}

const buildQuery = (params: Record<string, unknown>): string => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.append(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
};

export const debtorsRecoveryService = {
  async getCompanies(apiUrl: string, token?: string | null): Promise<{ success: boolean; companies: string[] }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/companies`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load companies');
  },

  async getDashboard(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      search?: string;
      status?: string;
      minAmount?: string;
      maxAmount?: string;
      priority?: string;
      outcome?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      fromDate?: string;
      toDate?: string;
    }
  ): Promise<DebtorDashboardResponse> {
    const qs = buildQuery(params);
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/dashboard${qs}`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load debtors dashboard');
  },

  async getAnalytics(
    apiUrl: string,
    token: string | null | undefined,
    params: {
      companyName?: string;
      range?: '15D' | '30D' | '90D' | '1Y' | 'ALL' | 'CUSTOM';
      fromDate?: string;
      toDate?: string;
    }
  ): Promise<DebtorsAnalyticsResponse> {
    const qs = buildQuery(params);
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/analytics${qs}`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load recovery analytics');
  },

  async checkAgentStatus(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<{ success: boolean; isOnline: boolean; method: string; message: string }> {
    const qs = buildQuery({ companyName });
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/agent-status${qs}`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to check Tally agent status');
  },

  async syncDebtorsFromTally(
    apiUrl: string,
    token: string | null | undefined,
    companyName: string
  ): Promise<{
    success: boolean;
    message?: string;
    addedCount: number;
    updatedCount: number;
    paymentsDetected: number;
    totalSynced: number;
    duesCount: number;
    advanceCount: number;
    lastSyncTimestamp: string;
  }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/sync`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({ companyName }),
    });
    return parseJsonOrThrow(res, 'Tally debtor sync failed');
  },

  async recordFollowUp(
    apiUrl: string,
    token: string | null | undefined,
    data: FollowUpFormPayload
  ): Promise<{ success: boolean; followUp: DebtorFollowUpLog; debtor: DebtorRecord }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/follow-ups`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(data),
    });
    return parseJsonOrThrow(res, 'Failed to record follow-up');
  },

  async getDebtorHistory(
    apiUrl: string,
    token: string | null | undefined,
    debtorId: number
  ): Promise<{ success: boolean; debtor: DebtorRecord; history: DebtorFollowUpLog[] }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/follow-ups/${debtorId}`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load follow-up history');
  },

  async updateDebtorDetails(
    apiUrl: string,
    token: string | null | undefined,
    id: number,
    data: {
      mobileNo?: string;
      email?: string;
      address?: string;
      priority?: string;
      remarks?: string;
      nextFollowUpDate?: string | null;
      status?: string;
    }
  ): Promise<{ success: boolean; debtor: DebtorRecord }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/debtors/${id}`, {
      method: 'PUT',
      headers: authHeaders(token, true),
      body: JSON.stringify(data),
    });
    return parseJsonOrThrow(res, 'Failed to update debtor');
  },

  async getWhatsAppTemplates(
    apiUrl: string,
    token: string | null | undefined
  ): Promise<{ success: boolean; templates: WhatsAppMetaTemplate[] }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/whatsapp-templates`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load WhatsApp templates');
  },

  async syncWhatsAppTemplates(
    apiUrl: string,
    token: string | null | undefined
  ): Promise<{ success: boolean; message: string; syncedCount?: number }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/sync-whatsapp-templates`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({}),
    });
    return parseJsonOrThrow(res, 'Failed to sync Meta templates');
  },

  async sendWhatsAppMetaTemplate(
    apiUrl: string,
    token: string | null | undefined,
    payload: {
      debtorId: number;
      templateName?: string;
      languageCode?: string;
      parameters: Record<string, string> | string[];
      phone?: string;
      sendViaApi?: boolean;
      resolvedMessage?: string;
      headerMediaUrl?: string;
    }
  ): Promise<{
    success: boolean;
    message?: string;
    url?: string;
    resolvedMessage?: string;
    apiSent?: boolean;
    apiError?: string;
    messageId?: string;
  }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/send-whatsapp-template`, {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow(res, 'Failed to send WhatsApp reminder');
  },

  async getMessageTemplates(
    apiUrl: string,
    token: string | null | undefined
  ): Promise<{ success: boolean; templates: DebtorMessageTemplate[] }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/debtors-recovery/templates`, {
      headers: authHeaders(token),
    });
    return parseJsonOrThrow(res, 'Failed to load message templates');
  },
};
