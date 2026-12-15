// Breadcrumb: bas_mobile/src/components/admin/dashboard/MonthlyAttendanceOverview.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { authFetch } from '../../../utils/authFetch';

type StatusTab = 'present' | 'late' | 'leave' | 'absent';
type AttendanceRange = 'month' | 'today' | 'yesterday' | 'week';

const RANGE_OPTIONS: { key: AttendanceRange; label: string }[] = [
  { key: 'month', label: 'This month' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'week', label: 'Last 7 days' },
];

interface AttendanceEmpSummary {
  employeeId: string;
  name: string;
  designation?: string;
  daysCount: number;
  detailText: string;
}

interface PendingLeaveItem {
  id: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
}

const MONTH_NAMES = [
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

const istYmdFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Kolkata',
});

function toYmd(raw?: string): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return raw.trim();
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  try {
    return istYmdFormatter.format(d);
  } catch {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}

function formatShort(raw?: string): string {
  if (!raw) return '--';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const CACHE_TTL_MS = 60_000;
let cachedOverview: {
  key: string;
  ts: number;
  attendanceRecords: any[];
  leaveRequests: any[];
  activeEmployeesCount: number | null;
} | null = null;

export function MonthlyAttendanceOverview({
  asOf,
  onChanged,
}: {
  asOf: string;
  onChanged?: () => void;
}) {
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme: t, isDark } = useTheme();
  const canAttendance = hasCapability('list_attendance');
  const canLeaves = hasCapability('list_leave_requests');
  const canApproveLeave = hasCapability('approve_reject_leave');
  const canEmployees = hasCapability('list_employees');

  const now = useMemo(() => new Date(), []);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0-11
  const [range, setRange] = useState<AttendanceRange>('month');
  const [activeTab, setActiveTab] = useState<StatusTab>('present');
  const [showList, setShowList] = useState(false);
  const [showAllEmployees, setShowAllEmployees] = useState(false);
  const [showLeaveRequests, setShowLeaveRequests] = useState(false);

  const cacheKey = apiUrl && token ? `${apiUrl.replace(/\/+$/, '')}:${token.slice(-12)}` : '';
  const initialCache =
    cachedOverview &&
      cachedOverview.key === cacheKey &&
      Date.now() - cachedOverview.ts < CACHE_TTL_MS
      ? cachedOverview
      : null;

  const [loading, setLoading] = useState(!initialCache);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>(
    initialCache?.attendanceRecords ?? [],
  );
  const [leaveRequests, setLeaveRequests] = useState<any[]>(initialCache?.leaveRequests ?? []);
  const [activeEmployeesCount, setActiveEmployeesCount] = useState<number | null>(
    initialCache?.activeEmployeesCount ?? null,
  );
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [selectedLeave, setSelectedLeave] = useState<PendingLeaveItem | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!apiUrl || !token || (!canAttendance && !canLeaves)) {
      setLoading(false);
      return;
    }
    if (
      cachedOverview &&
      cachedOverview.key === cacheKey &&
      Date.now() - cachedOverview.ts < CACHE_TTL_MS
    ) {
      setLoading(false);
      return;
    }

    const root = apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');
    if (!cachedOverview) {
      setLoading(true);
    }
    try {
      const [firstPage, leaveRes, empRes] = await Promise.all([
        canAttendance
          ? authFetch(`${root}/api/attendance?page=1&limit=1000`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
          : Promise.resolve(null),
        canLeaves
          ? authFetch(`${root}/api/leave-requests`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
          : Promise.resolve(null),
        canEmployees
          ? authFetch(`${root}/api/employees/active`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
          : Promise.resolve(null),
      ]);

      if (!mountedRef.current) return;

      const firstAttList: any[] = firstPage
        ? Array.isArray(firstPage)
          ? firstPage
          : firstPage.data || []
        : [];
      const nextLeaves: any[] = leaveRes
        ? Array.isArray(leaveRes)
          ? leaveRes
          : leaveRes.data || []
        : [];
      const nextEmpCount: number | null = empRes
        ? (Array.isArray(empRes) ? empRes : empRes.data || []).length
        : null;

      if (firstPage) setAttendanceRecords(firstAttList);
      if (leaveRes) setLeaveRequests(nextLeaves);
      if (empRes) setActiveEmployeesCount(nextEmpCount);

      cachedOverview = {
        key: cacheKey,
        ts: Date.now(),
        attendanceRecords: firstAttList,
        leaveRequests: nextLeaves,
        activeEmployeesCount: nextEmpCount,
      };
      setLoading(false);

      const totalPages = Math.min(Number(firstPage?.pagination?.totalPages || 1), 25);
      if (canAttendance && totalPages > 1) {
        let accumulated = [...firstAttList];
        for (let start = 2; start <= totalPages; start += 3) {
          if (!mountedRef.current) return;
          const batchNums = Array.from(
            { length: Math.min(3, totalPages - start + 1) },
            (_, idx) => start + idx,
          );
          const batch = await Promise.all(
            batchNums.map((pageNum) =>
              authFetch(`${root}/api/attendance?page=${pageNum}&limit=1000`, {
                headers: { Authorization: `Bearer ${token}` },
              })
                .then((r) => (r.ok ? r.json() : null))
                .then((json) => (Array.isArray(json) ? json : json?.data || []))
                .catch(() => []),
            ),
          );
          if (!mountedRef.current) return;
          const flat = batch.flat();
          if (flat.length > 0) {
            accumulated = [...accumulated, ...flat];
            setAttendanceRecords(accumulated);
            cachedOverview = {
              key: cacheKey,
              ts: Date.now(),
              attendanceRecords: accumulated,
              leaveRequests: nextLeaves,
              activeEmployeesCount: nextEmpCount,
            };
          }
        }
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [apiUrl, token, cacheKey, canAttendance, canLeaves, canEmployees]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const monthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthStartYmd = `${monthPrefix}-01`;
  const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const monthEndYmd = `${monthPrefix}-${String(lastDay).padStart(2, '0')}`;
  const monthLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;

  const { rangeStartYmd, rangeEndYmd, rangeLabel } = useMemo(() => {
    const todayMs = Date.now();
    const todayYmd = toYmd(new Date(todayMs).toISOString());
    const yesterdayYmd = toYmd(new Date(todayMs - 86400000).toISOString());
    const weekStartYmd = toYmd(new Date(todayMs - 6 * 86400000).toISOString());

    if (range === 'today') {
      return { rangeStartYmd: todayYmd, rangeEndYmd: todayYmd, rangeLabel: 'Today' };
    }
    if (range === 'yesterday') {
      return { rangeStartYmd: yesterdayYmd, rangeEndYmd: yesterdayYmd, rangeLabel: 'Yesterday' };
    }
    if (range === 'week') {
      return { rangeStartYmd: weekStartYmd, rangeEndYmd: todayYmd, rangeLabel: 'Last 7 days' };
    }
    return { rangeStartYmd: monthStartYmd, rangeEndYmd: monthEndYmd, rangeLabel: monthLabel };
  }, [range, monthStartYmd, monthEndYmd, monthLabel]);

  const { presentList, lateList, leaveList, absentList, pendingLeaves } = useMemo(() => {
    const presentMap = new Map<string, AttendanceEmpSummary>();
    const lateMap = new Map<string, AttendanceEmpSummary>();
    const attLeaveMap = new Map<string, AttendanceEmpSummary>();
    const absentMap = new Map<string, AttendanceEmpSummary>();

    for (const rec of attendanceRecords) {
      const ymd = toYmd(rec.date || rec.checkInTime || rec.createdAt);
      if (!ymd || ymd < rangeStartYmd || ymd > rangeEndYmd) continue;

      const empId = String(rec.employeeId || rec.employee?.id || '');
      if (!empId) continue;

      const empName = rec.employee
        ? `${rec.employee.firstName || ''} ${rec.employee.lastName || ''}`.trim() ||
        'Employee'
        : 'Employee';
      const designation = rec.employee?.designation ? String(rec.employee.designation) : undefined;
      const status = String(rec.status || '').toUpperCase();

      if (status === 'ON_LEAVE') {
        const existingAttLeave = attLeaveMap.get(empId);
        if (existingAttLeave) {
          existingAttLeave.daysCount += 1;
          existingAttLeave.detailText = `${existingAttLeave.daysCount}d on leave`;
        } else {
          attLeaveMap.set(empId, {
            employeeId: empId,
            name: empName,
            designation,
            daysCount: 1,
            detailText: '1d on leave',
          });
        }
      }

      if (status === 'ABSENT') {
        const existingAbsent = absentMap.get(empId);
        if (existingAbsent) {
          existingAbsent.daysCount += 1;
          existingAbsent.detailText = `${existingAbsent.daysCount} days absent`;
        } else {
          absentMap.set(empId, {
            employeeId: empId,
            name: empName,
            designation,
            daysCount: 1,
            detailText: '1 day absent',
          });
        }
      }

      if (
        ['PRESENT', 'LATE', 'HALF_DAY', 'EARLY_LEAVE', 'WFH'].includes(status) ||
        Boolean(rec.checkInTime)
      ) {
        const existing = presentMap.get(empId);
        if (existing) {
          existing.daysCount += 1;
          existing.detailText = `${existing.daysCount} days present`;
        } else {
          presentMap.set(empId, {
            employeeId: empId,
            name: empName,
            designation,
            daysCount: 1,
            detailText: '1 day present',
          });
        }
      }

      if (status === 'LATE') {
        const existingLate = lateMap.get(empId);
        if (existingLate) {
          existingLate.daysCount += 1;
          existingLate.detailText = `${existingLate.daysCount} late arrivals`;
        } else {
          lateMap.set(empId, {
            employeeId: empId,
            name: empName,
            designation,
            daysCount: 1,
            detailText: '1 late arrival',
          });
        }
      }
    }

    const leaveMap = new Map<string, AttendanceEmpSummary>();
    const pending: PendingLeaveItem[] = [];

    for (const lr of leaveRequests) {
      const status = String(lr.status || '').toUpperCase();
      const empId = String(lr.employeeId || lr.employee?.id || '');
      const empName = lr.employee
        ? `${lr.employee.firstName || ''} ${lr.employee.lastName || ''}`.trim() ||
        lr.employee.username ||
        'Employee'
        : 'Employee';
      const leaveType = String(lr.leaveType?.name || lr.leaveType || 'Leave');

      if (status === 'PENDING') {
        pending.push({
          id: String(lr.id),
          employeeName: empName,
          leaveType,
          startDate: String(lr.startDate || ''),
          endDate: String(lr.endDate || lr.startDate || ''),
          totalDays: Number(lr.totalDays || 1),
          reason: String(lr.reason || 'No reason provided'),
        });
      }

      if (status === 'APPROVED' && empId) {
        const sYmd = toYmd(lr.startDate);
        const eYmd = toYmd(lr.endDate || lr.startDate);
        if (sYmd && eYmd && sYmd <= rangeEndYmd && eYmd >= rangeStartYmd) {
          const days = Number(lr.totalDays || 1);
          const existing = leaveMap.get(empId);
          if (existing) {
            existing.daysCount += days;
            existing.detailText = `${existing.daysCount}d leave · ${leaveType}`;
          } else {
            leaveMap.set(empId, {
              employeeId: empId,
              name: empName,
              daysCount: days,
              detailText: `${days}d leave · ${leaveType}`,
            });
          }
        }
      }
    }

    const leaveNames = new Set(
      Array.from(leaveMap.values()).map((l) => l.name.trim().toLowerCase()),
    );
    for (const [empId, attLeave] of attLeaveMap.entries()) {
      const normName = attLeave.name.trim().toLowerCase();
      if (!leaveMap.has(empId) && !leaveNames.has(normName)) {
        leaveMap.set(empId, attLeave);
      }
    }

    return {
      presentList: Array.from(presentMap.values()).sort((a, b) => b.daysCount - a.daysCount),
      lateList: Array.from(lateMap.values()).sort((a, b) => b.daysCount - a.daysCount),
      leaveList: Array.from(leaveMap.values()).sort((a, b) => b.daysCount - a.daysCount),
      absentList: Array.from(absentMap.values()).sort((a, b) => b.daysCount - a.daysCount),
      pendingLeaves: pending,
    };
  }, [attendanceRecords, leaveRequests, rangeStartYmd, rangeEndYmd]);

  if (!canAttendance && !canLeaves) return null;

  const shiftMonth = (delta: number) => {
    const next = new Date(selectedYear, selectedMonth + delta, 1);
    setSelectedYear(next.getFullYear());
    setSelectedMonth(next.getMonth());
    setRange('month');
    setShowAllEmployees(false);
  };

  const handleApproveLeave = async (item: PendingLeaveItem) => {
    if (!apiUrl || !token || approvingId) return;
    const root = apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');
    setApprovingId(item.id);
    try {
      const res = await authFetch(`${root}/api/leave-requests/${item.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || `Failed to approve (${res.status})`);
      }
      setLeaveRequests((prev) => {
        const next = prev.map((lr) =>
          String(lr.id) === item.id ? { ...lr, status: 'APPROVED' } : lr,
        );
        if (cachedOverview) {
          cachedOverview = { ...cachedOverview, leaveRequests: next };
        }
        return next;
      });
      if (selectedLeave?.id === item.id) {
        setSelectedLeave(null);
      }
      onChanged?.();
    } catch (e: any) {
      Alert.alert('Approval failed', e?.message || 'Unable to approve leave request.');
    } finally {
      setApprovingId(null);
    }
  };

  const totalUnique = Math.max(
    1,
    new Set([
      ...presentList.map((e) => e.employeeId),
      ...lateList.map((e) => e.employeeId),
      ...leaveList.map((e) => e.employeeId),
      ...absentList.map((e) => e.employeeId),
    ]).size,
  );

  const barCategories: {
    key: StatusTab;
    label: string;
    count: number;
    color: string;
    pillBg: string;
    pillBgDark: string;
  }[] = [
      {
        key: 'present',
        label: 'Present',
        count: presentList.length,
        color: '#10b981',
        pillBg: '#f0fdf4',
        pillBgDark: 'rgba(16, 185, 129, 0.14)',
      },
      {
        key: 'late',
        label: 'Late Arrivals',
        count: lateList.length,
        color: Brand.orange,
        pillBg: '#fff7ed',
        pillBgDark: 'rgba(249, 115, 22, 0.14)',
      },
      {
        key: 'leave',
        label: 'On Leave',
        count: leaveList.length,
        color: '#3b82f6',
        pillBg: '#eff6ff',
        pillBgDark: 'rgba(59, 130, 246, 0.14)',
      },
      {
        key: 'absent',
        label: 'Absent',
        count: absentList.length,
        color: '#ef4444',
        pillBg: '#fef2f2',
        pillBgDark: 'rgba(239, 68, 68, 0.14)',
      },
    ];

  const activeEmployees =
    activeTab === 'present'
      ? presentList
      : activeTab === 'late'
        ? lateList
        : activeTab === 'leave'
          ? leaveList
          : absentList;

  return (
    <View style={[styles.directSection, { borderTopColor: t.border }]}>
      {/* Header Row matching Leave Quota layout */}
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeftRow}>
          <View
            style={[
              styles.metricIconWrap,
              { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#eff6ff' },
            ]}
          >
            <Feather name="pie-chart" size={13} color="#3b82f6" />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.sectionTitle, { color: t.text }]}>
              Monthly Attendance
            </Text>
          </View>
        </View>

        {/* Month Selector Pill */}
        <View
          style={[
            styles.monthStepper,
            {
              backgroundColor: isDark ? '#1e2430' : '#f1f5f9',
              opacity: range === 'month' ? 1 : 0.55,
            },
          ]}
        >
          <Pressable hitSlop={8} onPress={() => shiftMonth(-1)} style={styles.stepBtn}>
            <Feather name="chevron-left" size={14} color={t.text} />
          </Pressable>
          <Text style={[styles.monthText, { color: t.text }]}>{monthLabel}</Text>
          <Pressable hitSlop={8} onPress={() => shiftMonth(1)} style={styles.stepBtn}>
            <Feather name="chevron-right" size={14} color={t.text} />
          </Pressable>
        </View>
      </View>

      {/* Quick Range Filters: This month / Today / Yesterday / Last 7 days */}
      <View style={styles.rangeRow}>
        {RANGE_OPTIONS.map((opt) => {
          const active = range === opt.key;
          const accent = isDark ? '#FDBA74' : '#B45309';
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setRange(opt.key);
                setShowAllEmployees(false);
              }}
              style={[
                styles.rangeChip,
                {
                  borderColor: active ? accent : t.border,
                  backgroundColor: active
                    ? isDark
                      ? 'rgba(253, 186, 116, 0.12)'
                      : 'rgba(180, 83, 9, 0.08)'
                    : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.rangeChipText,
                  { color: active ? accent : t.textSecondary },
                ]}
                numberOfLines={1}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Overall Summary Strip (matching quotaSummaryStrip) */}
      <View
        style={[
          styles.quotaSummaryStrip,
          {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.stripCol}>
          <Text
            style={[styles.stripLbl, { color: t.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            TOTAL
          </Text>
          <Text style={[styles.stripVal, { color: t.text }]}>
            {activeEmployeesCount ??
              new Set([
                ...presentList.map((e) => e.employeeId),
                ...lateList.map((e) => e.employeeId),
                ...leaveList.map((e) => e.employeeId),
                ...absentList.map((e) => e.employeeId),
              ]).size}
          </Text>
        </View>
        <View style={[styles.stripDiv, { backgroundColor: t.border }]} />
        <View style={styles.stripCol}>
          <Text
            style={[styles.stripLbl, { color: t.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            PRESENT
          </Text>
          <Text style={[styles.stripVal, { color: '#10b981' }]}>{presentList.length}</Text>
        </View>
        <View style={[styles.stripDiv, { backgroundColor: t.border }]} />
        <View style={styles.stripCol}>
          <Text
            style={[styles.stripLbl, { color: t.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            LATE
          </Text>
          <Text style={[styles.stripVal, { color: Brand.orange }]}>{lateList.length}</Text>
        </View>
        <View style={[styles.stripDiv, { backgroundColor: t.border }]} />
        <View style={styles.stripCol}>
          <Text
            style={[styles.stripLbl, { color: t.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            ON LEAVE
          </Text>
          <Text style={[styles.stripVal, { color: '#3b82f6' }]}>{leaveList.length}</Text>
        </View>
        <View style={[styles.stripDiv, { backgroundColor: t.border }]} />
        <View style={styles.stripCol}>
          <Text
            style={[styles.stripLbl, { color: t.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            ABSENT
          </Text>
          <Text style={[styles.stripVal, { color: '#ef4444' }]}>{absentList.length}</Text>
        </View>
      </View>

      {loading ? (
        <View style={{ paddingVertical: 16, alignItems: 'center' }}>
          <ActivityIndicator color={t.primary} />
        </View>
      ) : (
        <>
          {/* Bar Chart Form (matching Leave Quota) */}
          <View style={styles.barChartContainer}>
            {barCategories.map((cat) => {
              const pct = Math.min(100, Math.round((cat.count / totalUnique) * 100));
              const isSelected = showList && activeTab === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  onPress={() => {
                    if (activeTab === cat.key) {
                      setShowList((prev) => !prev);
                    } else {
                      setActiveTab(cat.key);
                      setShowList(true);
                      setShowAllEmployees(false);
                    }
                  }}
                  style={styles.barChartRow}
                >
                  <View style={styles.barLabelRow}>
                    <Text style={[styles.barCatName, { color: t.text }]}>{cat.label}</Text>
                    <View style={styles.barStatsRight}>
                      <Text style={[styles.barUsedText, { color: t.textSecondary }]}>
                        {cat.count} staff
                      </Text>
                      <View
                        style={[
                          styles.availPill,
                          { backgroundColor: isDark ? cat.pillBgDark : cat.pillBg },
                        ]}
                      >
                        <Text style={[styles.availPillText, { color: cat.color }]}>
                          {isSelected ? 'Hide' : 'View'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.barTrack,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
                    ]}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${cat.count > 0 ? Math.max(4, pct) : 0}%`,
                          backgroundColor: cat.color,
                        },
                      ]}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Expandable Employee List for Selected Status & Month */}
          {showList && (
            <View style={[styles.empListWrap, { borderColor: t.border }]}>
              <Text style={[styles.empListHeading, { color: t.textSecondary }]}>
                {activeTab === 'present'
                  ? `Present · ${rangeLabel}`
                  : activeTab === 'late'
                    ? `Late · ${rangeLabel}`
                    : activeTab === 'leave'
                      ? `On Leave · ${rangeLabel}`
                      : `Absent · ${rangeLabel}`}
              </Text>
              {activeEmployees.length === 0 ? (
                <Text style={[styles.emptyText, { color: t.textSecondary }]}>
                  No employees recorded for this category ({rangeLabel}).
                </Text>
              ) : (
                <>
                  {activeEmployees.slice(0, showAllEmployees ? undefined : 5).map((emp, idx) => (
                    <View
                      key={emp.employeeId}
                      style={[
                        styles.empRow,
                        idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                      ]}
                    >
                      <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                        <Text style={[styles.empName, { color: t.text }]}>
                          {emp.name}
                        </Text>
                        {emp.designation ? (
                          <Text style={[styles.empSub, { color: t.textSecondary }]}>
                            {emp.designation}
                          </Text>
                        ) : null}
                      </View>
                      {range === 'month' && (
                        <Text style={[styles.empCount, { color: t.textSecondary, flexShrink: 0 }]}>
                          {emp.detailText}
                        </Text>
                      )}
                    </View>
                  ))}
                  {activeEmployees.length > 5 && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowAllEmployees((prev) => !prev)}
                      style={[styles.moreBtn, { borderColor: t.border }]}
                    >
                      <Text
                        style={[
                          styles.moreBtnText,
                          { color: isDark ? '#FDBA74' : '#B45309' },
                        ]}
                      >
                        {showAllEmployees
                          ? 'Show fewer'
                          : `View all ${activeEmployees.length} staff`}
                      </Text>
                      <Feather
                        name={showAllEmployees ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={isDark ? '#FDBA74' : '#B45309'}
                      />
                    </Pressable>
                  )}
                </>
              )}
            </View>
          )}

          {/* Pending Leave Requests Dropdown with Direct View & Approve */}
          {pendingLeaves.length > 0 && (
            <View style={[styles.pendingWrap, { borderColor: t.border }]}>
              <Pressable
                onPress={() => setShowLeaveRequests((prev) => !prev)}
                style={styles.pendingDropdownRow}
              >
                <Text style={[styles.pendingHeader, { color: t.text, marginBottom: 0 }]}>
                  Leave Requests ({pendingLeaves.length})
                </Text>
                <Feather
                  name={showLeaveRequests ? 'chevron-up' : 'chevron-down'}
                  size={17}
                  color={t.textSecondary}
                />
              </Pressable>
              {showLeaveRequests &&
                pendingLeaves.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.leaveReqRow,
                      idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.empName, { color: t.text }]} numberOfLines={1}>
                        {item.employeeName}
                      </Text>
                      <Text style={[styles.empSub, { color: t.textSecondary }]} numberOfLines={1}>
                        {item.leaveType} · {item.totalDays}d · {formatShort(item.startDate)}
                      </Text>
                    </View>
                    <View style={styles.leaveActions}>
                      <Pressable
                        onPress={() => setSelectedLeave(item)}
                        style={[
                          styles.actionPill,
                          { borderColor: t.border, backgroundColor: isDark ? '#1e2430' : '#ffffff' },
                        ]}
                      >
                        <Text style={[styles.actionPillText, { color: t.text }]}>View</Text>
                      </Pressable>
                      {canApproveLeave && (
                        <Pressable
                          disabled={approvingId === item.id}
                          onPress={() => handleApproveLeave(item)}
                          style={[
                            styles.actionPill,
                            {
                              backgroundColor: isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
                              borderColor: isDark ? 'rgba(16,185,129,0.4)' : '#A7F3D0',
                              opacity: approvingId === item.id ? 0.6 : 1,
                            },
                          ]}
                        >
                          {approvingId === item.id ? (
                            <ActivityIndicator size="small" color="#10b981" />
                          ) : (
                            <Text style={[styles.actionPillText, { color: '#047857' }]}>Approve</Text>
                          )}
                        </Pressable>
                      )}
                    </View>
                  </View>
                ))}
            </View>
          )}
        </>
      )}

      {/* Leave Request Detail Modal */}
      <Modal
        visible={!!selectedLeave}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedLeave(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: t.text, flex: 1 }]}>
                Leave Request
              </Text>
              <Pressable hitSlop={12} onPress={() => setSelectedLeave(null)}>
                <Feather name="x" size={20} color={t.text} />
              </Pressable>
            </View>

            {selectedLeave ? (
              <ScrollView style={{ maxHeight: 320 }}>
                <View style={{ gap: 10 }}>
                  <View>
                    <Text style={[styles.stripLbl, { color: t.textSecondary }]}>EMPLOYEE</Text>
                    <Text style={[styles.empName, { color: t.text, marginTop: 2 }]}>
                      {selectedLeave.employeeName}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.stripLbl, { color: t.textSecondary }]}>TYPE &amp; DURATION</Text>
                    <Text style={[styles.empName, { color: t.text, marginTop: 2 }]}>
                      {selectedLeave.leaveType} · {selectedLeave.totalDays} day(s)
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.stripLbl, { color: t.textSecondary }]}>DATES</Text>
                    <Text style={[styles.empSub, { color: t.text, marginTop: 2 }]}>
                      {formatShort(selectedLeave.startDate)} – {formatShort(selectedLeave.endDate)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.stripLbl, { color: t.textSecondary }]}>REASON</Text>
                    <Text style={[styles.empSub, { color: t.text, marginTop: 2 }]}>
                      {selectedLeave.reason}
                    </Text>
                  </View>
                </View>
              </ScrollView>
            ) : null}

            {selectedLeave && canApproveLeave ? (
              <View style={styles.modalFooter}>
                <Pressable
                  onPress={() => setSelectedLeave(null)}
                  style={[styles.modalBtn, { borderColor: t.border }]}
                >
                  <Text style={[styles.actionPillText, { color: t.textSecondary }]}>Close</Text>
                </Pressable>
                <Pressable
                  disabled={approvingId === selectedLeave.id}
                  onPress={() => handleApproveLeave(selectedLeave)}
                  style={[
                    styles.modalBtn,
                    { backgroundColor: '#10b981', borderColor: '#10b981' },
                  ]}
                >
                  {approvingId === selectedLeave.id ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={[styles.actionPillText, { color: '#ffffff' }]}>
                      Approve Leave
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  directSection: {
    marginTop: 20,
    borderTopWidth: 1,
    paddingTop: 18,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  metricIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  monthStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 6,
  },
  stepBtn: {
    padding: 2,
  },
  monthText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rangeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  rangeChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  quotaSummaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  stripCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  stripDiv: {
    width: 1,
    height: 26,
  },
  stripLbl: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  stripVal: {
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  barChartContainer: {
    gap: 10,
  },
  barChartRow: {
    gap: 5,
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barCatName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  barStatsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barUsedText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  availPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  availPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  empListWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 4,
  },
  empListHeading: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 12.5,
    paddingVertical: 6,
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  empName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  empSub: {
    fontSize: 11.5,
  },
  empCount: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 2,
    marginTop: 4,
  },
  moreBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pendingWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 4,
  },
  pendingHeader: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  pendingDropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  leaveReqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  leaveActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionPill: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minWidth: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 4,
  },
  modalBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
