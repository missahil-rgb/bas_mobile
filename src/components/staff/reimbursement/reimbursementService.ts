// Breadcrumb: bas_mobile/src/components/staff/reimbursement/reimbursementService.ts

import { uploadMultipart } from '../../../utils/uploadHelper';
import { Brand, primaryAlpha } from '@/constants/theme';

export type ReimbursementCategory =
  | 'TRAVEL'
  | 'FOOD'
  | 'ACCOMMODATION'
  | 'INTERNET'
  | 'MEDICAL'
  | 'MISC'
  | string;

export type ReimbursementStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CLARIFICATION_NEEDED'
  | string;

export type PayoutStatus = 'NOT_PAID' | 'PROCESSING' | 'PAID' | string;

export interface ReimbursementClaim {
  id: string;
  employeeId: string;
  amount: number;
  category: ReimbursementCategory;
  description: string;
  receiptUrls: string[];
  status: ReimbursementStatus;
  submissionDate?: string;
  createdAt: string;
  updatedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  payoutStatus?: PayoutStatus;
  payoutDate?: string;
  rejectionReason?: string;
  employee?: {
    firstName?: string;
    lastName?: string;
  };
}

export interface ReimbursementStats {
  totalClaimed: number;
  approvedAmount: number;
  pendingAmount: number;
  rejectedAmount: number;
  totalCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

export interface CreateReimbursementPayload {
  category: string;
  amount: number;
  description: string;
  date?: string;
  files?: Array<{
    uri: string;
    name: string;
    type: string;
  }>;
}

export const CATEGORY_LABELS: Record<string, string> = {
  TRAVEL: 'Travel & Conveyance',
  FOOD: 'Food & Meals',
  ACCOMMODATION: 'Stay & Accommodation',
  INTERNET: 'Internet & Mobile',
  MEDICAL: 'Medical Expense',
  MISC: 'Miscellaneous',
};

export const reimbursementService = {
  // Fetch employee's own reimbursement claims
  async fetchMyClaims(apiUrl: string, token: string): Promise<ReimbursementClaim[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/reimbursements/mine`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      if (res.status === 403) throw new Error('PERMISSION_DENIED');
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch claims (${res.status})`);
    }

    const json = await res.json();
    return json.data || (Array.isArray(json) ? json : []);
  },

  // Fetch reimbursement categories
  async fetchCategories(apiUrl: string, token: string): Promise<Array<{ label: string; value: string }>> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/reimbursements/categories`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        if (json.data && Array.isArray(json.data)) return json.data;
      }
    } catch {
      // Fallback to static list
    }

    return Object.entries(CATEGORY_LABELS).map(([k, v]) => ({
      value: k,
      label: v,
    }));
  },

  // Submit a new reimbursement claim with multipart uploader
  async submitClaim(
    apiUrl: string,
    token: string,
    payload: CreateReimbursementPayload
  ): Promise<ReimbursementClaim> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const fields: Record<string, any> = {
      category: payload.category,
      amount: String(payload.amount),
      description: payload.description,
    };
    if (payload.date) fields.date = payload.date;

    const data = await uploadMultipart<{ data: ReimbursementClaim }>({
      url: `${cleanUrl}/reimbursements`,
      method: 'POST',
      token,
      fileFieldName: 'receipt',
      files: payload.files && payload.files.length > 0 ? payload.files : null,
      fields,
    });

    return data?.data || data;
  },

  // Fetch all claims (Admin view)
  async fetchAllClaims(apiUrl: string, token: string, status?: string): Promise<ReimbursementClaim[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const query = status && status !== 'ALL' ? `?status=${status}` : '';
    const res = await fetch(`${cleanUrl}/reimbursements${query}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      if (res.status === 403) throw new Error('PERMISSION_DENIED');
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch all claims (${res.status})`);
    }

    const json = await res.json();
    return json.data || (Array.isArray(json) ? json : []);
  },

  // Update claim status (Admin approval / rejection / payout status)
  async updateClaimStatus(
    apiUrl: string,
    token: string,
    claimId: string,
    payload: {
      status: 'APPROVED' | 'REJECTED';
      rejectionReason?: string;
      payoutStatus?: string;
    }
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/reimbursements/${claimId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.message || `Failed to update claim (${res.status})`);
    }
    return json.data || json;
  },

  // Compute aggregate statistics for admin overview
  calculateAdminStats(claims: ReimbursementClaim[]) {
    let totalAmount = 0;
    let pendingAmount = 0;
    let pendingCount = 0;
    let approvedAmount = 0;
    let approvedCount = 0;
    let rejectedAmount = 0;
    let rejectedCount = 0;
    let paidAmount = 0;
    let paidCount = 0;

    for (const c of claims) {
      const amt = Number(c.amount || 0);
      totalAmount += amt;

      const s = (c.status || '').toUpperCase();
      const p = (c.payoutStatus || '').toUpperCase();

      if (s === 'APPROVED') {
        approvedAmount += amt;
        approvedCount++;
        if (p === 'PAID') {
          paidAmount += amt;
          paidCount++;
        }
      } else if (s === 'REJECTED') {
        rejectedAmount += amt;
        rejectedCount++;
      } else {
        pendingAmount += amt;
        pendingCount++;
      }
    }

    return {
      totalAmount,
      totalCount: claims.length,
      pendingAmount,
      pendingCount,
      approvedAmount,
      approvedCount,
      rejectedAmount,
      rejectedCount,
      paidAmount,
      paidCount,
    };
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
      case 'APPROVED':
        return {
          label: 'Approved',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.3)',
          icon: 'check-circle',
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.3)',
          icon: 'x-circle',
        };
      case 'PENDING':
      default:
        return {
          label: 'Pending',
          color: Brand.orange,
          bg: primaryAlpha(0.12),
          border: primaryAlpha(0.3),
          icon: 'clock',
        };
    }
  },

  getCategoryIcon(category?: string): string {
    const c = (category || '').toUpperCase();
    switch (c) {
      case 'TRAVEL':
        return 'navigation';
      case 'FOOD':
        return 'coffee';
      case 'ACCOMMODATION':
        return 'home';
      case 'INTERNET':
        return 'wifi';
      case 'MEDICAL':
        return 'activity';
      case 'MISC':
      default:
        return 'file-text';
    }
  },

  // Format currency
  formatInr(amount?: number | null): string {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  },

  // Format date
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

  // Relative time format
  getRelativeTime(dateString?: string | null): string {
    if (!dateString) return '';
    try {
      const diffMs = Date.now() - new Date(dateString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      const diffWeeks = Math.floor(diffDays / 7);
      if (diffWeeks < 4) return `${diffWeeks}w ago`;
      return this.formatDate(dateString);
    } catch {
      return '';
    }
  },

  // Compute aggregate statistics
  calculateStats(claims: ReimbursementClaim[]): ReimbursementStats {
    let totalClaimed = 0;
    let approvedAmount = 0;
    let pendingAmount = 0;
    let rejectedAmount = 0;
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    for (const c of claims) {
      const amt = Number(c.amount || 0);
      totalClaimed += amt;

      const s = (c.status || '').toUpperCase();
      if (s === 'APPROVED') {
        approvedAmount += amt;
        approvedCount++;
      } else if (s === 'REJECTED') {
        rejectedAmount += amt;
        rejectedCount++;
      } else {
        pendingAmount += amt;
        pendingCount++;
      }
    }

    return {
      totalClaimed,
      approvedAmount,
      pendingAmount,
      rejectedAmount,
      totalCount: claims.length,
      approvedCount,
      pendingCount,
      rejectedCount,
    };
  },
};

