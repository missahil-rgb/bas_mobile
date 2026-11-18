// Breadcrumb: bas_mobile/src/services/crmFollowupService.ts

export interface CrmFollowup {
  id: string;
  dueAt: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  outcome?: string;
  remarks?: string;
  assignedEmployeeId: string;
  leadId?: string;
  opportunityId?: string;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  contextLabel?: string;
  assignedEmployeeName?: string;

  lead?: {
    id: string;
    displayId?: string;
    name?: string;
    companyName?: string;
  };
  opportunity?: {
    id: string;
    title?: string;
    status?: string;
    pipelineId?: string;
    stageId?: string;
    stage?: {
      id: string;
      name: string;
      isTerminal?: boolean;
      order?: number;
    };
  };
  assignedEmployee?: {
    id: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface FollowupStatsSummary {
  pendingCount: number;
  overdueCount: number;
  completedCount: number;
  allCount: number;
}

export interface FollowupFilters {
  page?: number;
  limit?: number;
  assignedEmployeeId?: string;
  status?: string;
  search?: string;
}

export interface TargetOption {
  id: string;
  label: string;
  subLabel?: string;
  type: 'LEAD' | 'OPPORTUNITY';
}

export interface CrmStageInfo {
  id: string;
  name: string;
  pipelineId?: string;
  order?: number;
  isTerminal?: boolean;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmFollowupService = {
  // 1. Fetch Followups (by tab: PENDING, OVERDUE, ALL, COMPLETED)
  async fetchFollowups(
    apiUrl: string,
    token: string,
    tab: 'PENDING' | 'OVERDUE' | 'ALL' | 'COMPLETED',
    params: FollowupFilters
  ): Promise<{ data: CrmFollowup[]; meta: { total: number; totalPages: number; page: number; limit: number } }> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    if (params.assignedEmployeeId) query.append('assignedEmployeeId', params.assignedEmployeeId);

    let endpoint = '/crm/followups';
    if (tab === 'PENDING') {
      endpoint = '/crm/followups/pending';
    } else if (tab === 'OVERDUE') {
      endpoint = '/crm/followups/overdue';
    } else if (tab === 'COMPLETED') {
      query.append('status', 'COMPLETED');
    }

    const url = `${apiUrl}${endpoint}?${query.toString()}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: authHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch followups (${res.status})`);
    }

    const json = await res.json();
    return {
      data: json.data || [],
      meta: {
        total: json.meta?.total || json.data?.length || 0,
        totalPages: json.meta?.totalPages || 1,
        page: json.meta?.page || 1,
        limit: json.meta?.limit || 20,
      },
    };
  },

  // 2. Fetch stats summary across categories
  async fetchStatsSummary(
    apiUrl: string,
    token: string,
    employeeId?: string
  ): Promise<FollowupStatsSummary> {
    try {
      const baseQuery = employeeId ? `?limit=1&assignedEmployeeId=${employeeId}` : `?limit=1`;
      const [pendingRes, overdueRes, completedRes, allRes] = await Promise.all([
        fetch(`${apiUrl}/crm/followups/pending${baseQuery}`, { headers: authHeaders(token) }),
        fetch(`${apiUrl}/crm/followups/overdue${baseQuery}`, { headers: authHeaders(token) }),
        fetch(`${apiUrl}/crm/followups${baseQuery}&status=COMPLETED`, { headers: authHeaders(token) }),
        fetch(`${apiUrl}/crm/followups${baseQuery}`, { headers: authHeaders(token) }),
      ]);

      const [pJson, oJson, cJson, aJson] = await Promise.all([
        pendingRes.ok ? pendingRes.json() : { meta: { total: 0 } },
        overdueRes.ok ? overdueRes.json() : { meta: { total: 0 } },
        completedRes.ok ? completedRes.json() : { meta: { total: 0 } },
        allRes.ok ? allRes.json() : { meta: { total: 0 } },
      ]);

      return {
        pendingCount: pJson.meta?.total ?? 0,
        overdueCount: oJson.meta?.total ?? 0,
        completedCount: cJson.meta?.total ?? 0,
        allCount: aJson.meta?.total ?? 0,
      };
    } catch {
      return {
        pendingCount: 0,
        overdueCount: 0,
        completedCount: 0,
        allCount: 0,
      };
    }
  },

  // 3. Create a new Followup
  async createFollowup(
    apiUrl: string,
    token: string,
    payload: {
      leadId?: string;
      opportunityId?: string;
      assignedEmployeeId: string;
      dueAt: string;
      remarks?: string;
      outcome?: string;
    }
  ): Promise<CrmFollowup> {
    const res = await fetch(`${apiUrl}/crm/followups`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create follow-up');
    }

    const json = await res.json();
    return json.data;
  },

  // 4. Complete Followup (Supports REPEAT or ADVANCE)
  async completeFollowup(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      remarks?: string;
      intent?: 'REPEAT' | 'ADVANCE';
      nextDueAt?: string;
    }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/followups/${id}/complete`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to complete follow-up');
    }

    return res.json();
  },

  // 5. Reschedule Followup
  async rescheduleFollowup(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      dueAt: string;
      remarks?: string;
      assignedEmployeeId?: string;
    }
  ): Promise<CrmFollowup> {
    const res = await fetch(`${apiUrl}/crm/followups/${id}/reschedule`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to reschedule follow-up');
    }

    const json = await res.json();
    return json.data;
  },

  // 6. Cancel Followup
  async cancelFollowup(
    apiUrl: string,
    token: string,
    id: string,
    payload?: { remarks?: string }
  ): Promise<CrmFollowup> {
    const res = await fetch(`${apiUrl}/crm/followups/${id}/cancel`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload || {}),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to cancel follow-up');
    }

    const json = await res.json();
    return json.data;
  },

  // 6b. Update Followup (Status / Remarks)
  async updateFollowup(
    apiUrl: string,
    token: string,
    id: string,
    payload: { status?: string; remarks?: string }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/followups/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update follow-up');
    }

    return res.json();
  },

  // 7. Fetch Target Leads for Picker
  async fetchLeadsOptions(apiUrl: string, token: string): Promise<TargetOption[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/leads?limit=100`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((l: any) => ({
        id: l.id,
        label: l.name || l.companyName || l.displayId || 'Unnamed Lead',
        subLabel: l.companyName ? `${l.companyName} • ${l.status || 'Active'}` : l.status || 'Lead',
        type: 'LEAD',
      }));
    } catch {
      return [];
    }
  },

  // 8. Fetch Target Opportunities for Picker
  async fetchOpportunitiesOptions(apiUrl: string, token: string): Promise<TargetOption[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/opportunities?limit=100`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((o: any) => ({
        id: o.id,
        label: o.title || 'Untitled Opportunity',
        subLabel: o.stage?.name ? `${o.stage.name} • ${o.status || 'OPEN'}` : o.status || 'Deal',
        type: 'OPPORTUNITY',
      }));
    } catch {
      return [];
    }
  },

  // 9. Fetch Pipeline Stages for Bridge Advance Information
  async fetchStages(apiUrl: string, token: string): Promise<CrmStageInfo[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/stages`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  },
};

