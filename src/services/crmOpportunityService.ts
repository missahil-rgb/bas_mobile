import { Brand } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/services/crmOpportunityService.ts

export type OpportunityStatus = 'OPEN' | 'WON' | 'LOST';

export interface CrmStage {
  id: string;
  name: string;
  orderIndex?: number;
  color?: string;
  pipelineId?: string;
}

export interface CrmPipeline {
  id: string;
  name: string;
  isDefault?: boolean;
  stages?: CrmStage[];
}

export interface CrmLostReason {
  id: string;
  name: string;
  code?: string;
  isActive?: boolean;
}

export interface CrmOpportunity {
  id: string;
  displayId?: string;
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  status: OpportunityStatus;
  expectedCloseDate?: string;
  probability?: number;
  pipelineId?: string;
  stageId?: string;
  ownerEmployeeId: string;
  departmentId?: string;
  leadId?: string;
  accountId?: string;
  contactId?: string;
  clientId?: string;
  clientType?: 'NBD' | 'CRR-CRR' | 'CRR-NBD' | string;
  lostReasonId?: string;
  remarks?: string;
  createdAt?: string;
  updatedAt?: string;

  // Populated relations
  pipeline?: { id: string; name: string };
  stage?: { id: string; name: string; color?: string };
  client?: {
    id: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
    emailId?: string;
    phoneNumber?: string;
  };
  lead?: {
    id: string;
    name?: string;
    companyName?: string;
    phoneNumber?: string;
    emailId?: string;
  };
  account?: { id: string; name?: string };
  lostReason?: { id: string; name?: string };
  owner?: { id: string; firstName?: string; lastName?: string };
}

export interface OpportunityFilters {
  search?: string;
  status?: string;
  pipelineId?: string;
  stageId?: string;
  ownerEmployeeId?: string;
  page?: number;
  limit?: number;
}

export interface OpportunityStatsSummary {
  totalCount: number;
  totalValue: number;
  openCount: number;
  openValue: number;
  wonCount: number;
  wonValue: number;
  lostCount: number;
  lostValue: number;
  winRate: number;
}

export const FALLBACK_PIPELINE_STAGES: CrmStage[] = [
  { id: 'stg-1', name: 'Lead In', orderIndex: 1, color: '#3b82f6' },
  { id: 'stg-2', name: 'Contact Made', orderIndex: 2, color: '#6366f1' },
  { id: 'stg-3', name: 'Needs Defined', orderIndex: 3, color: '#8b5cf6' },
  { id: 'stg-4', name: 'Proposal Sent', orderIndex: 4, color: '#f59e0b' },
  { id: 'stg-5', name: 'In Negotiation', orderIndex: 5, color: Brand.orange },
  { id: 'stg-6', name: 'Final Review', orderIndex: 6, color: '#10b981' },
];

export const FALLBACK_LOST_REASONS: CrmLostReason[] = [
  { id: 'lr-1', name: 'Price Too High' },
  { id: 'lr-2', name: 'Competitor Chosen' },
  { id: 'lr-3', name: 'Project Cancelled / Postponed' },
  { id: 'lr-4', name: 'Features / Scope Mismatch' },
  { id: 'lr-5', name: 'No Budget / Unresponsive' },
];

