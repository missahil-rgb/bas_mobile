// Breadcrumb: bas_mobile/src/components/admin/dashboard/EmployeeAccountability.tsx

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../hooks/useTheme';
import { authFetch } from '../../../utils/authFetch';

interface LowScoreRow {
  id: string;
  name: string;
  role?: string;
  score: number;
  totalTasks: number;
}

interface OverdueDoerRow {
  id: string;
  name: string;
  overdue: number;
  pending: number;
  total: number;
}

type AccountabilityTab = 'scores' | 'overdue';
type AccountabilityPeriod = 'month' | 'week' | 'all';

interface TabResult<T> {
  key: string;
  rows?: T[];
  error?: string;
}

interface CacheEntry<T> {
  value: T;
  ts: number;
}

interface AccountabilityEligibility {
  excludedEmpIds: Set<string>;
  excludedIdentifiers: Set<string>;
}

const EMPTY_ELIGIBILITY: AccountabilityEligibility = {
  excludedEmpIds: new Set<string>(),
  excludedIdentifiers: new Set<string>(),
};

const PERIOD_LABELS: Record<AccountabilityPeriod, string> = {
  month: 'This month',
  week: 'Last 7 days',
  all: 'All time',
};

const CACHE_TTL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_CACHE_ENTRIES = 12;

const scoresCache = new Map<string, CacheEntry<LowScoreRow[]>>();
const overdueCache = new Map<string, CacheEntry<OverdueDoerRow[]>>();
const eligibilityCache = new Map<string, CacheEntry<AccountabilityEligibility>>();
const eligibilityInflight = new Map<string, Promise<AccountabilityEligibility>>();

function getFreshCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.ts >= CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setBoundedCache<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T) {
  if (cache.has(key)) cache.delete(key);
  while (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
  cache.set(key, { value, ts: Date.now() });
}

function addNonEmptyId(target: Set<string>, raw: unknown) {
  if (raw === null || raw === undefined) return;
  const str = String(raw).trim();
  if (str) target.add(str);
}

async function fetchJsonWithTimeout(url: string, token: string): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await authFetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAttendanceConfigs(root: string, token: string): Promise<any[] | null> {
  const firstPage = await fetchJsonWithTimeout(
    `${root}/api/attendance/config/employees?page=1&limit=1000`,
    token,
  );
  if (!firstPage) return null;
  const rows = Array.isArray(firstPage?.data) ? [...firstPage.data] : [];
  const totalPages = Math.min(Number(firstPage?.totalPages) || 1, 10);
  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        fetchJsonWithTimeout(
          `${root}/api/attendance/config/employees?page=${i + 2}&limit=1000`,
          token,
        ),
      ),
    );
    for (const page of restPages) {
      if (Array.isArray(page?.data)) rows.push(...page.data);
    }
  }
  return rows;
}

