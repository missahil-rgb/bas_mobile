// Breadcrumb: bas_mobile/src/services/consumerDelegationService.ts

export interface DelegationField {
  name: string;
  key: string;
  type: 'TEXT' | 'NUMBER' | 'DATE' | 'FILE' | 'DROPDOWN' | 'BOOLEAN';
  required: boolean;
  options?: string[];
  order: number;
}

export interface ConsumerSheet {
  id: string;
  name: string;
  description?: string;
  fields: DelegationField[];
  createdAt: string;
  isActive: boolean;
  allowedConsumers?: { id: string; companyName?: string; firstName?: string; lastName?: string }[];
}

export interface ConsumerDelegation {
  id: string;
  title: string;
  description?: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status:
    | 'PENDING'
    | 'IN_PROGRESS'
    | 'SUBMITTED'
    | 'COMPLETED'
    | 'RETURNED'
    | 'CANCELLED';
  startDate: string;
  dueDate: string;
  assignee?: {
    id: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
    email?: string;
  };
  assigneeId?: string;
  assignor?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  assignorId?: string;
  sheetId?: string;
  sheet?: ConsumerSheet;
  customData?: Record<string, any>;
  createdAt: string;
  completedAt?: string;
}

export interface ClientItem {
  id: string;
  displayId?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  emailId?: string;
  phoneNumber?: string;
}

export interface CreateDelegationPayload {
  title: string;
  description?: string;
  priority: string;
  assigneeId: string;
  dueDate: string;
  sheetId?: string;
  customData?: any;
}

export interface CreateSheetPayload {
  name: string;
  description?: string;
  allowedConsumerIds?: string[];
  fields: {
    name: string;
    key?: string;
    type: string;
    required: boolean;
    options?: string[];
    order: number;
  }[];
}

const getHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const consumerDelegationService = {
  // 1. Fetch all delegations
  getAllDelegations: async (apiUrl: string, token: string): Promise<ConsumerDelegation[]> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/all`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      if (res.status === 429) return [];
      throw new Error(`Failed to fetch client delegations: ${res.status}`);
    }
    const json = await res.json();
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json)) return json;
    return [];
  },

  // 2. Fetch all sheets / templates
  getAllSheets: async (apiUrl: string, token: string): Promise<ConsumerSheet[]> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/sheets`, {
      headers: getHeaders(token),
    });
    if (!res.ok) {
      if (res.status === 429) return [];
      throw new Error(`Failed to fetch client sheets: ${res.status}`);
    }
    const json = await res.json();
    if (Array.isArray(json?.data)) return json.data;
    if (Array.isArray(json)) return json;
    return [];
  },

  // 3. Fetch all clients
  getAllClients: async (apiUrl: string, token: string): Promise<ClientItem[]> => {
    try {
      const res = await fetch(`${apiUrl}/clients?limit=10000`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      if (Array.isArray(json)) return json;
      if (Array.isArray(json?.data)) return json.data;
      if (Array.isArray(json?.data?.data)) return json.data.data;
      if (Array.isArray(json?.clients)) return json.clients;
      return [];
    } catch (e) {
      console.warn('Failed to load clients for delegation:', e);
      return [];
    }
  },

  // 4. Create new delegation
  createDelegation: async (
    apiUrl: string,
    token: string,
    data: CreateDelegationPayload
  ): Promise<ConsumerDelegation> => {
    const res = await fetch(`${apiUrl}/consumer/delegations`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || json.message || 'Failed to create client delegation');
    }
    return json;
  },

  // 5. Delete delegation
  deleteDelegation: async (apiUrl: string, token: string, id: string): Promise<void> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/${id}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || json.message || 'Failed to delete delegation');
    }
  },

  // 6. Verify (Approve / Return) delegation submission
  verifyDelegation: async (
    apiUrl: string,
    token: string,
    id: string,
    approved: boolean,
    feedback?: string
  ): Promise<void> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/${id}/verify`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify({ approved, feedback }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || json.message || 'Failed to verify delegation');
    }
  },

  // 7. Create Sheet Template
  createSheet: async (
    apiUrl: string,
    token: string,
    data: CreateSheetPayload
  ): Promise<ConsumerSheet> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/sheets`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || json.message || 'Failed to create template sheet');
    }
    return json;
  },

  // 8. Delete Sheet Template
  deleteSheet: async (apiUrl: string, token: string, id: string): Promise<void> => {
    const res = await fetch(`${apiUrl}/consumer/delegations/sheets/${id}`, {
      method: 'DELETE',
      headers: getHeaders(token),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || json.message || 'Failed to delete template');
    }
  },

  // 9. Fetch Delegation Activity Logs
  getDelegationLogs: async (apiUrl: string, token: string, id: string): Promise<any[]> => {
    try {
      const res = await fetch(`${apiUrl}/consumer/delegations/${id}/logs`, {
        headers: getHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json) ? json : json?.data || [];
    } catch {
      return [];
    }
  },
};

