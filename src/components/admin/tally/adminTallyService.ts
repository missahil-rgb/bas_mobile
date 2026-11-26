// Breadcrumb: bas_mobile/src/components/admin/tally/adminTallyService.ts

import { authFetch } from '../../../utils/authFetch';

export interface TallyClient {
  id: string;
  _id?: string;
  name?: string;
  clientName?: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  emailId?: string;
  displayId?: string;
  isActive?: boolean;
}

export interface TallyConnection {
  id: string;
  _id?: string;
  clientId: string;
  client?: TallyClient;
  companyNames: string[];
  agentToken: string;
  isActive: boolean;
  lastSyncAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TallyStats {
  totalConnections: number;
  activeConnections: number;
  inactiveConnections: number;
  totalCompanies: number;
}

const cleanUrl = (apiUrl: string) => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const buildHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const parseJsonOrThrow = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const baseErr = json?.error || json?.message || `${fallbackMsg} (${res.status})`;
    const details = json?.details ? `: ${json.details}` : '';
    throw new Error(`${baseErr}${details}`);
  }

  return json;
};

const normalizeConnection = (raw: any): TallyConnection => ({
  id: raw?._id || raw?.id || '',
  _id: raw?._id,
  clientId: raw?.clientId || raw?.client?._id || raw?.client?.id || '',
  client: raw?.client
    ? {
        id: raw.client._id || raw.client.id || raw.clientId || '',
        _id: raw.client._id,
        name: raw.client.name,
        clientName: raw.client.clientName,
        companyName: raw.client.companyName,
        email: raw.client.email,
      }
    : undefined,
  companyNames: Array.isArray(raw?.companyNames)
    ? raw.companyNames.map((n: any) => String(n)).filter(Boolean)
    : [],
  agentToken: String(raw?.agentToken || ''),
  isActive: raw?.isActive !== false,
  lastSyncAt: raw?.lastSyncAt || null,
  createdAt: raw?.createdAt,
  updatedAt: raw?.updatedAt,
});

export const adminTallyService = {
  getClientDisplayName(client?: Partial<TallyClient> | null): string {
    if (!client) return 'Unknown Client';
    if (client.clientName && client.clientName !== 'Unknown Client') {
      return client.clientName;
    }
    if (client.name && client.name !== 'Unknown Client') {
      return client.name;
    }
    const person = `${client.firstName || ''} ${client.lastName || ''}`.trim();
    if (person && client.companyName) {
      return `${person} (${client.companyName})`;
    }
    return (
      person ||
      client.companyName ||
      client.clientName ||
      client.name ||
      client.email ||
      client.emailId ||
      'Unknown Client'
    );
  },

  maskToken(tokenStr?: string | null): string {
    if (!tokenStr) return '—';
    const clean = String(tokenStr);
    if (clean.length <= 10) return '••••••••';
    return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
  },

  formatLastSync(dateStr?: string | null): string {
    if (!dateStr) return 'Never synced';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Never synced';

    const diffMs = Date.now() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;

    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  },

  calculateStats(connections: TallyConnection[]): TallyStats {
    let activeConnections = 0;
    let totalCompanies = 0;
    connections.forEach((c) => {
      if (c.isActive) activeConnections += 1;
      totalCompanies += c.companyNames?.length || 0;
    });
    return {
      totalConnections: connections.length,
      activeConnections,
      inactiveConnections: connections.length - activeConnections,
      totalCompanies,
    };
  },

  async getConnections(
    apiUrl: string,
    token: string | null,
    clientId?: string
  ): Promise<TallyConnection[]> {
    const query = clientId
      ? `?clientId=${encodeURIComponent(clientId)}&_t=${Date.now()}`
      : `?_t=${Date.now()}`;
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/tally/connections${query}`,
      {
        method: 'GET',
        headers: buildHeaders(token),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to fetch Tally connections');
    const raw = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];
    return raw.map(normalizeConnection);
  },

  async getClients(apiUrl: string, token: string | null): Promise<TallyClient[]> {
    try {
      const res = await authFetch(
        `${cleanUrl(apiUrl)}/clients?limit=10000&_t=${Date.now()}`,
        {
          method: 'GET',
          headers: buildHeaders(token),
        }
      );
      if (!res.ok) return [];
      const json = await res.json();
      const raw = Array.isArray(json)
        ? json
        : Array.isArray(json?.clients)
        ? json.clients
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.data?.data)
        ? json.data.data
        : Array.isArray(json?.items)
        ? json.items
        : Array.isArray(json?.results)
        ? json.results
        : [];
      return raw.map((c: any) => ({
        id: String(c._id || c.id || ''),
        _id: c._id ? String(c._id) : undefined,
        name: c.name,
        clientName: c.clientName,
        companyName: c.companyName,
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email || c.emailId,
        emailId: c.emailId,
        displayId: c.displayId,
        isActive: c.isActive,
      }));
    } catch {
      return [];
    }
  },

  async createConnection(
    apiUrl: string,
    token: string | null,
    payload: { clientId?: string; companyNames: string[]; isActive: boolean }
  ): Promise<{ connection: TallyConnection; agentToken: string; message?: string }> {
    const res = await authFetch(`${cleanUrl(apiUrl)}/tally/connections`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create Tally connection');
    const connection = normalizeConnection(json?.data || json);
    const agentToken = String(
      json?.agentToken || connection.agentToken || ''
    );
    return {
      connection: { ...connection, agentToken },
      agentToken,
      message: json?.message,
    };
  },

  async updateConnection(
    apiUrl: string,
    token: string | null,
    id: string,
    payload: { companyNames: string[]; isActive: boolean }
  ): Promise<TallyConnection> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/tally/connections/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        headers: buildHeaders(token),
        body: JSON.stringify(payload),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to update Tally connection');
    return normalizeConnection(json?.data || json);
  },

  async deleteConnection(
    apiUrl: string,
    token: string | null,
    id: string
  ): Promise<void> {
    const res = await authFetch(
      `${cleanUrl(apiUrl)}/tally/connections/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: buildHeaders(token),
      }
    );
    await parseJsonOrThrow(res, 'Failed to delete Tally connection');
  },
};

