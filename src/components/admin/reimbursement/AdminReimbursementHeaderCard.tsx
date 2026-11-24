// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { reimbursementService } from '../../staff/reimbursement/reimbursementService';

export interface AdminReimbursementHeaderCardProps {
  stats: {
    totalAmount: number;
    totalCount: number;
    pendingAmount: number;
    pendingCount: number;
    approvedAmount: number;
    approvedCount: number;
    rejectedAmount: number;
    rejectedCount: number;
    paidAmount?: number;
    paidCount?: number;
  };
  totalCount: number;
}

export const AdminReimbursementHeaderCard: React.FC<AdminReimbursementHeaderCardProps> = ({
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
          <Text style={styles.tagText}>EXECUTIVE EXPENSES</Text>
        </View>

        <View style={styles.rewardHint}>
          <FontAwesome5 name="rupee-sign" size={11} color={Brand.orange} />
          <Text style={styles.rewardHintText}>
            {totalCount} Claims ({reimbursementService.formatInr(stats.totalAmount)})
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
        Staff Reimbursements
      </Text>

      {/* 2x2 Stats Grid matching Referral Page */}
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
              Total:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.totalCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Approved:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {reimbursementService.formatInr(stats.approvedAmount)}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: In Review & Rejected */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              In Review:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {stats.pendingCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Rejected:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.rejectedCount}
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
    color: Brand.orange,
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
