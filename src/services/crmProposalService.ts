// Breadcrumb: bas_mobile/src/services/crmProposalService.ts

import { uploadMultipart } from '../utils/uploadHelper';

export type ProposalStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CLOSED';

export interface CrmProposalRequest {
  id: string;
  requestNo?: string;
  subject: string;
  details?: string;
  status: ProposalStatus;
  dueAt?: string;
  closedAt?: string;
  attachmentUrl?: string;

  leadId?: string;
  opportunityId?: string;
  accountId?: string;
  contactId?: string;
  requestedByEmployeeId?: string;
  assignedToEmployeeId?: string;

  requestedByEmployeeName?: string;
  assignedToEmployeeName?: string;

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
  };
  account?: {
    id: string;
    name?: string;
  };
  contact?: {
    id: string;
    firstName?: string;
    lastName?: string;
    emailId?: string;
  };

  createdAt: string;
  updatedAt: string;
}

export type ProposalTabKey = 'ACTIVE' | 'PENDING_REVIEW' | 'MY_REQUESTS' | 'COMPLETED' | 'ALL';

export interface ProposalTabCounts {
  ACTIVE: number;
  PENDING_REVIEW: number;
  MY_REQUESTS: number;
  COMPLETED: number;
  ALL: number;
}

export interface ProposalFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateProposalPayload {
  subject: string;
  details?: string;
  dueAt?: string | null;
  opportunityId?: string | null;
  leadId?: string | null;
  assignedToEmployeeId?: string | null;
  requestedByEmployeeId?: string | null;
}

export interface ProcessProposalActionPayload {
  status: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED';
  details: string;
  attachmentFile?: {
    uri: string;
    name: string;
    type?: string;
    size?: number;
  } | null;
}

export interface DropdownItem {
  id: string;
  label: string;
  subLabel?: string;
}

export interface EmployeeLiteItem {
  id: string;
  name: string;
  designation?: string;
  department?: string;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmProposalService = {
  // 1. Fetch Proposals strictly according to active tab
  async fetchProposals(
    apiUrl: string,
    token: string,
    tab: ProposalTabKey,
    employeeId: string,
    params: ProposalFilterParams
  ): Promise<{ data: CrmProposalRequest[]; meta: { total: number; totalPages: number; page: number; limit: number } }> {
    const query = new URLSearchParams();
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    if (tab === 'MY_REQUESTS') {
      if (employeeId) query.append('requestedByEmployeeId', employeeId);
    } else {
      if (employeeId) query.append('assignedToEmployeeId', employeeId);
      if (tab === 'ACTIVE') {
        query.append('status', 'IN_PROGRESS,REJECTED');
      } else if (tab === 'PENDING_REVIEW') {
        query.append('status', 'PENDING_REVIEW');
      } else if (tab === 'COMPLETED') {
        query.append('status', 'COMPLETED,CLOSED,CANCELLED');
      }
      // 'ALL' does not append a status query
    }

    const res = await fetch(`${apiUrl}/crm/proposal-requests?${query.toString()}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch proposal requests');
    }

    const json = await res.json();
    return {
      data: json.data || [],
      meta: {
        total: json.meta?.total || (json.data ? json.data.length : 0),
        totalPages: json.meta?.totalPages || 1,
        page: json.meta?.page || params.page || 1,
        limit: json.meta?.limit || params.limit || 20,
      },
    };
  },

  // 2. Fetch Tab Counts concurrently
  async fetchTabCounts(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<ProposalTabCounts> {
    if (!employeeId) {
      return { ACTIVE: 0, PENDING_REVIEW: 0, MY_REQUESTS: 0, COMPLETED: 0, ALL: 0 };
    }

    try {
      const headers = authHeaders(token);
      const [activeRes, pendingRes, myReqRes, compRes, allRes] = await Promise.all([
        fetch(`${apiUrl}/crm/proposal-requests?assignedToEmployeeId=${employeeId}&status=IN_PROGRESS,REJECTED&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/proposal-requests?assignedToEmployeeId=${employeeId}&status=PENDING_REVIEW&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/proposal-requests?requestedByEmployeeId=${employeeId}&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/proposal-requests?assignedToEmployeeId=${employeeId}&status=COMPLETED,CLOSED,CANCELLED&limit=1`, { headers }),
        fetch(`${apiUrl}/crm/proposal-requests?assignedToEmployeeId=${employeeId}&limit=1`, { headers }),
      ]);

      const [activeJson, pendingJson, myReqJson, compJson, allJson] = await Promise.all([
        activeRes.ok ? activeRes.json() : { meta: { total: 0 } },
        pendingRes.ok ? pendingRes.json() : { meta: { total: 0 } },
        myReqRes.ok ? myReqRes.json() : { meta: { total: 0 } },
        compRes.ok ? compRes.json() : { meta: { total: 0 } },
        allRes.ok ? allRes.json() : { meta: { total: 0 } },
      ]);

      return {
        ACTIVE: activeJson.meta?.total ?? 0,
        PENDING_REVIEW: pendingJson.meta?.total ?? 0,
        MY_REQUESTS: myReqJson.meta?.total ?? 0,
        COMPLETED: compJson.meta?.total ?? 0,
        ALL: allJson.meta?.total ?? 0,
      };
    } catch {
      return { ACTIVE: 0, PENDING_REVIEW: 0, MY_REQUESTS: 0, COMPLETED: 0, ALL: 0 };
    }
  },

  // 3. Create Proposal Request
  async createProposal(
    apiUrl: string,
    token: string,
    payload: CreateProposalPayload
  ): Promise<CrmProposalRequest> {
    const res = await fetch(`${apiUrl}/crm/proposal-requests`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create proposal request');
    }

    const json = await res.json();
    return json.data;
  },

  // 4. Process Action (Submit / Approve / Reject)
  async processAction(
    apiUrl: string,
    token: string,
    proposalId: string,
    payload: ProcessProposalActionPayload
  ): Promise<CrmProposalRequest> {
    if (payload.attachmentFile) {
      const json = await uploadMultipart<{ data: CrmProposalRequest }>({
        url: `${apiUrl}/crm/proposal-requests/${proposalId}`,
        method: 'PATCH',
        token,
        fileFieldName: 'attachment',
        file: payload.attachmentFile,
        fields: {
          status: payload.status,
          details: payload.details,
        },
      });
      return json.data;
    } else {
      const res = await fetch(`${apiUrl}/crm/proposal-requests/${proposalId}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          status: payload.status,
          details: payload.details,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to process proposal action');
      }

      const json = await res.json();
      return json.data;
    }
  },

