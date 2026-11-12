// Breadcrumb: bas_mobile/src/components/staff/asset/assetService.ts

export type AssetCategory =
  | 'IT_HARDWARE'
  | 'FURNITURE'
  | 'OFFICE_EQUIPMENT'
  | 'SOFTWARE_LICENSE'
  | 'VEHICLE'
  | 'OTHER'
  | string;

export type AssetStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'UNDER_REPAIR'
  | 'UNDER_MAINTENANCE'
  | 'SCRAPPED'
  | string;

export interface AssetHolder {
  id?: string;
  firstName?: string;
  lastName?: string;
}

export interface Asset {
  id: string;
  name: string;
  assetCode: string;
  category: AssetCategory;
  status: AssetStatus;
  brand?: string;
  model?: string;
  serialNumber?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  image?: string;
  currentHolderId?: string;
  currentHolder?: AssetHolder;
  assignedBy?: { username?: string };
  createdAt?: string;
  updatedAt?: string;
}

export interface AssetRequestItem {
  id: string;
  category: string;
  reason: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  createdAt: string;
  adminComment?: string;
}

export interface AssetStats {
  totalAssigned: number;
  underRepairCount: number;
  requestsCount: number;
}

export const ASSET_CATEGORY_LABELS: Record<string, string> = {
  IT_HARDWARE: 'IT Hardware & Laptops',
  FURNITURE: 'Furniture & Fixtures',
  OFFICE_EQUIPMENT: 'Office Equipment',
  SOFTWARE_LICENSE: 'Software & Cloud Licenses',
  VEHICLE: 'Vehicles',
  OTHER: 'Other Assets',
};

export const assetService = {
  // Fetch assets assigned to employee
  async fetchMyAssets(apiUrl: string, token: string, employeeId?: string): Promise<Asset[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const query = employeeId ? `?employeeId=${employeeId}` : '';
    const res = await fetch(`${cleanUrl}/assets${query}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      if (res.status === 403) throw new Error('PERMISSION_DENIED');
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch assets (${res.status})`);
    }

    const json = await res.json();
    return json.data || (Array.isArray(json) ? json : []);
  },

  // Fetch employee's asset requests
  async fetchMyRequests(apiUrl: string, token: string): Promise<AssetRequestItem[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/assets/requests/my-requests`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        return json.data || (Array.isArray(json) ? json : []);
      }
    } catch (err) {
      console.warn('Failed to fetch asset requests:', err);
    }
    return [];
  },

  // Submit request for new asset
  async submitAssetRequest(
    apiUrl: string,
    token: string,
    payload: { category: string; reason: string; priority: string }
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/requests/submit`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to submit asset request (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Report maintenance/repair issue on an asset
  async reportIssue(
    apiUrl: string,
    token: string,
    assetId: string,
    data: { reason: string; priority?: string }
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${assetId}/maintenance`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reason: data.reason,
        priority: data.priority || 'MEDIUM',
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to report issue (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Request to return an asset
  async requestReturn(
    apiUrl: string,
    token: string,
    assetId: string,
    reason: string
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${assetId}/return-request`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason || 'Return requested by employee' }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to request asset return (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Format date helper
  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  },
};

