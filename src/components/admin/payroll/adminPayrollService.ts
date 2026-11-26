// Breadcrumb: bas_mobile/src/components/admin/payroll/adminPayrollService.ts

import { Platform, Alert } from 'react-native';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';

export type PayrollStatus =
  | 'DRAFT'
  | 'LOCKED'
  | 'PAYMENT_CONFIRMED'
  | 'RELEASED'
  | 'GENERATED'
  | string;

export type PayrollCalculationMode =
  | 'WORKING_DAYS'
  | 'CALENDAR_DAYS'
  | 'FULL_MONTH_FIXED';

export type LateCalculationMode = 'ATTENDANCE_STATUS' | 'PAYROLL_CONFIG';

export type HolidayTreatment =
  | 'PAID_BY_DEFAULT'
  | 'CONDITIONAL_ON_PRESENCE'
  | 'EXCLUDED';

export type ComponentType = 'EARNING' | 'DEDUCTION';
export type CalculationType = 'FIXED' | 'PERCENTAGE' | 'FORMULA';

export interface SalaryComponent {
  id: string;
  name: string;
  type: ComponentType | string;
  isFixed?: boolean;
  isActive?: boolean;
  isSystem?: boolean;
  isTaxable?: boolean;
  calculationType?: CalculationType | string;
  fixedAmount?: number | null;
  percentageValue?: number | null;
  percentageBaseComponentId?: string | null;
  formula?: string | null;
}

export interface SalaryMasterDetail {
  id?: string;
  amount: number;
  component: SalaryComponent;
}

export interface SalaryMaster {
  id: string;
  employeeId: string;
  ctc: number;
  monthlyGross: number;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo?: string | null;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    departmentName?: string;
    departmentId?: string | null;
  };
  details: SalaryMasterDetail[];
}

export interface DayLedgerEntry {
  date: string;
  baseStatus: string;
  finalPayrollStatus: string;
  isPayable: boolean;
  payableFraction: number;
  leaveTypeId?: string;
  isPaidLeave?: boolean;
  lateFlag: boolean;
  earlyLeaveFlag: boolean;
  overtimeHours: number;
  remarksSource?: string;
  manualOverrideFlag: boolean;
}

export interface PayrollItemSnapshot {
  id: string;
  componentId?: string;
  componentNameSnapshot?: string;
  componentTypeSnapshot?: string;
  amount: number;
  component?: SalaryComponent;
}

export interface PayrollRun {
  id: string;
  employeeId: string;
  year: number;
  month: number;
  gross: number;
  totalDeductions: number;
  netPay: number;
  daysPaid: number;
  status: PayrollStatus;
  createdAt: string;
  updatedAt?: string;
  overtimehours?: number;

  employee: {
    id: string;
    firstName: string;
    lastName: string;
    departmentName?: string;
    departmentId?: string | null;
  };

  salaryMaster?: SalaryMaster;
  payrollItems?: PayrollItemSnapshot[];
  payrollAttendanceSummaries?: {
    id?: string;
    presentDays?: number;
    halfDays?: number;
    paidLeaveDays?: number;
    unpaidLeaveDays?: number;
    holidayDays?: number;
    weekendDays?: number;
    absentDays?: number;
    lateCount?: number;
    earlyLeaveCount?: number;
    overtimeHoursTotal?: number;
    penaltyDays?: number;
    payableDays?: number;
    payBasisDays?: number;
    dayLedgerJson?: DayLedgerEntry[] | string | null;
  }[];
  dayLedgerJson?: DayLedgerEntry[] | string | null;

  weekendDays?: number;
  holidayDays?: number;
  workingDays?: number;
  paidLeaveDays?: number;
  unpaidLeaveDays?: number;
  lateCount?: number;

  overtimeHours?: number;
  overtimeRate?: number;
  overtimeAmount?: number;

  payableDays?: number;
  payBasisDays?: number;
  dailyRate?: number;

  latePenaltyDays?: number;
  latePenaltyAmount?: number;

  lopDays?: number;
  lopDeductionAmount?: number;

  absentDays?: number;
  absentDeductionAmount?: number;

