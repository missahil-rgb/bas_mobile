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

      {/* Main Title & Subtitle */}
      <Text
        style={[
          styles.title,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Expense Reimbursements
      </Text>

      <Text
        style={[
          styles.subtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        Submit out-of-pocket operational costs, travel bills, and client
        expenses for managerial review and direct bank settlement.
      </Text>

      {/* Stats Summary in Clean Text Form */}
      <View
        style={[
          styles.statsRow,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        <Text
          style={[
            styles.statsText,
            { color: isDark ? '#d4d4d4' : '#334155' },
          ]}
        >
          <Text style={styles.statLabel}>Total: </Text>
          <Text style={styles.statBold}>
            {reimbursementService.formatInr(stats.totalClaimed)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={[styles.statLabel, { color: '#10b981' }]}>Approved: </Text>
          <Text style={[styles.statBold, { color: '#10b981' }]}>
            {reimbursementService.formatInr(stats.approvedAmount)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={[styles.statLabel, { color: Brand.orange }]}>Pending: </Text>
          <Text style={[styles.statBold, { color: Brand.orange }]}>
            {reimbursementService.formatInr(stats.pendingAmount)}
          </Text>
          <Text style={styles.separator}>  •  </Text>

          <Text style={styles.statLabel}>Claims: </Text>
          <Text style={styles.statBold}>{stats.totalCount}</Text>
        </Text>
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
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    marginBottom: 12,
  },
  statsRow: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  statsText: {
    fontSize: 11.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  statLabel: {
    fontWeight: '500',
  },
  statBold: {
    fontWeight: '700',
  },
  separator: {
    color: '#94a3b8',
  },
});

