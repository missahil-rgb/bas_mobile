import { Brand, primaryAlpha } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/services/crmLeadService.ts

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'DISQUALIFIED' | 'CONVERTED';

export interface CrmLead {
  id: string;
  name: string;
  companyName?: string;
  phoneNumber?: string;
  emailId?: string;
  city?: string;
  state?: string;
  country?: string;
  status: LeadStatus;
  priority?: string;
  notes?: string;
  sourceId?: string;
  crmLeadSourceId?: string;
  ownerEmployeeId?: string;
  departmentId?: string;
  accountId?: string;
  clientId?: string;
  createdAt: string;
  updatedAt?: string;
  ownerName?: string;
  sourceName?: string;
  displayId?: string;
  followupCount?: number;
  source?: { id: string; name: string };
  ownerEmployee?: {
    id: string;
    firstName?: string;
    lastName?: string;
    designation?: string;
  };
}

export interface LeadFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sourceId?: string;
  ownerEmployeeId?: string;
}

export interface LeadSource {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface LeadStatsSummary {
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  disqualified: number;
  converted: number;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmLeadService = {
  // Fetch leads with query filters
  async fetchLeads(
    apiUrl: string,
    token: string,
    filters: LeadFilters
  ): Promise<{
    data: CrmLead[];
    meta: { total: number; totalPages: number; page: number; limit: number };
  }> {
    const params = new URLSearchParams();
    if (filters.page) params.append('page', String(filters.page));
    if (filters.limit) params.append('limit', String(filters.limit));
    if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
    if (filters.status && filters.status !== 'ALL') params.append('status', filters.status);
    if (filters.sourceId) params.append('sourceId', filters.sourceId);
    if (filters.ownerEmployeeId) params.append('ownerEmployeeId', filters.ownerEmployeeId);

    const res = await fetch(`${apiUrl}/crm/leads?${params.toString()}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch leads (HTTP ${res.status})`);
    }

    const json = await res.json();
    const list = Array.isArray(json) ? json : json.data || [];
    const meta = json.meta || {
      total: list.length,
      totalPages: 1,
      page: filters.page || 1,
      limit: filters.limit || 20,
    };

    return { data: list, meta };
  },

  // Get single lead details
  async getLeadById(apiUrl: string, token: string, id: string): Promise<CrmLead> {
    const res = await fetch(`${apiUrl}/crm/leads/${id}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) {
      throw new Error(`Failed to load lead details (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // Create lead
  async createLead(apiUrl: string, token: string, payload: Partial<CrmLead>): Promise<CrmLead> {
    const res = await fetch(`${apiUrl}/crm/leads`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create lead (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // Update lead
  async updateLead(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<CrmLead>
  ): Promise<CrmLead> {
    const res = await fetch(`${apiUrl}/crm/leads/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update lead (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // Qualify lead
  async qualifyLead(
    apiUrl: string,
    token: string,
    id: string,
    payload: { ownerEmployeeId?: string; remarks?: string; notes?: string }
  ): Promise<any> {
    const bodyPayload = {
      ...payload,
      notes: payload.notes || payload.remarks || '',
      remarks: payload.remarks || payload.notes || '',
    };
    const res = await fetch(`${apiUrl}/crm/leads/${id}/qualify`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(bodyPayload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to qualify lead (HTTP ${res.status})`);
    }
    return res.json();
  },

  // Disqualify lead
  async disqualifyLead(
    apiUrl: string,
    token: string,
    id: string,
    payload: {
      reason: string;
      disqualifiedById: string;
      disqualifiedByName: string;
      disqualifiedByDesignation: string;
    }
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/leads/${id}/disqualify`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to disqualify lead (HTTP ${res.status})`);
    }
    return res.json();
  },

  // Convert lead
  async convertLead(apiUrl: string, token: string, id: string, payload: any): Promise<any> {
    const res = await fetch(`${apiUrl}/crm/leads/${id}/convert`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to convert lead (HTTP ${res.status})`);
    }
    return res.json();
  },

  // Delete lead
  async deleteLead(apiUrl: string, token: string, id: string): Promise<void> {
    const res = await fetch(`${apiUrl}/crm/leads/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete lead (HTTP ${res.status})`);
    }
  },

  // Fetch lead sources
  async fetchLeadSources(apiUrl: string, token: string): Promise<LeadSource[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/lead-sources`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      const active = list.filter((s: any) => s.isActive !== false);
      return active;
    } catch {
      return [];
    }
  },

  // Fetch pre-conversion questions
  async fetchPreConversionQuestions(apiUrl: string, token: string): Promise<any[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/config/pre-conversion-questions`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : json.data || [];
    } catch {
      return [];
    }
  },

  // Fetch pipelines
  async fetchPipelines(apiUrl: string, token: string): Promise<any[]> {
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

  // Fetch stages
  async fetchStages(apiUrl: string, token: string, pipelineId?: string): Promise<any[]> {
    try {
      const url = pipelineId
        ? `${apiUrl}/crm/config/stages?pipelineId=${encodeURIComponent(pipelineId)}`
        : `${apiUrl}/crm/config/stages`;
      const res = await fetch(url, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : json.data || [];
    } catch {
      return [];
    }
  },

  // Helper: Status visual theme
  getStatusTheme(status: string) {
    switch (status) {
      case 'NEW':
        return {
          label: 'New',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.25)',
        };
      case 'CONTACTED':
        return {
          label: 'Contacted',
          color: '#a855f7',
          bg: 'rgba(168, 85, 247, 0.12)',
          border: 'rgba(168, 85, 247, 0.25)',
        };
      case 'QUALIFIED':
        return {
          label: 'Qualified',
          color: Brand.orange,
          bg: primaryAlpha(0.12),
          border: primaryAlpha(0.25),
        };
      case 'DISQUALIFIED':
        return {
          label: 'Disqualified',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.25)',
        };
      case 'CONVERTED':
        return {
          label: 'Converted',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.25)',
        };
      default:
        return {
          label: status || 'Unknown',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.25)',
        };
    }
  },

  // Helper: Relative date display
  formatDate(dateStr?: string): string {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  },
};

export const FALLBACK_LEAD_SOURCES: LeadSource[] = [];

