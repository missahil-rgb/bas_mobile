// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminPayrollHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  PayrollRunsStats,
  PayrollStructuresStats,
  adminPayrollService,
} from './adminPayrollService';

export interface AdminPayrollHeaderCardProps {
  mode: 'runs' | 'structures';
  runsStats: PayrollRunsStats;
  structuresStats: PayrollStructuresStats;
  month: number;
  year: number;
}

export const AdminPayrollHeaderCard: React.FC<AdminPayrollHeaderCardProps> = ({
  mode,
  runsStats,
  structuresStats,
  month,
  year,
}) => {
  const { isDark } = useTheme();
  const monthName = adminPayrollService.getMonthName(month, true);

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
      {/* Top Tag & Right Count Hint */}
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
          <Text style={styles.tagText}>
            {mode === 'runs' ? 'EXECUTIVE PAYROLL' : 'COMPENSATION MASTER'}
          </Text>
        </View>

        <View style={styles.hintRow}>
          <Feather
            name={mode === 'runs' ? 'calendar' : 'layers'}
            size={12}
            color={Brand.orange}
          />
          <Text style={styles.hintText}>
            {mode === 'runs'
              ? `${monthName} ${year} • ${runsStats.totalRuns} Runs`
              : `${structuresStats.totalCount} Structures`}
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
        {mode === 'runs' ? 'Monthly Payroll Disbursal' : 'Salary Structures'}
      </Text>

      {/* 2x2 Stats Grid matching AdminReferralHeaderCard */}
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
        {mode === 'runs' ? (
          <>
            <View style={styles.gridRow}>
              <View style={styles.statCol}>
                <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Disbursal:{' '}
                  <Text style={[styles.statValue, { color: '#10b981' }]}>
                    {adminPayrollService.formatInr(runsStats.totalPay)}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Deductions:{' '}
                  <Text style={[styles.statValue, { color: '#ef4444' }]}>
                    {adminPayrollService.formatInr(runsStats.totalDeductions)}
                  </Text>
                </Text>
              </View>
            </View>

            <View style={[styles.gridRow, { marginTop: 8 }]}>
              <View style={styles.statCol}>
                <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Draft / Locked:{' '}
                  <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {runsStats.draftCount} / {runsStats.lockedCount}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Paid / Staff:{' '}
                  <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                    {runsStats.paidCount} / {runsStats.employeeCount}
                  </Text>
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <View style={styles.gridRow}>
              <View style={styles.statCol}>
                <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Total Defined:{' '}
                  <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    {structuresStats.totalCount}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Active:{' '}
                  <Text style={[styles.statValue, { color: '#10b981' }]}>
                    {structuresStats.activeCount}
                  </Text>
                </Text>
              </View>
            </View>

            <View style={[styles.gridRow, { marginTop: 8 }]}>
              <View style={styles.statCol}>
                <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Monthly Gross:{' '}
                  <Text style={[styles.statValue, { color: Brand.orange }]}>
                    {adminPayrollService.formatInr(structuresStats.totalMonthlyGross)}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
                <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Annual CTC:{' '}
                  <Text style={[styles.statValue, { color: isDark ? '#c4b5fd' : '#7c3aed' }]}>
                    {adminPayrollService.formatInr(structuresStats.totalCtc)}
                  </Text>
                </Text>
              </View>
            </View>
          </>
        )}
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
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hintText: {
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

