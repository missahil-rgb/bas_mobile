// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminAttendancePieChart.tsx

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { AdminAttendanceStats } from './adminAttendanceService';

export interface AdminAttendancePieChartProps {
  stats: AdminAttendanceStats;
  totalPunches: number;
}

const TOTAL_SEGMENTS = 72;
const RADIUS = 48;

export const AdminAttendancePieChart: React.FC<AdminAttendancePieChartProps> = ({
  stats,
  totalPunches,
}) => {
  const { isDark } = useTheme();

  const total = totalPunches > 0 ? totalPunches : stats.total;
  const present = stats.present + stats.wfh;
  const late = stats.late;
  const halfDay = stats.halfDay;
  const absent = stats.absent;
  const onLeave = stats.onLeave;

  const presentPct = total > 0 ? Math.round((present / total) * 100) : 0;
  const latePct = total > 0 ? Math.round((late / total) * 100) : 0;
  const absentPct = total > 0 ? Math.round((absent / total) * 100) : 0;
  const onLeavePct = total > 0 ? Math.round((onLeave / total) * 100) : 0;

  // Generate radial slice segments for pie chart
  const segments = useMemo(() => {
    if (total === 0) {
      return Array.from({ length: TOTAL_SEGMENTS }, () =>
        isDark ? '#262626' : '#e2e8f0'
      );
    }

    const pSegs = Math.round((present / total) * TOTAL_SEGMENTS);
    const lSegs = Math.round((late / total) * TOTAL_SEGMENTS);
    const hSegs = Math.round((halfDay / total) * TOTAL_SEGMENTS);
    const aSegs = Math.round((absent / total) * TOTAL_SEGMENTS);
    const lvSegs = TOTAL_SEGMENTS - pSegs - lSegs - hSegs - aSegs;

    const colors: string[] = [];
    for (let i = 0; i < pSegs; i++) colors.push('#10b981'); // Present = Green
    for (let i = 0; i < lSegs; i++) colors.push('#f59e0b'); // Late = Amber
    for (let i = 0; i < hSegs; i++) colors.push('#6366f1'); // Half Day = Indigo
    for (let i = 0; i < aSegs; i++) colors.push('#ef4444'); // Absent = Red
    for (let i = 0; i < Math.max(0, lvSegs); i++) colors.push('#a855f7'); // Leave = Purple

    // In case rounding exceeds or falls short, ensure TOTAL_SEGMENTS
    while (colors.length < TOTAL_SEGMENTS) colors.push('#10b981');
    return colors.slice(0, TOTAL_SEGMENTS);
  }, [total, present, late, halfDay, absent, onLeave, isDark]);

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
      {/* 1. Card Header */}
      <View style={styles.cardHeaderRow}>
        <View style={styles.cardTitleWrap}>
          <Feather name="pie-chart" size={14} color={Brand.orange} />
          <Text
            style={[
              styles.cardTitleText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Today's Attendance Ratio
          </Text>
        </View>

        <View
          style={[
            styles.rateBadge,
            {
              backgroundColor:
                stats.presentRate >= 80
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.18)'
                    : '#ecfdf5'
                  : isDark
                  ? 'rgba(245, 158, 11, 0.18)'
                  : '#fffbeb',
              borderColor:
                stats.presentRate >= 80
                  ? isDark
                    ? 'rgba(16, 185, 129, 0.3)'
                    : '#a7f3d0'
                  : isDark
                  ? 'rgba(245, 158, 11, 0.3)'
                  : '#fde68a',
            },
          ]}
        >
          <Text
            style={[
              styles.rateBadgeText,
              {
                color: stats.presentRate >= 80 ? '#10b981' : '#f59e0b',
              },
            ]}
          >
            {stats.presentRate}% Present
          </Text>
        </View>
      </View>

      {/* 2. Body: Dial Pie Chart + Legend */}
      <View style={styles.chartBodyRow}>
        {/* Left: Dial Pie Chart */}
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

            {/* Center Hub */}
            <View
              style={[
                styles.circleCenterHub,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.centerBigPct,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.presentRate}%
              </Text>
              <Text
                style={[
                  styles.centerSubLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                ON DUTY
              </Text>
            </View>
          </View>
        </View>

        {/* Right: Legend Breakdown */}
        <View style={styles.legendContainer}>
          {/* Present */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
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
                {present}
              </Text>
              <Text style={styles.metricPct}>{presentPct}%</Text>
            </View>
          </View>

          {/* Late */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
              <Text
                style={[
                  styles.metricName,
                  { color: isDark ? '#e2e8f0' : '#1e293b' },
                ]}
              >
                Late
              </Text>
            </View>
            <View style={styles.metricValuesGroup}>
              <Text
                style={[
                  styles.metricCount,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {late}
              </Text>
              <Text style={styles.metricPct}>{latePct}%</Text>
            </View>
          </View>

          {/* Absent */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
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
                {absent}
              </Text>
              <Text style={styles.metricPct}>{absentPct}%</Text>
            </View>
          </View>

          {/* On Leave */}
          <View style={styles.metricRow}>
            <View style={styles.metricLabelGroup}>
              <View style={[styles.legendDot, { backgroundColor: '#a855f7' }]} />
              <Text
                style={[
                  styles.metricName,
                  { color: isDark ? '#e2e8f0' : '#1e293b' },
                ]}
              >
                On Leave
              </Text>
            </View>
            <View style={styles.metricValuesGroup}>
              <Text
                style={[
                  styles.metricCount,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {onLeave}
              </Text>
              <Text style={styles.metricPct}>{onLeavePct}%</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  containerCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitleText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  rateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  rateBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chartBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleOuterContainer: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialWrapper: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radialSegment: {
    position: 'absolute',
    width: 4,
    height: 14,
    borderRadius: 2,
    top: 51,
    left: 56,
  },
  circleCenterHub: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBigPct: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  centerSubLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  legendContainer: {
    flex: 1,
    paddingLeft: 16,
    gap: 6,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  metricLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  metricName: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricValuesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricCount: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  metricPct: {
    fontSize: 11,
    color: '#8c8c8c',
    minWidth: 28,
    textAlign: 'right',
  },
});
