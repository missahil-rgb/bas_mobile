// Breadcrumb: bas_mobile/src/components/staff/referral/referralService.ts

import { uploadMultipart } from '../../../utils/uploadHelper';

export type ReferralStatus =
  | 'REFERRED'
  | 'SHORTLISTED'
  | 'INTERVIEWED'
  | 'OFFERED'
  | 'JOINED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface ReferralCandidate {
  id: string;
  referredById: string;
  fullName: string;
  email?: string;
  phone?: string;
  resumeUrl?: string;
  location?: string;
  currentStatus: ReferralStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  referredBy?: {
    id?: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface CreateReferralPayload {
  fullName: string;
  email?: string;
  phone: string;
  location?: string;
  notes: string;
  file?: {
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null;
}

export interface ReferralStats {
  total: number;
  inReview: number;
  joined: number;
  rejected: number;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const referralService = {
  // Fetch referrals submitted by current logged in employee
  async fetchMyReferrals(
    apiUrl: string,
    token: string
  ): Promise<ReferralCandidate[]> {
    const res = await fetch(`${apiUrl}/referrals/mine`, {
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to fetch your referrals');
    }

    if (data.success && Array.isArray(data.data)) {
      return data.data;
    }
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  },

  // Fetch all company referrals (Admin / HR)
  async fetchAllReferrals(
    apiUrl: string,
    token: string,
    statusFilter?: string
  ): Promise<ReferralCandidate[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    let endpoint = `${cleanUrl}/referrals`;
    if (statusFilter && statusFilter !== 'ALL') {
      endpoint += `?status=${encodeURIComponent(statusFilter)}`;
    }

    const res = await fetch(endpoint, {
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to fetch all referrals');
    }

    if (data.success && Array.isArray(data.data)) {
      return data.data;
    }
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  },

  // Update referral status (Admin / HR)
  async updateReferralStatus(
    apiUrl: string,
    token: string,
    id: string,
    status: ReferralStatus | string,
    notes?: string
  ): Promise<any> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/referrals/${id}`, {
      method: 'PATCH',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status, notes }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to update referral status');
    }
    return data;
  },

  // Submit a new candidate referral (supports resume file via uploadMultipart)
  async createReferral(
    apiUrl: string,
    token: string,
    payload: CreateReferralPayload
  ): Promise<any> {
    const fields: Record<string, string> = {
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
    };

    if (payload.email && payload.email.trim()) {
      fields.email = payload.email.trim();
    }

    if (payload.location && payload.location.trim()) {
      fields.location = payload.location.trim();
    }

    if (payload.notes && payload.notes.trim()) {
      fields.notes = payload.notes.trim();
    }

    if (payload.file) {
      return uploadMultipart({
        url: `${apiUrl}/referrals`,
        method: 'POST',
        token,
        fileFieldName: 'resume',
        file: payload.file,
        fields,
      });
    }

    const res = await fetch(`${apiUrl}/referrals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(fields),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to submit candidate referral');
    }
    return data;
  },

  // Delete/withdraw a referral
  async deleteReferral(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<any> {
    const res = await fetch(`${apiUrl}/referrals/${id}`, {
      method: 'DELETE',
      headers: {
        ...authHeaders(token),
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to withdraw referral');
    }
    return data;
  },

  // Status visual attributes
  getStatusTheme(status?: ReferralStatus | string) {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'JOINED':
        return {
          label: 'Joined',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.28)',
          icon: 'check-circle',
        };
      case 'OFFERED':
        return {
          label: 'Offered',
          color: '#06b6d4',
          bg: 'rgba(6, 182, 212, 0.12)',
          border: 'rgba(6, 182, 212, 0.28)',
          icon: 'award',
        };
      case 'INTERVIEWED':
        return {
          label: 'Interviewed',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.28)',
          icon: 'user-check',
        };
      case 'SHORTLISTED':
        return {
          label: 'Shortlisted',
          color: '#6366f1',
          bg: 'rgba(99, 102, 241, 0.12)',
          border: 'rgba(99, 102, 241, 0.28)',
          icon: 'bookmark',
        };
      case 'REJECTED':
        return {
          label: 'Rejected',
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.28)',
          icon: 'x-circle',
        };
      case 'WITHDRAWN':
        return {
          label: 'Withdrawn',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.28)',
          icon: 'slash',
        };
      case 'REFERRED':
      default:
        return {
          label: 'Referred',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.28)',
          icon: 'send',
        };
    }
  },

  // Calculate stats for header
  calculateStats(referrals: ReferralCandidate[]): ReferralStats {
    let inReview = 0;
    let joined = 0;
    let rejected = 0;

    for (const r of referrals) {
      const s = (r.currentStatus || '').toUpperCase();
      if (s === 'JOINED' || s === 'OFFERED') {
        joined++;
      } else if (s === 'REJECTED' || s === 'WITHDRAWN') {
        rejected++;
      } else {
        inReview++;
      }
    }

    return {
      total: referrals.length,
      inReview,
      joined,
      rejected,
    };
  },

  // Format date readable
  formatDate(dateString?: string): string {
    if (!dateString) return 'Recent';
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return 'Recent';
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Recent';
    }
  },

  // Relative time format
  getRelativeTime(dateString?: string): string {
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
};

