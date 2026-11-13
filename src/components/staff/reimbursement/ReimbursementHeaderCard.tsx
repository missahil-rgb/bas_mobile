// Breadcrumb: bas_mobile/src/components/staff/reimbursement/ReimbursementHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ReimbursementStats, reimbursementService } from './reimbursementService';

export interface ReimbursementHeaderCardProps {
  stats: ReimbursementStats;
}

export const ReimbursementHeaderCard: React.FC<ReimbursementHeaderCardProps> = ({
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
      {/* Top Banner Tag */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(16, 185, 129, 0.15)'
                : '#ecfdf5',
              borderColor: isDark
                ? 'rgba(16, 185, 129, 0.3)'
                : '#a7f3d0',
            },
          ]}
        >
          <Feather name="file-text" size={11} color="#10b981" />
          <Text style={styles.tagText}>FINANCE & EXPENSES</Text>
        </View>

        <View style={styles.verifiedHint}>
          <Feather name="shield" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[
              styles.verifiedHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Policy Verified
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
        Expense Reimbursements
      </Text>

      {/* 2x2 Stats Grid:
          Row 1: Total (left)   | Approved (right)
          Row 2: Pending (left) | Claims (right)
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
        {/* Row 1: Total & Approved */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{reimbursementService.formatInr(stats.totalClaimed)}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Approved: <Text style={[styles.statValue, { color: '#10b981' }]}>{reimbursementService.formatInr(stats.approvedAmount)}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Pending & Claims */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Pending: <Text style={[styles.statValue, { color: Brand.orange }]}>{reimbursementService.formatInr(stats.pendingAmount)}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Claims: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.totalCount}</Text>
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
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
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
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.6,
  },
  verifiedHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedHintText: {
    fontSize: 11,
    fontWeight: '500',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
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
    paddingLeft: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '700',
  },
});