  // 5. Delete Proposal Request
  async deleteProposal(
    apiUrl: string,
    token: string,
    proposalId: string
  ): Promise<void> {
    const res = await fetch(`${apiUrl}/crm/proposal-requests/${proposalId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete proposal request');
    }
  },

  // 6. Fetch Leads Dropdown options
  async fetchLeadsOptions(apiUrl: string, token: string): Promise<DropdownItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/leads?limit=150`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((l: any) => ({
        id: l.id,
        label: l.name || 'Unnamed Lead',
        subLabel: l.companyName || l.phone || l.displayId,
      }));
    } catch {
      return [];
    }
  },

  // 7. Fetch Opportunities Dropdown options
  async fetchOpportunitiesOptions(apiUrl: string, token: string): Promise<DropdownItem[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/opportunities?limit=150`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = json.data || [];
      return list.map((o: any) => ({
        id: o.id,
        label: o.title || 'Untitled Opportunity',
        subLabel: o.stage?.name || (o.value ? `Value: ₹${Number(o.value).toLocaleString()}` : undefined),
      }));
    } catch {
      return [];
    }
  },

  // 8. Fetch Employees Dropdown options
  async fetchEmployeesOptions(apiUrl: string, token: string): Promise<EmployeeLiteItem[]> {
    try {
      // First try /employees/list
      const resList = await fetch(`${apiUrl}/employees/list`, {
        headers: authHeaders(token),
      });
      if (resList.ok) {
        const json = await resList.json();
        const list = Array.isArray(json) ? json : json.data || json.employees || [];
        return list.map((e: any) => ({
          id: e.id || e.employeeId || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
          designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
          department: typeof e.department === 'object' ? e.department?.name : e.department,
        }));
      }

      // Then try lite endpoint
      const resLite = await fetch(`${apiUrl}/employees/lite`, {
        headers: authHeaders(token),
      });
      if (resLite.ok) {
        const json = await resLite.json();
        const list = Array.isArray(json) ? json : json.data || json.employees || [];
        return list.map((e: any) => ({
          id: e.id || e.employeeId || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
          designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
          department: typeof e.department === 'object' ? e.department?.name : e.department,
        }));
      }

      // Fallback to /employees
      const resFull = await fetch(`${apiUrl}/employees?limit=200`, {
        headers: authHeaders(token),
      });
      if (!resFull.ok) return [];
      const jsonFull = await resFull.json();
      const list = Array.isArray(jsonFull) ? jsonFull : jsonFull.data || jsonFull.employees || [];
      return list.map((e: any) => ({
        id: e.id || e.employeeId || '',
        name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
        designation: typeof e.designation === 'object' ? e.designation?.title || e.designation?.name : e.designation || e.role,
        department: typeof e.department === 'object' ? e.department?.name : e.department,
      }));
    } catch {
      return [];
    }
  },
};

