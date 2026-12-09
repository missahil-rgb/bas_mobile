// Breadcrumb: bas_mobile/src/components/admin/payment/adminPaymentService.ts

import { authFetch } from '../../../utils/authFetch';
import {
  BankAccount,
  ClientOption,
  PaymentLog,
  paymentService as staffPaymentService,
} from '../../staff/payment/paymentService';

export type { BankAccount, ClientOption, PaymentLog };

export type AdminPaymentTab = 'ALL' | 'COMPLETE' | 'CANCELLED' | 'EDITED';
export type AdminPaymentSortKey = 'date' | 'amount' | 'client' | 'receiptNo';

export interface AdminPaymentStats {
  totalCollected: number;
  monthCollected: number;
  todayCollected: number;
  allCount: number;
  completeCount: number;
  cancelledCount: number;
  editedCount: number;
}

export interface EditPaymentPayload {
  amount: number;
  modeOfPayment: string;
  receivingAccount: string;
  purpose: string;
  remark?: string;
  editReason: string;
}

export interface BankAccountPayload {
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  bankType: 'CURRENT' | 'SAVINGS' | string;
  branch?: string;
  ifsc: string;
}

const cleanUrl = (apiUrl: string): string => {
  const trimmed = (apiUrl || '').replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const parseResponse = async (res: Response, fallbackMsg: string) => {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.message || data?.error || fallbackMsg);
  }
  return data;
};

export const PAYMENT_MODE_OPTIONS = ['ALL', 'CASH', 'UPI', 'CHEQUE', 'NEFT'] as const;

export const getClientDisplayName = (client?: PaymentLog['client']): string => {
  if (!client) return 'Unknown Client';
  const personName = `${client.firstName || ''} ${client.lastName || ''}`.trim();
  const companyName = (client.companyName || '').trim();
  return companyName || personName || 'Unknown Client';
};

export const getReceiverDisplayName = (user?: PaymentLog['receivedBy']): string => {
  if (!user) return 'Staff';
  if (user.employee?.firstName) {
    return `${user.employee.firstName} ${user.employee.lastName || ''}`.trim();
  }
  return user.username || 'Staff';
};

export const formatInr = (amount?: number | null): string => {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return '₹0';
  }
  return `₹${Math.round(Number(amount)).toLocaleString('en-IN')}`;
};

export const formatCompactInr = (amount?: number | null): string => {
  const num = Number(amount || 0);
  if (isNaN(num)) return '₹0';
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatInr(num);
};

export const getRelativeTime = (dateString?: string): string => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
};

export const formatPaymentDateTime = (dateString?: string): string => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';

    const datePart = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart}, ${timePart}`;
  } catch {
    return 'N/A';
  }
};

export const getPaymentStatusTheme = (payment: PaymentLog) => {
  const isCancelled = (payment.status || '').toUpperCase() === 'CANCELLED';
  if (isCancelled) {
    return {
      label: 'Cancelled',
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.28)',
      icon: 'x-circle' as const,
    };
  }
  if (payment.isEdited) {
    return {
      label: 'Edited',
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.28)',
      icon: 'edit-2' as const,
    };
  }
  return {
    label: 'Completed',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.28)',
    icon: 'check-circle' as const,
  };
};

export const adminPaymentService = {
  /**
   * Matches bas_frontend staffPaymentService.getPayments() + unmodified bas_backend
   */
  async getAllPayments(apiUrl: string, token: string): Promise<PaymentLog[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to fetch payments');
    return Array.isArray(json) ? json : json?.data || [];
  },

  async editPayment(
    apiUrl: string,
    token: string,
    id: string,
    payload: EditPaymentPayload
  ): Promise<PaymentLog> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await parseResponse(res, 'Failed to update payment');
    return data?.data || data;
  },

  async cancelPayment(
    apiUrl: string,
    token: string,
    id: string,
    reason: string
  ): Promise<PaymentLog> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/${id}/cancel`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: reason.trim() }),
    });
    const data = await parseResponse(res, 'Failed to cancel payment');
    return data?.data || data;
  },

  async getBankAccounts(apiUrl: string, token: string): Promise<BankAccount[]> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/bank-accounts?_t=${Date.now()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await parseResponse(res, 'Failed to load bank accounts');
    const list: BankAccount[] = Array.isArray(json) ? json : json?.data || [];
    return list.filter((b) => b.isActive !== false);
  },

  async createBankAccount(
    apiUrl: string,
    token: string,
    payload: BankAccountPayload
  ): Promise<BankAccount> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/bank-accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to create bank account');
    return json?.data || json;
  },

  async updateBankAccount(
    apiUrl: string,
    token: string,
    id: string,
    payload: BankAccountPayload
  ): Promise<BankAccount> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/bank-accounts/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await parseResponse(res, 'Failed to update bank account');
    return json?.data || json;
  },

  async deleteBankAccount(
    apiUrl: string,
    token: string,
    id: string
  ): Promise<void> {
    const base = cleanUrl(apiUrl);
    const res = await authFetch(`${base}/payments/bank-accounts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseResponse(res, 'Failed to delete bank account');
  },

  async getClients(apiUrl: string, token: string): Promise<ClientOption[]> {
    return staffPaymentService.fetchClients(apiUrl, token);
  },
};
