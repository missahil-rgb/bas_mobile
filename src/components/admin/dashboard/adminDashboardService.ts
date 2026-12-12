// Breadcrumb: bas_mobile/src/components/admin/dashboard/adminDashboardService.ts

import { authFetch } from '../../../utils/authFetch';
import { adminMemoService, AdminMemoStats } from '../memo/adminMemoService';
import { adminGstService } from '../gst/adminGstService';

export type MdTimeframe = 'TODAY' | 'MONTH' | 'ALL';

export interface MdFinancialOverview {
  available: boolean;
  expectedRevenue: number;
  advanceReceived: number;
  actualRevenue: number;
  collectedTotal: number;
  outstandingRevenue: number;
  collectionEfficiency: number;
  ctcMonthlyCost: number;
  payrollActualCost: number;
  grossMarginCTC: number;
  grossMarginPayroll: number;
  marginPercentPayroll: number;
  todayCollected: number;
  monthCollected: number;
  allTimeCollected: number;
}

export interface MdOperationsOverview {
  memosAvailable: boolean;
  memos: AdminMemoStats;
  fmsAvailable: boolean;
  fmsTasks: {
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
    overdue: number;
  };
  fmsInstances: {
    total: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  checklistAvailable: boolean;
  checklist: {
    total: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    overdue: number;
    completionRate: number;
  };
}

export interface MdWorkforcePulse {
  available: boolean;
  totalEmployees: number;
  activeEmployees: number;
  presentToday: number;
  lateToday: number;
  halfDayToday: number;
  checkedOutToday: number;
  onLeaveToday: number;
  attendanceRate: number;
  visitorsAvailable: boolean;
  activeVisitors: number;
  visitorsToday: number;
}

export interface MdDepartmentRow {
  departmentId: string;
  departmentName: string;
  totalMemos: number;
  pendingMemos: number;
  inProgressMemos: number;
  completedMemos: number;
  expectedRevenue: number;
  collectedRevenue: number;
  outstandingRevenue: number;
  collectionEfficiency: number;
  payrollActualCost: number;
  grossMarginPayroll: number;
  marginPercentPayroll: number;
}

export interface MdFunnelStep {
  label: string;
  value: number;
}

export interface MdGrowthAndPortfolio {
  crmAvailable: boolean;
  funnel: MdFunnelStep[];
  pendingFollowups: number;
  overdueFollowups: number;
  openOpportunities: number;
  openPipelineAmount: number;
  wonDealsCount: number;
  wonRevenue: number;
  lostDealsCount: number;
  clientsAvailable: boolean;
  totalClients: number;
  activeClients: number;
  gstAvailable: boolean;
  totalGstProfiles: number;
  activeGstProfiles: number;
}

export type MdApprovalTab = 'LEAVES' | 'COMPLAINTS' | 'CLAIMS' | 'HELP' | 'GRIEVANCES';

export interface MdApprovalItem {
  id: string;
  tab: MdApprovalTab;
  title: string;
  subtitle: string;
  meta: string;
  statusLabel: string;
  urgency: 'high' | 'medium' | 'normal';
  route: string;
  createdAt?: string;
}

export interface MdApprovalsInbox {
  totalPending: number;
  counts: Record<MdApprovalTab, number>;
  items: Record<MdApprovalTab, MdApprovalItem[]>;
}

export interface MdScheduleEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  category: string;
  isAllDay?: boolean;
  isToday: boolean;
}

export interface MdRecentPayment {
  id: string;
  clientName: string;
  amount: number;
  paymentMode: string;
  paymentDate: string;
  receiptNumber?: string;
}

export interface MdRiskSignal {
  id: string;
  label: string;
  count: number;
  sublabel: string;
  severity: 'critical' | 'warning' | 'info' | 'healthy';
  route: string;
  icon: 'alert-octagon' | 'alert-triangle' | 'clock' | 'check-square' | 'trending-down' | 'shield';
}

export interface MdDeskAndDelegation {
  taskQueue: {
    available: boolean;
    totalInQueue: number;
    highPriorityWaiting: number;
    allocatedToday: number;
    completedToday: number;
  };
  appointments: {
    available: boolean;
    todayCount: number;
    pendingCount: number;
  };
  meetings: {
    available: boolean;
    liveCount: number;
    todayCount: number;
  };
  parcels: {
    available: boolean;
    pendingCount: number;
    totalCount: number;
  };
  referrals: {
    available: boolean;
    pendingCount: number;
    totalCount: number;
  };
  nextHoliday: {
    name: string;
    date: string;
  } | null;
}

export interface MdTodayAgendaItem {
  id: string;
  type: 'TASK' | 'APPOINTMENT' | 'MEETING';
  title: string;
  subtitle: string;
  timeLabel: string;
  isLive?: boolean;
  route: string;
}

export interface MdLowScoreEmployee {
  id: string;
  name: string;
  role?: string;
  score: number;
  totalTasks: number;
}

export interface MdMonthlyHealth {
  revenueCollectionPct: number;
  workCompletionPct: number;
}

export interface MdDashboardSnapshot {
  timeframe: MdTimeframe;
  fetchedAt: string;
  financial: MdFinancialOverview;
  operations: MdOperationsOverview;
  workforce: MdWorkforcePulse;
  departments: MdDepartmentRow[];
  growth: MdGrowthAndPortfolio;
  approvals: MdApprovalsInbox;
  deskAndDelegation: MdDeskAndDelegation;
  todayAgenda: MdTodayAgendaItem[];
  lowScoreEmployees: MdLowScoreEmployee[];
  monthlyHealth: MdMonthlyHealth;
  riskSignals: MdRiskSignal[];
  schedule: MdScheduleEvent[];
  recentPayments: MdRecentPayment[];
}