  halfDays?: number;
  halfDayLossDays?: number;
  halfDayDeductionAmount?: number;

  unpaidLeaveDeductionAmount?: number;

  deductionBase?: number;
  fixedDeductions?: number;
  calculatedDeductionBreakdown?: number;

  adjustmentAmount?: number;
  adjustmentReason?: string | null;
  adjustedNetPay?: number;
  finalNetPay?: number;
}

export interface PayrollPolicy {
  id?: string;
  calculationMode: PayrollCalculationMode;
  standardStartTime: string;
  standardEndTime: string;
  overtimeThresholdHours: number;
  maxLateAllowedPerMonth: number;
  latePenaltyDayDeduction: number;
  weekendDays: string;
  lateGracePeriodMin: number;
  calculateOnCalendarDays: boolean;
  holidayTreatment: HolidayTreatment;
  lateCalculationMode: LateCalculationMode;
  standardFixedDivisor: number;
  fixedModeIgnoreLates: boolean;
  fixedModeIgnoreAbsences: boolean;
  fixedModeIgnoreUnpaidLeaves: boolean;
  fixedModeIgnoreHalfDays: boolean;
}

export interface SelectableEmployee {
  userId?: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  username?: string;
  designation?: string;
  badge: string;
  status?: string;
}

export interface PayrollRunsStats {
  totalPay: number;
  totalDeductions: number;
  employeeCount: number;
  totalRuns: number;
  draftCount: number;
  lockedCount: number;
  paidCount: number;
}

export interface PayrollStructuresStats {
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  totalCtc: number;
  totalMonthlyGross: number;
}

export const MONTH_NAMES = [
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

export const MONTH_SHORT = [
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

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      json?.message || json?.error || `${fallbackMsg} (HTTP ${res.status})`
    );
  }
  return json;
}

function cleanUrl(apiUrl: string): string {
  return apiUrl.replace(/\/+$/, '');
}

async function downloadProtectedPdf(
  apiUrl: string,
  token: string,
  endpointPath: string,
  fileName: string
): Promise<void> {
  const base = cleanUrl(apiUrl);
  const cleanEndpoint = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const fullUrl = `${base}${cleanEndpoint}`;

  if (Platform.OS === 'web') {
    const res = await fetch(fullUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.message || `Download failed (HTTP ${res.status})`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const errData = await res.json();
      throw new Error(errData?.message || 'Server returned an error');
    }
    const blob = await res.blob();
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      Alert.alert('Download Started', `Downloading "${fileName}".`);
    }
    return;
  }

  await downloadFileToDevice({
    urlOrPath: fullUrl,
    fileName,
    apiUrl: base,
    token,
    mimeType: 'application/pdf',
    showSuccessAlert: true,
  });
}

