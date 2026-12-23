import { authFetch } from '../../../utils/authFetch';

const cleanUrl = (apiUrl: string) => apiUrl.replace(/\/+$/, '');

async function gstRequest<T = any>(
  apiUrl: string,
  token: string,
  path: string,
  options: { method?: 'GET' | 'POST'; body?: any } = {}
): Promise<T> {
  const res = await authFetch(`${cleanUrl(apiUrl)}${path}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `Request failed (HTTP ${res.status})`);
  }
  return json;
}

export interface GstSuiteProfile {
  id: string;
  clientId?: string;
  gstin: string;
  legalName?: string;
  tradeName?: string;
  state?: string;
  portalUsername?: string;
  isActive: boolean;
  tokenExpiry?: string;
  authToken?: string;
  client?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
  };
}

export interface GstApiLogItem {
  id: string;
  pageName: string;
  apiName: string;
  endpoint: string;
  method: string;
  statusCode: number;
  status: 'SUCCESS' | 'FAILED' | string;
  profileId?: string | null;
  clientId?: string | null;
  gstin?: string | null;
  responseTimeMs?: number | null;
  errorMessage?: string | null;
  calledAt: string;
  createdAt: string;
}

export interface GstApiLogSummary {
  totalCalls: number;
  todayCalls: number;
  monthCalls: number;
  failedCalls: number;
  successCalls: number;
  successRate: number;
  byPage: { pageName: string; count: number; percentage: number }[];
  byApi: { apiName: string; count: number; percentage: number }[];
  byDate: { date: string; count: number }[];
  availablePages: string[];
}

export interface GstApiLogResponse {
  logs: GstApiLogItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: GstApiLogSummary;
}

const extractProfiles = (res: any): GstSuiteProfile[] => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

export const adminGstSuiteService = {
  async getProfiles(apiUrl: string, token: string, clientId?: string): Promise<GstSuiteProfile[]> {
    if (clientId) {
      try {
        const res = await gstRequest(apiUrl, token, `/gst-portal/client/${clientId}`);
        const list = extractProfiles(res);
        if (list.length > 0) return list;
      } catch {
        // Fallback to all profiles
      }
    }
    const allRes = await gstRequest(apiUrl, token, '/gst-portal');
    return extractProfiles(allRes);
  },

  authenticateSandbox(apiUrl: string, token: string) {
    return gstRequest(apiUrl, token, '/gst-sandbox/authenticate', { method: 'POST', body: {} });
  },

  generateOtp(apiUrl: string, token: string, profileId: string) {
    return gstRequest(apiUrl, token, `/gst-compliance/otp/${profileId}`, { method: 'POST', body: {} });
  },

  verifyOtp(apiUrl: string, token: string, profileId: string, otp: string) {
    return gstRequest(apiUrl, token, `/gst-compliance/otp/verify/${profileId}`, {
      method: 'POST',
      body: { otp },
    });
  },

  refreshSession(apiUrl: string, token: string, profileId: string) {
    return gstRequest(apiUrl, token, `/gst-compliance/session/refresh/${profileId}`, {
      method: 'POST',
      body: {},
    });
  },

  getGstr1Summary(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(apiUrl, token, `/gst-compliance/gstr1-summary/${profileId}/${year}/${month}${q}`);
  },

  getGstr3bDetails(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(apiUrl, token, `/gst-compliance/gstr3b-details/${profileId}/${year}/${month}${q}`);
  },

  getGstr3bAutoLiability(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/gstr3b-auto-liability/${profileId}/${year}/${month}${q}`
    );
  },

  getLedger(
    apiUrl: string,
    token: string,
    profileId: string,
    ledgerType: 'cash' | 'itc' | 'tax',
    fromDate: string,
    toDate: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const extra = forceRefresh ? '&forceRefresh=true' : dbOnly ? '&dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/ledgers/${ledgerType}/${profileId}?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}${extra}`
    );
  },

  getCashItcBalance(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(apiUrl, token, `/gst-compliance/ledgers/bal/${profileId}/${year}/${month}${q}`);
  },

  getNotices(
    apiUrl: string,
    token: string,
    profileId: string,
    date?: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (forceRefresh) params.set('forceRefresh', 'true');
    if (dbOnly) params.set('dbOnly', 'true');
    const qs = params.toString();
    return gstRequest(apiUrl, token, `/gst-compliance/notices/${profileId}${qs ? `?${qs}` : ''}`);
  },

  getNoticeDetails(
    apiUrl: string,
    token: string,
    profileId: string,
    referenceId: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/notices/${profileId}/details/${encodeURIComponent(referenceId)}${q}`
    );
  },

  getGstr9AutoCalculated(
    apiUrl: string,
    token: string,
    profileId: string,
    financialYear: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const extra = forceRefresh ? '&forceRefresh=true' : dbOnly ? '&dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/gstr9-auto/${profileId}?financial_year=${encodeURIComponent(financialYear)}${extra}`
    );
  },

  getGstr9Table8a(
    apiUrl: string,
    token: string,
    profileId: string,
    financialYear: string,
    fileNumber?: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const fyParam = /^FY\s+/i.test(financialYear.trim())
      ? financialYear.trim()
      : `FY ${financialYear.trim()}`;
    const params = new URLSearchParams({ financial_year: fyParam });
    if (fileNumber) params.set('file_number', fileNumber);
    if (forceRefresh) params.set('forceRefresh', 'true');
    else if (dbOnly) params.set('dbOnly', 'true');
    return gstRequest(apiUrl, token, `/gst-compliance/gstr9-table8a/${profileId}?${params.toString()}`);
  },

  getGstr2a(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(apiUrl, token, `/gst-compliance/gstr2a/${profileId}/${year}/${month}${q}`);
  },

  getGstr2b(
    apiUrl: string,
    token: string,
    profileId: string,
    year: string,
    month: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(apiUrl, token, `/gst-compliance/gstr2b/${profileId}/${year}/${month}${q}`);
  },

  searchGstinPublic(apiUrl: string, token: string, gstin: string) {
    return gstRequest(apiUrl, token, '/gst-compliance/public/gstin/search', {
      method: 'POST',
      body: { gstin: gstin.trim().toUpperCase() },
    });
  },

  trackGstReturnsPublic(
    apiUrl: string,
    token: string,
    gstin: string,
    financialYear: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const extra = forceRefresh ? '&forceRefresh=true' : dbOnly ? '&dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/public/gstrs/track?financial_year=${encodeURIComponent(financialYear)}${extra}`,
      {
        method: 'POST',
        body: { gstin: gstin.trim().toUpperCase() },
      }
    );
  },

  getTaxLiabilityItcComparison(
    apiUrl: string,
    token: string,
    profileId: string,
    financialYear: string,
    forceRefresh = false,
    dbOnly = false
  ) {
    const cleanFy = financialYear.replace(/^FY\s+/i, '').trim();
    const q = forceRefresh ? '?forceRefresh=true' : dbOnly ? '?dbOnly=true' : '';
    return gstRequest(
      apiUrl,
      token,
      `/gst-compliance/comparison/${profileId}/${encodeURIComponent(cleanFy)}${q}`
    );
  },

  async getApiLogs(
    apiUrl: string,
    token: string,
    params?: {
      page?: number;
      limit?: number;
      pageName?: string;
      status?: string;
      search?: string;
    }
  ): Promise<GstApiLogResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.pageName && params.pageName !== 'ALL') query.set('pageName', params.pageName);
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.search?.trim()) query.set('search', params.search.trim());
    const qs = query.toString();
    const res = await gstRequest(apiUrl, token, `/gst-compliance/api-logs${qs ? `?${qs}` : ''}`);
    return res?.data || res;
  },
};
