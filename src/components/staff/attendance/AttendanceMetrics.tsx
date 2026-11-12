// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceMetrics.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { AttendanceStatsSummary } from './attendanceService';

interface AttendanceMetricsProps {
  stats: AttendanceStatsSummary;
  monthName: string;
}

export const AttendanceMetrics: React.FC<AttendanceMetricsProps> = ({
  stats,
  monthName,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Performance in pure text form */}
      <View style={styles.textMetricsWrap}>
        <View style={styles.textLineRow}>
          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Present:{' '}
            <Text style={[styles.boldText, { color: '#10b981' }]}>
              {stats.presentCount}
            </Text>
          </Text>

          <Text style={[styles.sepDot, { color: isDark ? '#404040' : '#cbd5e1' }]}>
            •
          </Text>

          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Late:{' '}
            <Text
              style={[
                styles.boldText,
                { color: stats.lateCount > 0 ? '#f59e0b' : isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {stats.lateCount}
            </Text>
          </Text>

          <Text style={[styles.sepDot, { color: isDark ? '#404040' : '#cbd5e1' }]}>
            •
          </Text>

          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Half Day:{' '}
            <Text
              style={[
                styles.boldText,
                { color: stats.halfDayCount > 0 ? '#8b5cf6' : isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {stats.halfDayCount}
            </Text>
          </Text>

          <Text style={[styles.sepDot, { color: isDark ? '#404040' : '#cbd5e1' }]}>
            •
          </Text>

          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Absent:{' '}
            <Text
              style={[
                styles.boldText,
                { color: stats.absentCount > 0 ? '#ef4444' : isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {stats.absentCount}
            </Text>
          </Text>
        </View>

        <View style={[styles.textLineRow, { marginTop: 4 }]}>
          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Total:{' '}
            <Text style={[styles.boldText, { color: '#3b82f6' }]}>
              {stats.totalWorkingMinutes > 0
                ? `${(stats.totalWorkingMinutes / 60).toFixed(1)}h`
                : '--'}
            </Text>
          </Text>

          <Text style={[styles.sepDot, { color: isDark ? '#404040' : '#cbd5e1' }]}>
            •
          </Text>

          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Avg Hours:{' '}
            <Text style={[styles.boldText, { color: '#0ea5e9' }]}>
              {stats.avgDailyMinutes > 0
                ? `${(stats.avgDailyMinutes / 60).toFixed(1)}h/day`
                : '--'}
            </Text>
          </Text>

          <Text style={[styles.sepDot, { color: isDark ? '#404040' : '#cbd5e1' }]}>
            •
          </Text>

          <Text
            style={[
              styles.metricTextItem,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Punctuality:{' '}
            <Text
              style={[
                styles.boldText,
                { color: stats.onTimeRate >= 90 ? '#10b981' : '#f59e0b' },
              ]}
            >
              {stats.onTimeRate}%
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  textMetricsWrap: {
    paddingVertical: 4,
  },
  textLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metricTextItem: {
    fontSize: 12,
    fontWeight: '500',
  },
  boldText: {
    fontWeight: '800',
  },
  sepDot: {
    marginHorizontal: 7,
    fontSize: 12,
    fontWeight: '700',
  },
});
