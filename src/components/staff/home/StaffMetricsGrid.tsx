// Breadcrumb: bas_mobile/src/components/staff/home/StaffMetricsGrid.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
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
  leaveBalances = [],
  totalLeaveQuota = 0,
  totalLeaveUsed = 0,
  onTasksPress,
  onLeavePress,
  onAttendancePress,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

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
  const presentPct = Math.min(100, Math.round((attendance.present / totalAttDays) * 100));
  const latePct = Math.min(100, Math.round((attendance.late / totalAttDays) * 100));
  const absentPct = Math.min(100, Math.round((attendance.absent / totalAttDays) * 100));

  // Today's task progress
  const todayTotal = todaysTasks.total || 0;
  const todayCompleted = todaysTasks.completed || 0;
  const todayDelayed = todaysTasks.delayed || 0;
  const todayProgressPct =
    todayTotal > 0 ? Math.min(100, Math.round((todayCompleted / todayTotal) * 100)) : 0;

  // Leave balance fallback categories if empty
  const displayLeaves: LeaveBalanceCategory[] =
    leaveBalances.length > 0
      ? leaveBalances
      : [
          { name: 'Casual Leave', entitled: 12, used: Math.min(totalLeaveUsed, 12), available: Math.max(0, 12 - totalLeaveUsed) },
          { name: 'Sick Leave', entitled: 6, used: 0, available: 6 },
          { name: 'Privilege Leave', entitled: 6, used: 0, available: 6 },
        ];

  const totalAvailable = Math.max(0, totalLeaveQuota - totalLeaveUsed);

  // Category bar colors palette
  const barColors = ['#f97316', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

  const todayDateStr = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <View style={styles.container}>
      {/* ─────────────────────────────────────────────────────────────
          ROW 1: OVERALL SCORE | ORANGE STRAIGHT SINGLE LINE | MONTH ATTENDANCE
          (Shown directly without card enclosures)
          ───────────────────────────────────────────────────────────── */}
      <View style={styles.directSplitRow}>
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
          ROW 2: TODAY'S TASKS (DIRECT / NO CARD)
          (TOTAL, COMPLETED, DELAY - ONLY FOR TODAY)
          ───────────────────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.directSection}
        onPress={() => {
          if (onTasksPress) onTasksPress();
          else router.push('/staff/tasks' as any);
        }}
        activeOpacity={0.8}
      >
        <View style={styles.sectionHeaderRow}>
          <View style={styles.headerLeftRow}>
            <View
              style={[
                styles.metricIconWrap,
                { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed' },
              ]}
            >
              <Feather name="check-square" size={13} color={Brand.orange} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Today's Tasks
              </Text>
              <Text style={[styles.sectionSubtitle, { color: isDark ? '#737373' : '#94a3b8' }]}>
                Activities scheduled strictly for today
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

        {/* 3 Metric Tiles: Today's Total, Completed, Delayed */}
        <View style={styles.todaysTilesRow}>
          {/* Tile 1: Total Today */}
          <View
            style={[
              styles.todayTile,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
              },
            ]}
          >
            <Text style={[styles.todayTileLabel, { color: isDark ? '#94a3b8' : '#64748b' }]}>
              TOTAL TODAY
            </Text>
            <Text style={[styles.todayTileVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {todayTotal}
            </Text>
            <Text style={[styles.todayTileDesc, { color: isDark ? '#64748b' : '#94a3b8' }]}>
              Scheduled
            </Text>
          </View>

          {/* Tile 2: Completed Today */}
          <View
            style={[
              styles.todayTile,
              {
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4',
                borderColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#bbf7d0',
              },
            ]}
          >
            <Text style={[styles.todayTileLabel, { color: '#16a34a' }]}>
              COMPLETED
            </Text>
            <Text style={[styles.todayTileVal, { color: '#10b981' }]}>
              {todayCompleted}
            </Text>
            <Text style={[styles.todayTileDesc, { color: '#16a34a' }]}>
              Done Today
            </Text>
          </View>

          {/* Tile 3: Delayed Today */}
          <View
            style={[
              styles.todayTile,
              {
                backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
                borderColor: isDark ? 'rgba(239, 68, 68, 0.2)' : '#fecaca',
              },
            ]}
          >
            <Text style={[styles.todayTileLabel, { color: '#dc2626' }]}>
              DELAY
            </Text>
            <Text style={[styles.todayTileVal, { color: '#ef4444' }]}>
              {todayDelayed}
            </Text>
            <Text style={[styles.todayTileDesc, { color: '#dc2626' }]}>
              Only Today
            </Text>
          </View>
        </View>

        {/* Progress Bar Line */}
        <View style={styles.todayProgressContainer}>
          <View style={[styles.progressTrack, { backgroundColor: isDark ? '#232938' : '#e2e8f0' }]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${todayProgressPct}%`,
                  backgroundColor: todayCompleted === todayTotal && todayTotal > 0 ? '#10b981' : Brand.orange,
                },
              ]}
            />
          </View>
          <View style={styles.todayProgressInfoRow}>
            <Text style={[styles.progressSubtext, { color: isDark ? '#94a3b8' : '#64748b' }]}>
              {todayTotal > 0
                ? `${todayCompleted} of ${todayTotal} tasks completed (${todayProgressPct}%)`
                : 'No tasks scheduled for today'}
            </Text>
            <Feather name="chevron-right" size={12} color={isDark ? '#64748b' : '#94a3b8'} />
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
              {totalAvailable}d Available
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
              {totalLeaveQuota}d
            </Text>
          </View>
          <View style={[styles.stripDiv, { backgroundColor: isDark ? '#262d3d' : '#e2e8f0' }]} />
          <View style={styles.stripCol}>
            <Text style={[styles.stripLbl, { color: isDark ? '#64748b' : '#94a3b8' }]}>USED</Text>
            <Text style={[styles.stripVal, { color: '#f97316' }]}>{totalLeaveUsed}d</Text>
          </View>
          <View style={[styles.stripDiv, { backgroundColor: isDark ? '#262d3d' : '#e2e8f0' }]} />
          <View style={styles.stripCol}>
            <Text style={[styles.stripLbl, { color: isDark ? '#64748b' : '#94a3b8' }]}>BALANCE</Text>
            <Text style={[styles.stripVal, { color: '#10b981' }]}>{totalAvailable}d</Text>
          </View>
        </View>

        {/* Bar Chart Form for Each Leave Category */}
        <View style={styles.barChartContainer}>
          {displayLeaves.map((cat, idx) => {
            const entitled = Math.max(1, cat.entitled || 0);
            const used = cat.used || 0;
            const available = Math.max(0, cat.available ?? (entitled - used));
            const usedPct = Math.min(100, Math.round((used / entitled) * 100));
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
                      {used}/{entitled}d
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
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
    width: 2,
    backgroundColor: '#f97316', // Brand orange straight single line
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
  todaysTilesRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
  },
  todayTile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  todayTileLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  todayTileVal: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  todayTileDesc: {
    fontSize: 8.5,
    fontWeight: '600',
    marginTop: 2,
  },
  todayProgressContainer: {
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  todayProgressInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressSubtext: {
    fontSize: 10.5,
    fontWeight: '600',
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
});
