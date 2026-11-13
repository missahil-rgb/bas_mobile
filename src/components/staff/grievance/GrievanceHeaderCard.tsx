// Breadcrumb: bas_mobile/src/components/staff/grievance/GrievanceHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { GrievanceStats } from './grievanceService';

export interface GrievanceHeaderCardProps {
  stats: GrievanceStats;
}

export const GrievanceHeaderCard: React.FC<GrievanceHeaderCardProps> = ({ stats }) => {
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
      {/* Top Banner Tag */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(239, 68, 68, 0.15)'
                : '#fef2f2',
              borderColor: isDark
                ? 'rgba(239, 68, 68, 0.3)'
                : '#fecaca',
            },
          ]}
        >
          <Feather name="shield" size={11} color="#ef4444" />
          <Text style={styles.tagText}>CONFIDENTIAL HR ESCALATION</Text>
        </View>

        <View style={styles.privacyHint}>
          <Feather name="lock" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[
              styles.privacyHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Direct to HR Lead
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
        Grievance Redressal
      </Text>

      {/* Stats Summary Grid:
          Row 1: Total (left)    | Open (right)
          Row 2: Resolved (left) | In Progress (right)
          Row 3: Rejected (left)
      */}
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

        {/* Row 2: Resolved & In Progress */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Resolved: <Text style={[styles.statValue, { color: '#10b981' }]}>{stats.resolved}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              In Progress: <Text style={[styles.statValue, { color: '#3b82f6' }]}>{stats.inProgress}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Rejected */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Rejected: <Text style={[styles.statValue, { color: '#ef4444' }]}>{stats.rejected}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]} />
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
    color: '#ef4444',
  },
  privacyHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  privacyHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  statsGrid: {
    paddingTop: 10,
    borderTopWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statColRight: {
    paddingLeft: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});

