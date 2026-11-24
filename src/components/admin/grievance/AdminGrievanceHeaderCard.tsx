// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminGrievanceHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AdminGrievanceStats } from './adminGrievanceService';

export interface AdminGrievanceHeaderCardProps {
  stats: AdminGrievanceStats;
  totalCount: number;
}

export const AdminGrievanceHeaderCard: React.FC<AdminGrievanceHeaderCardProps> = ({
  stats,
  totalCount,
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
      {/* Top Tag & Count */}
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
          <Feather name="shield" size={11} color="#6366f1" />
          <Text style={styles.tagText}>EXECUTIVE RESOLUTION DESK</Text>
        </View>

        <View style={styles.rewardHint}>
          <Feather
            name={stats.open > 0 ? 'alert-circle' : 'check-circle'}
            size={12}
            color={stats.open > 0 ? Brand.orange : '#10b981'}
          />
          <Text
            style={[
              styles.rewardHintText,
              { color: stats.open > 0 ? Brand.orange : '#10b981' },
            ]}
          >
            {stats.open > 0 ? `${stats.open} Needs Review` : `${totalCount} Total`}
          </Text>
        </View>
      </View>

      {/* Main Title */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Staff Grievances
      </Text>

      {/* 2x3 Stats Grid matching Referral Style */}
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
        {/* Row 1: Total & Open */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.total}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Open: <Text style={[styles.statValue, { color: '#f59e0b' }]}>{stats.open}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: In Progress & Resolved */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#06b6d4' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              In Progress: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.inProgress}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Resolved: <Text style={[styles.statValue, { color: '#10b981' }]}>{stats.resolved}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Closed & Rejected */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#64748b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Closed: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.closed}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Rejected: <Text style={[styles.statValue, { color: '#ef4444' }]}>{stats.rejected}</Text>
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
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#6366f1',
  },
  rewardHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rewardHintText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 12,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statColRight: {
    justifyContent: 'flex-start',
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
