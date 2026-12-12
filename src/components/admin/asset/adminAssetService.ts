import { Brand, primaryAlpha } from '@/constants/theme';
// Breadcrumb: bas_mobile/src/components/admin/asset/adminAssetService.ts

export const AssetCategory = {
  LAPTOP: 'LAPTOP',
  DESKTOP: 'DESKTOP',
  MONITOR: 'MONITOR',
  MOBILE: 'MOBILE',
  KEYBOARD_MOUSE: 'KEYBOARD_MOUSE',
  HEADSET: 'HEADSET',
  PRINTER: 'PRINTER',
  SERVER: 'SERVER',
  ACCESSORY: 'ACCESSORY',
  FURNITURE: 'FURNITURE',
  OTHER: 'OTHER',
} as const;

export type AssetCategory = (typeof AssetCategory)[keyof typeof AssetCategory] | string;

export const ASSET_CATEGORIES = [
  { value: 'LAPTOP', label: 'Laptop' },
  { value: 'DESKTOP', label: 'Desktop' },
  { value: 'MONITOR', label: 'Monitor' },
  { value: 'MOBILE', label: 'Mobile Phone' },
  { value: 'KEYBOARD_MOUSE', label: 'Keyboard / Mouse' },
  { value: 'HEADSET', label: 'Headset' },
  { value: 'PRINTER', label: 'Printer' },
  { value: 'SERVER', label: 'Server' },
  { value: 'ACCESSORY', label: 'Accessory' },
  { value: 'FURNITURE', label: 'Furniture' },
  { value: 'OTHER', label: 'Other Equipment' },
] as const;

export const ASSET_CATEGORY_LABELS: Record<string, string> = {
  LAPTOP: 'Laptop',
  DESKTOP: 'Desktop',
  MONITOR: 'Monitor',
  MOBILE: 'Mobile Phone',
  KEYBOARD_MOUSE: 'Keyboard / Mouse',
  HEADSET: 'Headset',
  PRINTER: 'Printer',
  SERVER: 'Server',
  ACCESSORY: 'Accessory',
  FURNITURE: 'Furniture',
  OTHER: 'Other Equipment',
  IT_HARDWARE: 'IT Hardware',
  OFFICE_EQUIPMENT: 'Office Equipment',
  SOFTWARE_LICENSE: 'Software License',
  VEHICLE: 'Vehicle',
};

export const AssetStatus = {
  AVAILABLE: 'AVAILABLE',
  ASSIGNED: 'ASSIGNED',
  UNDER_REPAIR: 'UNDER_REPAIR',
  SCRAPPED: 'SCRAPPED',
  LOST: 'LOST',
} as const;

export type AssetStatus = (typeof AssetStatus)[keyof typeof AssetStatus] | string;

export const AssetCondition = {
  NEW: 'NEW',
  GOOD: 'GOOD',
  FAIR: 'FAIR',
  POOR: 'POOR',
  DAMAGED: 'DAMAGED',
} as const;

export type AssetCondition = (typeof AssetCondition)[keyof typeof AssetCondition] | string;

export const ASSET_CONDITIONS = [
  { value: 'NEW', label: 'New / Mint' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'POOR', label: 'Poor' },
  { value: 'DAMAGED', label: 'Damaged' },
] as const;

export interface AssetHolder {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  department?: string;
  employeeId?: string;
}

export interface Asset {
  id: string;
  assetCode: string;
  name: string;
  category: AssetCategory;
  status: AssetStatus;
  condition: AssetCondition;
  location?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  vendorName?: string;
  supportContact?: string;
  invoiceNumber?: string;
  purchasePrice?: number;
  purchaseDate?: string;
  warrantyExpiry?: string;
  imageUrl?: string;
  warrantyCardUrl?: string;
  invoiceUrl?: string;
  warrantyDuration?: string;
  currentHolderId?: string;
  currentHolder?: AssetHolder;
  assignedBy?: { username?: string; firstName?: string; lastName?: string };
  createdAt?: string;
  updatedAt?: string;
  history?: any[];
}

export interface AssetRequestItem {
  id: string;
  category: string;
  reason: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  createdAt: string;
  adminComment?: string;
  user?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    employeeId?: string;
  };
  employee?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export interface Employee {
  id: string;
  firstName: string;
  lastName?: string;
  email?: string;
  employeeId?: string;
  department?: string;
  designation?: string;
  avatar?: string;
}

