// Breadcrumb: bas_mobile/src/components/admin/penalty/adminPenaltyService.ts

export interface AdminPenalty {
  id: string;
  uniqueId: string;
  employeeId: string;
  employee?: {
    id?: string;
    firstName: string;
    lastName: string;
    designation?: string;
    profilePicture?: string;
    department?: string;
    email?: string;
    phone?: string;
  };
  amount: number;
  reason: string;
  penaltyDate: string;
  status: 'ISSUED' | 'PAID' | 'WAIVED' | 'DEDUCTED' | string;
  issuedById?: string;
  issuedBy?: { username?: string };
  createdAt: string;
  updatedAt?: string;
}

export interface IssuePenaltyPayload {
  employeeId: string;
  amount: number;
  reason: string;
  penaltyDate: string; // ISO string or YYYY-MM-DD
}

export type PenaltyStatusFilter = 'ALL' | 'ISSUED' | 'PAID' | 'WAIVED' | 'DEDUCTED';

export type PenaltySortKey = 'date' | 'employee' | 'amount' | 'status' | 'reason';
export type PenaltySortDirection = 'asc' | 'desc';

export interface PenaltyStats {
  total: number;
  totalAmount: number;
  issued: number;
  issuedAmount: number;
  paid: number;
  paidAmount: number;
  waived: number;
  waivedAmount: number;
  deducted: number;
  deductedAmount: number;
}

export const adminPenaltyService = {
  // GET /api/penalties (Admin All Penalties)
  async getAll(apiUrl: string, token: string, filters: Record<string, any> = {}): Promise<AdminPenalty[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const cleanFilters: Record<string, string> = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v != null && v !== '' && v !== 'ALL') {
        cleanFilters[k] = String(v);
      }
    });
    const qs = new URLSearchParams(cleanFilters).toString();
    const query = qs ? `?${qs}` : '';

    const res = await fetch(`${cleanUrl}/penalties${query}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch penalties (${res.status})`);
    }

    const json = await res.json();
    return json.data || (Array.isArray(json) ? json : []);
  },

  // POST /api/penalties (Issue new penalty)
  async issue(apiUrl: string, token: string, payload: IssuePenaltyPayload): Promise<AdminPenalty> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/penalties`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to issue penalty (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // PATCH /api/penalties/:id (Update status to PAID or WAIVED)
  async updateStatus(apiUrl: string, token: string, id: string, status: string): Promise<AdminPenalty> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/penalties/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update penalty status (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Calculate executive KPI statistics
  calculateStats(penalties: AdminPenalty[]): PenaltyStats {
    const stats: PenaltyStats = {
      total: penalties.length,
      totalAmount: 0,
      issued: 0,
      issuedAmount: 0,
      paid: 0,
      paidAmount: 0,
      waived: 0,
      waivedAmount: 0,
      deducted: 0,
      deductedAmount: 0,
    };

    for (const p of penalties) {
      const amt = Number(p.amount) || 0;
      stats.totalAmount += amt;
      const s = (p.status || '').toUpperCase();
      if (s === 'ISSUED') {
        stats.issued++;
        stats.issuedAmount += amt;
      } else if (s === 'PAID') {
        stats.paid++;
        stats.paidAmount += amt;
      } else if (s === 'WAIVED') {
        stats.waived++;
        stats.waivedAmount += amt;
      } else if (s === 'DEDUCTED') {
        stats.deducted++;
        stats.deductedAmount += amt;
      }
    }

    return stats;
  },

  // Color & Icon Theme per Status
  getStatusTheme(status?: string): { label: string; color: string; bg: string; border: string; icon: string } {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'ISSUED':
        return {
          label: 'Issued',
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.25)',
          icon: 'clock',
        };
      case 'PAID':
        return {
          label: 'Paid',
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.25)',
          icon: 'check-circle',
        };
      case 'WAIVED':
        return {
          label: 'Waived',
          color: '#64748b',
          bg: 'rgba(100, 116, 139, 0.12)',
          border: 'rgba(100, 116, 139, 0.25)',
          icon: 'slash',
        };
      case 'DEDUCTED':
        return {
          label: 'Deducted',
          color: '#3b82f6',
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.25)',
          icon: 'minus-circle',
        };
      default:
        return {
          label: status || 'Pending',
          color: '#8b5cf6',
          bg: 'rgba(139, 92, 246, 0.12)',
          border: 'rgba(139, 92, 246, 0.25)',
          icon: 'help-circle',
        };
    }
  },

  // Relative time helper (e.g., '2h ago', '3d ago')
  getRelativeTime(dateStr?: string): string {
    if (!dateStr) return '';
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      if (isNaN(diff)) return '';
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'Just now';
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days < 30) return `${days}d ago`;
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  },

  // Format compact number for stats display (e.g., 2.5k)
  formatCompactNumber(num: number): string {
    if (isNaN(num)) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString('en-IN');
  },

  // Format standard date
  formatDate(dateStr?: string): string {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  },

  // Format date with time for Detail modal
  formatDateTime(dateStr?: string): string {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const datePart = d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `${datePart} · ${timePart}`;
    } catch {
      return dateStr;
    }
  },
};
