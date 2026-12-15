import { DepartmentPerformance } from './DepartmentPerformance';
import { EmployeeAccountability } from './EmployeeAccountability';
import { MonthlyAttendanceOverview } from './MonthlyAttendanceOverview';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import { getEffectiveDueDate } from '../delegation/adminDelegationService';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useTheme } from '../../../hooks/useTheme';
import type { AdminHome } from '../../../services/adminHome';
import { authFetch } from '../../../utils/authFetch';
import { Brand, primaryAlpha } from '@/constants/theme';

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const officeDay = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});
const officeFullDay = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});
const officeFullDayYear = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
const officeDayNum = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  timeZone: 'Asia/Kolkata',
});
const officeYmd = (ms: number) => new Date(ms + 330 * 60000).toISOString().slice(0, 10);

type WorkRow = AdminHome['work'][number];
const DATED_WORK_TTL_MS = 60_000;
const datedWorkCache = new Map<string, { work: WorkRow[]; ts: number }>();
const helpListCache = new Map<string, { items: any[]; ts: number }>();
const financeHistoryCache = new Map<string, { totals: Map<string, number>; ts: number }>();

function getFreshFinanceHistory(key: string): Map<string, number> | undefined {
  const entry = financeHistoryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.ts >= DATED_WORK_TTL_MS) {
    financeHistoryCache.delete(key);
    return undefined;
  }
  return entry.totals;
}

function setBoundedFinanceHistory(key: string, totals: Map<string, number>) {
  if (financeHistoryCache.has(key)) financeHistoryCache.delete(key);
  while (financeHistoryCache.size >= 10) {
    const oldest = financeHistoryCache.keys().next().value;
    if (oldest === undefined) break;
    financeHistoryCache.delete(oldest);
  }
  financeHistoryCache.set(key, { totals, ts: Date.now() });
}

function getFreshDatedWork(key: string): WorkRow[] | undefined {
  const entry = datedWorkCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.ts >= DATED_WORK_TTL_MS) {
    datedWorkCache.delete(key);
    return undefined;
  }
  return entry.work;
}

function setBoundedDatedWork(key: string, work: WorkRow[]) {
  if (datedWorkCache.has(key)) datedWorkCache.delete(key);
  while (datedWorkCache.size >= 15) {
    const oldest = datedWorkCache.keys().next().value;
    if (oldest === undefined) break;
    datedWorkCache.delete(oldest);
  }
  datedWorkCache.set(key, { work, ts: Date.now() });
}

function getFreshHelpList(key: string): any[] | undefined {
  const entry = helpListCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.ts >= DATED_WORK_TTL_MS) {
    helpListCache.delete(key);
    return undefined;
  }
  return entry.items;
}

function summarizeHelpForRange(
  items: any[],
  rangeStart: string,
  rangeEnd: string,
  nowMs: number,
): WorkRow {
  let due = 0;
  let done = 0;
  let overdue = 0;
  for (const item of items) {
    const status = String(item?.status || '').toUpperCase();
    if (status === 'CANCELLED') continue;
    const createdMs = Date.parse(item?.createdAt ?? '');
    if (!Number.isFinite(createdMs)) continue;
    const createdYmd = officeYmd(createdMs);
    if (createdYmd < rangeStart || createdYmd > rangeEnd) continue;
    due += 1;
    if (status === 'COMPLETED' || status === 'RESOLVED') {
      done += 1;
    } else if (status !== 'REJECTED') {
      const dueMs = Date.parse(item?.dueDate ?? '');
      if (Number.isFinite(dueMs) && dueMs < nowMs) {
        overdue += 1;
      }
    }
  }
  return { route: 'help', label: 'Help Slips', due, done, overdue };
}
const time = (date: string) =>
  new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
