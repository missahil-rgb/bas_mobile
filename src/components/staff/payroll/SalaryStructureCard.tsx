// Breadcrumb: bas_mobile/src/components/staff/payroll/SalaryStructureCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { SalaryMaster, payrollService } from './payrollService';

export interface SalaryStructureCardProps {
  salaryMaster: SalaryMaster | null;
  loading: boolean;
}

export const SalaryStructureCard: React.FC<SalaryStructureCardProps> = ({
  salaryMaster,
  loading,
}) => {
  const { isDark } = useTheme();

  if (loading) {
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
        <Text style={[styles.emptyText, { color: isDark ? '#737373' : '#94a3b8' }]}>
          Loading salary structure...
        </Text>
      </View>
    );
  }

  if (!salaryMaster || !salaryMaster.details || salaryMaster.details.length === 0) {
    return (
      <View
        style={[
          styles.container,
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Feather
          name="pie-chart"
          size={28}
          color={isDark ? '#404040' : '#cbd5e1'}
          style={{ marginBottom: 8 }}
        />
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No Salary Structure Defined
        </Text>
        <Text
          style={[
            styles.emptyText,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
        >
          Your monthly compensation structure has not been finalized yet.
          Please reach out to the HR department for setup.
        </Text>
      </View>
    );
  }

  const earnings = salaryMaster.details.filter(
    (d) => d.component && d.component.type === 'EARNING'
  );
  const deductions = salaryMaster.details.filter(
    (d) => d.component && d.component.type === 'DEDUCTION'
  );

  const totalEarnings = earnings.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const totalDeductions = deductions.reduce(
    (acc, curr) => acc + (curr.amount || 0),
    0
  );
  const netTakeHome = totalEarnings - totalDeductions;

  const effectiveDateStr = salaryMaster.effectiveFrom
    ? new Date(salaryMaster.effectiveFrom).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Active';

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
      {/* 1. Header Row: CTC & Effective Date */}
      <View style={styles.topHeader}>
        <View>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Salary Structure
          </Text>
          <Text
            style={[
              styles.effectiveText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Effective from {effectiveDateStr}
          </Text>
        </View>

        {salaryMaster.ctc ? (
          <View
            style={[
              styles.ctcBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.28)'
                  : '#a7f3d0',
              },
            ]}
          >
            <Text style={styles.ctcLabel}>Annual CTC</Text>
            <Text style={styles.ctcAmount}>
              {payrollService.formatInr(salaryMaster.ctc)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 2. Earnings Section */}
      <View style={styles.groupSection}>
        <View style={styles.groupHeader}>
          <Feather name="arrow-up-circle" size={13} color="#10b981" />
          <Text style={[styles.groupTitle, { color: '#10b981' }]}>
            MONTHLY EARNINGS
          </Text>
        </View>

        {earnings.map((item) => (
          <View
            key={item.id}
            style={[
              styles.itemRow,
              { borderBottomColor: isDark ? '#1f1f1f' : '#f8fafc' },
            ]}
          >
            <Text
              style={[
                styles.itemName,
                { color: isDark ? '#d4d4d4' : '#334155' },
              ]}
            >
              {item.component.name}
            </Text>
            <Text
              style={[
                styles.itemAmount,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {payrollService.formatInr(item.amount)}
            </Text>
          </View>
        ))}

        <View style={styles.subtotalRow}>
          <Text
            style={[
              styles.subtotalLabel,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Gross Monthly Earnings
          </Text>
          <Text style={[styles.subtotalAmount, { color: '#10b981' }]}>
            {payrollService.formatInr(totalEarnings)}
          </Text>
        </View>
      </View>

      {/* 3. Deductions Section */}
      <View style={styles.groupSection}>
        <View style={styles.groupHeader}>
          <Feather name="arrow-down-circle" size={13} color="#ef4444" />
          <Text style={[styles.groupTitle, { color: '#ef4444' }]}>
            STATUTORY DEDUCTIONS
          </Text>
        </View>

        {deductions.length > 0 ? (
          deductions.map((item) => (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                { borderBottomColor: isDark ? '#1f1f1f' : '#f8fafc' },
              ]}
            >
              <Text
                style={[
                  styles.itemName,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                {item.component.name}
              </Text>
              <Text
                style={[
                  styles.itemAmount,
                  { color: isDark ? '#f87171' : '#dc2626' },
                ]}
              >
                - {payrollService.formatInr(item.amount)}
              </Text>
            </View>
          ))
        ) : (
          <Text
            style={[
              styles.noDeductionsText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            No standard monthly deductions defined
          </Text>
        )}

        <View style={styles.subtotalRow}>
          <Text
            style={[
              styles.subtotalLabel,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Total Monthly Deductions
          </Text>
          <Text style={[styles.subtotalAmount, { color: '#ef4444' }]}>
            {payrollService.formatInr(totalDeductions)}
          </Text>
        </View>
      </View>

      {/* 4. Final Net Take-Home Highlight Banner */}
      <View
        style={[
          styles.netHighlightBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#333333' : '#e2e8f0',
          },
        ]}
      >
        <View>
          <Text
            style={[
              styles.netHighlightLabel,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            ESTIMATED TAKE-HOME (IN-HAND)
          </Text>
          <Text
            style={[
              styles.netHighlightAmount,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {payrollService.formatInr(netTakeHome)}
            <Text style={styles.perMonthText}> / mo</Text>
          </Text>
        </View>

        <View style={styles.shieldIcon}>
          <Feather name="shield" size={18} color={Brand.orange} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  emptyBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 260,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.12)',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  effectiveText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  ctcBadge: {
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  ctcLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.4,
  },
  ctcAmount: {
    fontSize: 13,
    fontWeight: '900',
    color: '#10b981',
    marginTop: 1,
  },
  groupSection: {
    marginBottom: 14,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  groupTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  itemName: {
    fontSize: 12,
    fontWeight: '500',
  },
  itemAmount: {
    fontSize: 12,
    fontWeight: '700',
  },
  subtotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 2,
  },
  subtotalLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  subtotalAmount: {
    fontSize: 13,
    fontWeight: '900',
  },
  noDeductionsText: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  netHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  netHighlightLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  netHighlightAmount: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  perMonthText: {
    fontSize: 11,
    fontWeight: '600',
  },
  shieldIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: primaryAlpha(0.1),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

