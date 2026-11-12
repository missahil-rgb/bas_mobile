// Breadcrumb: bas_mobile/src/components/staff/payroll/PayslipDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  PayslipDetail,
  payrollService,
} from './payrollService';

export interface PayslipDetailModalProps {
  visible: boolean;
  onClose: () => void;
  payrollId: string | null;
  apiUrl: string;
  token: string;
}

export const PayslipDetailModal: React.FC<PayslipDetailModalProps> = ({
  visible,
  onClose,
  payrollId,
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();

  const [detail, setDetail] = useState<PayslipDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!visible || !payrollId || !apiUrl || !token) {
      setDetail(null);
      return;
    }

    let isMounted = true;
    setLoading(true);

    payrollService
      .fetchPayslipDetail(apiUrl, token, payrollId)
      .then((res) => {
        if (isMounted) setDetail(res);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [visible, payrollId, apiUrl, token]);

  if (!visible) return null;

  const monthName = detail
    ? payrollService.getMonthName(detail.month)
    : '';

  const netPay = detail
    ? detail.adjustedNetPay ?? detail.netPay ?? 0
    : 0;

  const handleDownload = async () => {
    if (!detail) return;
    setDownloading(true);
    try {
      await payrollService.downloadPayslipPdf(
        apiUrl,
        token,
        detail.id,
        detail.month,
        detail.year
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Top Handle Bar */}
          <View style={styles.handleBar} />

          {/* Modal Header */}
          <View style={styles.header}>
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Payslip Breakdown
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                {monthName} {detail?.year || ''} • Verified Salary Statement
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#ffffff' : '#0f172a'}
              />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color={Brand.orange} />
              <Text
                style={[
                  styles.loaderText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Loading secure payroll breakdown...
              </Text>
            </View>
          ) : detail ? (
            <>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollBody}
              >
                {/* 1. Net Payable Highlight Banner */}
                <View
                  style={[
                    styles.netPayCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#0f172a',
                    },
                  ]}
                >
                  <View style={styles.netCardLeft}>
                    <Text style={styles.netCardSub}>FINAL NET PAYABLE</Text>
                    <Text style={styles.netCardAmount}>
                      {payrollService.formatInr(netPay)}
                    </Text>
                    <Text style={styles.netCardAccountHint}>
                      Credited to registered salary account
                    </Text>
                  </View>

                  <View style={styles.netCardBadge}>
                    <Feather name="check-circle" size={12} color="#10b981" />
                    <Text style={styles.netCardBadgeText}>
                      {(detail.status || 'PAID').toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* 2. Attendance Summary Strip */}
                <View
                  style={[
                    styles.attendanceStrip,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.attendanceCol}>
                    <Text
                      style={[
                        styles.attendanceLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      BASE DAYS
                    </Text>
                    <Text
                      style={[
                        styles.attendanceValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {detail.payBasisDays ?? 30}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.attendanceDivider,
                      { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  />

                  <View style={styles.attendanceCol}>
                    <Text
                      style={[
                        styles.attendanceLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      PAID DAYS
                    </Text>
                    <Text
                      style={[
                        styles.attendanceValue,
                        { color: '#10b981' },
                      ]}
                    >
                      {detail.payableDays ?? 30}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.attendanceDivider,
                      { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  />

                  <View style={styles.attendanceCol}>
                    <Text
                      style={[
                        styles.attendanceLabel,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      LOP DAYS
                    </Text>
                    <Text
                      style={[
                        styles.attendanceValue,
                        {
                          color:
                            detail.lopDays && detail.lopDays > 0
                              ? '#ef4444'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                        },
                      ]}
                    >
                      {detail.lopDays?.toFixed(1) ?? '0.0'}
                    </Text>
                  </View>
                </View>

                {/* 3. Earnings Section */}
                <View
                  style={[
                    styles.breakdownCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.breakdownHeader}>
                    <View style={styles.titleWithIcon}>
                      <Feather name="arrow-up-circle" size={13} color="#10b981" />
                      <Text style={[styles.breakdownTitle, { color: '#10b981' }]}>
                        EARNINGS
                      </Text>
                    </View>
                    <Text style={[styles.breakdownSubtotal, { color: '#10b981' }]}>
                      {payrollService.formatInr(detail.gross)}
                    </Text>
                  </View>

                  {/* Components from Salary Master */}
                  {detail.salaryMaster?.details
                    ?.filter((d) => d.component && d.component.type === 'EARNING')
                    .map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.breakdownRow,
                          { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.rowLabel,
                            { color: isDark ? '#d4d4d4' : '#334155' },
                          ]}
                        >
                          {item.component.name}
                        </Text>
                        <Text
                          style={[
                            styles.rowValue,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {payrollService.formatInr(item.amount)}
                        </Text>
                      </View>
                    ))}

                  {/* Overtime (if any) */}
                  {detail.overtimeAmount && detail.overtimeAmount > 0 ? (
                    <View
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLabel,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Overtime ({detail.overtimeHours || 0} hrs)
                      </Text>
                      <Text style={[styles.rowValue, { color: '#10b981' }]}>
                        + {payrollService.formatInr(detail.overtimeAmount)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Bonus (if any) */}
                  {detail.bonusAmount && detail.bonusAmount > 0 ? (
                    <View
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLabel,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Performance Bonus
                      </Text>
                      <Text style={[styles.rowValue, { color: '#10b981' }]}>
                        + {payrollService.formatInr(detail.bonusAmount)}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* 4. Deductions Section */}
                <View
                  style={[
                    styles.breakdownCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.breakdownHeader}>
                    <View style={styles.titleWithIcon}>
                      <Feather name="arrow-down-circle" size={13} color="#ef4444" />
                      <Text style={[styles.breakdownTitle, { color: '#ef4444' }]}>
                        DEDUCTIONS
                      </Text>
                    </View>
                    <Text style={[styles.breakdownSubtotal, { color: '#ef4444' }]}>
                      - {payrollService.formatInr(detail.totalDeductions)}
                    </Text>
                  </View>

                  {/* Components from Salary Master */}
                  {detail.salaryMaster?.details
                    ?.filter((d) => d.component && d.component.type === 'DEDUCTION')
                    .map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.breakdownRow,
                          { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.rowLabel,
                            { color: isDark ? '#d4d4d4' : '#334155' },
                          ]}
                        >
                          {item.component.name}
                        </Text>
                        <Text style={[styles.rowValue, { color: '#ef4444' }]}>
                          - {payrollService.formatInr(item.amount)}
                        </Text>
                      </View>
                    ))}

                  {/* Absences deduction */}
                  {detail.absentDeductionAmount && detail.absentDeductionAmount > 0 ? (
                    <View
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLabel,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Absences ({detail.absentDays || 0} days)
                      </Text>
                      <Text style={[styles.rowValue, { color: '#ef4444' }]}>
                        - {payrollService.formatInr(detail.absentDeductionAmount)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Late penalties */}
                  {detail.latePenaltyAmount && detail.latePenaltyAmount > 0 ? (
                    <View
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLabel,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Late Marks ({detail.lateCount || 0} marks)
                      </Text>
                      <Text style={[styles.rowValue, { color: '#ef4444' }]}>
                        - {payrollService.formatInr(detail.latePenaltyAmount)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Unpaid leave deduction */}
                  {detail.unpaidLeaveDeductionAmount &&
                  detail.unpaidLeaveDeductionAmount > 0 ? (
                    <View
                      style={[
                        styles.breakdownRow,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLabel,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        Unpaid Leave
                      </Text>
                      <Text style={[styles.rowValue, { color: '#ef4444' }]}>
                        - {payrollService.formatInr(detail.unpaidLeaveDeductionAmount)}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Bottom Spacing */}
                <View style={{ height: 16 }} />
              </ScrollView>

              {/* Sticky Download PDF Action Bar */}
              <View
                style={[
                  styles.bottomBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.downloadActionButton,
                    downloading && { opacity: 0.7 },
                  ]}
                  onPress={handleDownload}
                  disabled={downloading}
                  activeOpacity={0.88}
                >
                  {downloading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="download" size={15} color="#ffffff" />
                      <Text style={styles.downloadActionButtonText}>
                        Download Signed Payslip (PDF)
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.loaderContainer}>
              <Text
                style={[
                  styles.loaderText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Unable to load payslip record
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#737373',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  netPayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
  },
  netCardLeft: {
    flex: 1,
  },
  netCardSub: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  netCardAmount: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  netCardAccountHint: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '500',
  },
  netCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    gap: 4,
  },
  netCardBadgeText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '800',
  },
  attendanceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 12,
  },
  attendanceCol: {
    flex: 1,
    alignItems: 'center',
  },
  attendanceLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  attendanceValue: {
    fontSize: 16,
    fontWeight: '900',
  },
  attendanceDivider: {
    width: 1,
    height: 24,
  },
  breakdownCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.12)',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakdownTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  breakdownSubtotal: {
    fontSize: 13,
    fontWeight: '800',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
  },
  downloadActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    height: 48,
    borderRadius: 14,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    gap: 8,
  },
  downloadActionButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

