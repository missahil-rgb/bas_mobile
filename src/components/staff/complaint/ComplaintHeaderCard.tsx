// Breadcrumb: bas_mobile/src/components/staff/complaint/ComplaintHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ComplaintStats } from './complaintService';

export interface ComplaintHeaderCardProps {
  stats: ComplaintStats;
  viewMode: 'assigned' | 'raised';
}

export const ComplaintHeaderCard: React.FC<ComplaintHeaderCardProps> = ({
  stats,
  viewMode,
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
          <Feather name="alert-circle" size={11} color="#ef4444" />
          <Text style={styles.tagText}>CLIENT SERVICE ESCALATIONS</Text>
        </View>

        <View style={styles.slaHint}>
          <Feather name="clock" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[
              styles.slaHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            24h SLA Target
          </Text>
        </View>
      </View>

      {/* Main Title */}
      <Text
        style={[
          styles.title,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        {viewMode === 'assigned'
          ? 'Complaints Assigned to You'
          : 'Complaints Logged by You'}
      </Text>

      {/* Stats Summary Grid:
          Row 1: Total (left)    | Open (right)
          Row 2: Resolved (left) | In Progress (right)
          Row 3: Closed (left)
      */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        {/* Row 1: Total & Open */}
        <View style={styles.gridRow}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={styles.statLabel}>Total: </Text>
              <Text style={[styles.statBold, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.total}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#ef4444' }]}>Open: </Text>
              <Text style={[styles.statBold, { color: '#ef4444' }]}>{stats.open}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Resolved & In Progress */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#10b981' }]}>Resolved: </Text>
              <Text style={[styles.statBold, { color: '#10b981' }]}>{stats.resolved}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#d97706' }]}>In Progress: </Text>
              <Text style={[styles.statBold, { color: '#d97706' }]}>{stats.inProgress}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Closed */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.gridCol}>
            <Text style={[styles.statText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              <Text style={[styles.statLabel, { color: '#64748b' }]}>Closed: </Text>
              <Text style={[styles.statBold, { color: '#64748b' }]}>{stats.closed}</Text>
            </Text>
          </View>
          <View style={[styles.gridCol, styles.gridColRight]} />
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
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ef4444',
    letterSpacing: 0.5,
  },
  slaHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slaHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridCol: {
    flex: 1,
  },
  gridColRight: {
    paddingLeft: 10,
  },
  statText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statLabel: {
    fontWeight: '600',
  },
  statBold: {
    fontWeight: '800',
  },
});

