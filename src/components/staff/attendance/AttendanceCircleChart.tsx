// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceCircleChart.tsx

import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { AttendanceStatsSummary } from './attendanceService';

interface AttendanceCircleChartProps {
  stats: AttendanceStatsSummary;
  monthOrRangeLabel: string;
}

const TOTAL_SEGMENTS = 72;
const RADIUS = 50;

export const AttendanceCircleChart: React.FC<AttendanceCircleChartProps> = ({
  stats,
  monthOrRangeLabel,
}) => {
  const { theme, isDark } = useTheme();

  // Mode: 'p_vs_a' (Direct Present vs Absent comparison) | 'all' (All 4 statuses)
  const [chartMode, setChartMode] = useState<'p_vs_a' | 'all'>('p_vs_a');

  // Core metrics for Present vs Absent comparison
  const presentDays = stats.presentCount;
  const absentDays = stats.absentCount;
  const lateDays = stats.lateCount;
  const halfDays = stats.halfDayCount;

  // Present vs Absent difference
  const diffDays = presentDays - absentDays;
  const totalPvA = presentDays + absentDays;

  // Present vs Absent percentage shares
  const presentSharePvA =
    totalPvA > 0 ? Math.round((presentDays / totalPvA) * 100) : 0;
  const absentSharePvA =
    totalPvA > 0 ? Math.round((absentDays / totalPvA) * 100) : 0;
  const diffShareMargin = presentSharePvA - absentSharePvA;

  // Total records across all statuses
  const totalAll = stats.totalRecords;
  const presentShareAll =
    totalAll > 0 ? Math.round((presentDays / totalAll) * 100) : 0;
  const absentShareAll =
    totalAll > 0 ? Math.round((absentDays / totalAll) * 100) : 0;

  // Solid Pie Chart Segments (72 contiguous radial slices forming gapless pie sectors)
  const segments = useMemo(() => {
    if (chartMode === 'p_vs_a') {
      if (totalPvA === 0) {
        return Array.from({ length: TOTAL_SEGMENTS }, () =>
          isDark ? '#262626' : '#e2e8f0'
        );
      }

      const pSegs = Math.round((presentDays / totalPvA) * TOTAL_SEGMENTS);
      const aSegs = TOTAL_SEGMENTS - pSegs;

      const colors: string[] = [];
      for (let i = 0; i < pSegs; i++) colors.push('#10b981'); // Present = Emerald Green
      for (let i = 0; i < aSegs; i++) colors.push('#ef4444'); // Absent = Crimson Red
      return colors;
    }

    // 'all' mode: Present (Green) + Late (Amber) + Half Day (Violet) + Absent (Red)
    if (totalAll === 0) {
      return Array.from({ length: TOTAL_SEGMENTS }, () =>
        isDark ? '#262626' : '#e2e8f0'
      );
    }

    const pSegs = Math.round((presentDays / totalAll) * TOTAL_SEGMENTS);
    const lSegs = Math.round((lateDays / totalAll) * TOTAL_SEGMENTS);
    const hSegs = Math.round((halfDays / totalAll) * TOTAL_SEGMENTS);
    const aSegs = Math.max(0, TOTAL_SEGMENTS - (pSegs + lSegs + hSegs));

    const colors: string[] = [];
    for (let i = 0; i < pSegs; i++) colors.push('#10b981');
    for (let i = 0; i < lSegs; i++) colors.push('#f59e0b');
    for (let i = 0; i < hSegs; i++) colors.push('#8b5cf6');
    for (let i = 0; i < aSegs; i++) colors.push('#ef4444');

    while (colors.length < TOTAL_SEGMENTS) {
      colors.push(isDark ? '#262626' : '#e2e8f0');
    }
    return colors.slice(0, TOTAL_SEGMENTS);
  }, [
    chartMode,
    totalPvA,
    presentDays,
    absentDays,
    totalAll,
    lateDays,
    halfDays,
    isDark,
  ]);

  const totalHoursStr =
    stats.totalWorkingMinutes > 0
      ? `${(stats.totalWorkingMinutes / 60).toFixed(1)}h`
      : '0h';
  const avgHoursStr =
    stats.avgDailyMinutes > 0
      ? `${(stats.avgDailyMinutes / 60).toFixed(1)}h/d`
      : '--';

  const isNetPositive = diffDays >= 0;

  return (
    <View
      style={[
        styles.containerCard,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* 1. Header Row: Title & View Mode Switcher */}
      <View style={styles.cardHeaderRow}>
        <View style={styles.cardTitleWrap}>
          <Feather name="pie-chart" size={14} color={Brand.orange} />
          <Text
            style={[
              styles.cardTitleText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Attendance Comparison
          </Text>
        </View>

        {/* Quick Toggle: Present vs Absent vs Full Details */}
        <View
          style={[
            styles.modeToggleGroup,
            { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.modeToggleBtn,
              chartMode === 'p_vs_a' && [
                styles.modeToggleBtnActive,
                { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
              ],
            ]}
            onPress={() => setChartMode('p_vs_a')}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.modeToggleText,
                {
                  color:
                    chartMode === 'p_vs_a'
                      ? Brand.orange
                      : isDark
                      ? '#888888'
                      : '#64748b',
                  fontWeight: chartMode === 'p_vs_a' ? '800' : '600',
                },
              ]}
            >
              Present vs Absent
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeToggleBtn,
              chartMode === 'all' && [
                styles.modeToggleBtnActive,
                { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
              ],
            ]}
            onPress={() => setChartMode('all')}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.modeToggleText,
                {
                  color:
                    chartMode === 'all'
                      ? Brand.orange
                      : isDark
                      ? '#888888'
                      : '#64748b',
                  fontWeight: chartMode === 'all' ? '800' : '600',
                },
              ]}
            >
              All Statuses
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Main Body: Solid Pie Chart + Present vs Absent Difference Card */}
      <View style={styles.chartBodyRow}>
        {/* Left: Solid Pie Chart with Center Difference Hub */}
        <View style={styles.circleOuterContainer}>
          <View style={styles.dialWrapper}>
            {segments.map((color, index) => {
              const deg = (360 / TOTAL_SEGMENTS) * index;
              return (
                <View
                  key={index}
                  style={[
                    styles.radialSegment,
                    {
                      backgroundColor: color,
                      transform: [
                        { rotate: `${deg}deg` },
                        { translateY: -RADIUS },
                      ],
                    },
                  ]}
                />
              );
            })}

            {/* Inner Center Hub: Displays Difference between Present and Absent */}
            <View
              style={[
                styles.circleCenterHub,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2a2a2a' : '#f1f5f9',
                },
              ]}
            >
              <View style={styles.hubIconRow}>
                <Feather
                  name={isNetPositive ? 'trending-up' : 'trending-down'}
                  size={12}
                  color={isNetPositive ? '#10b981' : '#ef4444'}
                />
                <Text
                  style={[
                    styles.centerBigPct,
                    { color: isNetPositive ? '#10b981' : '#ef4444' },
                  ]}
                >
                  {diffDays > 0 ? `+${diffDays}` : `${diffDays}`}
                </Text>
              </View>
              <Text
                style={[
                  styles.centerSubLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                NET DIFF
              </Text>
            </View>
          </View>
        </View>

        {/* Right: Comparative Breakdown & Difference Margin */}
        <View style={styles.legendContainer}>
          {/* Present Metric Row */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View
                style={[styles.legendDot, { backgroundColor: '#10b981' }]}
              />
              <Text
                style={[
                  styles.metricName,
                  { color: isDark ? '#e2e8f0' : '#1e293b' },
                ]}
              >
                Present
              </Text>
            </View>
            <View style={styles.metricValuesGroup}>
              <Text
                style={[
                  styles.metricCount,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {presentDays}d
              </Text>
              <Text style={styles.metricPct}>
                {chartMode === 'p_vs_a' ? presentSharePvA : presentShareAll}%
              </Text>
            </View>
          </View>

          {/* Absent Metric Row */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View
                style={[styles.legendDot, { backgroundColor: '#ef4444' }]}
              />
              <Text
                style={[
                  styles.metricName,
                  { color: isDark ? '#e2e8f0' : '#1e293b' },
                ]}
              >
                Absent
              </Text>
            </View>
            <View style={styles.metricValuesGroup}>
              <Text
                style={[
                  styles.metricCount,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {absentDays}d
              </Text>
              <Text style={[styles.metricPct, { color: '#ef4444' }]}>
                {chartMode === 'p_vs_a' ? absentSharePvA : absentShareAll}%
              </Text>
            </View>
          </View>

          {/* Optional Late & Half Day in 'all' Mode */}
          {chartMode === 'all' && (
            <>
              <View style={styles.metricRow}>
                <View style={styles.metricLabelGroup}>
                  <View
                    style={[styles.legendDot, { backgroundColor: '#f59e0b' }]}
                  />
                  <Text
                    style={[
                      styles.metricName,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Late
                  </Text>
                </View>
                <View style={styles.metricValuesGroup}>
                  <Text
                    style={[
                      styles.metricCount,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {lateDays}d
                  </Text>
                </View>
              </View>

              <View style={styles.metricRow}>
                <View style={styles.metricLabelGroup}>
                  <View
                    style={[styles.legendDot, { backgroundColor: '#8b5cf6' }]}
                  />
                  <Text
                    style={[
                      styles.metricName,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Half Day
                  </Text>
                </View>
                <View style={styles.metricValuesGroup}>
                  <Text
                    style={[
                      styles.metricCount,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {halfDays}d
                  </Text>
                </View>
              </View>
            </>
          )}

          {/* Difference Highlight Banner Card */}
          <View
            style={[
              styles.diffBannerCard,
              {
                backgroundColor: isNetPositive
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.12)'
                    : '#ecfdf5'
                  : isDark
                  ? 'rgba(239, 68, 68, 0.12)'
                  : '#fef2f2',
                borderColor: isNetPositive
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0'
                  : isDark
                  ? 'rgba(239, 68, 68, 0.3)'
                  : '#fecaca',
              },
            ]}
          >
            <View style={styles.diffBannerLeft}>
              <Text
                style={[
                  styles.diffBannerTitle,
                  { color: isNetPositive ? '#10b981' : '#ef4444' },
                ]}
              >
                {diffDays >= 0 ? 'Surplus:' : 'Deficit:'}{' '}
                {diffDays >= 0 ? `+${diffDays}` : `${diffDays}`} Days
              </Text>
              <Text
                style={[
                  styles.diffBannerSub,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {chartMode === 'p_vs_a'
                  ? `${presentSharePvA}% vs ${absentSharePvA}% (${
                      diffShareMargin >= 0
                        ? `+${diffShareMargin}%`
                        : `${diffShareMargin}%`
                    })`
                  : `${presentDays} Present vs ${absentDays} Absent`}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 3. Bottom Summary Strip: Total Hours, Average, Net Days */}
      <View
        style={[
          styles.bottomSummaryStrip,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <View style={styles.summaryItem}>
          <Text
            style={[
              styles.summaryItemLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            TOTAL WORK
          </Text>
          <Text style={[styles.summaryItemVal, { color: '#3b82f6' }]}>
            {totalHoursStr}
          </Text>
        </View>

        <View
          style={[
            styles.stripDivider,
            { backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0' },
          ]}
        />

        <View style={styles.summaryItem}>
          <Text
            style={[
              styles.summaryItemLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            DAILY AVERAGE
          </Text>
          <Text style={[styles.summaryItemVal, { color: '#0ea5e9' }]}>
            {avgHoursStr}
          </Text>
        </View>

        <View
          style={[
            styles.stripDivider,
            { backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0' },
          ]}
        />

        <View style={styles.summaryItem}>
          <Text
            style={[
              styles.summaryItemLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            NET DIFFERENCE
          </Text>
          <Text
            style={[
              styles.summaryItemVal,
              { color: isNetPositive ? '#10b981' : '#ef4444' },
            ]}
          >
            {diffDays >= 0 ? `+${diffDays}d` : `${diffDays}d`}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  containerCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingTop: 14,
    marginBottom: 14,
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitleText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 2,
  },
  modeToggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modeToggleBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  modeToggleText: {
    fontSize: 10.5,
  },
  chartBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  circleOuterContainer: {
    width: 130,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialWrapper: {
    width: 126,
    height: 126,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radialSegment: {
    position: 'absolute',
    width: 5.2,
    height: 26,
    borderRadius: 2,
  },
  circleCenterHub: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  hubIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  centerBigPct: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  centerSubLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  legendContainer: {
    flex: 1,
    paddingLeft: 14,
    gap: 7,
    justifyContent: 'center',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metricName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  metricValuesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricCount: {
    fontSize: 13,
    fontWeight: '800',
  },
  metricPct: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10b981',
  },
  diffBannerCard: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginTop: 3,
  },
  diffBannerLeft: {
    gap: 1,
  },
  diffBannerTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  diffBannerSub: {
    fontSize: 10,
    fontWeight: '600',
  },
  bottomSummaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderTopWidth: 1,
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryItemLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  summaryItemVal: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  stripDivider: {
    width: 1,
    height: 22,
  },
});
