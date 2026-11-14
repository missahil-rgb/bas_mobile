// Breadcrumb: bas_mobile/src/components/staff/payroll/PayrollHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { PayrollStats, payrollService } from './payrollService';

export interface PayrollHeaderCardProps {
  stats: PayrollStats;
  employeeName?: string;
}

export const PayrollHeaderCard: React.FC<PayrollHeaderCardProps> = ({
  stats,
  employeeName,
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
          styles.title,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        My Payroll & Slips
      </Text>

      {/* 2x2 Stats Grid */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark ? '#262626' : '#f1f5f9',
          },
        ]}
      >
        {/* Row 1: Latest Net & YTD Gross */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Latest Net: <Text style={[styles.statValue, { color: '#10b981' }]}>{payrollService.formatInr(stats.lastMonthNet)}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              YTD Gross: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{payrollService.formatInr(stats.ytdEarnings)}</Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Deduction & Slips */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Deduction: <Text style={[styles.statValue, { color: '#ef4444' }]}>{payrollService.formatInr(stats.ytdDeductions)}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Slips: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.totalPayslips}</Text>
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
    marginTop: 2,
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
    gap: 6,
  },
  statColRight: {
    justifyContent: 'flex-end',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});

