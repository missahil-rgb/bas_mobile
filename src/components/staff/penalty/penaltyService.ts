// Breadcrumb: bas_mobile/src/components/staff/penalty/penaltyService.ts

export interface PenaltyEmployee {
  id?: string;
  firstName: string;
  lastName: string;
  designation?: string;
  user?: { id?: string };
}

export interface PenaltyIssuer {
  id?: string;
  username: string;
}

export interface Penalty {
  id: string;
  uniqueId: string;
  employeeId: string;
  employee?: PenaltyEmployee;
  amount: number;
  reason: string;
  penaltyDate: string;
  status: 'ISSUED' | 'PAID' | 'WAIVED' | 'DEDUCTED' | string;
  issuedById?: string;
  issuedBy?: PenaltyIssuer;
  createdAt: string;
}

export interface PenaltyStats {
  total: number;
  totalAmount: number;
  pendingCount: number;
  paidCount: number;
  waivedCount: number;
  deductedCount: number;
  pendingAmount: number;
  resolvedAmount: number;
}

export interface IssuePenaltyPayload {
  employeeId: string;
  amount: number;
  reason: string;
  penaltyDate: string;
}

export const penaltyService = {
  /**
   * Fetch current logged in staff's own penalties
   * GET /api/penalties/my-penalties
   */
  getMyPenalties: async (apiUrl: string, token: string): Promise<Penalty[]> => {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/penalties/my-penalties`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || `Failed to fetch penalties (${res.status})`);
    }

    const json = await res.json();
    return Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
  },

  /**
   * Fetch all staff penalties (Admin role with list_penalties capability)
   * GET /api/penalties
   */
  getAllPenalties: async (
    apiUrl: string,
    token: string,
    filters?: { employeeId?: string; status?: string }
  ): Promise<Penalty[]> => {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const params = new URLSearchParams();
    if (filters?.employeeId) params.append('employeeId', filters.employeeId);
    if (filters?.status && filters.status !== 'ALL') params.append('status', filters.status);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${cleanUrl}/penalties${query}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || `Failed to fetch penalties (${res.status})`);
    }

    const json = await res.json();
    return Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
  },

  /**
   * Issue a new penalty (Admin only)
   * POST /api/penalties
   */
  issuePenalty: async (
    apiUrl: string,
    token: string,
    data: IssuePenaltyPayload
  ): Promise<Penalty> => {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/penalties`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || `Failed to issue penalty (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  /**
   * Update penalty status (Admin only - e.g. PAID, WAIVED)
   * PATCH /api/penalties/:id
   */
  updatePenaltyStatus: async (
    apiUrl: string,
    token: string,
    id: string,
    status: string
  ): Promise<Penalty> => {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/penalties/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || `Failed to update penalty status (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  /**
   * Fetch active employees list for penalty assignment
   * GET /api/employees
   */
  getEmployeesList: async (
    apiUrl: string,
    token: string
  ): Promise<{ id: string; firstName: string; lastName: string; designation?: string }[]> => {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${cleanUrl}/employees`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || json.employees || json;
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },

  /**
   * Calculate summary statistics from a penalties array
   */
  calculateStats: (penalties: Penalty[]): PenaltyStats => {
    const total = penalties.length;
    let totalAmount = 0;
    let pendingCount = 0;
    let paidCount = 0;
    let waivedCount = 0;
    let deductedCount = 0;
    let pendingAmount = 0;
    let resolvedAmount = 0;

    penalties.forEach((p) => {
      const amt = Number(p.amount) || 0;
      totalAmount += amt;
      const s = (p.status || '').toUpperCase();
      if (s === 'ISSUED') {
        pendingCount += 1;
        pendingAmount += amt;
      } else {
        if (s === 'PAID') paidCount += 1;
        else if (s === 'WAIVED') waivedCount += 1;
        else if (s === 'DEDUCTED') deductedCount += 1;
        resolvedAmount += amt;
      }
    });

    return {
      total,
      totalAmount,
      pendingCount,
      paidCount,
      waivedCount,
      deductedCount,
      pendingAmount,
      resolvedAmount,
    };
  },
};

