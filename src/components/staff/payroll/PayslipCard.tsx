// Breadcrumb: bas_mobile/src/components/staff/payroll/PayslipCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { PayslipSummary, payrollService } from './payrollService';

export interface PayslipCardProps {
  payslip: PayslipSummary;
  onPress: () => void;
  onDownload: () => void;
}

export const PayslipCard: React.FC<PayslipCardProps> = ({
  payslip,
  onPress,
  onDownload,
}) => {
  const { isDark } = useTheme();

  const monthShort = payrollService.getMonthName(payslip.month, true);
  const netAmount = payslip.adjustedNetPay ?? payslip.netPay ?? 0;
  const status = (payslip.status || 'PAID').toUpperCase();

  const getStatusBadge = () => {
    if (status === 'PAID') {
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
        border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
        text: '#10b981',
        label: 'Paid',
      };
    }
    if (status === 'LOCKED') {
      return {
        bg: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
        border: isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe',
        text: '#3b82f6',
        label: 'Locked',
      };
    }
    return {
      bg: isDark ? 'rgba(100, 116, 139, 0.15)' : '#f1f5f9',
      border: isDark ? 'rgba(100, 116, 139, 0.3)' : '#cbd5e1',
      text: '#64748b',
      label: status,
    };
  };

  const badge = getStatusBadge();

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      <View style={styles.topRow}>
        {/* Left: Month / Year block */}
        <View style={styles.monthCol}>
          <View
            style={[
              styles.calendarIconBox,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            <Text style={styles.monthText}>{monthShort}</Text>
            <Text
              style={[
                styles.yearText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {payslip.year}
            </Text>
          </View>

          <View style={styles.monthMeta}>
            <Text
              style={[
                styles.slipTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {payrollService.getMonthName(payslip.month)} {payslip.year}
            </Text>
            <Text
              style={[
                styles.slipSub,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Gross: {payrollService.formatInr(payslip.gross)}
            </Text>
          </View>
        </View>

        {/* Right: Status Pill & Download button */}
        <View style={styles.rightActions}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: badge.bg,
                borderColor: badge.border,
              },
            ]}
          >
            <Text style={[styles.statusText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.downloadBtn,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
            onPress={onDownload}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="download" size={13} color={Brand.orange} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Middle Row: Net Pay Highlight */}
      <View
        style={[
          styles.netRow,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View>
          <Text
            style={[
              styles.netLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            NET PAYABLE (IN-HAND)
          </Text>
          <Text style={[styles.netAmount, { color: '#10b981' }]}>
            {payrollService.formatInr(netAmount)}
          </Text>
        </View>

        <View style={styles.deductionInfo}>
          <Text
            style={[
              styles.deductionLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Deductions
          </Text>
          <Text style={[styles.deductionAmount, { color: '#ef4444' }]}>
            - {payrollService.formatInr(payslip.totalDeductions)}
          </Text>
        </View>
      </View>

      {/* Bottom Row: Attendance & LOP hint */}
      {payslip.payableDays !== undefined ? (
        <View style={styles.bottomMeta}>
          <View style={styles.metaItem}>
            <Feather name="calendar" size={10} color={isDark ? '#737373' : '#94a3b8'} />
            <Text
              style={[
                styles.metaValue,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {payslip.payableDays} Paid Days
              {payslip.payBasisDays ? ` / ${payslip.payBasisDays} Base` : ''}
            </Text>
          </View>

          {payslip.lopDays && payslip.lopDays > 0 ? (
            <View style={styles.metaItem}>
              <Feather name="alert-circle" size={10} color="#ef4444" />
              <Text style={[styles.metaValue, { color: '#ef4444' }]}>
                {payslip.lopDays.toFixed(1)} LOP Days
              </Text>
            </View>
          ) : (
            <View style={styles.metaItem}>
              <Feather name="check" size={10} color="#10b981" />
              <Text style={[styles.metaValue, { color: '#10b981' }]}>
                0 LOP
              </Text>
            </View>
          )}

          <Feather
            name="chevron-right"
            size={14}
            color={isDark ? '#525252' : '#cbd5e1'}
          />
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  calendarIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
    textTransform: 'uppercase',
  },
  yearText: {
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 15,
  },
  monthMeta: {
    flex: 1,
  },
  slipTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  slipSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  downloadBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  netRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  netLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  netAmount: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  deductionInfo: {
    alignItems: 'flex-end',
  },
  deductionLabel: {
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 2,
  },
  deductionAmount: {
    fontSize: 12,
    fontWeight: '800',
  },
  bottomMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaValue: {
    fontSize: 11,
    fontWeight: '600',
  },
});

