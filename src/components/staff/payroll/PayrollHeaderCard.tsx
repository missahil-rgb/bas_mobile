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
          <Feather name="credit-card" size={11} color="#10b981" />
          <Text style={styles.tagText}>FINANCE & COMPENSATION</Text>
        </View>

        <View style={styles.privacyHint}>
          <Feather name="lock" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[
              styles.privacyHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Confidential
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
        My Payroll & Slips
      </Text>

      <Text
        style={[
          styles.subtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        Access your salary structure, review monthly payable days, inspect
        statutory deductions, and download signed digital payslips.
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
          <Text style={[styles.statLabel, { color: '#10b981' }]}>Latest Net: </Text>
          <Text style={[styles.statBold, { color: '#10b981' }]}>
            {payrollService.formatInr(stats.lastMonthNet)}
          </Text>
          <Text style={styles.statDot}>  ●  </Text>
          <Text style={styles.statLabel}>YTD Gross: </Text>
          <Text style={styles.statBold}>
            {payrollService.formatInr(stats.ytdEarnings)}
          </Text>
          <Text style={styles.statDot}>  ●  </Text>
          <Text style={[styles.statLabel, { color: '#ef4444' }]}>Deductions: </Text>
          <Text style={[styles.statBold, { color: '#ef4444' }]}>
            {payrollService.formatInr(stats.ytdDeductions)}
          </Text>
          <Text style={styles.statDot}>  ●  </Text>
          <Text style={styles.statLabel}>Slips: </Text>
          <Text style={styles.statBold}>{stats.totalPayslips}</Text>
        </Text>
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
    color: '#10b981',
    letterSpacing: 0.5,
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
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  statsRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  statsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  statLabel: {
    fontWeight: '600',
  },
  statBold: {
    fontWeight: '800',
  },
  statDot: {
    color: '#94a3b8',
    fontSize: 10,
  },
});