type Props = {
  data: AdminHome;
  navigate: (route: string) => void;
  retry: () => void;
  onInboxLayout: (y: number) => void;
  showInbox: () => void;
};
export function HomeOverview({ data, navigate, retry, onInboxLayout }: Props) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const { notifications, openNotificationModal } = useNotifications();
  const [workView, setWorkView] = useState<'completion' | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [selectedFinanceYmd, setSelectedFinanceYmd] = useState<string | null>(null);
  const [financeDays, setFinanceDays] = useState(30);
  const [chartViewportWidth, setChartViewportWidth] = useState(0);
  const [financeHistoryResult, setFinanceHistoryResult] = useState<{
    key: string;
    totals?: Map<string, number>;
  }>();
  const chartScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chartScrollModeRef = useRef<'end' | 'preserve' | 'none'>('end');
  const prevChartWidthRef = useRef(0);
  const [selectedWorkRange, setSelectedWorkRange] = useState<{
    startDate: string;
    endDate: string;
  } | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dateAttempt, setDateAttempt] = useState(0);
  const [datedWorkResult, setDatedWorkResult] = useState<{
    key: string;
    work?: WorkRow[];
    error?: string;
  }>();
  const [helpListResult, setHelpListResult] = useState<{
    key: string;
    items?: any[];
  }>();
  const { work, groups, followUps, finance, unavailable } = data;
  const asOf = Date.parse(data.asOf);
  const todayYmd = officeYmd(asOf);
  const rawStart = selectedWorkRange?.startDate || todayYmd;
  const rawEnd = selectedWorkRange?.endDate || rawStart;
  const rangeStart = rawStart <= rawEnd ? rawStart : rawEnd;
  const rangeEnd = rawStart <= rawEnd ? rawEnd : rawStart;
  const isSingleDay = rangeStart === rangeEnd;
  const isUsingTodayData = isSingleDay && rangeStart === todayYmd;
  const today = officeDay.format(asOf);
  const selectedDateLabel = isUsingTodayData
    ? today
    : isSingleDay
      ? officeDay.format(Date.parse(`${rangeStart}T12:00:00+05:30`))
      : `${officeDay.format(Date.parse(`${rangeStart}T12:00:00+05:30`))} - ${officeDay.format(Date.parse(`${rangeEnd}T12:00:00+05:30`))}`;
  const tomorrow = officeDay.format(asOf + 86400000);
  const root = apiUrl ? apiUrl.replace(/\/+$/, '').replace(/\/api$/, '') : '';
  const helpCacheKey = root && token ? `${root}|${token.slice(-12)}` : '';
  const helpResultKey = helpCacheKey ? `${helpCacheKey}|${dateAttempt}` : '';
  const dateCacheKey = helpCacheKey ? `${helpCacheKey}|${rangeStart}|${rangeEnd}` : '';
  const dateResultKey = dateCacheKey ? `${dateCacheKey}|${dateAttempt}` : '';

  const canChecklistDash = hasCapability('view_checklist_dashboard');
  const canAllTasks = hasCapability('view_all_tasks');
  const canDelegations = hasCapability('view_all_delegations');
  const canMemos = hasCapability('list_memos');
  const canHelp = hasCapability('get_all_help_request');
  const canPayments = hasCapability('list_payments');
  const financeHistoryKey =
    finance && canPayments && helpCacheKey ? `${helpCacheKey}|${todayYmd}|${financeDays}` : '';

  useEffect(() => {
    if (!canHelp || !root || !token || !helpCacheKey || !helpResultKey) return;
    let active = true;

    const cached = getFreshHelpList(helpCacheKey);
    if (cached) {
      Promise.resolve(cached).then((items) => {
        if (active) {
          setHelpListResult((prev) =>
            prev?.key === helpResultKey ? prev : { key: helpResultKey, items },
          );
        }
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    authFetch(`${root}/api/help/admin/all`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return [];
        const json = await res.json();
        return Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
      })
      .then((items) => {
        helpListCache.set(helpCacheKey, { items, ts: Date.now() });
        if (active) setHelpListResult({ key: helpResultKey, items });
      })
      .catch(() => {
        if (active) setHelpListResult({ key: helpResultKey, items: [] });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [canHelp, root, token, helpCacheKey, helpResultKey]);

  useEffect(() => {
    if (!finance || !canPayments || !root || !token || !financeHistoryKey) return;
    let active = true;

    const cached = getFreshFinanceHistory(financeHistoryKey);
    if (cached) {
      Promise.resolve(cached).then((totals) => {
        if (active) {
          setFinanceHistoryResult((prev) =>
            prev?.key === financeHistoryKey ? prev : { key: financeHistoryKey, totals },
          );
        }
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    const startYmd = officeYmd(asOf - (financeDays - 1) * 86400000);
    const startIso = new Date(`${startYmd}T00:00:00+05:30`).toISOString();
    const endIso = new Date(`${todayYmd}T23:59:59.999+05:30`).toISOString();

    authFetch(
      `${root}/api/payments?${new URLSearchParams({ startDate: startIso, endDate: endIso })}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal },
    )
      .then(async (res) => {
        if (!res.ok) return null;
        const json = await res.json();
        const list: any[] = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
            ? json.data
            : [];
        const paiseByDay = new Map<string, number>();
        for (const p of list) {
          if (String(p?.status || '').toUpperCase() !== 'COMPLETED') continue;
          const ms = Date.parse(p?.createdAt ?? '');
          if (!Number.isFinite(ms)) continue;
          const ymd = officeYmd(ms);
          const paise = Math.round((Number(p?.amount) || 0) * 100);
          paiseByDay.set(ymd, (paiseByDay.get(ymd) ?? 0) + paise);
        }
        const totals = new Map<string, number>();
        for (const [day, paise] of paiseByDay.entries()) {
          totals.set(day, paise / 100);
        }
        return totals;
      })
      .then((totals) => {
        if (!totals) return;
        setBoundedFinanceHistory(financeHistoryKey, totals);
        if (active) setFinanceHistoryResult({ key: financeHistoryKey, totals });
      })
      .catch(() => { })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [finance, canPayments, root, token, financeHistoryKey, financeDays, asOf, todayYmd]);

  useEffect(() => {
    if (isUsingTodayData || !root || !token || !dateCacheKey || !dateResultKey) return;
    let active = true;

    const cached = getFreshDatedWork(dateCacheKey);
    if (cached) {
      Promise.resolve(cached).then((rows) => {
        if (active) {
          setDatedWorkResult((prev) =>
            prev?.key === dateResultKey ? prev : { key: dateResultKey, work: rows },
          );
        }
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15_000);

    const startMs = Date.parse(`${rangeStart}T00:00:00+05:30`);
    const endMs = Date.parse(`${rangeEnd}T23:59:59.999+05:30`);
    const nowMs = Date.now();
    const headers = { Authorization: `Bearer ${token}` };

    const fetchChecklistScoreFallback = async (): Promise<WorkRow> => {
      const res = await authFetch(
        `${root}/api/admin-score/overview?from=${rangeStart}&to=${rangeEnd}`,
        { headers, signal: controller.signal },
      );
      if (!res.ok) throw new Error('Unable to load checklists.');
      const json = await res.json();
      const employees = Array.isArray(json?.data?.employees)
        ? json.data.employees
        : Array.isArray(json?.employees)
          ? json.employees
          : [];
      let due = 0;
      let done = 0;
      for (const emp of employees) {
        const c = emp?.checklist;
        if (!c) continue;
        due += Math.max(0, (Number(c.total) || 0) - (Number(c.backlogCount) || 0));
        done += Number(c.completed) || 0;
      }
      return { route: 'checklists', label: 'Checklists', due, done, overdue: 0 };
    };

    const checklistPromise: Promise<WorkRow | null> = canAllTasks
      ? authFetch(
        `${root}/api/checklist/tasks?startDate=${rangeStart}&endDate=${rangeEnd}&limit=5000`,
        { headers, signal: controller.signal },
      ).then(async (res) => {
        if (!res.ok) {
          if (canChecklistDash) return fetchChecklistScoreFallback();
          throw new Error('Unable to load checklists.');
        }
        const body = await res.json();
        const raw = body?.data !== undefined ? body.data : body;
        const list: any[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.tasks)
            ? raw.tasks
            : Array.isArray(raw?.data)
              ? raw.data
              : Array.isArray(raw?.items)
                ? raw.items
                : [];
        let due = 0;
        let done = 0;
        let overdueCount = 0;
        for (const r of list) {
          const st = String(r.status || '').toUpperCase();
          if (['CANCELLED', 'SHIFTED', 'MISSED'].includes(st)) continue;
          due += 1;
          if (st === 'COMPLETED') done += 1;
          const schedMs = Date.parse(r.scheduledAt ?? '');
          if (
            Number.isFinite(schedMs) &&
            schedMs < nowMs &&
            ['PENDING', 'IN_PROGRESS', 'TRANSFER_REQUESTED', 'PENDING_REVIEW'].includes(st)
          ) {
            overdueCount += 1;
          }
        }
        return { route: 'checklists', label: 'Checklists', due, done, overdue: overdueCount };
      })
      : canChecklistDash
        ? fetchChecklistScoreFallback()
        : Promise.resolve(null);

    const delegationPromise: Promise<WorkRow | null> = canDelegations
      ? authFetch(
        `${root}/api/delegation/all?${new URLSearchParams({
          page: '1',
          limit: '1000',
          from: new Date(startMs).toISOString(),
          to: new Date(endMs).toISOString(),
        })}`,
        { headers, signal: controller.signal },
      ).then(async (res) => {
        if (!res.ok) throw new Error('Unable to load delegations.');
        const body = await res.json();
        const rawData = body?.data;
        const list: any[] = Array.isArray(body)
          ? body
          : Array.isArray(rawData)
            ? rawData
            : Array.isArray(rawData?.data)
              ? rawData.data
              : Array.isArray(rawData?.items)
                ? rawData.items
                : Array.isArray(body?.items)
                  ? body.items
                  : [];
        let due = 0;
        let done = 0;
        let overdueCount = 0;
        for (const r of list) {
          const st = String(r.status || '').toUpperCase().replace(/\s+/g, '_');
          if (st === 'CANCELLED') continue;
          const effDue = getEffectiveDueDate(r) ?? r.dueDate;
          const dueMs = Date.parse(effDue ?? '');
          if (Number.isFinite(dueMs)) {
            const dueYmd = officeYmd(dueMs);
            if (dueYmd >= rangeStart && dueYmd <= rangeEnd) {
              due += 1;
              if (st === 'COMPLETED') done += 1;
            }
            if (dueMs < nowMs && !['COMPLETED', 'SUBMITTED'].includes(st)) {
              overdueCount += 1;
            }
          }
        }
        return { route: 'delegation', label: 'Delegations', due, done, overdue: overdueCount };
      })
      : Promise.resolve(null);

    const memoPromise: Promise<WorkRow | null> = canMemos
      ? authFetch(
        `${root}/api/memos?${new URLSearchParams({
          page: '1',
          limit: '1',
          startDate: rangeStart,
          endDate: rangeEnd,
        })}`,
        { headers, signal: controller.signal },
      ).then(async (res) => {
        if (!res.ok) throw new Error('Unable to load memos.');
        const body = await res.json();
        const m = body?.stats ?? body?.data?.stats;
        if (!m || ![m.total, m.cancelled, m.done, m.overdue].every(Number.isFinite)) {
          throw new Error('Missing memo totals.');
        }
        return {
          route: 'memos',
          label: 'Work memos',
          due: Math.max(0, m.total - m.cancelled),
          done: m.done,
          overdue: m.overdue,
        };
      })
      : Promise.resolve(null);

    Promise.allSettled([checklistPromise, delegationPromise, memoPromise])
      .then((results) => {
        if (!active) return;
        const nextWork: WorkRow[] = [];
        for (const result of results) {
          if (result.status === 'fulfilled' && result.value) {
            nextWork.push(result.value);
          }
        }
        if (nextWork.length === 0 && results.some((r) => r.status === 'rejected')) {
          throw new Error(
            timedOut ? 'Completion lookup timed out.' : 'Unable to load completion for this date.',
          );
        }
        setBoundedDatedWork(dateCacheKey, nextWork);
        setDatedWorkResult({ key: dateResultKey, work: nextWork });
      })
      .catch((err: any) => {
        if (!active || (controller.signal.aborted && !timedOut)) return;
        setDatedWorkResult({
          key: dateResultKey,
          error: timedOut
            ? 'Completion lookup timed out.'
            : err?.message || 'Unable to load completion for this date.',
        });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    isUsingTodayData,
    root,
    token,
    dateCacheKey,
    dateResultKey,
    rangeStart,
    rangeEnd,
    canChecklistDash,
    canAllTasks,
    canDelegations,
    canMemos,
  ]);

  const currentDatedWork =
    !isUsingTodayData && dateResultKey && datedWorkResult?.key === dateResultKey
      ? datedWorkResult
      : undefined;
  const currentHelpItems =
    canHelp && helpResultKey && helpListResult?.key === helpResultKey
      ? helpListResult.items
      : undefined;
  const helpRow = currentHelpItems
    ? summarizeHelpForRange(currentHelpItems, rangeStart, rangeEnd, asOf)
    : null;
  const completionLoading = !isUsingTodayData && !currentDatedWork;
  const completionError = !isUsingTodayData ? currentDatedWork?.error : undefined;
  const baseWorkSource = isUsingTodayData ? work : (currentDatedWork?.work ?? []);
  const activeWorkSource =
    helpRow && !baseWorkSource.some((w) => w.route === 'help')
      ? [...baseWorkSource, helpRow]
      : baseWorkSource;
  const accent = isDark ? '#FDBA74' : '#B45309';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const card = s.card;
  const muted = [s.muted, { color: t.textSecondary }];
  const label = [s.label, { color: t.text }];
  const divider = { borderColor: t.border, borderBottomWidth: StyleSheet.hairlineWidth };
  const sectionLine = <View style={{ height: 1, backgroundColor: t.border, marginTop: 22 }} />;
  const surfaceBg = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(18,22,31,0.025)';
  const surfaceBorder = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(18,22,31,0.06)';
  const heading = (
    title: string,
    detail?: string,
    go?: () => void,
    icon?: React.ComponentProps<typeof Feather>['name'],
    iconTint?: string,
  ) => (
    <View style={[s.row, { marginTop: 18, marginBottom: 12 }]}>
      {icon && (
        <View style={[s.secIconWrap, { backgroundColor: (iconTint || accent) + (isDark ? '22' : '16') }]}>
          <Feather name={icon} size={14} color={iconTint || accent} />
        </View>
      )}
      <Text style={[s.heading, { color: t.text }]}>{title}</Text>
      {detail && (
        <Pressable hitSlop={10} disabled={!go} onPress={go} style={go ? s.headerPill : undefined}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: go ? accent : t.textSecondary }}>
            {detail}
          </Text>
        </Pressable>
      )}
    </View>
  );
  const overdue = work.filter((w) => w.overdue);
  const warnings = notifications.filter((n) => !n.isRead && ['ERROR', 'WARNING'].includes(n.type));
  const alerts = [
    ...overdue.map((w) => ({
      title: w.label + ' · ' + w.overdue + ' overdue',
      open: () =>
        navigate(
          w.route === 'memos'
            ? 'memos?queue=overdue'
            : w.route === 'workflows'
              ? 'web:FMS dashboard → Overdue steps'
              : w.route,
        ),
    })),
    ...groups
      .filter((g) => g.urgent)
      .map((g) => ({ title: g.label + ' · ' + g.count, open: () => navigate(g.route) })),
    ...(warnings.length
      ? [{ title: warnings.length + ' unread system warnings', open: openNotificationModal }]
      : []),
  ];
  const formatCount = (value: number) => value.toLocaleString('en-IN');
  const completionOrder = ['checklists', 'delegation', 'memos', 'help'];
  const completionWork = activeWorkSource
    .filter((w) => completionOrder.includes(w.route))
    .sort((a, b) => completionOrder.indexOf(a.route) - completionOrder.indexOf(b.route))
    .map((w) => ({
      ...w,
      shortLabel:
        w.route === 'checklists'
          ? 'Checklists'
          : w.route === 'delegation'
            ? 'Delegations'
            : w.route === 'memos'
              ? 'Memos'
              : 'Help Slips',
      dotColor:
        w.route === 'checklists'
          ? '#10b981'
          : w.route === 'delegation'
            ? Brand.orange
            : w.route === 'memos'
              ? '#3b82f6'
              : '#8b5cf6',
      pct: w.due > 0 ? Math.min(100, Math.round((w.done / w.due) * 100)) : 0,
    }));
  const completionTotals = completionWork.reduce(
    (sum, w) => ({
      done: sum.done + w.done,
      due: sum.due + w.due,
      overdue: sum.overdue + w.overdue,
    }),
    { done: 0, due: 0, overdue: 0 },
  );
  const completionTotal = completionTotals.due;
  const completionDone = completionTotals.done;
  const completionPending = Math.max(0, completionTotal - completionDone);
  const completionDelayed = Math.min(completionPending, completionTotals.overdue);
  const completionPct =
    completionTotal > 0 ? Math.min(100, Math.round((completionDone / completionTotal) * 100)) : 0;

  const completionDonutSlices = useMemo(() => {
    const TOTAL_SLICES = 180;
    if (completionTotal <= 0) return null;

    let completedSlices = Math.round((completionDone / completionTotal) * TOTAL_SLICES);
    let delayedSlices = Math.round((completionDelayed / completionTotal) * TOTAL_SLICES);

    if (completionDone > 0 && completedSlices === 0) completedSlices = 1;
    if (completionDelayed > 0 && delayedSlices === 0) delayedSlices = 1;

    if (completedSlices + delayedSlices > TOTAL_SLICES) {
      if (completedSlices > delayedSlices) {
        delayedSlices = Math.max(0, TOTAL_SLICES - completedSlices);
      } else {
        completedSlices = Math.max(0, TOTAL_SLICES - delayedSlices);
      }
    }

    const remainingSlices = Math.max(0, TOTAL_SLICES - completedSlices - delayedSlices);
    const remainingColor = isDark ? '#475569' : '#0f172a';
    const slices: { color: string; isPopped: boolean }[] = [];

    for (let i = 0; i < completedSlices; i++) {
      slices.push({ color: '#10b981', isPopped: true });
    }
    for (let i = 0; i < delayedSlices; i++) {
      slices.push({ color: '#ef4444', isPopped: false });
    }
    for (let i = 0; i < remainingSlices; i++) {
      slices.push({ color: remainingColor, isPopped: false });
    }

    while (slices.length < TOTAL_SLICES) {
      slices.push({ color: remainingColor, isPopped: false });
    }

    return slices.slice(0, TOTAL_SLICES);
  }, [completionTotal, completionDone, completionDelayed, isDark]);
  const financeHistoryTotals =
    financeHistoryKey && financeHistoryResult?.key === financeHistoryKey
      ? financeHistoryResult.totals
      : undefined;
  const financeLoadingOlder = Boolean(finance && canPayments && financeHistoryKey && !financeHistoryTotals);
  const currentYear = todayYmd.slice(0, 4);
  const financeBars = useMemo(() => {
    if (!finance) return [];
    const totalCount =
      canPayments && financeHistoryTotals ? financeDays : finance.daily.length;
    return Array.from({ length: totalCount }, (_, i) => {
      const daysAgo = totalCount - 1 - i;
      const dayMs = asOf - daysAgo * 86400000;
      const ymd = officeYmd(dayMs);
      const amount =
        daysAgo < finance.daily.length
          ? finance.daily[finance.daily.length - 1 - daysAgo]
          : (financeHistoryTotals?.get(ymd) ?? 0);
      const isToday = daysAgo === 0;
      const dayNum = officeDayNum.format(dayMs);
      const shortLabel = isToday
        ? 'Today'
        : dayNum === '1' || i === 0
          ? officeDay.format(dayMs)
          : dayNum;
      const fullTitle = isToday
        ? `Today · ${officeDay.format(dayMs)}`
        : daysAgo === 1
          ? `Yesterday · ${officeDay.format(dayMs)}`
          : ymd.slice(0, 4) === currentYear
            ? officeFullDay.format(dayMs)
            : officeFullDayYear.format(dayMs);
      return { ymd, dayMs, daysAgo, amount, isToday, shortLabel, fullTitle };
    });
  }, [finance, canPayments, financeHistoryTotals, financeDays, asOf, currentYear]);
  const barGap = 9;
  const olderPillWidth = 50;
  const barWidth =
    chartViewportWidth > 0
      ? Math.max(36, Math.floor((chartViewportWidth - barGap * 6) / 7))
      : 38;
  const financeMax = Math.max(1, ...financeBars.map((b) => b.amount));
  const selectedFinanceBar = selectedFinanceYmd
    ? financeBars.find((b) => b.ymd === selectedFinanceYmd)
    : undefined;
  return (
    <>
      {!!unavailable.length && (
        <Pressable style={[card, { marginTop: 12 }]} onPress={retry}>
          <Text style={[label, { color: accent }]}>Partial results · Retry</Text>
          <Text style={muted}>Unavailable — {unavailable.join(', ')}</Text>
        </Pressable>
      )}
      {!data.sections.length && (
        <Text style={muted}>No dashboard modules are available for this account.</Text>
      )}
      {!!alerts.length && (
        <>
          {sectionLine}
          <View
            style={[
              s.alertBanner,
              {
                backgroundColor: isDark ? 'rgba(252,165,165,0.08)' : 'rgba(180,35,24,0.05)',
                borderColor: isDark ? 'rgba(252,165,165,0.18)' : 'rgba(180,35,24,0.14)',
              },
            ]}
            onLayout={(e) => onInboxLayout(e.nativeEvent.layout.y)}
          >
            <Pressable
              onPress={() => (alerts.length === 1 ? alerts[0].open() : setExpanded(!expanded))}
              style={s.row}
            >
              <View style={[s.secIconWrap, { backgroundColor: danger + (isDark ? '26' : '18') }]}>
                <Feather name="alert-triangle" size={14} color={danger} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[label, { color: danger }]}>
                  {alerts.length === 1 ? alerts[0].title : alerts.length + ' areas need attention'}
                </Text>
                {!expanded && alerts.length > 1 && (
                  <Text style={{ color: danger, fontSize: 12, opacity: 0.85 }}>{alerts[0].title}</Text>
                )}
              </View>
              <Feather
                name={alerts.length === 1 ? 'chevron-right' : expanded ? 'chevron-up' : 'chevron-down'}
                color={danger}
                size={17}
              />
            </Pressable>
            {expanded &&
              alerts.length > 1 &&
              alerts.map((a) => (
                <Pressable
                  key={a.title}
                  onPress={a.open}
                  style={[s.row, s.alertChildRow, { borderTopColor: isDark ? 'rgba(252,165,165,0.14)' : 'rgba(180,35,24,0.1)' }]}
                >
                  <Text style={[label, { flex: 1 }]}>{a.title}</Text>
                  <Feather name="arrow-up-right" color={danger} size={15} />
                </Pressable>
              ))}
          </View>
        </>
      )}
      {(completionWork.length > 0 || !isUsingTodayData) && (
        <View style={s.section}>
          {sectionLine}
          {heading('Organization overview', unavailable.length ? 'Partial' : undefined, undefined, 'grid', isDark ? '#93C5FD' : '#2563EB')}
          <View
            style={[
              s.completionCard,
              {
                backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
              },
            ]}
          >
            <View style={s.completionHeader}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setWorkView('completion')}
                style={s.completionHeaderLeft}
              >
                <View
                  style={[
                    s.completionIconWrap,
                    { backgroundColor: isDark ? primaryAlpha(0.16) : '#ffffff' },
                  ]}
                >
                  <Feather name="check-square" size={13} color={Brand.orange} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={s.completionTitleRow}>
                    <Text style={[s.completionTitle, { color: t.text }]}>Completion</Text>
                    <Feather name="chevron-right" size={14} color={t.textSecondary} />
                  </View>
                  <Text style={muted} numberOfLines={1}>
                    {completionLoading
                      ? `Loading ${selectedDateLabel}...`
                      : completionTotal > 0
                        ? `${formatCount(completionDone)} of ${formatCount(completionTotal)} due ${isUsingTodayData ? 'today' : isSingleDay ? `on ${selectedDateLabel}` : selectedDateLabel
                        }`
                        : isUsingTodayData
                          ? 'No work due today'
                          : isSingleDay
                            ? `No work due on ${selectedDateLabel}`
                            : `No work due ${selectedDateLabel}`}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change completion date"
                hitSlop={8}
                onPress={() => setCalendarOpen(true)}
                style={[
                  s.datePill,
                  {
                    backgroundColor: isDark ? '#1e2430' : '#ffffff',
                    borderColor: isUsingTodayData
                      ? isDark
                        ? 'rgba(255,255,255,0.08)'
                        : '#fed7aa'
                      : Brand.orange,
                  },
                ]}
              >
                <Feather name="calendar" size={10} color={Brand.orange} />
                <Text style={[s.datePillText, { color: t.text }]}>{selectedDateLabel}</Text>
                <Feather name="chevron-down" size={10} color={t.textSecondary} />
              </Pressable>
            </View>

            {completionLoading ? (
              <View style={s.completionLoadingWrap}>
                <ActivityIndicator size="small" color={Brand.orange} />
              </View>
            ) : completionError ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (dateCacheKey) datedWorkCache.delete(dateCacheKey);
                  setDateAttempt((n) => n + 1);
                }}
                style={s.completionErrorRow}
              >
                <Text style={[muted, { flex: 1 }]}>{completionError}</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: accent }}>Retry</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setWorkView('completion')}
                style={s.tasksContentRow}
              >
                <View style={s.tasksDetailCol}>
                  {completionWork.map((item, idx) => (
                    <React.Fragment key={item.route}>
                      {idx > 0 && (
                        <View
                          style={[
                            s.taskDetailDivider,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255, 255, 255, 0.08)'
                                : 'rgba(0, 0, 0, 0.06)',
                            },
                          ]}
                        />
                      )}
                      <View style={s.taskDetailLine}>
                        <View style={s.taskDetailLabelRow}>
                          <View style={[s.taskDetailDot, { backgroundColor: item.dotColor }]} />
                          <Text style={[s.taskDetailLabel, { color: t.textSecondary }]}>
                            {item.shortLabel}
                          </Text>
                        </View>
                        <Text
                          style={[
                            s.taskDetailValue,
                            {
                              color:
                                item.due > 0 && item.done === item.due
                                  ? '#10b981'
                                  : t.text,
                            },
                          ]}
                        >
                          {formatCount(item.done)}/{formatCount(item.due)}
                          <Text style={[s.taskDetailPct, { color: t.textSecondary }]}>
                            {` · ${item.pct}%`}
                          </Text>
                        </Text>
                      </View>
                    </React.Fragment>
                  ))}
                </View>

                <View style={s.donutChartWrapper}>
                  <View style={s.donutDialContainer}>
                    {completionDonutSlices === null ? (
                      <View
                        style={[
                          s.donutFullRing,
                          { borderColor: isDark ? '#262626' : '#e2e8f0' },
                        ]}
                      />
                    ) : completionDone === completionTotal && completionTotal > 0 ? (
                      <View
                        style={[
                          s.donutFullRing,
                          s.donutPoppedRing,
                          { borderColor: '#10b981' },
                        ]}
                      />
                    ) : (
                      completionDonutSlices.map((slice, index) => {
                        const deg = (360 / 180) * index;
                        return (
                          <View
                            key={index}
                            style={[
                              s.donutSlice,
                              slice.isPopped ? s.donutSlicePopped : s.donutSliceNormal,
                              {
                                backgroundColor: slice.color,
                                transform: [
                                  { rotate: `${deg}deg` },
                                  { translateY: slice.isPopped ? -37 : -35 },
                                ],
                              },
                            ]}
                          />
                        );
                      })
                    )}

                    <View
                      style={[
                        s.donutCenterHub,
                        {
                          backgroundColor: isDark ? '#1a1614' : '#ffffff',
                          borderColor: isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.04)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          s.donutCenterPct,
                          {
                            color:
                              completionDone === completionTotal && completionTotal > 0
                                ? '#10b981'
                                : t.text,
                          },
                        ]}
                      >
                        {completionPct}%
                      </Text>
                      <Text
                        style={[
                          s.donutCenterSub,
                          {
                            color:
                              completionDone === completionTotal && completionTotal > 0
                                ? '#10b981'
                                : t.textSecondary,
                          },
                        ]}
                      >
                        Completed
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            )}
          </View>
        </View>
      )}

      <View style={s.section}>
        <MonthlyAttendanceOverview asOf={data.asOf} onChanged={retry} />
      </View>

      <DepartmentPerformance asOf={data.asOf} navigate={navigate} />
      {workView && (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => setWorkView(null)}
        >
          <View
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 18 }}
          >
            <View style={{ backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 16, padding: 16, maxHeight: '80%' }}>
              <View style={s.row}>
                <Text style={[s.heading, { color: t.text }]}>Work completed</Text>
                <Pressable accessibilityLabel="Close" hitSlop={12} onPress={() => setWorkView(null)}>
                  <Feather name="x" color={t.text} size={22} />
                </Pressable>
              </View>
              <Text style={[muted, { marginVertical: 12 }]}>
                {!isUsingTodayData
                  ? isSingleDay
                    ? `Completed out of records due on ${selectedDateLabel}`
                    : `Completed out of records due ${selectedDateLabel}`
                  : data.source === 'modules'
                    ? 'Completed out of all eligible records'
                    : 'Completed out of records due today'}
              </Text>
              <ScrollView>
                {completionWork.map((w) => (
                  <Pressable
                    key={w.route}
                    accessibilityRole="button"
                    style={[s.row, { paddingVertical: 14 }, divider]}
                    onPress={() => {
                      setWorkView(null);
                      navigate(w.route);
                    }}
                  >
                    <Text style={[label, { flex: 1 }]}>{w.shortLabel}</Text>
                    <Text style={label}>
                      {formatCount(w.done)} / {formatCount(w.due)}
                    </Text>
                    <Feather name="chevron-right" color={t.textSecondary} size={16} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={rangeStart}
        endDate={rangeEnd}
        onApply={({ startDate, endDate }) => {
          if (!startDate && !endDate) {
            setSelectedWorkRange(null);
            return;
          }
          const sDate = startDate || endDate;
          const eDate = endDate || startDate;
          if (sDate === todayYmd && eDate === todayYmd) {
            setSelectedWorkRange(null);
          } else {
            setSelectedWorkRange({ startDate: sDate, endDate: eDate });
          }
        }}
        title="Select date range"
      />
      {followUps && (
        <>
          {sectionLine}
          <View>
            {heading('Upcoming sales follow-ups', undefined, undefined, 'phone-outgoing', accent)}
            {followUps.items.length ? (
              <>
                <View
                  style={[
                    s.kpiStrip,
                    { backgroundColor: surfaceBg, borderColor: surfaceBorder },
                  ]}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[muted, { fontWeight: '600' }]}>Due today</Text>
                    <Text style={[s.number, { color: followUps.today ? accent : t.text }]}>
                      {followUps.today}
                    </Text>
                  </View>
                  <View
                    style={{ flex: 1, gap: 3, paddingLeft: 14, borderLeftWidth: 1, borderColor: t.border }}
                  >
                    <Text style={[muted, { fontWeight: '600' }]}>Next 6 days</Text>
                    <Text style={[s.number, { color: t.text }]}>{followUps.later}</Text>
                  </View>
                </View>
                {followUps.items.map((item) => {
                  const dueDay = officeDay.format(new Date(item.dueAt));
                  const sameDay = dueDay === today;
                  const day = sameDay ? 'Today' : dueDay === tomorrow ? 'Tomorrow' : dueDay;
                  return (
                    <View key={item.id} style={[s.row, divider, { paddingVertical: 12, flexWrap: 'wrap' }]}>
                      <View style={{ flexBasis: 130, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 3 }}>
                        <Text style={label}>{item.target}</Text>
                        <Text style={muted}>
                          {item.owner === 'Owner unavailable' ? item.owner : 'Assigned to ' + item.owner}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 3 }}>
                        <View
                          style={[
                            s.dayBadge,
                            {
                              backgroundColor: sameDay
                                ? accent + (isDark ? '24' : '16')
                                : surfaceBg,
                            },
                          ]}
                        >
                          <Text style={[s.dayBadgeText, { color: sameDay ? accent : t.text }]}>{day}</Text>
                        </View>
                        <Text style={muted}>{time(item.dueAt)}</Text>
                      </View>
                    </View>
                  );
                })}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigate('web:CRM → Follow-ups')}
                  style={[s.row, { paddingTop: 14, minHeight: 42 }]}
                >
                  <Feather name="monitor" size={15} color={accent} />
                  <Text style={[label, { flex: 1, color: accent, fontSize: 13 }]}>
                    Find all follow-ups in BAS web
                  </Text>
                  <Feather name="chevron-right" size={15} color={accent} />
                </Pressable>
              </>
            ) : (
              <Text style={[muted, { marginTop: 4 }]}>
                No sales follow-ups scheduled for the next 7 days.
              </Text>
            )}
          </View>
        </>
      )}
      {finance && (
        <>
          {sectionLine}
          {heading('Collections', 'Payments ›', () => navigate('payments'), 'trending-up', '#10B981')}
          <View
            style={[
              s.financeBox,
              {
                backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
              },
            ]}
          >
            <Pressable onPress={() => navigate('payments')} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={[muted, { fontWeight: '600' }]}>Confirmed this month</Text>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[s.number, { fontSize: 28, color: t.text, marginTop: 3 }]}
                >
                  {money.format(finance.month)}
                </Text>
              </View>
              <View style={[s.todayPill, { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5' }]}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#059669' }}>
                  Today {money.format(finance.today)}
                </Text>
              </View>
            </Pressable>
            <ScrollView
              ref={chartScrollRef}
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              onLayout={(e) => {
                const w = Math.floor(e.nativeEvent.layout.width);
                if (w > 0 && w !== chartViewportWidth) {
                  setChartViewportWidth(w);
                }
              }}
              onScrollBeginDrag={() => {
                chartScrollModeRef.current = 'none';
              }}
              onContentSizeChange={(w) => {
                const prev = prevChartWidthRef.current;
                prevChartWidthRef.current = w;
                if (chartScrollModeRef.current === 'end') {
                  chartScrollRef.current?.scrollToEnd({ animated: false });
                } else if (chartScrollModeRef.current === 'preserve') {
                  const delta = w - prev;
                  if (delta > 0) {
                    chartScrollRef.current?.scrollTo({ x: delta, animated: false });
                  }
                  chartScrollModeRef.current = 'none';
                }
              }}
              style={s.chartScroll}
              contentContainerStyle={s.chartRow}
            >
              {canPayments && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Load 30 older days"
                  disabled={financeLoadingOlder}
                  onPress={() => {
                    chartScrollModeRef.current = 'preserve';
                    setFinanceDays((d) => d + 30);
                  }}
                  style={[
                    s.olderDaysPill,
                    {
                      width: olderPillWidth,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                      borderColor: isDark ? primaryAlpha(0.32) : '#fed7aa',
                    },
                  ]}
                >
                  {financeLoadingOlder ? (
                    <ActivityIndicator size="small" color={Brand.orange} />
                  ) : (
                    <>
                      <Feather name="chevron-left" size={12} color={Brand.orange} />
                      <Text style={s.olderDaysText}>+30d</Text>
                    </>
                  )}
                </Pressable>
              )}
              {financeBars.map((bar) => {
                const isSelected = selectedFinanceYmd === bar.ymd;
                const barBg =
                  isSelected || (selectedFinanceYmd === null && bar.isToday)
                    ? Brand.darkOrange
                    : bar.isToday
                      ? primaryAlpha(0.38)
                      : isDark
                        ? 'rgba(255,255,255,0.14)'
                        : 'rgba(18,22,31,0.12)';
                const barHeight =
                  bar.amount <= 0
                    ? 4
                    : Math.min(62, Math.max(10, Math.sqrt(bar.amount / financeMax) * 62));
                return (
                  <Pressable
                    key={bar.ymd}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${bar.fullTitle} ${money.format(bar.amount)}`}
                    onPress={() => {
                      chartScrollModeRef.current = 'none';
                      setSelectedFinanceYmd((prev) => (prev === bar.ymd ? null : bar.ymd));
                    }}
                    style={[s.barCol, { width: barWidth }]}
                  >
                    <View style={s.barTrack}>
                      <View
                        style={[
                          s.barFill,
                          {
                            height: barHeight,
                            backgroundColor: barBg,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        s.barDayText,
                        {
                          color: isSelected ? Brand.darkOrange : t.textSecondary,
                          fontWeight: isSelected || bar.isToday ? '800' : '600',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {bar.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {selectedFinanceBar ? (
              <View
                style={[
                  s.selectedDayRow,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.75)',
                    borderColor: isDark ? primaryAlpha(0.32) : '#fed7aa',
                  },
                ]}
              >
                <Text style={[muted, { flex: 1, fontWeight: '600', color: t.textSecondary }]}>
                  {selectedFinanceBar.fullTitle}
                </Text>
                <Text style={[s.selectedDayAmount, { color: t.text }]}>
                  {money.format(selectedFinanceBar.amount)}
                </Text>
              </View>
            ) : (
              <Text style={[muted, { marginTop: 10 }]}>
                {`Last ${financeBars.length} days · Scroll for older dates`}
              </Text>
            )}
          </View>
        </>
      )}
      <EmployeeAccountability asOf={data.asOf} navigate={navigate} />
      {!!notifications.length && (
        <>
          {sectionLine}
          {heading('Recent updates', 'Notifications ›', openNotificationModal, 'bell', isDark ? '#A78BFA' : '#7C3AED')}
          <View style={card}>
            {notifications.slice(0, 3).map((n, idx) => (
              <View
                key={n.id}
                style={[
                  s.row,
                  { paddingVertical: 10 },
                  idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                ]}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: n.isRead ? t.border : t.primary,
                  }}
                />
                <Text style={[label, { flex: 1, fontSize: 13.5 }]} numberOfLines={2}>
                  {n.title}
                </Text>
                <Text style={[muted, { fontWeight: '600' }]}>
                  {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
      <Text style={[muted, { textAlign: 'center', marginVertical: 22 }]}>
        Updated {time(data.asOf)} IST · Pull to refresh
      </Text>
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  card: { paddingVertical: 4 },
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  alertBanner: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 10,
  },
  alertChildRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  section: { flexShrink: 0, width: '100%' },
  completionCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  completionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  completionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  completionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  datePillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  completionLoadingWrap: {
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completionErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  tasksContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 16,
  },
  tasksDetailCol: {
    flex: 1,
    justifyContent: 'center',
  },
  taskDetailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  taskDetailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskDetailDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  taskDetailLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  taskDetailValue: {
    fontSize: 13.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  taskDetailPct: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  taskDetailDivider: {
    height: StyleSheet.hairlineWidth,
  },
  donutChartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 104,
    height: 104,
  },
  donutDialContainer: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutFullRing: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 17,
  },
  donutPoppedRing: {
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 21,
  },
  donutSlice: {
    position: 'absolute',
    width: 2.4,
    borderRadius: 0,
  },
  donutSliceNormal: {
    height: 20,
  },
  donutSlicePopped: {
    height: 24,
  },
  donutCenterHub: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 10,
  },
  donutCenterPct: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  donutCenterSub: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginTop: 1,
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  dayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  financeBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: Brand.darkOrange,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 3px 12px rgba(234, 88, 12, 0.07)',
      },
    }),
  },
  todayPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  chartScroll: {
    marginTop: 14,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    minWidth: '100%',
  },
  olderDaysPill: {
    height: 64,
    paddingHorizontal: 6,
    marginBottom: 18,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  olderDaysText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
  barCol: {
    alignItems: 'center',
    gap: 5,
  },
  barTrack: {
    width: '100%',
    height: 64,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barDayText: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  selectedDayRow: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectedDayAmount: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  number: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  muted: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 19, fontVariant: ['tabular-nums'] },
  heading: {
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0,
    fontSize: 16.5,
    letterSpacing: -0.3,
    fontWeight: '700',
  },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 4 },
});