const getApiRoot = (apiUrl: string): string => {
  const trimmed = apiUrl.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const pad2 = (n: number) => String(n).padStart(2, '0');

export const toLocalYmd = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const parseNum = (v: unknown): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

const safeArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

export const formatInrCompact = (amount?: number | null): string => {
  const val = parseNum(amount);
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
};

export const formatInrFull = (amount?: number | null): string => {
  const val = Math.round(parseNum(amount));
  const sign = val < 0 ? '-' : '';
  return `${sign}₹${Math.abs(val).toLocaleString('en-IN')}`;
};

export const formatShortDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const formatTimeLabel = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const getPersonDisplayName = (obj: any, fallback = 'Staff Member'): string => {
  if (!obj) return fallback;
  const full = `${obj.firstName || ''} ${obj.lastName || ''}`.trim();
  return full || obj.companyName || obj.name || obj.username || fallback;
};

const getDateBounds = (timeframe: MdTimeframe) => {
  const now = new Date();
  const todayStr = toLocalYmd(now);
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const firstOfMonthStr = toLocalYmd(firstOfMonth);

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 23, 59, 59, 999);

  let fromDate: string | undefined;
  let toDate: string | undefined;
  let fromIso: string | undefined;
  let toIso: string | undefined;

  if (timeframe === 'TODAY') {
    fromDate = todayStr;
    toDate = todayStr;
    fromIso = startOfToday.toISOString();
    toIso = endOfToday.toISOString();
  } else if (timeframe === 'MONTH') {
    fromDate = firstOfMonthStr;
    toDate = todayStr;
    fromIso = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0
    ).toISOString();
    toIso = endOfToday.toISOString();
  }

  return {
    todayStr,
    firstOfMonthStr,
    fromDate,
    toDate,
    fromIso,
    toIso,
    calendarStart: startOfToday.toISOString(),
    calendarEnd: endOfWeek.toISOString(),
  };
};

async function fetchJsonSafe<T = any>(
  url: string,
  token: string,
  allowed = true
): Promise<{ ok: boolean; data: T | null }> {
  if (!allowed) return { ok: false, data: null };
  try {
    const res = await authFetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false, data: null };
    const json = await res.json();
    return { ok: true, data: json };
  } catch {
    return { ok: false, data: null };
  }
}