export const CLIENT_TYPE_OPTIONS = [
  { value: 'NBD', label: 'New Business Development' },
  { value: 'CRR-CRR', label: 'Current Recurring / Repeat' },
  { value: 'CRR-NBD', label: 'Current Recurring & NBD' },
];

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmOpportunityService = {
  // 1. Fetch opportunities with filters
  async fetchOpportunities(
    apiUrl: string,
    token: string,
    filters: OpportunityFilters
  ): Promise<{ data: CrmOpportunity[]; meta: { total: number; totalPages: number; page: number } }> {
    const params = new URLSearchParams();
    if (filters.page) params.append('page', String(filters.page));
    if (filters.limit) params.append('limit', String(filters.limit));
    if (filters.search) params.append('search', filters.search);
    if (filters.status && filters.status !== 'ALL') params.append('status', filters.status);
    if (filters.pipelineId && filters.pipelineId !== 'ALL') params.append('pipelineId', filters.pipelineId);
    if (filters.stageId && filters.stageId !== 'ALL') params.append('stageId', filters.stageId);
    if (filters.ownerEmployeeId) params.append('ownerEmployeeId', filters.ownerEmployeeId);

    const res = await fetch(`${apiUrl}/crm/opportunities?${params.toString()}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch opportunities (HTTP ${res.status})`);
    }

    const json = await res.json();
    let list: CrmOpportunity[] = [];
    if (Array.isArray(json)) list = json;
    else if (Array.isArray(json.data)) list = json.data;
    else if (Array.isArray(json.data?.data)) list = json.data.data;
    else if (Array.isArray(json.opportunities)) list = json.opportunities;

    const meta = {
      total: json.meta?.total || json.meta?.totalRecords || list.length,
      totalPages: json.meta?.totalPages || Math.ceil((json.meta?.total || list.length) / (filters.limit || 20)) || 1,
      page: json.meta?.page || filters.page || 1,
    };

    return { data: list, meta };
  },

  // 2. Get single opportunity
  async getOpportunityById(apiUrl: string, token: string, id: string): Promise<CrmOpportunity> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) throw new Error(`Failed to load deal (HTTP ${res.status})`);
    const json = await res.json();
    return json.data || json;
  },

  // 3. Create opportunity
  async createOpportunity(apiUrl: string, token: string, payload: Partial<CrmOpportunity>): Promise<CrmOpportunity> {
    const res = await fetch(`${apiUrl}/crm/opportunities`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create opportunity (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // 4. Update opportunity
  async updateOpportunity(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<CrmOpportunity>
  ): Promise<CrmOpportunity> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update opportunity (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // 5. Change stage
  async changeStage(
    apiUrl: string,
    token: string,
    id: string,
    stageId: string,
    pipelineId?: string,
    timelineRemark?: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}/stage`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ stageId, pipelineId, timelineRemark }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to change stage (HTTP ${res.status})`);
    }
    return res.json();
  },

  // 6. Close opportunity (WON or LOST)
  async closeOpportunity(
    apiUrl: string,
    token: string,
    id: string,
    payload: { status: 'WON' | 'LOST'; lostReasonId?: string; remarks?: string }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}/close`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to close opportunity (HTTP ${res.status})`);
    }
    return res.json();
  },

  // 7. Convert WON deal to Client
  async convertToClient(apiUrl: string, token: string, id: string, payload?: any): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}/convert-to-client`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to convert to client (HTTP ${res.status})`);
    }
    return res.json();
  },

  // 8. Delete opportunity
  async deleteOpportunity(apiUrl: string, token: string, id: string): Promise<void> {
    const res = await fetch(`${apiUrl}/crm/opportunities/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete opportunity (HTTP ${res.status})`);
    }
  },

  // 9. Fetch pipelines & stages
  async fetchPipelines(apiUrl: string, token: string): Promise<CrmPipeline[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/pipelines`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : json.data || [];
    } catch {
      return [];
    }
  },

  async fetchStages(apiUrl: string, token: string, pipelineId?: string): Promise<CrmStage[]> {
    try {
      const url = pipelineId
        ? `${apiUrl}/crm/config/stages?pipelineId=${pipelineId}`
        : `${apiUrl}/crm/config/stages`;
      const res = await fetch(url, { headers: authHeaders(token) });
      if (!res.ok) return FALLBACK_PIPELINE_STAGES;
      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      return list.length > 0 ? list : FALLBACK_PIPELINE_STAGES;
    } catch {
      return FALLBACK_PIPELINE_STAGES;
    }
  },

  // 10. Fetch lost reasons
  async fetchLostReasons(apiUrl: string, token: string): Promise<CrmLostReason[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/lost-reasons`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return FALLBACK_LOST_REASONS;
      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      return list.length > 0 ? list : FALLBACK_LOST_REASONS;
    } catch {
      return FALLBACK_LOST_REASONS;
    }
  },

  // 11. Fetch Timeline / Transfer & Activity History for Opportunity
  async fetchTimeline(
    apiUrl: string,
    token: string,
    opportunityId: string
  ): Promise<any[]> {
    try {
      const res = await fetch(
        `${apiUrl}/crm/timeline?entityType=OPPORTUNITY&entityId=${opportunityId}`,
        {
          headers: authHeaders(token),
        }
      );
      if (!res.ok) return [];
      const json = await res.json();
      if (Array.isArray(json)) return json;
      if (Array.isArray(json.data)) return json.data;
      if (Array.isArray(json.data?.data)) return json.data.data;
      return [];
    } catch {
      return [];
    }
  },

  // Helpers: Currency formatting
  formatCurrency(amount?: number | string): string {
    const val = Number(amount) || 0;
    return `₹ ${val.toLocaleString('en-IN')}`;
  },

  // Helpers: Status themes
  getStatusTheme(status?: string) {
    switch (status) {
      case 'WON':
        return {
          bg: 'rgba(16, 185, 129, 0.12)',
          color: '#10b981',
          border: 'rgba(16, 185, 129, 0.3)',
          label: 'Closed Won',
        };
      case 'LOST':
        return {
          bg: 'rgba(239, 68, 68, 0.12)',
          color: '#ef4444',
          border: 'rgba(239, 68, 68, 0.3)',
          label: 'Closed Lost',
        };
      case 'OPEN':
      default:
        return {
          bg: 'rgba(59, 130, 246, 0.12)',
          color: '#3b82f6',
          border: 'rgba(59, 130, 246, 0.3)',
          label: 'Active Open',
        };
    }
  },

  // Calculate metrics
  calculateStats(opportunities: CrmOpportunity[]): OpportunityStatsSummary {
    let totalCount = 0;
    let totalValue = 0;
    let openCount = 0;
    let openValue = 0;
    let wonCount = 0;
    let wonValue = 0;
    let lostCount = 0;
    let lostValue = 0;

    for (const opp of opportunities) {
      totalCount++;
      const val = Number(opp.amount) || 0;
      totalValue += val;

      if (opp.status === 'WON') {
        wonCount++;
        wonValue += val;
      } else if (opp.status === 'LOST') {
        lostCount++;
        lostValue += val;
      } else {
        openCount++;
        openValue += val;
      }
    }

    const closedTotal = wonCount + lostCount;
    const winRate = closedTotal > 0 ? Math.round((wonCount / closedTotal) * 100) : 0;

    return {
      totalCount,
      totalValue,
      openCount,
      openValue,
      wonCount,
      wonValue,
      lostCount,
      lostValue,
      winRate,
    };
  },
};

