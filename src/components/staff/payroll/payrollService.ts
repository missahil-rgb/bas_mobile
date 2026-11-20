// Breadcrumb: bas_mobile/src/components/staff/payroll/payrollService.ts

import { Platform, Linking, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';

export interface SalaryComponent {
  id: string;
  name: string;
  type: 'EARNING' | 'DEDUCTION' | string;
  isTaxable?: boolean;
}

export interface SalaryMasterDetail {
  id: string;
  amount: number;
  component: SalaryComponent;
}

export interface SalaryMaster {
  id: string;
  employeeId?: string;
  ctc: number;
  effectiveFrom: string;
  createdAt?: string;
  details: SalaryMasterDetail[];
}

export interface PayslipSummary {
  id: string;
  employeeId?: string;
  year: number;
  month: number;
  gross: number;
  totalDeductions: number;
  netPay: number;
  adjustedNetPay?: number;
  status?: string;
  payBasisDays?: number;
  payableDays?: number;
  lopDays?: number;
  createdAt: string;
}

export interface PayslipDetail extends PayslipSummary {
  overtimeHours?: number;
  overtimeAmount?: number;
  absentDays?: number;
  absentDeductionAmount?: number;
  lateCount?: number;
  latePenaltyAmount?: number;
  unpaidLeaveDays?: number;
  unpaidLeaveDeductionAmount?: number;
  advanceDeduction?: number;
  bonusAmount?: number;
  salaryMaster?: SalaryMaster;
}

export interface PayrollStats {
  lastMonthNet: number;
  ytdEarnings: number;
  ytdDeductions: number;
  totalPayslips: number;
}

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const payrollService = {
  // 1. Fetch Salary Master for employee
  async fetchSalaryMaster(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<SalaryMaster | null> {
    try {
      const res = await fetch(`${apiUrl}/payroll/salary-master/${employeeId}`, {
        headers: authHeaders(token),
      });

      if (res.status === 403 || res.status === 404) return null;

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        return json.data;
      }
      return null;
    } catch {
      return null;
    }
  },

  // 2. Fetch Payslip list for employee
  async fetchPayslips(
    apiUrl: string,
    token: string,
    employeeId: string
  ): Promise<PayslipSummary[]> {
    try {
      const res = await fetch(`${apiUrl}/payroll/payslips/${employeeId}`, {
        headers: authHeaders(token),
      });

      if (!res.ok) return [];

      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
      if (Array.isArray(json)) return json;
      return [];
    } catch {
      return [];
    }
  },

  // 3. Fetch full payslip detail breakdown
  async fetchPayslipDetail(
    apiUrl: string,
    token: string,
    payrollId: string
  ): Promise<PayslipDetail | null> {
    try {
      const res = await fetch(`${apiUrl}/payroll/payslip/${payrollId}`, {
        headers: authHeaders(token),
      });

      if (!res.ok) return null;

      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
      return null;
    } catch {
      return null;
    }
  },

  // 4. Download Payslip PDF directly into Bizzomation internal storage folder
  async downloadPayslipPdf(
    apiUrl: string,
    token: string,
    runId: string,
    month: number,
    year: number
  ): Promise<void> {
    const filename = `Payslip_${MONTH_SHORT[month - 1] || 'Month'}_${year}.pdf`;
    const endpoint = `${apiUrl}/payroll/payslip-pdf/${runId}`;

    await downloadFileToDevice({
      urlOrPath: endpoint,
      fileName: filename,
      apiUrl,
      token,
      mimeType: 'application/pdf',
      showSuccessAlert: true,
    });
  },

  // Helper: Format amount to Indian Rupees string
  formatInr(amount?: number | null): string {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  },

  // Helper: Month name helpers
  getMonthName(month: number, short = false): string {
    if (month < 1 || month > 12) return '';
    return short ? MONTH_SHORT[month - 1] : MONTH_NAMES[month - 1];
  },

  // Helper: Calculate header statistics
  calculateStats(payslips: PayslipSummary[]): PayrollStats {
    if (!payslips || payslips.length === 0) {
      return {
        lastMonthNet: 0,
        ytdEarnings: 0,
        ytdDeductions: 0,
        totalPayslips: 0,
      };
    }

    const lastMonthNet = payslips[0].adjustedNetPay ?? payslips[0].netPay ?? 0;
    const ytdEarnings = payslips.reduce((acc, slip) => acc + (slip.gross || 0), 0);
    const ytdDeductions = payslips.reduce(
      (acc, slip) => acc + (slip.totalDeductions || 0),
      0
    );

    return {
      lastMonthNet,
      ytdEarnings,
      ytdDeductions,
      totalPayslips: payslips.length,
    };
  },
};

