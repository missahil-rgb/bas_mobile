// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeavePolicyHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';

export interface AdminLeavePolicyHeaderCardProps {
  totalCount: number;
  paidCount: number;
  unpaidCount: number;
  activeCount: number;
}

export const AdminLeavePolicyHeaderCard: React.FC<AdminLeavePolicyHeaderCardProps> = ({
  totalCount,
  paidCount,
  unpaidCount,
  activeCount,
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
      {/* Main Title */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Leave Policy & Quota Rules
      </Text>

      {/* 2x2 Stats Grid */}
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
        {/* Row 1: Total & Paid */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {totalCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Paid Types:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {paidCount}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Unpaid & Active */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#64748b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Unpaid Types:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {unpaidCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Active Status:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {activeCount}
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
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  mainTitle: {
    fontSize: 17,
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
    justifyContent: 'space-between',
  },
  statCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statColRight: {
    justifyContent: 'flex-end',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 11,
    fontWeight: '800',
  },
});
