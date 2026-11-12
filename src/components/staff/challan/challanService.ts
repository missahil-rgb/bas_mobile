// Breadcrumb: bas_mobile/src/components/staff/challan/challanService.ts

export interface TaxChallan {
  id: string;
  clientId: string;
  client?: {
    companyName?: string;
    firstName?: string;
    lastName?: string;
    emailId?: string;
    contactPersonName?: string;
  };
  firmName: string;
  fileNo: string;
  taxMonth: string;
  taxYear: number;
  challanType: string;
  amountReceived: number;
  paymentMode: string;
  receivedDate: string;
  bankReceiptName?: string;
  challanAmount: number;
  challanDate?: string;
  challanRefNo?: string;
  bankPaymentName?: string;
  balance: number;
  createdAt: string;
  challanBy?: {
    username?: string;
    firstName?: string;
    lastName?: string;
    employee?: { firstName: string; lastName: string };
    client?: { firstName: string; lastName: string };
  };
}

export interface ChallanStats {
  totalReceived: number;
  totalPaid: number;
  totalBalance: number;
  count: number;
}

export interface ChallanResponse {
  data: TaxChallan[];
  total: number;
  totalPages: number;
  page: number;
  stats?: ChallanStats;
}

export interface ClientOption {
  id: string;
  name: string;
  companyName?: string;
  fileNo?: string;
}

export interface ChallanQueryParams {
  month?: string;
  year?: number | string;
  search?: string;
  challanBy?: string;
  challanType?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// In-memory cache to prevent 429 Too Many Requests
interface CacheEntry {
  data: ChallanResponse;
  timestamp: number;
}

const cache: Map<string, CacheEntry> = new Map();
const CACHE_TTL_MS = 15000; // 15 seconds

export const challanService = {
  // Invalidate in-memory cache
  invalidateCache() {
    cache.clear();
  },

  // Fetch paginated challans with stats
  async getAll(
    apiUrl: string,
    token: string,
    params: ChallanQueryParams = {},
    forceRefresh: boolean = false
  ): Promise<ChallanResponse> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const cleanParams: Record<string, string> = {};

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        cleanParams[key] = String(value);
      }
    });

    const queryString = new URLSearchParams(cleanParams).toString();
    const cacheKey = `${cleanUrl}/challans?${queryString}`;

    if (!forceRefresh) {
      const cached = cache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
    }

    const res = await fetch(`${cleanUrl}/challans?${queryString}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to fetch challans (${res.status})`);
    }

    const json = await res.json();
    const result: ChallanResponse = {
      data: Array.isArray(json.data) ? json.data : [],
      total: Number(json.total) || 0,
      totalPages: Number(json.totalPages) || 1,
      page: Number(json.page) || 1,
      stats: json.stats
        ? {
            totalReceived: Number(json.stats.totalReceived) || 0,
            totalPaid: Number(json.stats.totalPaid) || 0,
            totalBalance: Number(json.stats.totalBalance) || 0,
            count: Number(json.stats.count) || 0,
          }
        : undefined,
    };

    cache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
  },

  // Fetch years list
  async getYears(apiUrl: string, token: string): Promise<number[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/challans/years`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
      }
      return [];
    } catch {
      return [];
    }
  },

  // Fetch clients for selector
  async fetchClients(apiUrl: string, token: string): Promise<ClientOption[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/clients?limit=1000`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json)
          ? json
          : json.data?.clients || json.data || json.clients || [];

        return rawList.map((c: any) => {
          const person = `${c.firstName || ''} ${c.lastName || ''}`.trim();
          const comp = (c.companyName || '').trim();
          let displayName = person;
          if (comp && person) {
            displayName = `${comp} (${person})`;
          } else if (comp) {
            displayName = comp;
          } else if (!displayName) {
            displayName = c.clientName || 'Unnamed Client';
          }

          return {
            id: c.id,
            name: displayName,
            companyName: comp || undefined,
            fileNo: c.fileNo || undefined,
          };
        });
      }
      return [];
    } catch {
      return [];
    }
  },

  // Create challan
  async create(apiUrl: string, token: string, data: any): Promise<TaxChallan> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/challans`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to create challan (${res.status})`);
    }

    cache.clear();
    return res.json();
  },

  // Update challan
  async update(apiUrl: string, token: string, id: string, data: any): Promise<TaxChallan> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/challans/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to update challan (${res.status})`);
    }

    cache.clear();
    return res.json();
  },

  // Delete challan
  async delete(apiUrl: string, token: string, id: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/challans/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `Failed to delete challan (${res.status})`);
    }

    cache.clear();
  },
};