export interface CreateAssetDTO {
  name: string;
  category: string;
  serialNumber?: string;
  brand?: string;
  model?: string;
  vendorName?: string;
  supportContact?: string;
  invoiceNumber?: string;
  location?: string;
  purchasePrice?: number;
  purchaseDate?: string;
  warrantyExpiry?: string;
  warrantyDuration?: string;
  imageUrl?: string;
  invoiceUrl?: string;
  warrantyCardUrl?: string;
  condition?: string;
}

export interface UpdateAssetDTO extends Partial<CreateAssetDTO> {
  condition?: AssetCondition;
}

export interface AdminAssetStats {
  totalCount: number;
  availableCount: number;
  assignedCount: number;
  maintenanceCount: number;
  scrappedCount: number;
  totalValue: number;
}

export const adminAssetService = {
  // Fetch all inventory assets
  async getAllAssets(
    apiUrl: string,
    token: string,
    filters?: {
      status?: string;
      category?: string;
      search?: string;
      employeeId?: string;
    }
  ): Promise<Asset[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const params = new URLSearchParams();

    if (filters?.status && filters.status !== 'ALL') {
      params.append('status', filters.status);
    }
    if (filters?.category && filters.category !== 'ALL') {
      params.append('category', filters.category);
    }
    if (filters?.search && filters.search.trim()) {
      params.append('search', filters.search.trim());
    }
    if (filters?.employeeId) {
      params.append('employeeId', filters.employeeId);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${cleanUrl}/assets${query}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch assets (${res.status})`);
    }

    const json = await res.json();
    return json.data || (Array.isArray(json) ? json : []);
  },

  // Get single asset by ID
  async getAssetById(apiUrl: string, token: string, id: string): Promise<Asset> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch asset (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Create single asset (NO BULK UPLOAD)
  async createAsset(apiUrl: string, token: string, data: CreateAssetDTO): Promise<Asset> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const valErr = Array.isArray(err.errors) ? err.errors[0]?.message : null;
      throw new Error(valErr || err.message || `Failed to create asset (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Update existing asset
  async updateAsset(
    apiUrl: string,
    token: string,
    id: string,
    data: UpdateAssetDTO
  ): Promise<Asset> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const valErr = Array.isArray(err.errors) ? err.errors[0]?.message : null;
      throw new Error(valErr || err.message || `Failed to update asset (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Delete asset
  async deleteAsset(apiUrl: string, token: string, id: string): Promise<void> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete asset (${res.status})`);
    }
  },

  // Assign asset to employee
  async assignAsset(
    apiUrl: string,
    token: string,
    id: string,
    employeeId: string,
    remarks?: string
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${id}/assign`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ employeeId, remarks: remarks || '' }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to assign asset (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Return asset to stock
  async returnAsset(
    apiUrl: string,
    token: string,
    id: string,
    returnCondition: string,
    remarks?: string
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/${id}/return`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        returnCondition: returnCondition || 'GOOD',
        remarks: remarks || '',
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to return asset (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Fetch employees list for assignment
  async getEmployees(apiUrl: string, token: string): Promise<Employee[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/employees/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];

      const body = await res.json();
      let list: any[] = [];
      if (Array.isArray(body)) list = body;
      else if (body.data && Array.isArray(body.data)) list = body.data;
      else if (body.employees && Array.isArray(body.employees)) list = body.employees;

      return list.filter((e) => e && (e.id || e._id) && e.firstName);
    } catch (e) {
      console.warn('Failed to fetch employees list:', e);
      return [];
    }
  },

  // Fetch all staff requests
  async getAllRequests(apiUrl: string, token: string, status?: string): Promise<AssetRequestItem[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const query = status && status !== 'ALL' ? `?status=${status}` : '';
      const res = await fetch(`${cleanUrl}/assets/requests/list${query}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) return [];
      const body = await res.json();
      return Array.isArray(body) ? body : body.data || [];
    } catch (e) {
      console.warn('Failed to fetch asset requests:', e);
      return [];
    }
  },

  // Update request status (APPROVE / REJECT)
  async updateRequestStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: 'APPROVED' | 'REJECTED',
    adminComment?: string
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/assets/requests/${id}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status,
        adminComment: adminComment || '',
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update request status (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Calculate stats for admin dashboard card
  calculateAdminAssetStats(assets: Asset[]): AdminAssetStats {
    let availableCount = 0;
    let assignedCount = 0;
    let maintenanceCount = 0;
    let scrappedCount = 0;
    let totalValue = 0;

    assets.forEach((a) => {
      const st = (a.status || '').toUpperCase();
      if (st === 'AVAILABLE') availableCount++;
      else if (st === 'ASSIGNED') assignedCount++;
      else if (st === 'UNDER_REPAIR' || st === 'UNDER_MAINTENANCE') maintenanceCount++;
      else if (st === 'SCRAPPED' || st === 'LOST') scrappedCount++;

      const price = Number(a.purchasePrice);
      if (!isNaN(price) && price > 0) {
        totalValue += price;
      }
    });

    return {
      totalCount: assets.length,
      availableCount,
      assignedCount,
      maintenanceCount,
      scrappedCount,
      totalValue,
    };
  },

  // Helpers
  formatInr(amount?: number | null): string {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  },

  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  },

  getRelativeTime(dateStr?: string | null): string {
    if (!dateStr) return '';
    try {
      const now = new Date();
      const date = new Date(dateStr);
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffDay > 30) return this.formatDate(dateStr);
      if (diffDay > 1) return `${diffDay}d ago`;
      if (diffDay === 1) return 'Yesterday';
      if (diffHour >= 1) return `${diffHour}h ago`;
      if (diffMin >= 1) return `${diffMin}m ago`;
      return 'Just now';
    } catch {
      return '';
    }
  },

  getStatusTheme(status?: string): {
    label: string;
    color: string;
    bg: string;
    border: string;
    icon: string;
  } {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'AVAILABLE':
        return {
          label: 'Available',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
          icon: 'check-circle',
        };
      case 'ASSIGNED':
        return {
          label: 'Assigned',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.28)',
          icon: 'user-check',
        };
      case 'UNDER_REPAIR':
      case 'UNDER_MAINTENANCE':
        return {
          label: 'In Repair',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          icon: 'tool',
        };
      case 'SCRAPPED':
        return {
          label: 'Scrapped',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
          icon: 'trash-2',
        };
      case 'LOST':
        return {
          label: 'Lost',
          color: '#8b5cf6',
          bg: 'rgba(139, 92, 246, 0.12)',
          border: 'rgba(139, 92, 246, 0.28)',
          icon: 'help-circle',
        };
      default:
        return {
          label: status || 'Unknown',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
          icon: 'box',
        };
    }
  },

  getConditionTheme(condition?: string): {
    label: string;
    color: string;
    bg: string;
    border: string;
  } {
    const c = (condition || '').toUpperCase();
    switch (c) {
      case 'NEW':
        return {
          label: 'Brand New',
          color: '#06b6d4',
          bg: 'rgba(6, 182, 212, 0.12)',
          border: 'rgba(6, 182, 212, 0.28)',
        };
      case 'GOOD':
        return {
          label: 'Good',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
        };
      case 'FAIR':
        return {
          label: 'Fair',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
        };
      case 'POOR':
        return {
          label: 'Poor',
          color: Brand.orange,
          bg: primaryAlpha(0.12),
          border: primaryAlpha(0.28),
        };
      case 'DAMAGED':
        return {
          label: 'Damaged',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
        };
      default:
        return {
          label: condition || 'Normal',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
        };
    }
  },

  getCategoryIcon(category?: string): string {
    const cat = (category || '').toUpperCase();
    switch (cat) {
      case 'LAPTOP':
        return 'monitor';
      case 'DESKTOP':
        return 'monitor';
      case 'MONITOR':
        return 'tv';
      case 'MOBILE':
        return 'smartphone';
      case 'KEYBOARD_MOUSE':
        return 'command';
      case 'HEADSET':
        return 'headphones';
      case 'PRINTER':
        return 'printer';
      case 'SERVER':
        return 'server';
      case 'ACCESSORY':
        return 'cpu';
      case 'FURNITURE':
        return 'archive';
      default:
        return 'box';
    }
  },

  getCategoryLabel(category?: string): string {
    if (!category) return 'Equipment';
    return ASSET_CATEGORY_LABELS[category] || category;
  },
};