export async function fetchMdDashboardSnapshot(
  apiUrl: string,
  token: string,
  options: {
    timeframe: MdTimeframe;
    hasCap: (cap: string) => boolean;
  }
): Promise<MdDashboardSnapshot> {
  const base = getApiRoot(apiUrl);
  const { timeframe, hasCap } = options;
  const bounds = getDateBounds(timeframe);

  const overviewQs = new URLSearchParams();
  if (bounds.fromDate) overviewQs.set('fromDate', bounds.fromDate);
  if (bounds.toDate) overviewQs.set('toDate', bounds.toDate);
  const analyticalSuffix = overviewQs.toString() ? `?${overviewQs.toString()}` : '';

  const crmQs = new URLSearchParams();
  if (bounds.fromDate) crmQs.set('from', bounds.fromDate);
  if (bounds.toDate) crmQs.set('to', bounds.toDate);
  const crmSuffix = crmQs.toString() ? `?${crmQs.toString()}` : '';

  const calendarQs = new URLSearchParams({
    start: bounds.calendarStart,
    end: bounds.calendarEnd,
  });

  const monthBounds = timeframe === 'MONTH' ? bounds : getDateBounds('MONTH');
  const monthQs = new URLSearchParams();
  if (monthBounds.fromDate) monthQs.set('fromDate', monthBounds.fromDate);
  if (monthBounds.toDate) monthQs.set('toDate', monthBounds.toDate);
  const monthSuffix = monthQs.toString() ? `?${monthQs.toString()}` : '';

  const [
    overviewRes,
    departmentsRes,
    fmsSummaryRes,
    checklistRes,
    memosRes,
    paymentsRes,
    paymentStatsRes,
    employeesRes,
    attendanceRes,
    approvedLeavesRes,
    pendingLeavesRes,
    complaintsRes,
    reimbursementsRes,
    helpRes,
    grievancesRes,
    crmRes,
    clientsRes,
    gstRes,
    visitorsRes,
    calendarRes,
    taskQueueStatsRes,
    appointmentsRes,
    meetingsRes,
    parcelsRes,
    referralsRes,
    holidaysRes,
    adminScoreRes,
    monthlyOverviewRes,
    monthlyFmsSummaryRes,
  ] = await Promise.all([
    fetchJsonSafe(
      `${base}/analytical-dashboards/overview${analyticalSuffix}`,
      token,
      hasCap('view_analytical_dashboard_overview')
    ),
    fetchJsonSafe(
      `${base}/analytical-dashboards/departments${analyticalSuffix}`,
      token,
      hasCap('view_analytical_dashboard_departments')
    ),
    fetchJsonSafe(
      `${base}/dashboard/work-status/summary${analyticalSuffix}`,
      token,
      hasCap('view_work_status_dashboard_summary')
    ),
    fetchJsonSafe(
      `${base}/dashboard/checklist/summary${analyticalSuffix}`,
      token,
      hasCap('view_checklist_dashboard')
    ),
    (async () => {
      try {
        const res = await adminMemoService.listMemos(base, token, { page: 1, limit: 1 });
        return { ok: true, data: res };
      } catch {
        return { ok: false, data: null };
      }
    })(),
    fetchJsonSafe(`${base}/payments`, token, hasCap('list_payments')),
    fetchJsonSafe(`${base}/payments/stats`, token, hasCap('view_payment_stats')),
    fetchJsonSafe(`${base}/employees/list`, token, hasCap('list_employees')),
    fetchJsonSafe(
      `${base}/attendance?date=${bounds.todayStr}&limit=250`,
      token,
      hasCap('list_attendance')
    ),
    fetchJsonSafe(
      `${base}/leave-requests?status=APPROVED`,
      token,
      hasCap('list_leave_requests')
    ),
    fetchJsonSafe(
      `${base}/leave-requests?status=PENDING`,
      token,
      hasCap('list_leave_requests')
    ),
    fetchJsonSafe(
      `${base}/complaints?status=OPEN`,
      token,
      hasCap('list_complaints')
    ),
    fetchJsonSafe(`${base}/reimbursements`, token, hasCap('list_reimbursements')),
    fetchJsonSafe(`${base}/help/admin/all`, token, hasCap('get_all_help_request')),
    fetchJsonSafe(`${base}/grievances`, token, hasCap('list_grievances')),
    fetchJsonSafe(
      `${base}/crm/reports/dashboard-summary${crmSuffix}`,
      token,
      hasCap('view_crm_reports')
    ),
    fetchJsonSafe(`${base}/clients`, token, hasCap('list_clients')),
    (async () => {
      try {
        const list = await adminGstService.getAllProfiles(base, token);
        return { ok: true, data: list };
      } catch {
        return { ok: false, data: null };
      }
    })(),
    fetchJsonSafe(`${base}/visitors/history`, token, hasCap('view_visitor_history')),
    fetchJsonSafe(
      `${base}/calendar?${calendarQs.toString()}`,
      token,
      hasCap('view_calendar')
    ),
    fetchJsonSafe(`${base}/tasks/queue/stats`, token, true),
    fetchJsonSafe(`${base}/appointments`, token, hasCap('list_appointments')),
    fetchJsonSafe(`${base}/meetings`, token, hasCap('list_meetings')),
    fetchJsonSafe(`${base}/parcels`, token, hasCap('list_parcels')),
    fetchJsonSafe(`${base}/referrals`, token, hasCap('list_referrals')),
    fetchJsonSafe(`${base}/holidays`, token, true),
    fetchJsonSafe(`${base}/admin-score/overview`, token, true),
    timeframe === 'MONTH'
      ? Promise.resolve({ ok: false, data: null })
      : fetchJsonSafe(
          `${base}/analytical-dashboards/overview${monthSuffix}`,
          token,
          hasCap('view_analytical_dashboard_overview')
        ),
    timeframe === 'MONTH'
      ? Promise.resolve({ ok: false, data: null })
      : fetchJsonSafe(
          `${base}/dashboard/work-status/summary${monthSuffix}`,
          token,
          hasCap('view_work_status_dashboard_summary')
        ),
  ]);

  // 1. Payments calculation (live inflows + today/month/total)
  const rawPayments = safeArray(paymentsRes.data);
  const validPayments = rawPayments.filter(
    (p: any) =>
      String(p.status || '').toUpperCase() !== 'CANCELLED' && !p.isCancelled
  );

  let todayCollected = 0;
  let monthCollected = 0;
  let allTimeCollected = 0;

  for (const p of validPayments) {
    const amt = parseNum(p.amount);
    allTimeCollected += amt;
    const dt = p.paymentDate || p.createdAt;
    if (dt) {
      const parsed = new Date(dt);
      if (!isNaN(parsed.getTime())) {
        const ymd = toLocalYmd(parsed);
        if (ymd === bounds.todayStr) todayCollected += amt;
        if (ymd >= bounds.firstOfMonthStr && ymd <= bounds.todayStr) {
          monthCollected += amt;
        }
      }
    }
  }

  // Fallback to /api/payments/stats if /api/payments list wasn't available
  if (!paymentsRes.ok && paymentStatsRes.ok && paymentStatsRes.data?.data) {
    const st = paymentStatsRes.data.data;
    todayCollected = parseNum(st.todayAmount ?? st.today ?? 0);
    monthCollected = parseNum(st.monthAmount ?? st.thisMonth ?? 0);
    allTimeCollected = parseNum(st.totalAmount ?? st.total ?? 0);
  }

  const recentPayments: MdRecentPayment[] = [...validPayments]
    .sort((a: any, b: any) => {
      const da = new Date(a.paymentDate || a.createdAt || 0).getTime();
      const db = new Date(b.paymentDate || b.createdAt || 0).getTime();
      return db - da;
    })
    .slice(0, 4)
    .map((p: any) => ({
      id: String(p.id),
      clientName: getPersonDisplayName(p.client, p.clientName || 'Client Payment'),
      amount: parseNum(p.amount),
      paymentMode: String(p.paymentMode || p.mode || 'CASH').toUpperCase(),
      paymentDate: String(p.paymentDate || p.createdAt || ''),
      receiptNumber: p.receiptNumber || p.referenceNumber || undefined,
    }));

  // 2. Analytical Overview (Financial Health + Margins)
  const finRaw = overviewRes.data?.financialSummary;
  const overviewSum = overviewRes.data?.summary;

  const expectedRevenue = finRaw ? parseNum(finRaw.expectedRevenue) : 0;
  const advanceReceived = finRaw ? parseNum(finRaw.advanceReceived) : 0;
  const actualRevenue = finRaw ? parseNum(finRaw.actualRevenue) : 0;
  const periodPaymentsCollected =
    timeframe === 'TODAY'
      ? todayCollected
      : timeframe === 'MONTH'
        ? monthCollected
        : allTimeCollected;
  const collectedTotal = finRaw
    ? advanceReceived + actualRevenue
    : periodPaymentsCollected;
  const outstandingRevenue = finRaw
    ? parseNum(finRaw.outstandingRevenue)
    : Math.max(0, expectedRevenue - collectedTotal);
  const collectionEfficiency = finRaw
    ? parseNum(finRaw.collectionEfficiency)
    : expectedRevenue > 0
      ? Number(((collectedTotal / expectedRevenue) * 100).toFixed(1))
      : 0;
  const payrollActualCost = finRaw ? parseNum(finRaw.payrollActualCost) : 0;
  const ctcMonthlyCost = finRaw ? parseNum(finRaw.ctcMonthlyCost) : 0;
  const grossMarginCTC = finRaw ? parseNum(finRaw.grossMarginCTC) : 0;
  const grossMarginPayroll = finRaw ? parseNum(finRaw.grossMarginPayroll) : 0;
  const marginPercentPayroll =
    expectedRevenue > 0
      ? Number(((grossMarginPayroll / expectedRevenue) * 100).toFixed(1))
      : 0;

  const financial: MdFinancialOverview = {
    available: Boolean(finRaw || paymentsRes.ok || paymentStatsRes.ok),
    expectedRevenue,
    advanceReceived,
    actualRevenue,
    collectedTotal,
    outstandingRevenue,
    collectionEfficiency,
    ctcMonthlyCost,
    payrollActualCost,
    grossMarginCTC,
    grossMarginPayroll,
    marginPercentPayroll,
    todayCollected,
    monthCollected,
    allTimeCollected,
  };

  // 3. Operations Health (Memos + FMS + Checklists)
  const memoStats: AdminMemoStats = memosRes.ok && memosRes.data?.stats
    ? memosRes.data.stats
    : {
      total: parseNum(overviewSum?.totalMemos),
      fees: expectedRevenue,
      active: parseNum(overviewSum?.pendingMemos) + parseNum(overviewSum?.inProgressMemos),
      done: parseNum(overviewSum?.completedMemos),
      cancelled: parseNum(overviewSum?.cancelledMemos),
      cancelledFees: 0,
      notTransferred: parseNum(overviewSum?.unassignedMemos),
      overdue: 0,
    };

  const fmsData = fmsSummaryRes.data?.data;
  const fmsTasks = {
    total: parseNum(fmsData?.tasks?.total),
    pending: parseNum(fmsData?.tasks?.pending),
    completed: parseNum(fmsData?.tasks?.completed),
    cancelled: parseNum(fmsData?.tasks?.cancelled),
    overdue: parseNum(fmsData?.tasks?.overdue),
  };
  const fmsInstances = {
    total: parseNum(fmsData?.instances?.total),
    inProgress: parseNum(fmsData?.instances?.inProgress),
    completed: parseNum(fmsData?.instances?.completed),
    cancelled: parseNum(fmsData?.instances?.cancelled),
  };

  const clData = checklistRes.data?.data;
  const clTotal = parseNum(clData?.total);
  const clCompleted = parseNum(clData?.completed);
  const clActiveDenom = Math.max(0, clTotal - parseNum(clData?.cancelled));
  const clRate =
    clActiveDenom > 0 ? Math.round((clCompleted / clActiveDenom) * 100) : 0;

  const operations: MdOperationsOverview = {
    memosAvailable: Boolean(memosRes.ok || overviewSum),
    memos: memoStats,
    fmsAvailable: Boolean(fmsSummaryRes.ok && fmsData),
    fmsTasks,
    fmsInstances,
    checklistAvailable: Boolean(checklistRes.ok && clData),
    checklist: {
      total: clTotal,
      inProgress: parseNum(clData?.inProgress),
      completed: clCompleted,
      cancelled: parseNum(clData?.cancelled),
      overdue: parseNum(clData?.overdue),
      completionRate: clRate,
    },
  };

  // 4. Workforce & Attendance Pulse
  const empList = safeArray(employeesRes.data);
  const totalEmployees = empList.length;
  const activeEmployees = empList.filter(
    (e: any) =>
      String(e.status || 'ACTIVE').toUpperCase() !== 'INACTIVE' &&
      String(e.status || '').toUpperCase() !== 'EXITED' &&
      e.isActive !== false
  ).length;

  const attList = safeArray(attendanceRes.data);
  const presentToday = attList.filter((a: any) =>
    ['PRESENT', 'LATE', 'HALF_DAY', 'EARLY_LEAVE'].includes(
      String(a.status || '').toUpperCase()
    ) || Boolean(a.checkInTime)
  ).length;
  const lateToday = attList.filter(
    (a: any) => String(a.status || '').toUpperCase() === 'LATE'
  ).length;
  const halfDayToday = attList.filter(
    (a: any) => String(a.status || '').toUpperCase() === 'HALF_DAY'
  ).length;
  const checkedOutToday = attList.filter((a: any) => Boolean(a.checkOutTime)).length;

  const approvedLeaves = safeArray(approvedLeavesRes.data);
  const onLeaveToday = approvedLeaves.filter((lr: any) => {
    const s = lr.startDate ? toLocalYmd(new Date(lr.startDate)) : '';
    const e = lr.endDate ? toLocalYmd(new Date(lr.endDate)) : s;
    return Boolean(s && bounds.todayStr >= s && bounds.todayStr <= e);
  }).length;

  const attendanceDenom = Math.max(0, activeEmployees - onLeaveToday);
  const attendanceRate =
    attendanceDenom > 0
      ? Math.min(100, Math.round((presentToday / attendanceDenom) * 100))
      : 0;

  const visitorList = safeArray(visitorsRes.data);
  const activeVisitors = visitorList.filter(
    (v: any) => !v.checkOutTime && String(v.status || '').toUpperCase() !== 'OUT'
  ).length;
  const visitorsToday = visitorList.filter((v: any) => {
    const dt = v.checkInTime || v.createdAt;
    if (!dt) return false;
    const d = new Date(dt);
    return !isNaN(d.getTime()) && toLocalYmd(d) === bounds.todayStr;
  }).length;

  const workforce: MdWorkforcePulse = {
    available: Boolean(employeesRes.ok || attendanceRes.ok),
    totalEmployees,
    activeEmployees: activeEmployees || totalEmployees,
    presentToday,
    lateToday,
    halfDayToday,
    checkedOutToday,
    onLeaveToday,
    attendanceRate,
    visitorsAvailable: visitorsRes.ok,
    activeVisitors,
    visitorsToday,
  };

  // 5. Department Leaderboard
  const rawDepartments = safeArray(departmentsRes.data);
  const departments: MdDepartmentRow[] = rawDepartments
    .slice(0, 6)
    .map((d: any) => {
      const exp = parseNum(d.expectedRevenue);
      const col = parseNum(d.advanceReceived) + parseNum(d.actualPaymentTotal);
      return {
        departmentId: String(d.departmentId || d.id || Math.random()),
        departmentName: String(d.departmentName || 'Department'),
        totalMemos: parseNum(d.totalMemos),
        pendingMemos: parseNum(d.pendingMemos),
        inProgressMemos: parseNum(d.inProgressMemos),
        completedMemos: parseNum(d.completedMemos),
        expectedRevenue: exp,
        collectedRevenue: col,
        outstandingRevenue: parseNum(d.outstandingRevenue),
        collectionEfficiency: parseNum(d.collectionEfficiency),
        payrollActualCost: parseNum(d.payrollActualCost),
        grossMarginPayroll: parseNum(d.grossMarginPayroll),
        marginPercentPayroll: parseNum(d.marginPercentPayroll),
      };
    });

  // 6. CRM Growth & Client Portfolio
  const crmData = crmRes.data?.data;
  const funnelRaw = Array.isArray(crmData?.funnelStats) ? crmData.funnelStats : [];
  const funnel: MdFunnelStep[] = funnelRaw.map((f: any) => ({
    label: String(f.label || 'Stage'),
    value: parseNum(f.value),
  }));

  const stageSummary = Array.isArray(crmData?.opportunityStageSummary)
    ? crmData.opportunityStageSummary
    : [];
  const openOpportunities = stageSummary.reduce(
    (s: number, row: any) => s + parseNum(row.count),
    0
  );
  const openPipelineAmount = stageSummary.reduce(
    (s: number, row: any) => s + parseNum(row.totalAmount),
    0
  );

  const wonLostArr = Array.isArray(crmData?.wonVsLost) ? crmData.wonVsLost : [];
  const wonRow = wonLostArr.find(
    (r: any) => String(r.status || '').toUpperCase() === 'WON'
  );
  const lostRow = wonLostArr.find(
    (r: any) => String(r.status || '').toUpperCase() === 'LOST'
  );

  const clientList = safeArray(clientsRes.data);
  const activeClients = clientList.filter(
    (c: any) => c.isActive !== false && String(c.status || 'ACTIVE').toUpperCase() !== 'INACTIVE'
  ).length;

  const gstList = safeArray(gstRes.data);
  const activeGstProfiles = gstList.filter((g: any) => g.isActive !== false).length;

  const growth: MdGrowthAndPortfolio = {
    crmAvailable: Boolean(crmRes.ok && crmData),
    funnel,
    pendingFollowups: parseNum(crmData?.pendingFollowupsCount),
    overdueFollowups: parseNum(crmData?.overdueFollowupsCount),
    openOpportunities,
    openPipelineAmount,
    wonDealsCount: parseNum(wonRow?.count),
    wonRevenue: parseNum(wonRow?.amount),
    lostDealsCount: parseNum(lostRow?.count),
    clientsAvailable: clientsRes.ok,
    totalClients: clientList.length,
    activeClients,
    gstAvailable: gstRes.ok,
    totalGstProfiles: gstList.length,
    activeGstProfiles,
  };

  // 7. Live Approvals & Escalations Triage Inbox
  const leaveItems: MdApprovalItem[] = safeArray(pendingLeavesRes.data).map((l: any) => ({
    id: String(l.id),
    tab: 'LEAVES',
    title: getPersonDisplayName(l.employee, 'Employee Leave'),
    subtitle: `${l.leaveType || 'Leave'} • ${formatShortDate(l.startDate)} – ${formatShortDate(l.endDate)}`,
    meta: l.reason ? String(l.reason).slice(0, 60) : 'Awaiting MD/HR review',
    statusLabel: String(l.status || 'PENDING'),
    urgency: 'medium',
    route: '/admin/leaves',
    createdAt: l.createdAt,
  }));

  const complaintItems: MdApprovalItem[] = safeArray(complaintsRes.data).map((c: any) => {
    const prio = String(c.priority || '').toUpperCase();
    return {
      id: String(c.id),
      tab: 'COMPLAINTS',
      title: String(c.title || c.subject || c.category || 'Client/Staff Complaint'),
      subtitle: getPersonDisplayName(
        c.client || c.raisedBy || c.employee,
        c.complaintNumber ? `Ticket #${c.complaintNumber}` : 'Open Ticket'
      ),
      meta: c.department?.name || c.category || 'Escalated ticket',
      statusLabel: String(c.status || 'OPEN'),
      urgency: prio === 'HIGH' || prio === 'URGENT' || prio === 'CRITICAL' ? 'high' : 'medium',
      route: '/admin/complaints',
      createdAt: c.createdAt,
    };
  });

  const claimItems: MdApprovalItem[] = safeArray(reimbursementsRes.data)
    .filter((r: any) =>
      ['PENDING', 'SUBMITTED', 'PENDING_APPROVAL'].includes(
        String(r.status || '').toUpperCase()
      )
    )
    .map((r: any) => ({
      id: String(r.id),
      tab: 'CLAIMS',
      title: `${getPersonDisplayName(r.employee, 'Staff Expense')} • ${formatInrFull(r.amount)}`,
      subtitle: String(r.category || r.title || 'Reimbursement Claim'),
      meta: r.description ? String(r.description).slice(0, 60) : formatShortDate(r.expenseDate || r.createdAt),
      statusLabel: String(r.status || 'PENDING'),
      urgency: parseNum(r.amount) >= 10000 ? 'high' : 'normal',
      route: '/admin/reimbursements',
      createdAt: r.createdAt,
    }));

  const helpItems: MdApprovalItem[] = safeArray(helpRes.data)
    .filter((h: any) =>
      ['PENDING', 'OPEN', 'IN_PROGRESS'].includes(String(h.status || '').toUpperCase())
    )
    .map((h: any) => ({
      id: String(h.id),
      tab: 'HELP',
      title: String(h.title || h.subject || h.template?.title || 'Internal Help Slip'),
      subtitle: getPersonDisplayName(h.requester || h.createdByEmployee, 'Team Member'),
      meta: h.assignee
        ? `Assigned: ${getPersonDisplayName(h.assignee)}`
        : 'Unassigned help slip',
      statusLabel: String(h.status || 'PENDING'),
      urgency: String(h.priority || '').toUpperCase() === 'HIGH' ? 'high' : 'normal',
      route: '/admin/help',
      createdAt: h.createdAt,
    }));

  const grievanceItems: MdApprovalItem[] = safeArray(grievancesRes.data)
    .filter((g: any) =>
      ['OPEN', 'PENDING', 'IN_PROGRESS', 'SUBMITTED'].includes(
        String(g.status || '').toUpperCase()
      )
    )
    .map((g: any) => ({
      id: String(g.id),
      tab: 'GRIEVANCES',
      title: String(g.subject || g.title || g.category || 'HR Grievance'),
      subtitle: g.isAnonymous
        ? 'Anonymous Submission'
        : getPersonDisplayName(g.employee, 'Employee'),
      meta: g.category || 'Requires leadership attention',
      statusLabel: String(g.status || 'OPEN'),
      urgency: 'high',
      route: '/admin/grievances',
      createdAt: g.createdAt,
    }));

  const inboxItems: Record<MdApprovalTab, MdApprovalItem[]> = {
    LEAVES: leaveItems,
    COMPLAINTS: complaintItems,
    CLAIMS: claimItems,
    HELP: helpItems,
    GRIEVANCES: grievanceItems,
  };

  const inboxCounts: Record<MdApprovalTab, number> = {
    LEAVES: leaveItems.length,
    COMPLAINTS: complaintItems.length,
    CLAIMS: claimItems.length,
    HELP: helpItems.length,
    GRIEVANCES: grievanceItems.length,
  };

  const totalPendingApprovals =
    inboxCounts.LEAVES +
    inboxCounts.COMPLAINTS +
    inboxCounts.CLAIMS +
    inboxCounts.HELP +
    inboxCounts.GRIEVANCES;

  // 8. Risk & Bottleneck Radar Strip (high-signal alerts)
  const riskSignals: MdRiskSignal[] = [
    {
      id: 'overdue_memos',
      label: 'Overdue Memos',
      count: memoStats.overdue,
      sublabel: memoStats.notTransferred > 0 ? `${memoStats.notTransferred} unassigned` : 'Work delivery SLA',
      severity: memoStats.overdue > 0 ? 'critical' : 'healthy',
      route: '/admin/memos',
      icon: 'clock',
    },
    {
      id: 'overdue_fms',
      label: 'Overdue FMS Steps',
      count: fmsTasks.overdue,
      sublabel: `${fmsInstances.inProgress} active flows`,
      severity: fmsTasks.overdue > 0 ? 'critical' : 'healthy',
      route: '/admin/approvals',
      icon: 'alert-octagon',
    },
    {
      id: 'open_complaints',
      label: 'Open Complaints',
      count: complaintItems.length,
      sublabel: grievanceItems.length > 0 ? `+${grievanceItems.length} grievances` : 'Client & staff SLA',
      severity: complaintItems.length > 0 ? 'warning' : 'healthy',
      route: '/admin/complaints',
      icon: 'alert-triangle',
    },
    {
      id: 'overdue_crm',
      label: 'Overdue CRM Calls',
      count: growth.overdueFollowups,
      sublabel: `${growth.pendingFollowups} due follow-ups`,
      severity: growth.overdueFollowups > 0 ? 'warning' : 'healthy',
      route: '/admin/crm',
      icon: 'trending-down',
    },
    {
      id: 'overdue_checklists',
      label: 'Missed Checklists',
      count: operations.checklist.overdue,
      sublabel: `${operations.checklist.completionRate}% done`,
      severity: operations.checklist.overdue > 0 ? 'warning' : 'healthy',
      route: '/admin/approvals',
      icon: 'check-square',
    },
    ...(parseNum(taskQueueStatsRes.data?.data?.totalInQueue ?? taskQueueStatsRes.data?.totalInQueue) > 0
      ? [
          {
            id: 'open_task_queue',
            label: 'Task Queue Pool',
            count: parseNum(
              taskQueueStatsRes.data?.data?.totalInQueue ??
                taskQueueStatsRes.data?.totalInQueue
            ),
            sublabel: `${parseNum(
              taskQueueStatsRes.data?.data?.unassignedHighPriority ??
                taskQueueStatsRes.data?.unassignedHighPriority
            )} high priority`,
            severity: (parseNum(
              taskQueueStatsRes.data?.data?.unassignedHighPriority ??
                taskQueueStatsRes.data?.unassignedHighPriority
            ) > 0
              ? 'warning'
              : 'info') as 'warning' | 'info',
            route: '/admin/delegation',
            icon: 'clock' as const,
          },
        ]
      : []),
  ];

  // 8b. Desk, Delegation, Logistics & Holidays
  const tqRaw = taskQueueStatsRes.data?.data || taskQueueStatsRes.data;
  const taskQueue = {
    available: Boolean(taskQueueStatsRes.ok && tqRaw),
    totalInQueue: parseNum(tqRaw?.totalInQueue),
    highPriorityWaiting: parseNum(tqRaw?.unassignedHighPriority),
    allocatedToday: parseNum(tqRaw?.totalAllocatedToday),
    completedToday: parseNum(tqRaw?.completedToday),
  };

  const apptList = safeArray(appointmentsRes.data);
  const appointments = {
    available: appointmentsRes.ok,
    todayCount: apptList.filter((a: any) => {
      const dt = a.scheduledDate || a.appointmentDate || a.date || a.startTime;
      if (!dt) return false;
      const d = new Date(dt);
      return !isNaN(d.getTime()) && toLocalYmd(d) === bounds.todayStr;
    }).length,
    pendingCount: apptList.filter((a: any) =>
      ['PENDING', 'SCHEDULED', 'REQUESTED'].includes(String(a.status || '').toUpperCase())
    ).length,
  };

  const meetingList = safeArray(meetingsRes.data);
  const meetings = {
    available: meetingsRes.ok,
    liveCount: meetingList.filter((m: any) =>
      ['LIVE', 'STARTED', 'IN_PROGRESS'].includes(String(m.status || '').toUpperCase())
    ).length,
    todayCount: meetingList.filter((m: any) => {
      const dt = m.scheduledAt || m.startTime || m.createdAt;
      if (!dt) return false;
      const d = new Date(dt);
      return !isNaN(d.getTime()) && toLocalYmd(d) === bounds.todayStr;
    }).length,
  };

  const parcelList = safeArray(parcelsRes.data);
  const parcels = {
    available: parcelsRes.ok,
    totalCount: parcelList.length,
    pendingCount: parcelList.filter(
      (p: any) =>
        !['COLLECTED', 'DELIVERED', 'COMPLETED', 'HANDED_OVER'].includes(
          String(p.status || '').toUpperCase()
        )
    ).length,
  };

  const referralList = safeArray(referralsRes.data);
  const referrals = {
    available: referralsRes.ok,
    totalCount: referralList.length,
    pendingCount: referralList.filter((r: any) =>
      ['PENDING', 'SUBMITTED', 'NEW', 'IN_REVIEW'].includes(
        String(r.status || '').toUpperCase()
      )
    ).length,
  };

  const holidayList = safeArray(holidaysRes.data)
    .filter((h: any) => {
      const d = new Date(h.date || h.startDate || 0);
      return !isNaN(d.getTime()) && toLocalYmd(d) >= bounds.todayStr;
    })
    .sort((a: any, b: any) => {
      const da = new Date(a.date || a.startDate || 0).getTime();
      const db = new Date(b.date || b.startDate || 0).getTime();
      return da - db;
    });
  const nextHoliday = holidayList[0]
    ? {
        name: String(holidayList[0].name || holidayList[0].title || 'Holiday'),
        date: String(holidayList[0].date || holidayList[0].startDate || ''),
      }
    : null;

  const deskAndDelegation: MdDeskAndDelegation = {
    taskQueue,
    appointments,
    meetings,
    parcels,
    referrals,
    nextHoliday,
  };

  // 8c. Today's Appointments & Video Meetings
  const todayAgenda: MdTodayAgendaItem[] = [];

  for (const a of apptList) {
    const rawDate = a.scheduledDate || a.appointmentDate || a.date || a.startTime;
    if (!rawDate) continue;
    const dt = new Date(rawDate);
    if (isNaN(dt.getTime()) || toLocalYmd(dt) !== bounds.todayStr) continue;
    const clientName = a.client ? getPersonDisplayName(a.client, '') : a.visitorName || '';
    todayAgenda.push({
      id: `appt-${a.id}`,
      type: 'APPOINTMENT',
      title: String(a.title || a.purpose || a.subject || 'Appointment'),
      subtitle: clientName || String(a.status || 'Scheduled'),
      timeLabel: formatTimeLabel(dt.toISOString()) || 'Today',
      route: '/admin/appointments',
    });
  }

  for (const m of meetingList) {
    const status = String(m.status || '').toUpperCase();
    const isLive = ['LIVE', 'STARTED', 'IN_PROGRESS'].includes(status);
    const rawDate = m.scheduledAt || m.startTime || m.createdAt;
    const dt = rawDate ? new Date(rawDate) : null;
    const isTodayMeeting = dt && !isNaN(dt.getTime()) && toLocalYmd(dt) === bounds.todayStr;
    if (!isLive && !isTodayMeeting) continue;
    todayAgenda.push({
      id: `meet-${m.id}`,
      type: 'MEETING',
      title: String(m.title || 'Video Meeting'),
      subtitle: isLive ? 'Live now' : String(m.hostName || m.status || 'Scheduled'),
      timeLabel: isLive ? 'LIVE' : formatTimeLabel(dt?.toISOString()) || 'Today',
      isLive,
      route: '/admin/video',
    });
  }

  // 8d. Employees with Low Scores (strictly below -20)
  const scoreEmployees = safeArray(
    adminScoreRes.data?.data?.employees ?? adminScoreRes.data?.employees
  );
  const lowScoreEmployees: MdLowScoreEmployee[] = scoreEmployees
    .filter((emp: any) => Number(emp?.overallScore) < -20)
    .sort((a: any, b: any) => Number(a.overallScore) - Number(b.overallScore))
    .map((emp: any) => ({
      id: String(emp.id || emp.dbId),
      name: String(emp.name || 'Employee'),
      role: emp.role ? String(emp.role) : undefined,
      score: Math.round(Number(emp.overallScore) * 10) / 10,
      totalTasks: parseNum(emp.totalTasks),
    }));

  // 9. Calendar Schedule (Today + Next 7 Days)
  const rawCalendar = safeArray(calendarRes.data);
  const schedule: MdScheduleEvent[] = rawCalendar
    .sort((a: any, b: any) => {
      const da = new Date(a.start || a.startDate || 0).getTime();
      const db = new Date(b.start || b.startDate || 0).getTime();
      return da - db;
    })
    .slice(0, 6)
    .map((ev: any) => {
      const startIso = String(ev.start || ev.startDate || '');
      const d = new Date(startIso);
      const isToday = !isNaN(d.getTime()) && toLocalYmd(d) === bounds.todayStr;
      return {
        id: String(ev.id || `${ev.title}-${startIso}`),
        title: String(ev.title || ev.name || 'Scheduled Item'),
        start: startIso,
        end: ev.end ? String(ev.end) : undefined,
        category: String(ev.category || ev.type || 'EVENT').toUpperCase(),
        isAllDay: Boolean(ev.allDay || ev.isAllDay),
        isToday,
      };
    });

  // 8e. Monthly Company Health (always on monthly basis)
  const monthOvRaw =
    timeframe === 'MONTH'
      ? overviewRes.data?.data
      : monthlyOverviewRes.data?.data;
  const monthFinRaw = monthOvRaw?.financial;
  const monthOvSum = monthOvRaw?.summary;
  const monthFmsData =
    timeframe === 'MONTH'
      ? fmsData
      : monthlyFmsSummaryRes.data?.data;

  const monthlyRevenueCollectionPct = monthFinRaw
    ? Math.max(0, Math.min(100, Math.round(parseNum(monthFinRaw.collectionEfficiency))))
    : Math.max(0, Math.min(100, Math.round(collectionEfficiency)));

  const mMemoDone = monthOvSum
    ? parseNum(monthOvSum.completedMemos)
    : memoStats.done;
  const mMemoTotal = monthOvSum
    ? Math.max(0, parseNum(monthOvSum.totalMemos) - parseNum(monthOvSum.cancelledMemos))
    : Math.max(0, memoStats.total - memoStats.cancelled);

  const mFmsDone = parseNum(monthFmsData?.tasks?.completed);
  const mFmsTotal = Math.max(
    0,
    parseNum(monthFmsData?.tasks?.total) - parseNum(monthFmsData?.tasks?.cancelled)
  );
  const workDoneTotal = mMemoDone + mFmsDone;
  const workActiveTotal = mMemoTotal + mFmsTotal;
  const workCompletionPct =
    workActiveTotal > 0
      ? Math.max(0, Math.min(100, Math.round((workDoneTotal / workActiveTotal) * 100)))
      : 0;

  const monthlyHealth: MdMonthlyHealth = {
    revenueCollectionPct: monthlyRevenueCollectionPct,
    workCompletionPct,
  };

  return {
    timeframe,
    fetchedAt: new Date().toISOString(),
    financial,
    operations,
    workforce,
    departments,
    growth,
    approvals: {
      totalPending: totalPendingApprovals,
      counts: inboxCounts,
      items: inboxItems,
    },
    deskAndDelegation,
    todayAgenda,
    lowScoreEmployees,
    monthlyHealth,
    riskSignals,
    schedule,
    recentPayments,
  };
}
