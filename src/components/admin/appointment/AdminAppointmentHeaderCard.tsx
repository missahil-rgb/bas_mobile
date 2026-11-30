// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AppointmentStats } from './adminAppointmentService';

export interface AdminAppointmentHeaderCardProps {
  stats: AppointmentStats;
}

export const AdminAppointmentHeaderCard: React.FC<AdminAppointmentHeaderCardProps> = ({
  stats,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Tag & Hint Row matching Users, Office Docs & Department */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
              borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
            },
          ]}
        >
          <Feather name="calendar" size={10} color="#6366f1" />
          <Text style={styles.tagText}>CALENDAR & CONSULTATIONS</Text>
        </View>

        <View style={styles.hintBox}>
          <Feather name="clock" size={11} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.today} Today</Text>
        </View>
      </View>

      {/* Main Title matching Users & Department */}
      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Appointments
      </Text>

      {/* Stats Grid matching Users & Department 2x2 layout */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        {/* Row 1: Total & Scheduled */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#06b6d4' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Scheduled:{' '}
              <Text style={[styles.statValue, { color: '#06b6d4' }]}>
                {stats.scheduled}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: In Progress & Completed */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              In Progress:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {stats.inProgress}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.completed}
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#6366f1',
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '600',
    color: Brand.orange,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statColRight: {
    paddingLeft: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    fontWeight: '700',
  },
});
