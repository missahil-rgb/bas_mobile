// Breadcrumb: bas_mobile/src/services/crmContactService.ts

export interface CrmContact {
  id: string;
  firstName: string;
  lastName?: string;
  name?: string;
  gender?: string;
  phoneNumber?: string;
  alternatePhoneNumber?: string;
  emailId?: string;
  alternateEmailId?: string;
  designation?: string;
  department?: string;
  notes?: string;
  accountId?: string;
  clientId?: string;
  accountName?: string;
  clientName?: string;
  createdAt?: string;
  updatedAt?: string;

  account?: { id: string; name: string };
  client?: {
    id: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
  };
}

export interface ContactFilters {
  search?: string;
  gender?: string;
  accountId?: string;
  clientId?: string;
  page?: number;
  limit?: number;
}

export interface ContactStatsSummary {
  totalCount: number;
  withPhoneCount: number;
  withEmailCount: number;
  linkedEntityCount: number;
}

export interface CrmAccountOption {
  id: string;
  name: string;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

export const crmContactService = {
  // 1. Fetch contacts list
  async fetchContacts(
    apiUrl: string,
    token: string,
    filters: ContactFilters
  ): Promise<{ data: CrmContact[]; meta: { total: number; totalPages: number; page: number } }> {
    const params = new URLSearchParams();
    if (filters.page) params.append('page', String(filters.page));
    if (filters.limit) params.append('limit', String(filters.limit));
    if (filters.search) params.append('search', filters.search);
    if (filters.gender && filters.gender !== 'ALL') params.append('gender', filters.gender);
    if (filters.accountId) params.append('accountId', filters.accountId);
    if (filters.clientId) params.append('clientId', filters.clientId);

    const res = await fetch(`${apiUrl}/crm/contacts?${params.toString()}`, {
      headers: authHeaders(token),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch contacts (HTTP ${res.status})`);
    }

    const json = await res.json();
    let list: CrmContact[] = [];
    if (Array.isArray(json)) list = json;
    else if (Array.isArray(json.data)) list = json.data;
    else if (Array.isArray(json.data?.data)) list = json.data.data;
    else if (Array.isArray(json.contacts)) list = json.contacts;

    const meta = {
      total: json.meta?.total || json.meta?.totalRecords || list.length,
      totalPages:
        json.meta?.totalPages ||
        Math.ceil((json.meta?.total || list.length) / (filters.limit || 20)) ||
        1,
      page: json.meta?.page || filters.page || 1,
    };

    return { data: list, meta };
  },

  // 2. Get single contact
  async getContactById(apiUrl: string, token: string, id: string): Promise<CrmContact> {
    const res = await fetch(`${apiUrl}/crm/contacts/${id}`, {
      headers: authHeaders(token),
    });
    if (!res.ok) throw new Error(`Failed to load contact (HTTP ${res.status})`);
    const json = await res.json();
    return json.data || json;
  },

  // 3. Create contact
  async createContact(apiUrl: string, token: string, payload: Partial<CrmContact>): Promise<CrmContact> {
    const res = await fetch(`${apiUrl}/crm/contacts`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create contact (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // 4. Update contact
  async updateContact(
    apiUrl: string,
    token: string,
    id: string,
    payload: Partial<CrmContact>
  ): Promise<CrmContact> {
    const res = await fetch(`${apiUrl}/crm/contacts/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update contact (HTTP ${res.status})`);
    }
    const json = await res.json();
    return json.data || json;
  },

  // 5. Delete contact
  async deleteContact(apiUrl: string, token: string, id: string): Promise<void> {
    const res = await fetch(`${apiUrl}/crm/contacts/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete contact (HTTP ${res.status})`);
    }
  },

  // 6. Fetch Accounts for dropdown
  async fetchAccounts(apiUrl: string, token: string): Promise<CrmAccountOption[]> {
    try {
      const res = await fetch(`${apiUrl}/crm/accounts?limit=1000`, {
        headers: authHeaders(token),
      });
      if (!res.ok) return [];
      const json = await res.json();
      const list = Array.isArray(json) ? json : json.data || [];
      return list.map((a: any) => ({
        id: a.id,
        name: a.name || a.companyName || 'Unnamed Account',
      }));
    } catch {
      return [];
    }
  },

  // Calculate metrics
  calculateStats(contacts: CrmContact[]): ContactStatsSummary {
    let withPhoneCount = 0;
    let withEmailCount = 0;
    let linkedEntityCount = 0;

    for (const c of contacts) {
      if (c.phoneNumber && c.phoneNumber.trim()) withPhoneCount++;
      if (c.emailId && c.emailId.trim()) withEmailCount++;
      if (c.accountId || c.clientId || c.accountName || c.clientName) linkedEntityCount++;
    }

    return {
      totalCount: contacts.length,
      withPhoneCount,
      withEmailCount,
      linkedEntityCount,
    };
  },
};

