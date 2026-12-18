// Breadcrumb: bas_mobile/src/components/staff/home/StaffMetricsGrid.tsx

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export interface ScoreDateRange {
  fromStr: string;
  toStr: string;
  display: string;
}

export interface CurrentMonthAttendanceStats {
  monthName: string;
  workingDays: number;
  present: number;
  late: number;
  absent: number;
  totalRecorded: number;
}

export interface TodaysTasksSummary {
  total: number;
  completed: number;
  delayed: number;
  pending: number;
}

export interface LeaveBalanceCategory {
  id?: string;
  name: string;
  entitled: number;
  used: number;
  available: number;
}

interface StaffMetricsGridProps {
  employeeScore?: number | null;
  scoreLoading?: boolean;
  scoreDateRange?: ScoreDateRange;
  currentMonthAttendance?: CurrentMonthAttendanceStats;
  todaysTasks?: TodaysTasksSummary;
  todayDueTasksList?: any[];
  leaveBalances?: LeaveBalanceCategory[];
  totalLeaveQuota?: number;
  totalLeaveUsed?: number;
  claimsAmount?: number;
  pendingTasksCount?: number;
  penaltiesCount?: number;
  onTasksPress?: () => void;
  onLeavePress?: () => void;
  onAttendancePress?: () => void;
}

