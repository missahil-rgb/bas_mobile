// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdWorkforcePulseCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { MdWorkforcePulse } from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';

interface MdWorkforcePulseCardProps {
  workforce: MdWorkforcePulse;
  onNavigate: (route: string) => void;
}

export const MdWorkforcePulseCard: React.FC<MdWorkforcePulseCardProps> = ({
  workforce,
  onNavigate,
}) => {
  const { theme, isDark } = useTheme();

  if (!workforce.available) return null;

  const totalStaff = Math.max(1, workforce.activeEmployees);
  const onTimeCount = Math.max(0, workforce.presentToday - workforce.lateToday);
  const absentCount = Math.max(
    0,
    totalStaff - workforce.presentToday - workforce.onLeaveToday
  );

  const onTimePct = Math.round((onTimeCount / totalStaff) * 100);
  const latePct = Math.round((workforce.lateToday / totalStaff) * 100);
  const leavePct = Math.round((workforce.onLeaveToday / totalStaff) * 100);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF' },
            ]}
          >
            <Feather name="users" size={16} color="#2563EB" />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              Workforce & Office Pulse
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Live attendance across {workforce.activeEmployees} active staff
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.ratePill, { backgroundColor: isDark ? '#064E3B' : '#ECFDF5' }]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/attendance');
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.rateText, { color: isDark ? '#34D399' : '#059669' }]}>
            {workforce.attendanceRate}% Turnout
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stacked multi-segment attendance bar */}
      <View style={[styles.stackedBar, { backgroundColor: theme.cardAlt }]}>
        {onTimePct > 0 ? (
          <View style={[styles.barSegment, { width: `${onTimePct}%`, backgroundColor: '#10B981' }]} />
        ) : null}
        {latePct > 0 ? (
          <View style={[styles.barSegment, { width: `${latePct}%`, backgroundColor: '#F59E0B' }]} />
        ) : null}
        {leavePct > 0 ? (
          <View style={[styles.barSegment, { width: `${leavePct}%`, backgroundColor: '#3B82F6' }]} />
        ) : null}
      </View>

      <View style={styles.legendRow}>
        <Text style={[styles.legendItem, { color: '#10B981' }]}>
          ● On-Time {onTimeCount}
        </Text>
        <Text style={[styles.legendItem, { color: '#F59E0B' }]}>
          ● Late {workforce.lateToday}
        </Text>
        <Text style={[styles.legendItem, { color: '#3B82F6' }]}>
          ● Leave {workforce.onLeaveToday}
        </Text>
        <Text style={[styles.legendItem, { color: theme.textSecondary }]}>
          ● Away {absentCount}
        </Text>
      </View>

      {/* 4 Actionable KPI Tiles */}
      <View style={styles.grid}>
        <TouchableOpacity
          style={[styles.metricTile, { backgroundColor: theme.cardAlt }]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/attendance');
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.metricNum, { color: '#10B981' }]}>
            {workforce.presentToday}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            Present Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.metricTile, { backgroundColor: theme.cardAlt }]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/attendance');
          }}
          activeOpacity={0.75}
        >
          <Text
            style={[
              styles.metricNum,
              { color: workforce.lateToday > 0 ? '#D97706' : theme.text },
            ]}
          >
            {workforce.lateToday}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            Late Marks
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.metricTile, { backgroundColor: theme.cardAlt }]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/leaves');
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.metricNum, { color: '#2563EB' }]}>
            {workforce.onLeaveToday}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            On Leave
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.metricTile, { backgroundColor: theme.cardAlt }]}
          onPress={() => {
            hapticFeedback.selection();
            onNavigate('/admin/employees');
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.metricNum, { color: theme.text }]}>
            {workforce.visitorsAvailable ? workforce.activeVisitors : workforce.totalEmployees}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
            {workforce.visitorsAvailable ? 'In-Office Guests' : 'Total Roster'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  ratePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  rateText: {
    fontSize: 11,
    fontWeight: '800',
  },
  stackedBar: {
    height: 9,
    borderRadius: 99,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
    gap: 2,
  },
  barSegment: {
    height: '100%',
    borderRadius: 4,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  legendItem: {
    fontSize: 10,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricNum: {
    fontSize: 18,
    fontWeight: '900',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
});

