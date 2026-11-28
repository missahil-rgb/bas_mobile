// Breadcrumb: bas_mobile/src/components/staff/payment/paymentService.ts

export interface PaymentClient {
  id?: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  contactNumber?: string;
  emailId?: string;
  fileNo?: string;
}

export interface PaymentUser {
  username?: string;
  employee?: {
    firstName?: string;
    lastName?: string;
  };
}

export interface PaymentLog {
  id: string;
  receiptNo: string;
  clientId: string;
  client?: PaymentClient;
  amount: number;
  modeOfPayment: string;
  receivingAccount: string;
  purpose: string;
  remark?: string;
  receivedById?: string;
  receivedBy?: PaymentUser;
  status: 'COMPLETED' | 'CANCELLED' | 'PENDING' | string;
  cancellationReason?: string;
  cancelledBy?: PaymentUser;
  isEdited?: boolean;
  editReason?: string;
  editedBy?: PaymentUser;
  createdAt: string;
  updatedAt?: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  bankType?: string;
  branch?: string;
  ifsc?: string;
  isActive?: boolean;
}

export interface ClientOption {
  id: string;
  displayName: string;
  companyName?: string;
  phone?: string;
  fileNo?: string;
}

export interface PaymentStats {
  totalCollection: number;
  todayCollection: number;
  transactionCount: number;
  cashCollection: number;
  onlineCollection: number;
  cancelledCount: number;
}

export interface CreatePaymentPayload {
  clientId: string;
  amount: number;
  modeOfPayment: string;
  receivingAccount: string;
  purpose: string;
  remark?: string;
}

export const paymentService = {
  // Fetch payment logs
  async fetchPayments(
    apiUrl: string,
    token: string,
    filters?: { clientId?: string; mode?: string; startDate?: string; endDate?: string }
  ): Promise<PaymentLog[]> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const query = new URLSearchParams();
    if (filters?.clientId) query.append('clientId', filters.clientId);
    if (filters?.mode && filters.mode !== 'ALL') query.append('mode', filters.mode);
    if (filters?.startDate) query.append('startDate', filters.startDate);
    if (filters?.endDate) query.append('endDate', filters.endDate);

    const qs = query.toString();
    const endpoint = `${cleanUrl}/payments${qs ? `?${qs}` : ''}`;

    const res = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      if (res.status === 403) {
        throw new Error('PERMISSION_DENIED');
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch payments (${res.status})`);
    }

    const json = await res.json();
    const list = Array.isArray(json) ? json : json.data || [];
    return list;
  },

  // Fetch today's collection stat from backend
  async fetchStats(apiUrl: string, token: string): Promise<{ collectedToday: number }> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/payments/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        return { collectedToday: Number(data.collectedToday || 0) };
      }
    } catch {
      // Non-critical, fall back to locally computed today collection
    }
    return { collectedToday: 0 };
  },

  // Log/create a new payment
  async createPayment(
    apiUrl: string,
    token: string,
    payload: CreatePaymentPayload
  ): Promise<PaymentLog> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create payment (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Cancel an existing payment
  async cancelPayment(
    apiUrl: string,
    token: string,
    id: string,
    reason: string
  ): Promise<PaymentLog> {
    const cleanUrl = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/payments/${id}/cancel`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to cancel payment (${res.status})`);
    }

    const json = await res.json();
    return json.data || json;
  },

  // Fetch bank accounts for receiving accounts dropdown
  async fetchBankAccounts(apiUrl: string, token: string): Promise<BankAccount[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/payments/bank-accounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        const accounts = Array.isArray(json) ? json : json.data || [];
        return accounts.filter((b: BankAccount) => b.isActive !== false);
      }
    } catch (err) {
      console.warn('Failed to load bank accounts:', err);
    }
    return [];
  },

  // Fetch clients for client selector
  async fetchClients(apiUrl: string, token: string): Promise<ClientOption[]> {
    try {
      const cleanUrl = apiUrl.replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/clients?limit=1000`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json)
          ? json
          : json.data?.clients || json.data || json.clients || [];

        const mapped = rawList.map((c: any) => {
          const personName = `${c.firstName || ''} ${c.lastName || ''}`.trim();
          const comp = (c.companyName || '').trim();
          let displayName = personName;
          if (comp && personName) {
            displayName = `${comp} (${personName})`;
          } else if (comp) {
            displayName = comp;
          } else if (!displayName) {
            displayName = c.clientName || 'Unnamed Client';
          }

          return {
            id: c.id,
            displayName,
            companyName: comp,
            phone: c.phoneNumber || c.contactNumber || c.mobileNumber || '',
            fileNo: c.fileNo || '',
          };
        });

        // Sort alphabetically (A to Z) by displayName
        return mapped.sort((a: ClientOption, b: ClientOption) =>
          a.displayName.localeCompare(b.displayName, undefined, { sensitivity: 'base' })
        );
      }
    } catch (err) {
      console.warn('Failed to load clients:', err);
    }
    return [];
  },

  // Helper: Format amount to Indian Rupees string
  formatInr(amount?: number | null): string {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  },

  // Helper: Format ISO date string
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

  // Helper: Format ISO date time string
  formatDateTime(dateStr?: string | null): string {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      const datePart = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return `${datePart}, ${timePart}`;
    } catch {
      return dateStr;
    }
  },

  // Helper: Calculate aggregate financial statistics
  calculateStats(payments: PaymentLog[], todayCollectionOverride?: number): PaymentStats {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalCollection = 0;
    let computedToday = 0;
    let cashCollection = 0;
    let onlineCollection = 0;
    let cancelledCount = 0;

    for (const p of payments) {
      const amt = Number(p.amount || 0);
      const isCancelled = p.status === 'CANCELLED';

      if (isCancelled) {
        cancelledCount++;
        continue;
      }

      totalCollection += amt;

      const pDate = new Date(p.createdAt);
      if (pDate >= today) {
        computedToday += amt;
      }

      const mode = (p.modeOfPayment || '').toUpperCase();
      if (mode === 'CASH') {
        cashCollection += amt;
      } else {
        onlineCollection += amt;
      }
    }

    return {
      totalCollection,
      todayCollection:
        todayCollectionOverride !== undefined && todayCollectionOverride > 0
          ? todayCollectionOverride
          : computedToday,
      transactionCount: payments.length,
      cashCollection,
      onlineCollection,
      cancelledCount,
    };
  },
};