export const StaffMetricsGrid: React.FC<StaffMetricsGridProps> = ({
  employeeScore = null,
  scoreLoading = false,
  scoreDateRange,
  currentMonthAttendance,
  todaysTasks = { total: 0, completed: 0, delayed: 0, pending: 0 },
  todayDueTasksList = [],
  leaveBalances = [],
  totalLeaveQuota = 0,
  totalLeaveUsed = 0,
  onTasksPress,
  onLeavePress,
  onAttendancePress,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Modal & filter state for viewing tasks due today
  const [showTodayDueModal, setShowTodayDueModal] = useState(false);
  const [todayFilter, setTodayFilter] = useState<'ALL' | 'PENDING' | 'DELAYED' | 'COMPLETED'>('ALL');

  const filteredModalTasks = useMemo(() => {
    if (!todayDueTasksList || !Array.isArray(todayDueTasksList)) return [];
    if (todayFilter === 'ALL') return todayDueTasksList;
    if (todayFilter === 'PENDING') return todayDueTasksList.filter((t: any) => !t.isCompleted);
    if (todayFilter === 'COMPLETED') return todayDueTasksList.filter((t: any) => t.isCompleted);
    if (todayFilter === 'DELAYED') return todayDueTasksList.filter((t: any) => t.isDelayed);
    return todayDueTasksList;
  }, [todayDueTasksList, todayFilter]);

  // Requirement: Overall score show RED if score is NOT 0%, if score is 0% then show GREEN
  const isScoreZero = (employeeScore ?? 0) === 0;
  const scoreColor = isScoreZero ? '#10b981' : '#ef4444';
  const scoreBg = isScoreZero
    ? isDark
      ? 'rgba(16, 185, 129, 0.12)'
      : '#ecfdf5'
    : isDark
    ? 'rgba(239, 68, 68, 0.12)'
    : '#fee2e2';
  const scoreBorder = isScoreZero
    ? isDark
      ? 'rgba(16, 185, 129, 0.25)'
      : '#a7f3d0'
    : isDark
    ? 'rgba(239, 68, 68, 0.25)'
    : '#fca5a5';

  // Attendance stats fallback
  const attendance = currentMonthAttendance || {
    monthName: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    workingDays: 26,
    present: 0,
    late: 0,
    absent: 0,
    totalRecorded: 0,
  };

  const totalAttDays = Math.max(1, attendance.workingDays || 26);
  const rawPresentPct = Math.round((attendance.present / totalAttDays) * 100);
  const rawLatePct = Math.round((attendance.late / totalAttDays) * 100);
  const rawAbsentPct = Math.round((attendance.absent / totalAttDays) * 100);

  const presentPct = Math.min(100, Math.max(0, rawPresentPct));
  const latePct = Math.min(Math.max(0, 100 - presentPct), Math.max(0, rawLatePct));
  const absentPct = Math.min(Math.max(0, 100 - presentPct - latePct), Math.max(0, rawAbsentPct));

  // Today's task progress
  const todayTotal = todaysTasks.total || 0;
  const todayCompleted = todaysTasks.completed || 0;
  const todayDelayed = todaysTasks.delayed || 0;
  const todayProgressPct =
    todayTotal > 0 ? Math.min(100, Math.round((todayCompleted / todayTotal) * 100)) : 0;

  // Today's solid donut slices: Completed (Green), Delayed (Red), Scheduled (Black/Slate)
  const donutSlices = useMemo(() => {
    const TOTAL_SLICES = 180;
    if (todayTotal <= 0) {
      return null;
    }

    let completedSlices = Math.round((todayCompleted / todayTotal) * TOTAL_SLICES);
    let delayedSlices = Math.round((todayDelayed / todayTotal) * TOTAL_SLICES);

    if (todayCompleted > 0 && completedSlices === 0) completedSlices = 1;
    if (todayDelayed > 0 && delayedSlices === 0) delayedSlices = 1;

    if (completedSlices + delayedSlices > TOTAL_SLICES) {
      if (completedSlices > delayedSlices) {
        delayedSlices = Math.max(0, TOTAL_SLICES - completedSlices);
      } else {
        completedSlices = Math.max(0, TOTAL_SLICES - delayedSlices);
      }
    }

    const scheduledSlices = Math.max(0, TOTAL_SLICES - completedSlices - delayedSlices);
    const scheduledColor = isDark ? '#475569' : '#0f172a';

    const slices: Array<{ color: string; isPopped: boolean }> = [];

    // 1. Completed slices (Green) - Popped outer radius like the blue arc in reference image
    for (let i = 0; i < completedSlices; i++) {
      slices.push({ color: '#10b981', isPopped: true });
    }
    // 2. Delay slices (Red)
    for (let i = 0; i < delayedSlices; i++) {
      slices.push({ color: '#ef4444', isPopped: false });
    }
    // 3. Scheduled / Remaining slices (Black/Slate)
    for (let i = 0; i < scheduledSlices; i++) {
      slices.push({ color: scheduledColor, isPopped: false });
    }

    while (slices.length < TOTAL_SLICES) {
      slices.push({ color: scheduledColor, isPopped: false });
    }

    return slices.slice(0, TOTAL_SLICES);
  }, [todayTotal, todayCompleted, todayDelayed, isDark]);

  const donutStatusLabel = useMemo(() => {
    if (todayTotal <= 0) return 'No Tasks';
    if (todayProgressPct === 100) return 'Excellent';
    if (todayProgressPct >= 50) return 'Good';
    if (todayProgressPct > 0) return 'In Progress';
    return 'Pending';
  }, [todayTotal, todayProgressPct]);

  // Leave balance fallback categories if empty
  const displayLeaves: LeaveBalanceCategory[] = useMemo(() => {
    if (leaveBalances && leaveBalances.length > 0) {
      return leaveBalances;
    }
    return [
      { name: 'Casual Leave', entitled: 10, used: Math.min(totalLeaveUsed, 10), available: Math.max(0, 10 - totalLeaveUsed) },
      { name: 'Emergency Leave', entitled: 6, used: 0, available: 6 },
      { name: 'Sick Leave', entitled: 10, used: 0, available: 10 },
    ];
  }, [leaveBalances, totalLeaveUsed]);

  // Total Quota: sum of category entitlements (or totalLeaveQuota if larger)
  const computedTotalQuota = useMemo(() => {
    const sumFromCats = displayLeaves.reduce((acc, cat) => acc + (Number(cat.entitled) || 0), 0);
    return Math.max(totalLeaveQuota || 0, sumFromCats);
  }, [totalLeaveQuota, displayLeaves]);

  // Total Used: sum of category used (or totalLeaveUsed if larger)
  const computedTotalUsed = useMemo(() => {
    const sumFromCats = displayLeaves.reduce((acc, cat) => acc + (Number(cat.used) || 0), 0);
    return Math.max(totalLeaveUsed || 0, sumFromCats);
  }, [totalLeaveUsed, displayLeaves]);

  // Total Available: sum of category available (or quota - used)
  const computedTotalAvailable = useMemo(() => {
    const sumFromCats = displayLeaves.reduce(
      (acc, cat) =>
        acc +
        (cat.available !== undefined && cat.available !== null
          ? Number(cat.available)
          : Math.max(0, (cat.entitled || 0) - (cat.used || 0))),
      0
    );
    if (sumFromCats > 0) return sumFromCats;
    return Math.max(0, computedTotalQuota - computedTotalUsed);
  }, [displayLeaves, computedTotalQuota, computedTotalUsed]);

  // Category bar colors palette
  const barColors = [Brand.orange, '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

  const todayDateStr = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <View style={styles.container}>
      {/* ─────────────────────────────────────────────────────────────
          ROW 1: OVERALL SCORE & MONTH ATTENDANCE (IN ONE SHARED BORDER CARD)
          Matches the exact border card styling of closest due task
          ───────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.sharedBorderCard,
          {
            backgroundColor: isDark ? '#1a1614' : Brand.orangeBg,
            borderColor: isDark ? primaryAlpha(0.28) : '#fed7aa',
          },
        ]}
      >
        {/* Left Column: Overall Score with From-To Date Range */}
        <View style={styles.directScoreCol}>
          <View style={styles.metricHeaderRow}>
            <View style={[styles.metricIconWrap, { backgroundColor: scoreBg }]}>
              <Feather name="award" size={13} color={scoreColor} />
            </View>
            <View style={[styles.statusPill, { backgroundColor: scoreBg, borderColor: scoreBorder }]}>
              <View style={[styles.statusDot, { backgroundColor: scoreColor }]} />
              <Text style={[styles.statusPillText, { color: scoreColor }]}>
                {isScoreZero ? 'CLEAN' : 'DEDUCTION'}
              </Text>
            </View>
          </View>

          <Text style={[styles.colSubLabel, { color: isDark ? '#94a3b8' : '#64748b' }]}>
            OVERALL SCORE
          </Text>

          {/* Value: Green if 0%, Red if not 0% */}
          <Text style={[styles.scoreValue, { color: scoreColor }]}>
            {scoreLoading ? '--' : `${employeeScore ?? 0}%`}
          </Text>

          {/* From-To Date Range on the score side */}
          <View
            style={[
              styles.dateRangeBox,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <Feather name="calendar" size={10} color={isDark ? '#94a3b8' : '#64748b'} />
            <Text
              style={[styles.dateRangeText, { color: isDark ? '#cbd5e1' : '#475569' }]}
              numberOfLines={1}
            >
              {scoreDateRange?.display || 'Current Period'}
            </Text>
          </View>
        </View>

        {/* Straight single orange line between score and month attendance */}
        <View style={styles.orangeStraightDivider} />

        {/* Right Column: Current Month Attendance Summary & Chart */}
        <TouchableOpacity
          style={styles.directAttCol}
          onPress={() => {
            if (onAttendancePress) onAttendancePress();
            else router.push('/staff/attendance' as any);
          }}
          activeOpacity={0.75}
        >
          <View style={styles.metricHeaderRow}>
            <View
              style={[
                styles.metricIconWrap,
                { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff' },
              ]}
            >
              <Feather name="clock" size={13} color="#6366f1" />
            </View>
            <View
              style={[
                styles.monthBadge,
                { backgroundColor: isDark ? '#1e2430' : '#f1f5f9' },
              ]}
            >
              <Text style={[styles.monthBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                {attendance.monthName}
              </Text>
            </View>
          </View>

          <Text style={[styles.colSubLabel, { color: isDark ? '#94a3b8' : '#64748b' }]}>
            MONTH ATTENDANCE
          </Text>

          <View style={styles.workingDaysRow}>
            <Text style={[styles.workingDaysText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {attendance.workingDays}{' '}
              <Text style={[styles.workingDaysUnit, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                Working Days
              </Text>
            </Text>
          </View>

          {/* Mini Visual Attendance Segmented Chart */}
          <View style={[styles.chartTrack, { backgroundColor: isDark ? '#232938' : '#e2e8f0' }]}>
            {presentPct > 0 && (
              <View
                style={[
                  styles.chartSegment,
                  { width: `${presentPct}%`, backgroundColor: '#10b981' },
                ]}
              />
            )}
            {latePct > 0 && (
              <View
                style={[
                  styles.chartSegment,
                  { width: `${latePct}%`, backgroundColor: '#f59e0b' },
                ]}
              />
            )}
            {absentPct > 0 && (
              <View
                style={[
                  styles.chartSegment,
                  { width: `${absentPct}%`, backgroundColor: '#ef4444' },
                ]}
              />
            )}
          </View>

          {/* Stats Legend: Present, Late, Absent */}
          <View style={styles.attLegendRow}>
            <View style={styles.attLegendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
              <Text style={[styles.legendNum, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {attendance.present}
              </Text>
              <Text style={[styles.legendLbl, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Pres
              </Text>
            </View>

            <View style={styles.attLegendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
              <Text style={[styles.legendNum, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {attendance.late}
              </Text>
              <Text style={[styles.legendLbl, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Late
              </Text>
            </View>

            <View style={styles.attLegendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
              <Text style={[styles.legendNum, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {attendance.absent}
              </Text>
              <Text style={[styles.legendLbl, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Abs
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* ─────────────────────────────────────────────────────────────
          SLIM SECTION DIVIDER
          ───────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.sectionDivider,
          { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' },
        ]}
      />

      {/* ─────────────────────────────────────────────────────────────
          ROW 2: TODAY DUE TASKS (DIRECT / NO CARD)
          (TOTAL, COMPLETED, DELAY - STRICTLY TASKS WHOSE DUE DATE IS TODAY)
          ───────────────────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.directSection}
        onPress={() => setShowTodayDueModal(true)}
        activeOpacity={0.8}
      >
        <View style={styles.sectionHeaderRow}>
          <View style={styles.headerLeftRow}>
            <View
              style={[
                styles.metricIconWrap,
                { backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg },
              ]}
            >
              <Feather name="check-square" size={13} color={Brand.orange} />
            </View>
            <View>
              <View style={styles.titleChevronRow}>
                <Text style={[styles.sectionTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Today Due Tasks
                </Text>
                <Feather name="chevron-right" size={13} color={isDark ? '#737373' : '#94a3b8'} />
              </View>
              <Text style={[styles.sectionSubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Tasks whose due date is today
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.datePill,
              {
                backgroundColor: isDark ? '#1e2430' : '#f8fafc',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
              },
            ]}
          >
            <Feather name="calendar" size={10} color={Brand.orange} />
            <Text style={[styles.datePillText, { color: isDark ? '#cbd5e1' : '#475569' }]}>
              {todayDateStr}
            </Text>
          </View>
        </View>

        {/* Content Row: Left Details Line-by-Line, Right Pie Chart Dial */}
        <View style={styles.tasksContentRow}>
          {/* Left Column: Detail Line by Line */}
          <View style={styles.tasksDetailCol}>
            {/* 1. Due Today */}
            <View style={styles.taskDetailLine}>
              <View style={styles.taskDetailLabelRow}>
                <View
                  style={[
                    styles.taskDetailDot,
                    { backgroundColor: isDark ? '#cbd5e1' : '#000000' },
                  ]}
                />
                <Text
                  style={[
                    styles.taskDetailLabel,
                    { color: isDark ? '#cbd5e1' : '#475569' },
                  ]}
                >
                  Due Today
                </Text>
              </View>
              <Text
                style={[
                  styles.taskDetailValue,
                  { color: isDark ? '#ffffff' : '#000000' },
                ]}
              >
                {todayTotal}
              </Text>
            </View>

            <View
              style={[
                styles.taskDetailDivider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)' },
              ]}
            />

            {/* 2. Completed */}
            <View style={styles.taskDetailLine}>
              <View style={styles.taskDetailLabelRow}>
                <View
                  style={[
                    styles.taskDetailDot,
                    { backgroundColor: '#10b981' },
                  ]}
                />
                <Text
                  style={[
                    styles.taskDetailLabel,
                    { color: isDark ? '#cbd5e1' : '#475569' },
                  ]}
                >
                  Completed
                </Text>
              </View>
              <Text style={[styles.taskDetailValue, { color: '#10b981' }]}>
                {todayCompleted}
              </Text>
            </View>

            <View
              style={[
                styles.taskDetailDivider,
                { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)' },
              ]}
            />

            {/* 3. Delay */}
            <View style={styles.taskDetailLine}>
              <View style={styles.taskDetailLabelRow}>
                <View
                  style={[
                    styles.taskDetailDot,
                    { backgroundColor: '#ef4444' },
                  ]}
                />
                <Text
                  style={[
                    styles.taskDetailLabel,
                    { color: isDark ? '#cbd5e1' : '#475569' },
                  ]}
                >
                  Delay
                </Text>
              </View>
              <Text style={[styles.taskDetailValue, { color: '#ef4444' }]}>
                {todayDelayed}
              </Text>
            </View>
          </View>

          {/* Right Column: Solid Donut Chart matching reference image */}
          <View style={styles.donutChartWrapper}>
            <View style={styles.donutDialContainer}>
              {donutSlices === null ? (
                /* Empty state: smooth circular track ring */
                <View
                  style={[
                    styles.donutFullRing,
                    {
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                />
              ) : todayCompleted === todayTotal && todayTotal > 0 ? (
                /* 100% Completed: smooth solid green native ring */
                <View
                  style={[
                    styles.donutFullRing,
                    styles.donutPoppedRing,
                    {
                      borderColor: '#10b981',
                    },
                  ]}
                />
              ) : (
                /* Multi-sector smooth continuous solid donut slices */
                donutSlices.map((slice, index) => {
                  const deg = (360 / 180) * index;
                  return (
                    <View
                      key={index}
                      style={[
                        styles.donutSlice,
                        slice.isPopped ? styles.donutSlicePopped : styles.donutSliceNormal,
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

              {/* Center Cutout Hub */}
              <View
                style={[
                  styles.donutCenterHub,
                  {
                    backgroundColor: isDark ? '#1a1614' : '#ffffff',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.donutCenterPct,
                    {
                      color:
                        todayCompleted === todayTotal && todayTotal > 0
                          ? '#10b981'
                          : isDark
                          ? '#ffffff'
                          : '#0f172a',
                    },
                  ]}
                >
                  {todayProgressPct}%
                </Text>
                <Text
                  style={[
                    styles.donutCenterSub,
                    {
                      color:
                        todayCompleted === todayTotal && todayTotal > 0
                          ? '#10b981'
                          : isDark
                          ? '#94a3b8'
                          : '#64748b',
                    },
                  ]}
                >
                  {donutStatusLabel}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* ─────────────────────────────────────────────────────────────
          SLIM SECTION DIVIDER
          ───────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.sectionDivider,
          { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' },
        ]}
      />

      {/* ─────────────────────────────────────────────────────────────
          ROW 3: LEAVE QUOTA IN BAR CHART FORM (DIRECT / NO CARD)
          ───────────────────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.directSection}
        onPress={() => {
          if (onLeavePress) onLeavePress();
          else router.push('/staff/leave' as any);
        }}
        activeOpacity={0.8}
      >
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
            <View>
              <Text style={[styles.sectionTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Leave Quota
              </Text>
              <Text style={[styles.sectionSubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Entitlement & utilization breakdown
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.leaveBadge,
              { backgroundColor: isDark ? '#1e2430' : '#f1f5f9' },
            ]}
          >
            <Text style={[styles.leaveBadgeText, { color: isDark ? '#94a3b8' : '#475569' }]}>
              {computedTotalAvailable}d Available
            </Text>
          </View>
        </View>

        {/* Overall Quota Summary Strip */}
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
            <Text style={[styles.stripLbl, { color: isDark ? '#64748b' : '#94a3b8' }]}>TOTAL</Text>
            <Text style={[styles.stripVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {computedTotalQuota}d
            </Text>
          </View>
          <View style={[styles.stripDiv, { backgroundColor: isDark ? '#262d3d' : '#e2e8f0' }]} />
          <View style={styles.stripCol}>
            <Text style={[styles.stripLbl, { color: isDark ? '#64748b' : '#94a3b8' }]}>USED</Text>
            <Text style={[styles.stripVal, { color: Brand.orange }]}>{computedTotalUsed}d</Text>
          </View>
          <View style={[styles.stripDiv, { backgroundColor: isDark ? '#262d3d' : '#e2e8f0' }]} />
          <View style={styles.stripCol}>
            <Text style={[styles.stripLbl, { color: isDark ? '#64748b' : '#94a3b8' }]}>BALANCE</Text>
            <Text style={[styles.stripVal, { color: '#10b981' }]}>{computedTotalAvailable}d</Text>
          </View>
        </View>

        {/* Bar Chart Form for Each Leave Category */}
        <View style={styles.barChartContainer}>
          {displayLeaves.map((cat, idx) => {
            const rawEntitled = Number(cat.entitled || 0);
            const entitled = Math.max(1, rawEntitled);
            const used = Number(cat.used || 0);
            const available =
              cat.available !== undefined && cat.available !== null
                ? Number(cat.available)
                : Math.max(0, rawEntitled - used);
            const usedPct = rawEntitled > 0 ? Math.min(100, Math.round((used / rawEntitled) * 100)) : 0;
            const barColor = barColors[idx % barColors.length];

            return (
              <View key={cat.id || `${cat.name}_${idx}`} style={styles.barChartRow}>
                <View style={styles.barLabelRow}>
                  <Text
                    style={[styles.barCatName, { color: isDark ? '#ffffff' : '#0f172a' }]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                  <View style={styles.barStatsRight}>
                    <Text style={[styles.barUsedText, { color: isDark ? '#cbd5e1' : '#475569' }]}>
                      {used}/{rawEntitled}d
                    </Text>
                    <View
                      style={[
                        styles.availPill,
                        {
                          backgroundColor:
                            available > 0
                              ? isDark
                                ? 'rgba(16, 185, 129, 0.12)'
                                : '#f0fdf4'
                              : isDark
                              ? '#1f2430'
                              : '#f1f5f9',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.availPillText,
                          { color: available > 0 ? '#10b981' : isDark ? '#94a3b8' : '#64748b' },
                        ]}
                      >
                        {available} left
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Horizontal Bar Chart Track */}
                <View
                  style={[
                    styles.barChartTrack,
                    { backgroundColor: isDark ? '#232938' : '#e2e8f0' },
                  ]}
                >
                  <View
                    style={[
                      styles.barChartFill,
                      {
                        width: `${Math.max(usedPct > 0 ? 6 : 0, usedPct)}%`,
                        backgroundColor: barColor,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </TouchableOpacity>

      {/* ─────────────────────────────────────────────────────────────
          TODAY DUE TASKS MODAL SHEET (SHOWS WHICH TASKS ARE DUE TODAY)
          ───────────────────────────────────────────────────────────── */}
      <Modal
        visible={showTodayDueModal}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setShowTodayDueModal(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowTodayDueModal(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: isDark ? '#121212' : '#ffffff',
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.sheetHandleWrap}>
              <View
                style={[
                  styles.sheetHandle,
                  { backgroundColor: isDark ? '#333333' : '#e2e8f0' },
                ]}
              />
            </View>

            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Today Due Tasks
                  </Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{todayTotal}</Text>
                  </View>
                </View>
                <Text style={[styles.modalSubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                  {todayDateStr} • {todaysTasks.pending} pending, {todayCompleted} completed
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowTodayDueModal(false)}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <Feather name="x" size={18} color={isDark ? '#cbd5e1' : '#475569'} />
              </TouchableOpacity>
            </View>

            {/* Filter Pills */}
            <View style={styles.modalFilterRow}>
              {[
                { id: 'ALL', label: `All (${todayTotal})` },
                { id: 'PENDING', label: `Pending (${todaysTasks.pending})` },
                { id: 'DELAYED', label: `Delay (${todayDelayed})` },
                { id: 'COMPLETED', label: `Completed (${todayCompleted})` },
              ].map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[
                    styles.modalFilterPill,
                    todayFilter === f.id
                      ? { backgroundColor: Brand.orange, borderColor: Brand.orange }
                      : {
                          backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                  ]}
                  onPress={() => setTodayFilter(f.id as any)}
                >
                  <Text
                    style={[
                      styles.modalFilterText,
                      todayFilter === f.id
                        ? { color: '#ffffff', fontWeight: '700' }
                        : { color: isDark ? '#94a3b8' : '#64748b' },
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tasks List */}
            <ScrollView
              style={styles.modalList}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
            >
              {filteredModalTasks.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Feather name="check-circle" size={36} color={isDark ? '#333333' : '#cbd5e1'} />
                  <Text style={[styles.emptyTitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    No tasks found
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: isDark ? '#525252' : '#94a3b8' }]}>
                    {todayFilter === 'ALL'
                      ? 'No tasks are due today. All caught up!'
                      : `No ${todayFilter.toLowerCase()} tasks due today.`}
                  </Text>
                </View>
              ) : (
                filteredModalTasks.map((t: any) => {
                  const typeColor =
                    t.type === 'FMS' ? '#a855f7' : t.type === 'DELEGATION' ? '#3b82f6' : '#10b981';
                  const typeBg =
                    t.type === 'FMS'
                      ? isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff'
                      : t.type === 'DELEGATION'
                      ? isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff'
                      : isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5';

                  const timeStr = t.dueTime
                    ? new Date(t.dueTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Today';

                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.taskItemCard,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        setShowTodayDueModal(false);
                        if (t.type === 'FMS') {
                          router.push('/staff/fms' as any);
                        } else if (t.type === 'DELEGATION') {
                          router.push({ pathname: '/staff/tasks', params: { tab: 'delegation' } } as any);
                        } else {
                          router.push({ pathname: '/staff/tasks', params: { tab: 'checklist' } } as any);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.taskItemLeft}>
                        <View style={[styles.typeBadge, { backgroundColor: typeBg }]}>
                          <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                            {t.type}
                          </Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={[
                              styles.taskItemTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                              t.isCompleted && styles.taskCompletedTitle,
                            ]}
                            numberOfLines={1}
                          >
                            {t.title}
                          </Text>
                          <Text
                            style={[styles.taskItemSubtitle, { color: isDark ? '#737373' : '#64748b' }]}
                            numberOfLines={1}
                          >
                            {t.subtitle}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.taskItemRight}>
                        <View
                          style={[
                            styles.modalStatusPill,
                            t.isCompleted
                              ? { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5' }
                              : t.isDelayed
                              ? { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2' }
                              : { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.modalStatusPillText,
                              t.isCompleted
                                ? { color: '#10b981' }
                                : t.isDelayed
                                ? { color: '#ef4444' }
                                : { color: Brand.orange },
                            ]}
                          >
                            {t.isCompleted ? 'Done' : t.isDelayed ? 'Overdue' : 'Pending'}
                          </Text>
                        </View>
                        <Text style={[styles.timeText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                          {timeStr}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            {/* Bottom Button */}
            <TouchableOpacity
              style={styles.modalViewAllBtn}
              onPress={() => {
                setShowTodayDueModal(false);
                if (onTasksPress) onTasksPress();
                else router.push('/staff/tasks' as any);
              }}
            >
              <Text style={styles.modalViewAllText}>View All In Tasks Tab</Text>
              <Feather name="arrow-right" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sharedBorderCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 15,
    marginBottom: 4,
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
  directSplitRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 4,
  },
  directScoreCol: {
    flex: 1,
    justifyContent: 'space-between',
  },
  directAttCol: {
    flex: 1,
    justifyContent: 'space-between',
  },
  orangeStraightDivider: {
    width: 1.5,
    backgroundColor: Brand.orange, // Brand orange straight single line
    borderRadius: 1,
    alignSelf: 'stretch',
    marginHorizontal: 12,
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  directSection: {
    paddingVertical: 2,
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  colSubLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginVertical: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusPillText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dateRangeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 6,
  },
  dateRangeText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.1,
    flexShrink: 1,
  },
  monthBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  monthBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  workingDaysRow: {
    marginVertical: 2,
  },
  workingDaysText: {
    fontSize: 14,
    fontWeight: '800',
  },
  workingDaysUnit: {
    fontSize: 11,
    fontWeight: '600',
  },
  chartTrack: {
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    marginVertical: 6,
  },
  chartSegment: {
    height: '100%',
  },
  attLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  attLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendNum: {
    fontSize: 11,
    fontWeight: '800',
  },
  legendLbl: {
    fontSize: 9,
    fontWeight: '600',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  datePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  titleChevronRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tasksContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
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
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.2,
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
  },
  donutCenterSub: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginTop: 1,
  },
  leaveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  leaveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  quotaSummaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 8,
  },
  stripCol: {
    alignItems: 'center',
  },
  stripLbl: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  stripVal: {
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 1,
  },
  stripDiv: {
    width: 1,
    height: 20,
  },
  barChartContainer: {
    gap: 10,
    marginTop: 4,
  },
  barChartRow: {
    gap: 4,
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barCatName: {
    fontSize: 11.5,
    fontWeight: '700',
    flex: 1,
  },
  barStatsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barUsedText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  availPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  availPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  barChartTrack: {
    height: 7,
    borderRadius: 3.5,
    overflow: 'hidden',
  },
  barChartFill: {
    height: '100%',
    borderRadius: 3.5,
  },
  // Modal styles for Today Due Tasks
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  countBadge: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  modalFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  modalFilterText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modalList: {
    maxHeight: 360,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  taskItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  taskItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  taskItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  taskCompletedTitle: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  taskItemSubtitle: {
    fontSize: 11,
    fontWeight: '500',
  },
  taskItemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  modalStatusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  modalStatusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  timeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  modalViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
    gap: 6,
  },
  modalViewAllText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