function getOrFetchEligibility({
  root,
  token,
  accountKey,
  canAttendancePolicies,
  canEmployeesList,
}: {
  root: string;
  token: string;
  accountKey: string;
  canAttendancePolicies: boolean;
  canEmployeesList: boolean;
}): Promise<AccountabilityEligibility> {
  if (!canAttendancePolicies && !canEmployeesList) {
    return Promise.resolve(EMPTY_ELIGIBILITY);
  }
  const cacheKey = `${accountKey}|${canAttendancePolicies ? '1' : '0'}|${canEmployeesList ? '1' : '0'}`;
  const cached = getFreshCache(eligibilityCache, cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = eligibilityInflight.get(cacheKey);
  if (pending) return pending;

  const task = (async (): Promise<AccountabilityEligibility> => {
    const [configs, employeesJson] = await Promise.all([
      canAttendancePolicies ? fetchAttendanceConfigs(root, token) : Promise.resolve([]),
      canEmployeesList
        ? fetchJsonWithTimeout(`${root}/api/employees/list`, token)
        : Promise.resolve(null),
    ]);

    const excludedEmpIds = new Set<string>();
    const excludedIdentifiers = new Set<string>();

    for (const cfg of configs ?? []) {
      const empId = String(cfg?.employeeId || cfg?.employee?.id || '').trim();
      const attendanceRequired =
        cfg?.isAttendanceRequired !== false &&
        cfg?.attendanceRequired !== false &&
        cfg?.isActive !== false;
      if (empId && !attendanceRequired) {
        excludedEmpIds.add(empId);
        excludedIdentifiers.add(empId);
      }
    }

    const employees = Array.isArray(employeesJson?.data)
      ? employeesJson.data
      : Array.isArray(employeesJson)
        ? employeesJson
        : [];
    for (const emp of employees) {
      const empId = String(emp?.id || '').trim();
      const isScorable = emp?.isScorable !== false;
      const attendanceOff = empId !== '' && excludedEmpIds.has(empId);
      if (!isScorable || attendanceOff) {
        if (empId && !isScorable) excludedEmpIds.add(empId);
        addNonEmptyId(excludedIdentifiers, emp?.id);
        addNonEmptyId(excludedIdentifiers, emp?.employeeId);
        addNonEmptyId(excludedIdentifiers, emp?.user?.id);
        addNonEmptyId(excludedIdentifiers, emp?.user?.username);
      }
    }

    const value = { excludedEmpIds, excludedIdentifiers };
    const attendanceComplete = !canAttendancePolicies || configs !== null;
    const employeesComplete = !canEmployeesList || employeesJson !== null;
    if (attendanceComplete && employeesComplete) {
      setBoundedCache(eligibilityCache, cacheKey, value);
    }
    return value;
  })().finally(() => {
    eligibilityInflight.delete(cacheKey);
  });

  eligibilityInflight.set(cacheKey, task);
  return task;
}

function getPeriodRange(
  asOfDay: string,
  period: AccountabilityPeriod,
): { from?: string; to?: string } {
  if (period === 'all') return {};
  const base = new Date(`${asOfDay}T00:00:00Z`);
  if (period === 'week') {
    base.setUTCDate(base.getUTCDate() - 6);
  } else {
    base.setUTCDate(1);
  }
  return { from: base.toISOString().slice(0, 10), to: asOfDay };
}

function parseLowScores(json: any, eligibility: AccountabilityEligibility): LowScoreRow[] {
  const list = Array.isArray(json?.data?.employees)
    ? json.data.employees
    : Array.isArray(json?.employees)
      ? json.employees
      : [];
  return list
    .filter((emp: any) => {
      if (emp?.isScorable === false) return false;
      const dbId = String(emp?.dbId || emp?.id || '').trim();
      const empId = String(emp?.id || emp?.dbId || '').trim();
      if (dbId && eligibility.excludedEmpIds.has(dbId)) return false;
      if (empId && eligibility.excludedIdentifiers.has(empId)) return false;
      return Number(emp?.overallScore) < -20;
    })
    .sort((a: any, b: any) => Number(a.overallScore) - Number(b.overallScore))
    .map(
      (emp: any): LowScoreRow => ({
        id: String(emp.id || emp.dbId || emp.name || 'emp'),
        name: String(emp.name || 'Employee'),
        role: emp.role ? String(emp.role) : undefined,
        score: Math.round(Number(emp.overallScore) * 10) / 10,
        totalTasks: Number(emp.totalTasks) || 0,
      }),
    );
}

function parseOverdueStaff(json: any, eligibility: AccountabilityEligibility): OverdueDoerRow[] {
  const list = Array.isArray(json?.data) ? json.data : [];
  return list
    .filter((d: any) => {
      const assignedTo = String(d?.assignedTo || '').trim();
      if (!assignedTo || (Number(d?.overdueTasks) || 0) <= 0) return false;
      if (eligibility.excludedEmpIds.has(assignedTo)) return false;
      if (eligibility.excludedIdentifiers.has(assignedTo)) return false;
      return true;
    })
    .sort((a: any, b: any) => (Number(b.overdueTasks) || 0) - (Number(a.overdueTasks) || 0))
    .map(
      (d: any): OverdueDoerRow => ({
        id: String(d.assignedTo),
        name: String(d.assigneeName || 'Employee'),
        overdue: Number(d.overdueTasks) || 0,
        pending: Number(d.pendingTasks) || 0,
        total: Number(d.totalTasks) || 0,
      }),
    );
}

export function EmployeeAccountability({
  asOf,
  navigate,
}: {
  asOf: string;
  navigate: (route: string) => void;
}) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const canDoer = hasCapability('view_work_status_doer_report');
  const canAttendancePolicies = hasCapability('view_attendance_policies');
  const canEmployeesList = hasCapability('list_employees');

  const [tab, setTab] = useState<AccountabilityTab>('scores');
  const [period, setPeriod] = useState<AccountabilityPeriod>('month');
  const [scoresAttempt, setScoresAttempt] = useState(0);
  const [overdueAttempt, setOverdueAttempt] = useState(0);

  const [fallbackTime] = useState(() => Date.now());
  const parsedAsOf = Date.parse(asOf || '');
  const asOfMs = Number.isFinite(parsedAsOf) ? parsedAsOf : fallbackTime;
  const asOfDay = new Date(asOfMs + 330 * 60000).toISOString().slice(0, 10);

  const root = apiUrl ? apiUrl.replace(/\/+$/, '').replace(/\/api$/, '') : '';
  const accountKey = root && token ? `${root}|${token.slice(-12)}` : '';
  const cacheBaseKey = accountKey ? `${accountKey}|${period}|${asOfDay}` : '';
  const scoresKey = cacheBaseKey ? `${cacheBaseKey}|${scoresAttempt}` : '';
  const overdueKey = cacheBaseKey ? `${cacheBaseKey}|${overdueAttempt}` : '';

  const [scoresResult, setScoresResult] = useState<TabResult<LowScoreRow> | undefined>(() => {
    if (!cacheBaseKey || !scoresKey) return undefined;
    const cached = getFreshCache(scoresCache, cacheBaseKey);
    return cached ? { key: scoresKey, rows: cached } : undefined;
  });

  const [overdueResult, setOverdueResult] = useState<TabResult<OverdueDoerRow> | undefined>(() => {
    if (!cacheBaseKey || !overdueKey) return undefined;
    const cached = getFreshCache(overdueCache, cacheBaseKey);
    return cached ? { key: overdueKey, rows: cached } : undefined;
  });

  const currentScores = scoresKey && scoresResult?.key === scoresKey ? scoresResult : undefined;
  const currentOverdue = overdueKey && overdueResult?.key === overdueKey ? overdueResult : undefined;
  const scoresSettled = Boolean(currentScores);
  const { from, to } = getPeriodRange(asOfDay, period);

  useEffect(() => {
    if (!token || !root || !cacheBaseKey || !scoresKey) return;
    let active = true;

    const cached = getFreshCache(scoresCache, cacheBaseKey);
    if (cached) {
      Promise.resolve(cached).then((rows) => {
        if (active) {
          setScoresResult((prev) => (prev?.key === scoresKey ? prev : { key: scoresKey, rows }));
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
    }, REQUEST_TIMEOUT_MS);

    const query = from && to ? `?from=${from}&to=${to}` : '';
    const scorePromise = authFetch(`${root}/api/admin-score/overview${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'You don’t have access to score overview.'
            : 'Unable to load accountability scores.',
        );
      }
      return res.json();
    });
    const eligibilityPromise = getOrFetchEligibility({
      root,
      token,
      accountKey,
      canAttendancePolicies,
      canEmployeesList,
    });

    Promise.all([scorePromise, eligibilityPromise])
      .then(([json, eligibility]) => {
        const rows = parseLowScores(json, eligibility);
        setBoundedCache(scoresCache, cacheBaseKey, rows);
        if (active) setScoresResult({ key: scoresKey, rows });
      })
      .catch((err: any) => {
        if (!active || (controller.signal.aborted && !timedOut)) return;
        setScoresResult({
          key: scoresKey,
          error: timedOut
            ? 'Score overview timed out.'
            : err?.message || 'Unable to load accountability scores.',
        });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    token,
    root,
    accountKey,
    cacheBaseKey,
    scoresKey,
    from,
    to,
    canAttendancePolicies,
    canEmployeesList,
  ]);

  useEffect(() => {
    if (!canDoer || !token || !root || !cacheBaseKey || !overdueKey) return;
    // Load the active tab uncontended first; prefetch Overdue staff once scores finish (for bounded periods).
    const shouldLoad = tab === 'overdue' || (period !== 'all' && scoresSettled);
    if (!shouldLoad) return;

    let active = true;

    const cached = getFreshCache(overdueCache, cacheBaseKey);
    if (cached) {
      Promise.resolve(cached).then((rows) => {
        if (active) {
          setOverdueResult((prev) => (prev?.key === overdueKey ? prev : { key: overdueKey, rows }));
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
    }, REQUEST_TIMEOUT_MS);

    const query = from && to ? `?fromDate=${from}&toDate=${to}` : '';
    const overduePromise = authFetch(`${root}/api/dashboard/work-status/doer-report${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'You don’t have access to overdue staff report.'
            : 'Unable to load overdue staff report.',
        );
      }
      return res.json();
    });
    const eligibilityPromise = getOrFetchEligibility({
      root,
      token,
      accountKey,
      canAttendancePolicies,
      canEmployeesList,
    });

    Promise.all([overduePromise, eligibilityPromise])
      .then(([json, eligibility]) => {
        const rows = parseOverdueStaff(json, eligibility);
        setBoundedCache(overdueCache, cacheBaseKey, rows);
        if (active) setOverdueResult({ key: overdueKey, rows });
      })
      .catch((err: any) => {
        if (!active || (controller.signal.aborted && !timedOut)) return;
        setOverdueResult({
          key: overdueKey,
          error: timedOut
            ? 'Overdue staff report timed out.'
            : err?.message || 'Unable to load overdue staff report.',
        });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    canDoer,
    token,
    root,
    accountKey,
    cacheBaseKey,
    overdueKey,
    from,
    to,
    tab,
    period,
    scoresSettled,
    canAttendancePolicies,
    canEmployeesList,
  ]);

  if (!token || !apiUrl) return null;

  const handleSelectPeriod = (nextPeriod: AccountabilityPeriod) => {
    setPeriod(nextPeriod);
    if (!accountKey) return;
    const nextCacheBase = `${accountKey}|${nextPeriod}|${asOfDay}`;
    const nextScoresKey = `${nextCacheBase}|${scoresAttempt}`;
    const cachedScores = getFreshCache(scoresCache, nextCacheBase);
    if (cachedScores) {
      setScoresResult({ key: nextScoresKey, rows: cachedScores });
    }
    if (canDoer) {
      const nextOverdueKey = `${nextCacheBase}|${overdueAttempt}`;
      const cachedOverdue = getFreshCache(overdueCache, nextCacheBase);
      if (cachedOverdue) {
        setOverdueResult({ key: nextOverdueKey, rows: cachedOverdue });
      }
    }
  };

  const handleRetryActive = () => {
    if (!cacheBaseKey) return;
    const eligibilityKey = `${accountKey}|${canAttendancePolicies ? '1' : '0'}|${canEmployeesList ? '1' : '0'}`;
    eligibilityCache.delete(eligibilityKey);
    eligibilityInflight.delete(eligibilityKey);
    if (tab === 'scores') {
      scoresCache.delete(cacheBaseKey);
      setScoresAttempt((n) => n + 1);
    } else {
      overdueCache.delete(cacheBaseKey);
      setOverdueAttempt((n) => n + 1);
    }
  };

  const accent = isDark ? '#FDBA74' : '#A8430B';
  const danger = isDark ? '#FCA5A5' : '#B42318';
  const muted = [s.note, { color: t.textSecondary }];

  const activeResult = tab === 'scores' ? currentScores : currentOverdue;
  const activeLoading = !activeResult;
  const activeError = activeResult?.error;
  const activeRows = activeResult?.rows ?? [];

  return (
    <View style={[s.section, { borderTopColor: t.border }]}>
      <View style={s.headingRow}>
        <View style={s.headingLeft}>
          <View style={[s.secIconWrap, { backgroundColor: danger + (isDark ? '22' : '14') }]}>
            <Feather name="shield" size={14} color={danger} />
          </View>
          <Text style={[s.heading, { color: t.text }]}>Employee Accountability</Text>
        </View>
        <Pressable hitSlop={10} onPress={() => navigate('employees')}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: accent }}>View all ›</Text>
        </Pressable>
      </View>

      <View style={s.card}>
        <View style={s.periods}>
          {(Object.keys(PERIOD_LABELS) as AccountabilityPeriod[]).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: value === period }}
              style={[s.period, { borderColor: value === period ? accent : t.border }]}
              onPress={() => handleSelectPeriod(value)}
            >
              <Text style={[s.periodText, { color: period === value ? accent : t.textSecondary }]}>
                {PERIOD_LABELS[value]}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={s.tabsRow}>
          <Pressable
            onPress={() => {
              setTab('scores');
            }}
            style={[
              s.tabChip,
              {
                backgroundColor: tab === 'scores' ? t.text : t.cardAlt,
                borderColor: tab === 'scores' ? t.text : t.border,
              },
            ]}
          >
            <Text style={[s.tabText, { color: tab === 'scores' ? t.card : t.text }]}>
              {currentScores?.rows
                ? `Low scores (<-20) · ${currentScores.rows.length}`
                : 'Low scores (<-20)'}
            </Text>
          </Pressable>

          {canDoer && (
            <Pressable
              onPress={() => {
                setTab('overdue');
              }}
              style={[
                s.tabChip,
                {
                  backgroundColor: tab === 'overdue' ? t.text : t.cardAlt,
                  borderColor: tab === 'overdue' ? t.text : t.border,
                },
              ]}
            >
              <Text style={[s.tabText, { color: tab === 'overdue' ? t.card : t.text }]}>
                {currentOverdue?.rows
                  ? `Overdue staff · ${currentOverdue.rows.length}`
                  : 'Overdue staff'}
              </Text>
            </Pressable>
          )}
        </View>

        {activeLoading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="small" color={t.primary} />
          </View>
        ) : activeError ? (
          <Pressable onPress={handleRetryActive} accessibilityRole="button" style={s.errorRow}>
            <Text style={[muted, { flex: 1 }]}>{activeError}</Text>
            <Text style={[s.tabText, { color: accent }]}>Retry</Text>
          </Pressable>
        ) : activeRows.length === 0 ? (
          <View style={s.emptyRow}>
            <Feather name="check-circle" size={18} color="#15976D" />
            <Text style={[muted, { flex: 1 }]}>
              {tab === 'scores'
                ? 'No employees currently scoring below -20.'
                : 'No employees have overdue workflow tasks.'}
            </Text>
          </View>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={activeRows.length > 4}
            style={activeRows.length > 4 ? s.listScroll : undefined}
          >
            {tab === 'scores'
              ? (activeRows as LowScoreRow[]).map((emp, idx) => (
                  <View
                    key={emp.id}
                    style={[
                      s.row,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={muted} numberOfLines={1}>
                        {(emp.role ? emp.role + ' · ' : '') + emp.totalTasks + ' tasks'}
                      </Text>
                    </View>
                    <View
                      style={[
                        s.badge,
                        { backgroundColor: isDark ? 'rgba(252,165,165,0.14)' : '#FEF2F2' },
                      ]}
                    >
                      <Text style={[s.badgeText, { color: danger }]}>{emp.score}</Text>
                    </View>
                  </View>
                ))
              : (activeRows as OverdueDoerRow[]).map((emp, idx) => (
                  <View
                    key={emp.id}
                    style={[
                      s.row,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[s.name, { color: t.text }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={muted} numberOfLines={1}>
                        {emp.pending} pending · {emp.total} total tasks
                      </Text>
                    </View>
                    <View
                      style={[
                        s.badge,
                        { backgroundColor: isDark ? 'rgba(252,165,165,0.14)' : '#FEF2F2' },
                      ]}
                    >
                      <Text style={[s.badgeText, { color: danger }]}>{emp.overdue} overdue</Text>
                    </View>
                  </View>
                ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  section: { marginTop: 22, borderTopWidth: 1, paddingTop: 18 },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  secIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { fontSize: 16.5, fontWeight: '700', letterSpacing: -0.3 },
  card: { paddingVertical: 4, gap: 8 },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 4 },
  period: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
    minHeight: 36,
    flexGrow: 1,
    justifyContent: 'center',
  },
  periodText: { fontSize: 12.5, fontWeight: '600', textAlign: 'center' },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  tabChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  tabText: { fontSize: 12.5, fontWeight: '600' },
  loadingWrap: { paddingVertical: 16, alignItems: 'center' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  name: { fontSize: 14, fontWeight: '600' },
  note: { fontSize: 12, lineHeight: 17 },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  listScroll: {
    maxHeight: 265,
  },
});