export const adminPayrollService = {
  // =================== SALARY COMPONENTS ===================
  async getComponents(apiUrl: string, token: string): Promise<SalaryComponent[]> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-components?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch salary components');
    return Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  },

  async createComponent(
    apiUrl: string,
    token: string,
    data: {
      name: string;
      type: ComponentType;
      calculationType: CalculationType;
      fixedAmount?: number | null;
      percentageValue?: number | null;
      percentageBaseComponentId?: string | null;
      formula?: string | null;
      isTaxable?: boolean;
      isSystem?: boolean;
    }
  ): Promise<SalaryComponent> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-components`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        ...data,
        isSystem: data.isSystem ?? false,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to create salary component');
    return json?.data || json;
  },

  async updateComponent(
    apiUrl: string,
    token: string,
    id: string,
    data: Partial<SalaryComponent>
  ): Promise<SalaryComponent> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-components/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update salary component');
    return json?.data || json;
  },

  async deleteComponent(apiUrl: string, token: string, id: string): Promise<void> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-components/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    await parseJsonOrThrow(res, 'Failed to delete salary component');
  },

  // =================== SALARY MASTERS / STRUCTURES ===================
  async getAllSalaryMasters(apiUrl: string, token: string): Promise<SalaryMaster[]> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-masters?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch salary structures');
    return Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  },

  async createSalaryMaster(
    apiUrl: string,
    token: string,
    data: {
      employeeId: string;
      ctc: number;
      effectiveFrom: string;
      details: { componentId: string; amount: number }[];
    }
  ): Promise<SalaryMaster> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/salary-master`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    const json = await parseJsonOrThrow(res, 'Failed to save salary structure');
    return json?.data || json;
  },

  // =================== PAYROLL RUNS ===================
  async getAllRuns(
    apiUrl: string,
    token: string,
    year?: number,
    month?: number
  ): Promise<PayrollRun[]> {
    const params = new URLSearchParams();
    if (year) params.append('year', String(year));
    if (month) params.append('month', String(month));
    params.append('_t', String(Date.now()));

    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payroll-runs?${params.toString()}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch payroll runs');
    return Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  },

  async getPayrollRunForEmployee(
    apiUrl: string,
    token: string,
    employeeId: string,
    year: number,
    month: number
  ): Promise<PayrollRun> {
    const res = await fetch(
      `${cleanUrl(apiUrl)}/payroll/payroll-run/${employeeId}/${year}/${month}?_t=${Date.now()}`,
      { headers: authHeaders(token) }
    );
    const json = await parseJsonOrThrow(res, 'Failed to load payroll run details');
    return json?.data || json;
  },

  async getPayslip(
    apiUrl: string,
    token: string,
    payrollId: string
  ): Promise<PayrollRun> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payslip/${payrollId}?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to load payslip');
    return json?.data || json;
  },

  async runPayroll(
    apiUrl: string,
    token: string,
    year: number,
    month: number,
    options?: {
      includeEmployeeIds?: string[];
      excludeEmployeeIds?: string[];
      startDate?: string;
      endDate?: string;
    }
  ): Promise<PayrollRun[]> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payroll-run`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        year,
        month,
        ...(options || {}),
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to process payroll');
    return Array.isArray(json?.data) ? json.data : [];
  },

  async updatePayrollAdjustment(
    apiUrl: string,
    token: string,
    payrollId: string,
    data: {
      adjustmentAmount: number;
      adjustmentReason?: string | null;
    }
  ): Promise<PayrollRun> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payroll-run/${payrollId}/adjustment`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    const json = await parseJsonOrThrow(res, 'Failed to update payroll adjustment');
    return json?.data || json;
  },

  async lockPayroll(apiUrl: string, token: string, payrollId: string): Promise<PayrollRun> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payroll-run/${payrollId}/lock`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({}),
    });
    const json = await parseJsonOrThrow(res, 'Failed to lock payroll');
    return json?.data || json;
  },

  async unlockPayroll(apiUrl: string, token: string, payrollId: string): Promise<PayrollRun> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/payroll-run/${payrollId}/unlock`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({}),
    });
    const json = await parseJsonOrThrow(res, 'Failed to unlock payroll');
    return json?.data || json;
  },

  async confirmPayrollPayment(
    apiUrl: string,
    token: string,
    payrollId: string
  ): Promise<PayrollRun> {
    const res = await fetch(
      `${cleanUrl(apiUrl)}/payroll/payroll-run/${payrollId}/confirm-payment`,
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({}),
      }
    );
    const json = await parseJsonOrThrow(res, 'Failed to confirm payment');
    return json?.data || json;
  },

  // =================== PAYROLL POLICY ===================
  async getPayrollPolicy(apiUrl: string, token: string): Promise<PayrollPolicy> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/policy?_t=${Date.now()}`, {
      headers: authHeaders(token),
    });
    const json = await parseJsonOrThrow(res, 'Failed to fetch payroll configuration');
    const data = json?.data || json || {};

    return {
      id: data.id,
      standardStartTime: data.standardStartTime || '10:00',
      standardEndTime: data.standardEndTime || '18:00',
      lateGracePeriodMin: data.lateGracePeriodMin ?? 15,
      maxLateAllowedPerMonth: data.maxLateAllowedPerMonth ?? 3,
      latePenaltyDayDeduction: data.latePenaltyDayDeduction ?? 0.5,
      calculateOnCalendarDays: data.calculateOnCalendarDays ?? true,
      overtimeThresholdHours: data.overtimeThresholdHours ?? 9,
      weekendDays: String(data.weekendDays ?? '0'),
      holidayTreatment: data.holidayTreatment || 'PAID_BY_DEFAULT',
      lateCalculationMode: data.lateCalculationMode || 'ATTENDANCE_STATUS',
      calculationMode:
        data.calculationMode ||
        (data.calculateOnCalendarDays === true
          ? 'CALENDAR_DAYS'
          : data.weekendDays
          ? 'WORKING_DAYS'
          : 'FULL_MONTH_FIXED'),
      standardFixedDivisor: data.standardFixedDivisor ?? 30,
      fixedModeIgnoreLates: data.fixedModeIgnoreLates ?? false,
      fixedModeIgnoreAbsences: data.fixedModeIgnoreAbsences ?? false,
      fixedModeIgnoreUnpaidLeaves: data.fixedModeIgnoreUnpaidLeaves ?? false,
      fixedModeIgnoreHalfDays: data.fixedModeIgnoreHalfDays ?? false,
    };
  },

  async updatePayrollPolicy(
    apiUrl: string,
    token: string,
    data: PayrollPolicy
  ): Promise<PayrollPolicy> {
    const res = await fetch(`${cleanUrl(apiUrl)}/payroll/policy`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({
        standardStartTime: data.standardStartTime,
        standardEndTime: data.standardEndTime,
        lateGracePeriodMin: data.lateGracePeriodMin,
        maxLateAllowedPerMonth: data.maxLateAllowedPerMonth,
        latePenaltyDayDeduction: data.latePenaltyDayDeduction,
        calculateOnCalendarDays: data.calculationMode === 'CALENDAR_DAYS',
        overtimeThresholdHours: data.overtimeThresholdHours,
        weekendDays: data.weekendDays,
        holidayTreatment: data.holidayTreatment,
        calculationMode: data.calculationMode,
        lateCalculationMode: data.lateCalculationMode,
        standardFixedDivisor: data.standardFixedDivisor,
        fixedModeIgnoreLates: data.fixedModeIgnoreLates,
        fixedModeIgnoreAbsences: data.fixedModeIgnoreAbsences,
        fixedModeIgnoreUnpaidLeaves: data.fixedModeIgnoreUnpaidLeaves,
        fixedModeIgnoreHalfDays: data.fixedModeIgnoreHalfDays,
      }),
    });
    const json = await parseJsonOrThrow(res, 'Failed to save payroll configuration');
    return json?.data || json;
  },

  // =================== PDF DOWNLOADS ===================
  async downloadStructurePdf(
    apiUrl: string,
    token: string,
    structureId: string,
    employeeName?: string
  ): Promise<void> {
    const safeEmp = (employeeName || 'Employee').replace(/\s+/g, '_');
    const fileName = `Salary_Structure_${safeEmp}.pdf`;
    await downloadProtectedPdf(
      apiUrl,
      token,
      `/payroll/structure-pdf/${structureId}`,
      fileName
    );
  },

  async downloadPayslipPdf(
    apiUrl: string,
    token: string,
    runId: string,
    employeeName?: string,
    month?: number,
    year?: number
  ): Promise<void> {
    const safeEmp = (employeeName || 'Employee').replace(/\s+/g, '_');
    const monthPart = month ? MONTH_SHORT[month - 1] || String(month) : 'Payslip';
    const yearPart = year ? `_${year}` : '';
    const fileName = `Payslip_${safeEmp}_${monthPart}${yearPart}.pdf`;
    await downloadProtectedPdf(
      apiUrl,
      token,
      `/payroll/payslip-pdf/${runId}`,
      fileName
    );
  },

  // =================== EMPLOYEES FOR SALARY STRUCTURE ===================
  async getSelectableEmployees(
    apiUrl: string,
    token: string
  ): Promise<SelectableEmployee[]> {
    const [usersRes, empsRes] = await Promise.allSettled([
      fetch(`${cleanUrl(apiUrl)}/users?_t=${Date.now()}`, { headers: authHeaders(token) }),
      fetch(`${cleanUrl(apiUrl)}/employees?_t=${Date.now()}`, { headers: authHeaders(token) }),
    ]);

    const byEmployeeId = new Map<string, SelectableEmployee>();

    if (empsRes.status === 'fulfilled' && empsRes.value.ok) {
      const empJson = await empsRes.value.json().catch(() => null);
      const empList = Array.isArray(empJson?.data)
        ? empJson.data
        : Array.isArray(empJson)
        ? empJson
        : [];

      empList.forEach((emp: any) => {
        if (!emp?.id) return;
        const firstName = emp.firstName || '';
        const lastName = emp.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim() || emp.user?.username || 'Employee';
        byEmployeeId.set(String(emp.id), {
          employeeId: String(emp.id),
          userId: emp.user?.id ? String(emp.user.id) : undefined,
          firstName,
          lastName,
          fullName,
          username: emp.user?.username,
          designation: emp.designation || 'Employee',
          badge: String(emp.id).slice(-6).toUpperCase(),
          status: emp.status,
        });
      });
    }

    if (usersRes.status === 'fulfilled' && usersRes.value.ok) {
      const userJson = await usersRes.value.json().catch(() => null);
      const userList = Array.isArray(userJson?.data)
        ? userJson.data
        : Array.isArray(userJson)
        ? userJson
        : [];

      userList.forEach((u: any) => {
        const empId = u.employeeId || u.employee?.id;
        if (!empId) return;
        const key = String(empId);
        const existing = byEmployeeId.get(key);
        const firstName = u.employee?.firstName || existing?.firstName || u.firstName || '';
        const lastName = u.employee?.lastName || existing?.lastName || u.lastName || '';
        const fullName =
          `${firstName} ${lastName}`.trim() ||
          existing?.fullName ||
          u.username ||
          'Unknown User';

        byEmployeeId.set(key, {
          employeeId: key,
          userId: String(u.id),
          firstName,
          lastName,
          fullName,
          username: u.username || existing?.username,
          designation:
            u.employee?.designation ||
            existing?.designation ||
            (Array.isArray(u.roles) ? u.roles[0] : u.role) ||
            'Employee',
          badge: String(u.employee?.employeeId || empId).slice(-6).toUpperCase(),
          status: existing?.status || u.status,
        });
      });
    }

    return Array.from(byEmployeeId.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName)
    );
  },

  // =================== CALCULATION & FORMATTING HELPERS ===================
  formatInr(amount?: number | null, withDecimals = false): string {
    if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
      return '₹0';
    }
    const num = Number(amount);
    if (withDecimals) {
      return `₹${num.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  },

  getMonthName(month: number, short = false): string {
    if (month < 1 || month > 12) return '';
    return short ? MONTH_SHORT[month - 1] : MONTH_NAMES[month - 1];
  },

  getStatusTheme(status: PayrollStatus, isDark: boolean) {
    const key = (status || 'DRAFT').toUpperCase();
    switch (key) {
      case 'PAYMENT_CONFIRMED':
        return {
          bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
          border: isDark ? 'rgba(16, 185, 129, 0.32)' : '#a7f3d0',
          color: isDark ? '#34d399' : '#059669',
          label: 'Paid',
          icon: 'check-circle',
        };
      case 'LOCKED':
        return {
          bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
          border: isDark ? 'rgba(59, 130, 246, 0.32)' : '#bfdbfe',
          color: isDark ? '#60a5fa' : '#2563eb',
          label: 'Locked',
          icon: 'lock',
        };
      case 'RELEASED':
        return {
          bg: isDark ? 'rgba(139, 92, 246, 0.14)' : '#f5f3ff',
          border: isDark ? 'rgba(139, 92, 246, 0.32)' : '#ddd6fe',
          color: isDark ? '#a78bfa' : '#7c3aed',
          label: 'Released',
          icon: 'send',
        };
      case 'GENERATED':
        return {
          bg: isDark ? 'rgba(100, 116, 139, 0.16)' : '#f1f5f9',
          border: isDark ? 'rgba(100, 116, 139, 0.32)' : '#cbd5e1',
          color: isDark ? '#94a3b8' : '#475569',
          label: 'Generated',
          icon: 'file-text',
        };
      case 'DRAFT':
      default:
        return {
          bg: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
          border: isDark ? 'rgba(245, 158, 11, 0.32)' : '#fde68a',
          color: isDark ? '#fbbf24' : '#b45309',
          label: 'Draft',
          icon: 'edit-3',
        };
    }
  },

  calculateRunsStats(runs: PayrollRun[]): PayrollRunsStats {
    let totalPay = 0;
    let totalDeductions = 0;
    let draftCount = 0;
    let lockedCount = 0;
    let paidCount = 0;
    const empSet = new Set<string>();

    for (const r of runs) {
      totalPay += Number(r.adjustedNetPay) || Number(r.netPay) || 0;
      totalDeductions += Number(r.totalDeductions) || Number(r.deductionBase) || 0;
      if (r.employeeId) empSet.add(r.employeeId);

      const s = (r.status || 'DRAFT').toUpperCase();
      if (s === 'DRAFT' || s === 'GENERATED') draftCount++;
      else if (s === 'LOCKED') lockedCount++;
      else if (s === 'PAYMENT_CONFIRMED') paidCount++;
    }

    return {
      totalPay,
      totalDeductions,
      employeeCount: empSet.size,
      totalRuns: runs.length,
      draftCount,
      lockedCount,
      paidCount,
    };
  },

  calculateStructuresStats(structures: SalaryMaster[]): PayrollStructuresStats {
    let activeCount = 0;
    let inactiveCount = 0;
    let totalCtc = 0;
    let totalMonthlyGross = 0;

    for (const s of structures) {
      if (s.isActive) activeCount++;
      else inactiveCount++;
      totalCtc += Number(s.ctc || 0);
      totalMonthlyGross += Number(s.monthlyGross || 0);
    }

    return {
      totalCount: structures.length,
      activeCount,
      inactiveCount,
      totalCtc,
      totalMonthlyGross,
    };
  },

  parseDayLedger(run: PayrollRun): DayLedgerEntry[] {
    const raw =
      run?.payrollAttendanceSummaries?.[0]?.dayLedgerJson ?? run?.dayLedgerJson;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  },

  getRunMetrics(run: PayrollRun) {
    const year = Number(run.year || new Date().getFullYear());
    const month = Number(run.month || new Date().getMonth() + 1);
    const totalDaysInMonth = new Date(year, month, 0).getDate();
    const weekendDays = Number(run.weekendDays ?? 0);
    const holidayDays = Number(run.holidayDays ?? 0);
    const workingDays = Number(
      run.workingDays ?? Math.max(0, totalDaysInMonth - weekendDays - holidayDays)
    );
    const paidDays = Number(run.payableDays ?? run.daysPaid ?? workingDays);
    const absentDays = Number(run.absentDays ?? 0);
    const absentDeductionAmount = Number(run.absentDeductionAmount ?? 0);
    const halfDays = Number(run.halfDays ?? 0);
    const halfDayLossDays = Number(run.halfDayLossDays ?? halfDays * 0.5);
    const halfDayDeductionAmount = Number(run.halfDayDeductionAmount ?? 0);
    const lopDays = Number(run.lopDays ?? Math.max(0, workingDays - paidDays));
    const lopDeductionAmount = Number(run.lopDeductionAmount ?? 0);
    const overtimeHours = Number(run.overtimeHours ?? run.overtimehours ?? 0);
    const overtimeRate = Number(run.overtimeRate ?? 0);
    const overtimeAmount = Number(run.overtimeAmount ?? 0);
    const lateCount = Number(run.lateCount ?? 0);
    const latePenaltyDays = Number(run.latePenaltyDays ?? 0);
    const latePenaltyAmount = Number(run.latePenaltyAmount ?? 0);
    const paidLeaveDays = Number(run.paidLeaveDays ?? 0);
    const unpaidLeaveDays = Number(run.unpaidLeaveDays ?? 0);
    const unpaidLeaveDeductionAmount = Number(run.unpaidLeaveDeductionAmount ?? 0);
    const dailyRate = Number(run.dailyRate ?? 0);
    const fixedDeductions = Number(run.fixedDeductions ?? 0);
    const totalRowDeductions =
      Number(run.totalDeductions) || Number(run.deductionBase) || 0;
    const deductionBase = Number(run.deductionBase ?? run.totalDeductions ?? 0);
    const finalAdjustment = Number(run.adjustmentAmount ?? 0);
    const netPayBase = Number(run.netPay ?? 0);
    const backendAdjustedNetPay = Number(
      run.adjustedNetPay ?? netPayBase + finalAdjustment
    );
    const finalNetPay =
      Number(run.finalNetPay ?? 0) > 0
        ? Number(run.finalNetPay)
        : Math.max(0, netPayBase + finalAdjustment);
    const netPayRow = Number(run.adjustedNetPay) || Number(run.netPay) || 0;

    const breakdownParts: string[] = [];
    if (absentDays > 0) breakdownParts.push(`${absentDays} Absent`);
    if (unpaidLeaveDays > 0) breakdownParts.push(`${unpaidLeaveDays} Unpaid Leave`);
    if (halfDays > 0) breakdownParts.push(`${halfDays} Half Day`);
    if (latePenaltyDays > 0) breakdownParts.push(`${latePenaltyDays} Late Pen.`);
    if (fixedDeductions > 0) breakdownParts.push(`${this.formatInr(fixedDeductions)} Fixed`);
    const breakdownString =
      breakdownParts.length > 0 ? breakdownParts.join(', ') : 'None';

    return {
      totalDaysInMonth,
      weekendDays,
      holidayDays,
      workingDays,
      paidDays,
      absentDays,
      absentDeductionAmount,
      halfDays,
      halfDayLossDays,
      halfDayDeductionAmount,
      lopDays,
      lopDeductionAmount,
      overtimeHours,
      overtimeRate,
      overtimeAmount,
      lateCount,
      latePenaltyDays,
      latePenaltyAmount,
      paidLeaveDays,
      unpaidLeaveDays,
      unpaidLeaveDeductionAmount,
      dailyRate,
      fixedDeductions,
      totalRowDeductions,
      deductionBase,
      finalAdjustment,
      netPayBase,
      backendAdjustedNetPay,
      finalNetPay,
      netPayRow,
      breakdownString,
    };
  },

  calculateSimulation(mode: PayrollCalculationMode, policy: PayrollPolicy) {
    const gross = 30000;
    const monthDays = 30;
    const weekends = 4;
    const holidays = 1;
    const rawAbsences = 2;

    let divisor = monthDays;
    let explanationText = '';
    let effectiveAbsences = rawAbsences;

    if (mode === 'WORKING_DAYS') {
      divisor = monthDays - weekends - holidays;
      explanationText = `In a ${monthDays}-day month, ${weekends} Sundays (Weekends) and ${holidays} Holiday are permanently removed from the payable days (${monthDays} - ${weekends} - ${holidays} = ${divisor}). Because salary is divided by ${divisor} working days, absences result in higher per-day deductions.`;
    } else if (mode === 'CALENDAR_DAYS') {
      divisor = monthDays;
      explanationText = `Every calendar day (including ${weekends} Sundays and ${holidays} Holiday) counts towards the salary. The divisor equals exact days in that month (28, 30, or 31). Strict mathematical prorating applies.`;
    } else {
      divisor = policy.standardFixedDivisor || 30;
      effectiveAbsences = policy.fixedModeIgnoreAbsences ? 0 : rawAbsences;
      explanationText = `A static divisor of ${divisor} is used every month regardless of month length. ${
        policy.fixedModeIgnoreAbsences
          ? "Because 'Forgive Absences' is enabled, absences are ignored and deduction is ₹0."
          : 'Absences are deducted normally against the fixed daily rate.'
      }`;
    }

    const safeDivisor = divisor > 0 ? divisor : 30;
    const dailyRate = gross / safeDivisor;
    const deduction = effectiveAbsences * dailyRate;
    const netPay = gross - deduction;

    return {
      divisor: safeDivisor,
      dailyRate,
      deduction,
      netPay,
      explanationText,
    };
  },
};

