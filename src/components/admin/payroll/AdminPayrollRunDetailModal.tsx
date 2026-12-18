// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminPayrollRunDetailModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  PayrollRun,
  DayLedgerEntry,
  adminPayrollService,
} from './adminPayrollService';
import { AdaptiveKeyboardAvoidingView } from '../../common';

export interface AdminPayrollRunDetailModalProps {
  visible: boolean;
  run: PayrollRun | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onRunUpdated: (updated: PayrollRun) => void;
}

type LedgerFilterKey =
  | 'ALL'
  | 'HOLIDAY'
  | 'WEEKEND'
  | 'PAID_LEAVE'
  | 'UNPAID_LEAVE'
  | 'ABSENT'
  | 'HALF_DAY'
  | 'LATE'
  | 'OT';

export const AdminPayrollRunDetailModal: React.FC<AdminPayrollRunDetailModalProps> = ({
  visible,
  run,
  onClose,
  apiUrl,
  token,
  onRunUpdated,
}) => {
  const { isDark } = useTheme();
  const [currentRun, setCurrentRun] = useState<PayrollRun | null>(run);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [isEditingAdjustment, setIsEditingAdjustment] = useState(false);
  const [adjustmentInput, setAdjustmentInput] = useState('0');
  const [adjustmentReasonInput, setAdjustmentReasonInput] = useState('');
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  const [actionBusy, setActionBusy] = useState<
    'lock' | 'unlock' | 'confirm' | 'download' | null
  >(null);

  const [showLedgerSection, setShowLedgerSection] = useState(false);
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilterKey>('ALL');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  useEffect(() => {
    setCurrentRun(run);
    setIsEditingAdjustment(false);
    setAdjustmentInput(String(run?.adjustmentAmount ?? 0));
    setAdjustmentReasonInput(run?.adjustmentReason ?? '');
    setShowLedgerSection(false);
    setLedgerFilter('ALL');

    if (visible && run && apiUrl && token) {
      setLoadingDetail(true);
      adminPayrollService
        .getPayrollRunForEmployee(apiUrl, token, run.employeeId, run.year, run.month)
        .then((detailed) => {
          if (detailed) {
            setCurrentRun(detailed);
            setAdjustmentInput(String(detailed.adjustmentAmount ?? 0));
            setAdjustmentReasonInput(detailed.adjustmentReason ?? '');
          }
        })
        .catch(() => {})
        .finally(() => setLoadingDetail(false));
    }
  }, [visible, run, apiUrl, token]);

  const ledger = useMemo<DayLedgerEntry[]>(() => {
    if (!currentRun) return [];
    return adminPayrollService.parseDayLedger(currentRun);
  }, [currentRun]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'ALL') return ledger;
    if (ledgerFilter === 'LATE') return ledger.filter((d) => d.lateFlag);
    if (ledgerFilter === 'OT') return ledger.filter((d) => d.overtimeHours > 0);
    return ledger.filter((d) => d.finalPayrollStatus === ledgerFilter);
  }, [ledger, ledgerFilter]);

  if (!currentRun) return null;

  const statusTheme = adminPayrollService.getStatusTheme(currentRun.status, isDark);
  const statusKey = (currentRun.status || 'DRAFT').toUpperCase();
  const metrics = adminPayrollService.getRunMetrics(currentRun);

  const monthName = adminPayrollService.getMonthName(currentRun.month);
  const firstName = currentRun.employee?.firstName || '';
  const lastName = currentRun.employee?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Employee';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'E';

  const sourceItems =
    currentRun.payrollItems && currentRun.payrollItems.length > 0
      ? currentRun.payrollItems.map((i) => ({
          id: i.id,
          name: i.component?.name || i.componentNameSnapshot || 'Component',
          type: i.component?.type || i.componentTypeSnapshot || 'EARNING',
          amount: Number(i.amount || 0),
        }))
      : (currentRun.salaryMaster?.details || []).map((d, idx) => ({
          id: d.id || String(idx),
          name: d.component?.name || 'Component',
          type: d.component?.type || 'EARNING',
          amount: Number(d.amount || 0),
        }));

  const earningsItems = sourceItems.filter((i) => i.type === 'EARNING');
  const fixedDeductionItems = sourceItems.filter((i) => i.type === 'DEDUCTION');

  const handleSaveAdjustment = async () => {
    if (!apiUrl || !token || !currentRun.id) return;
    const parsedAmount = Number(adjustmentInput);
    if (Number.isNaN(parsedAmount)) {
      Alert.alert('Invalid Input', 'Please enter a valid numeric adjustment amount.');
      return;
    }

    setSavingAdjustment(true);
    try {
      const updated = await adminPayrollService.updatePayrollAdjustment(
        apiUrl,
        token,
        currentRun.id,
        {
          adjustmentAmount: parsedAmount,
          adjustmentReason: adjustmentReasonInput.trim() || null,
        }
      );

      const merged: PayrollRun = {
        ...currentRun,
        ...updated,
        adjustmentAmount: updated.adjustmentAmount ?? parsedAmount,
        adjustmentReason:
          updated.adjustmentReason ?? (adjustmentReasonInput.trim() || null),
        adjustedNetPay:
          updated.adjustedNetPay ??
          Number(updated.netPay ?? currentRun.netPay ?? 0) +
            Number(updated.adjustmentAmount ?? parsedAmount),
      };

      setCurrentRun(merged);
      onRunUpdated(merged);
      setIsEditingAdjustment(false);
      Alert.alert('Saved', 'Manual adjustment updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update adjustment.');
    } finally {
      setSavingAdjustment(false);
    }
  };

  const handleLifecycleAction = async (type: 'lock' | 'unlock' | 'confirm') => {
    if (!apiUrl || !token || !currentRun.id) return;
    setActionBusy(type);
    try {
      let updated: PayrollRun;
      if (type === 'lock') {
        updated = await adminPayrollService.lockPayroll(apiUrl, token, currentRun.id);
      } else if (type === 'unlock') {
        updated = await adminPayrollService.unlockPayroll(apiUrl, token, currentRun.id);
      } else {
        updated = await adminPayrollService.confirmPayrollPayment(
          apiUrl,
          token,
          currentRun.id
        );
      }
      const merged: PayrollRun = { ...currentRun, status: updated.status || currentRun.status };
      setCurrentRun(merged);
      onRunUpdated(merged);
    } catch (err: any) {
      Alert.alert('Action Failed', err?.message || 'Could not update payroll status.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!apiUrl || !token || !currentRun.id) return;
    setActionBusy('download');
    try {
      await adminPayrollService.downloadPayslipPdf(
        apiUrl,
        token,
        currentRun.id,
        fullName,
        currentRun.month,
        currentRun.year
      );
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download payslip PDF.');
    } finally {
      setActionBusy(null);
    }
  };

  const openLedgerForFilter = (filter: LedgerFilterKey) => {
    setLedgerFilter(filter);
    setShowLedgerSection(true);
  };

  const getLedgerTagStyle = (day: DayLedgerEntry) => {
    if (day.lateFlag) return { text: 'LATE', color: '#d97706', bg: 'rgba(245,158,11,0.14)' };
    if (day.earlyLeaveFlag) return { text: 'EARLY', color: Brand.darkOrange, bg: primaryAlpha(0.14) };
    if (day.overtimeHours > 0)
      return { text: `${day.overtimeHours.toFixed(1)}h OT`, color: '#6366f1', bg: 'rgba(99,102,241,0.14)' };
    if (day.finalPayrollStatus === 'PRESENT')
      return { text: 'PRESENT', color: '#10b981', bg: 'rgba(16,185,129,0.14)' };
    if (day.finalPayrollStatus === 'ABSENT')
      return { text: 'ABSENT', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' };
    if (day.finalPayrollStatus === 'HALF_DAY')
      return { text: 'HALF DAY', color: Brand.orange, bg: primaryAlpha(0.14) };
    if (day.finalPayrollStatus === 'HOLIDAY')
      return { text: 'HOLIDAY', color: '#8b5cf6', bg: 'rgba(139,92,246,0.14)' };
    if (day.finalPayrollStatus === 'WEEKEND')
      return { text: 'WEEKEND', color: '#3b82f6', bg: 'rgba(59,130,246,0.14)' };
    if (day.finalPayrollStatus === 'PAID_LEAVE')
      return { text: 'PAID LEAVE', color: '#06b6d4', bg: 'rgba(6,182,212,0.14)' };
    return {
      text: day.finalPayrollStatus.replace('_', ' '),
      color: isDark ? '#a3a3a3' : '#64748b',
      bg: isDark ? '#262626' : '#f1f5f9',
    };
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.backdrop}
      >
        <TouchableOpacity
          style={styles.dismissOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Payroll Run Details
              </Text>
              <View style={styles.headerMetaRow}>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: statusTheme.bg,
                      borderColor: statusTheme.border,
                    },
                  ]}
                >
                  <Feather
                    name={statusTheme.icon as any}
                    size={10}
                    color={statusTheme.color}
                    style={{ marginRight: 3 }}
                  />
                  <Text style={[styles.statusText, { color: statusTheme.color }]}>
                    {statusTheme.label}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.periodLabel,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  • {monthName} {currentRun.year}
                </Text>
                {loadingDetail ? (
                  <ActivityIndicator
                    size="small"
                    color={Brand.orange}
                    style={{ marginLeft: 6 }}
                  />
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={handleDownloadPdf}
              disabled={actionBusy === 'download'}
              style={[
                styles.headerActionBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
            >
              {actionBusy === 'download' ? (
                <ActivityIndicator size="small" color={Brand.orange} />
              ) : (
                <Feather name="download" size={16} color={Brand.orange} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.headerActionBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  marginLeft: 8,
                },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Employee & Daily Rate Card */}
            <View
              style={[
                styles.profileCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.profileTop}>
                <View
                  style={[
                    styles.avatarBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0',
                    },
                  ]}
                >
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.empName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {fullName}
                  </Text>
                  <Text
                    style={[
                      styles.empSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    ID: {currentRun.employeeId?.slice(-6).toUpperCase()} •{' '}
                    {currentRun.employee?.departmentName || 'General'}
                  </Text>
                  <Text
                    style={[
                      styles.empSub,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Generated {new Date(currentRun.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.dailyRateBox}>
                  <Text
                    style={[
                      styles.dailyRateLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    DAILY RATE
                  </Text>
                  <Text
                    style={[
                      styles.dailyRateValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {adminPayrollService.formatInr(metrics.dailyRate)}
                  </Text>
                </View>
              </View>

              {/* Quick Lifecycle Controls */}
              {(statusKey === 'DRAFT' || statusKey === 'LOCKED') ? (
                <View
                  style={[
                    styles.lifecycleBar,
                    { borderTopColor: isDark ? '#262626' : '#e2e8f0' },
                  ]}
                >
                  {statusKey === 'DRAFT' ? (
                    <TouchableOpacity
                      style={[styles.lifeBtn, { backgroundColor: '#2563eb' }]}
                      onPress={() => handleLifecycleAction('lock')}
                      disabled={!!actionBusy}
                    >
                      {actionBusy === 'lock' ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="lock" size={13} color="#ffffff" />
                          <Text style={styles.lifeBtnText}>Lock Payroll</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : null}

                  {statusKey === 'LOCKED' ? (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.lifeBtnOutline,
                          {
                            backgroundColor: isDark
                              ? 'rgba(245, 158, 11, 0.14)'
                              : '#fffbeb',
                            borderColor: '#f59e0b',
                          },
                        ]}
                        onPress={() => handleLifecycleAction('unlock')}
                        disabled={!!actionBusy}
                      >
                        {actionBusy === 'unlock' ? (
                          <ActivityIndicator size="small" color="#f59e0b" />
                        ) : (
                          <>
                            <Feather name="unlock" size={13} color="#f59e0b" />
                            <Text style={[styles.lifeBtnText, { color: '#d97706' }]}>
                              Unlock to Draft
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.lifeBtn, { backgroundColor: '#10b981' }]}
                        onPress={() => handleLifecycleAction('confirm')}
                        disabled={!!actionBusy}
                      >
                        {actionBusy === 'confirm' ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Feather name="check-circle" size={13} color="#ffffff" />
                            <Text style={styles.lifeBtnText}>Confirm Payment</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* Attendance & Calculation Basis */}
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                ATTENDANCE & CALCULATION BASIS
              </Text>
              {ledger.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setShowLedgerSection((v) => !v)}
                  style={styles.ledgerToggleBtn}
                >
                  <Feather name="list" size={11} color={Brand.orange} />
                  <Text style={styles.ledgerToggleText}>
                    {showLedgerSection
                      ? 'Hide Ledger'
                      : `Day Ledger (${ledger.length})`}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.metricsGrid}>
              <MetricTile
                label="Total Days"
                value={String(metrics.totalDaysInMonth)}
                subtitle="Calendar days"
                isDark={isDark}
              />
              <MetricTile
                label="Working Days"
                value={String(metrics.workingDays)}
                subtitle="Excl. off & holiday"
                isDark={isDark}
              />
              <MetricTile
                label="Paid Days"
                value={String(metrics.paidDays)}
                subtitle="Payable days"
                accent="#10b981"
                isDark={isDark}
              />
              <MetricTile
                label="LOP Days"
                value={metrics.lopDays.toFixed(1)}
                subtitle={
                  metrics.lopDeductionAmount > 0
                    ? `Loss ${adminPayrollService.formatInr(metrics.lopDeductionAmount)}`
                    : 'Total loss days'
                }
                accent={metrics.lopDays > 0 ? '#ef4444' : undefined}
                isDark={isDark}
              />
              <MetricTile
                label="Holiday Days"
                value={String(metrics.holidayDays)}
                subtitle="Tap for log"
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('HOLIDAY') : undefined}
              />
              <MetricTile
                label="Weekend Days"
                value={String(metrics.weekendDays)}
                subtitle="Tap for log"
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('WEEKEND') : undefined}
              />
              <MetricTile
                label="Paid Leaves"
                value={String(metrics.paidLeaveDays)}
                subtitle="Tap for log"
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('PAID_LEAVE') : undefined}
              />
              <MetricTile
                label="Unpaid Leaves"
                value={String(metrics.unpaidLeaveDays)}
                subtitle={
                  metrics.unpaidLeaveDeductionAmount > 0
                    ? adminPayrollService.formatInr(metrics.unpaidLeaveDeductionAmount)
                    : 'Deductible'
                }
                isDark={isDark}
                onPress={
                  ledger.length ? () => openLedgerForFilter('UNPAID_LEAVE') : undefined
                }
              />
              <MetricTile
                label="Absent Days"
                value={String(metrics.absentDays)}
                subtitle={
                  metrics.absentDeductionAmount > 0
                    ? adminPayrollService.formatInr(metrics.absentDeductionAmount)
                    : 'Unapproved'
                }
                accent={metrics.absentDays > 0 ? '#ef4444' : undefined}
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('ABSENT') : undefined}
              />
              <MetricTile
                label="Half Days"
                value={String(metrics.halfDays)}
                subtitle={
                  metrics.halfDayLossDays > 0
                    ? `${metrics.halfDayLossDays}d • ${adminPayrollService.formatInr(
                        metrics.halfDayDeductionAmount
                      )}`
                    : 'Partial shifts'
                }
                accent={metrics.halfDays > 0 ? Brand.orange : undefined}
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('HALF_DAY') : undefined}
              />
              <MetricTile
                label="Late Count"
                value={String(metrics.lateCount)}
                subtitle={
                  metrics.latePenaltyDays > 0
                    ? `${metrics.latePenaltyDays.toFixed(1)} pen. days`
                    : 'Late arrivals'
                }
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('LATE') : undefined}
              />
              <MetricTile
                label="Overtime Hrs"
                value={metrics.overtimeHours.toFixed(2)}
                subtitle={
                  metrics.overtimeRate > 0
                    ? `${adminPayrollService.formatInr(metrics.overtimeRate)}/hr`
                    : 'No rate'
                }
                accent="#8b5cf6"
                isDark={isDark}
                onPress={ledger.length ? () => openLedgerForFilter('OT') : undefined}
              />
            </View>

            {/* Optional Day-by-Day Attendance Ledger */}
            {showLedgerSection && ledger.length > 0 ? (
              <View
                style={[
                  styles.ledgerBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.ledgerHeader}>
                  <Text
                    style={[
                      styles.ledgerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Day-by-Day Attendance Ledger ({filteredLedger.length})
                  </Text>
                  <TouchableOpacity onPress={() => setLedgerFilter('ALL')}>
                    <Text style={styles.ledgerResetText}>Show All</Text>
                  </TouchableOpacity>
                </View>

                {filteredLedger.length === 0 ? (
                  <Text
                    style={[
                      styles.emptyLedgerText,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    No entries match "{ledgerFilter.replace('_', ' ')}".
                  </Text>
                ) : (
                  <View style={styles.ledgerList}>
                    {filteredLedger.map((day, idx) => {
                      const tag = getLedgerTagStyle(day);
                      const d = new Date(day.date);
                      const dateLabel = isNaN(d.getTime())
                        ? day.date
                        : d.toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: '2-digit',
                            month: 'short',
                          });
                      return (
                        <View
                          key={`${day.date}_${idx}`}
                          style={[
                            styles.ledgerRow,
                            { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.ledgerDateText,
                              { color: isDark ? '#d4d4d4' : '#334155' },
                            ]}
                          >
                            {dateLabel}
                          </Text>
                          <View
                            style={[styles.ledgerTag, { backgroundColor: tag.bg }]}
                          >
                            <Text style={[styles.ledgerTagText, { color: tag.color }]}>
                              {tag.text}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {/* Deduction Explanation Box */}
            <View
              style={[
                styles.deductionAlert,
                {
                  backgroundColor:
                    metrics.lopDays > 0 ||
                    metrics.unpaidLeaveDays > 0 ||
                    metrics.latePenaltyAmount > 0
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.1)'
                        : '#fef2f2'
                      : isDark
                      ? '#1a1a1a'
                      : '#f8fafc',
                  borderColor:
                    metrics.lopDays > 0 ||
                    metrics.unpaidLeaveDays > 0 ||
                    metrics.latePenaltyAmount > 0
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.25)'
                        : '#fecaca'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.deductionAlertTitle,
                  {
                    color:
                      metrics.lopDays > 0 || metrics.latePenaltyAmount > 0
                        ? isDark
                          ? '#fca5a5'
                          : '#b91c1c'
                        : isDark
                        ? '#e5e5e5'
                        : '#334155',
                  },
                ]}
              >
                Salary deducted for {metrics.lopDays.toFixed(1)} total days based on
                unpaid leaves, absences, half-days & late penalties.
              </Text>
              <Text
                style={[
                  styles.deductionAlertDetail,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                • Absent: {metrics.absentDays.toFixed(1)}d (
                {adminPayrollService.formatInr(metrics.absentDeductionAmount)}) • Half
                Days: {metrics.halfDays}d (
                {adminPayrollService.formatInr(metrics.halfDayDeductionAmount)}){'\n'}
                • Unpaid Leaves: {metrics.unpaidLeaveDays}d (
                {adminPayrollService.formatInr(metrics.unpaidLeaveDeductionAmount)}) •
                Late Penalty: {metrics.latePenaltyDays.toFixed(1)}d (
                {adminPayrollService.formatInr(metrics.latePenaltyAmount)})
              </Text>
            </View>

            {/* Financial Summary */}
            <Text
              style={[
                styles.sectionLabel,
                { color: isDark ? '#8c8c8c' : '#64748b', marginTop: 16 },
              ]}
            >
              FINANCIAL BREAKDOWN
            </Text>

            {/* Earnings Card */}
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
                <Text style={[styles.breakdownTitle, { color: '#10b981' }]}>
                  GROSS PAY & EARNINGS
                </Text>
                <Text style={[styles.breakdownTotal, { color: '#10b981' }]}>
                  {adminPayrollService.formatInr(currentRun.gross)}
                </Text>
              </View>
              {earningsItems.map((item) => (
                <View key={item.id} style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={[
                      styles.breakdownVal,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {adminPayrollService.formatInr(item.amount)}
                  </Text>
                </View>
              ))}
              {metrics.overtimeAmount > 0 ? (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#c4b5fd' : '#6d28d9' },
                    ]}
                  >
                    (+) Overtime ({metrics.overtimeHours.toFixed(2)}h @{' '}
                    {adminPayrollService.formatInr(metrics.overtimeRate)}/hr)
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#8b5cf6' }]}>
                    +{adminPayrollService.formatInr(metrics.overtimeAmount)}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Deductions Card */}
            <View
              style={[
                styles.breakdownCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  marginTop: 10,
                },
              ]}
            >
              <View style={styles.breakdownHeader}>
                <Text style={[styles.breakdownTitle, { color: '#ef4444' }]}>
                  DEDUCTION BASE
                </Text>
                <Text style={[styles.breakdownTotal, { color: '#ef4444' }]}>
                  -{adminPayrollService.formatInr(metrics.deductionBase)}
                </Text>
              </View>
              {fixedDeductionItems.map((item) => (
                <View key={item.id} style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    {item.name}
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#ef4444' }]}>
                    -{adminPayrollService.formatInr(item.amount)}
                  </Text>
                </View>
              ))}
              {metrics.absentDeductionAmount > 0 ? (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Absent ({metrics.absentDays}d)
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#ef4444' }]}>
                    -{adminPayrollService.formatInr(metrics.absentDeductionAmount)}
                  </Text>
                </View>
              ) : null}
              {metrics.unpaidLeaveDeductionAmount > 0 ? (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Unpaid Leaves ({metrics.unpaidLeaveDays}d)
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#ef4444' }]}>
                    -{adminPayrollService.formatInr(metrics.unpaidLeaveDeductionAmount)}
                  </Text>
                </View>
              ) : null}
              {metrics.halfDayDeductionAmount > 0 ? (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Half Days ({metrics.halfDays}d)
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#ef4444' }]}>
                    -{adminPayrollService.formatInr(metrics.halfDayDeductionAmount)}
                  </Text>
                </View>
              ) : null}
              {metrics.latePenaltyAmount > 0 ? (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[
                      styles.breakdownName,
                      { color: isDark ? '#d4d4d4' : '#334155' },
                    ]}
                  >
                    Late Penalty ({metrics.lateCount} late marks)
                  </Text>
                  <Text style={[styles.breakdownVal, { color: '#ef4444' }]}>
                    -{adminPayrollService.formatInr(metrics.latePenaltyAmount)}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Manual Adjustment Card */}
            <View
              style={[
                styles.breakdownCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  marginTop: 10,
                },
              ]}
            >
              <View style={styles.breakdownHeader}>
                <View>
                  <Text
                    style={[
                      styles.breakdownTitle,
                      { color: isDark ? '#fbbf24' : '#b45309' },
                    ]}
                  >
                    MANUAL ADJUSTMENT
                  </Text>
                  <Text
                    style={[
                      styles.adjReasonText,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    {currentRun.adjustmentReason || 'Bonus, arrears, or deduction'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.breakdownTotal,
                    { color: metrics.finalAdjustment >= 0 ? '#10b981' : '#ef4444' },
                  ]}
                >
                  {metrics.finalAdjustment >= 0 ? '+' : '-'}
                  {adminPayrollService.formatInr(Math.abs(metrics.finalAdjustment))}
                </Text>
              </View>

              {!isEditingAdjustment ? (
                <TouchableOpacity
                  style={styles.editAdjBtn}
                  onPress={() => setIsEditingAdjustment(true)}
                >
                  <Feather name="edit-3" size={12} color={Brand.orange} />
                  <Text style={styles.editAdjText}>Edit adjustment</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.adjEditor}>
                  <Text
                    style={[
                      styles.adjFieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Adjustment Amount (+ addition, - deduction)
                  </Text>
                  <TextInput
                    style={[
                      styles.adjInput,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                    keyboardType="numbers-and-punctuation"
                    value={adjustmentInput}
                    onChangeText={setAdjustmentInput}
                    placeholder="e.g. 1500 or -500"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  />

                  <Text
                    style={[
                      styles.adjFieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 10 },
                    ]}
                  >
                    Adjustment Reason
                  </Text>
                  <TextInput
                    style={[
                      styles.adjReasonInput,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                        color: isDark ? '#ffffff' : '#0f172a',
                      },
                    ]}
                    multiline
                    numberOfLines={2}
                    value={adjustmentReasonInput}
                    onChangeText={setAdjustmentReasonInput}
                    placeholder="Why was this adjustment added?"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  />

                  <View style={styles.adjActionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.adjCancelBtn,
                        { borderColor: isDark ? '#333333' : '#cbd5e1' },
                      ]}
                      onPress={() => {
                        setIsEditingAdjustment(false);
                        setAdjustmentInput(String(currentRun.adjustmentAmount ?? 0));
                        setAdjustmentReasonInput(currentRun.adjustmentReason ?? '');
                      }}
                    >
                      <Text
                        style={[
                          styles.adjCancelText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.adjSaveBtn, { backgroundColor: Brand.orange }]}
                      onPress={handleSaveAdjustment}
                      disabled={savingAdjustment}
                    >
                      {savingAdjustment ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="save" size={13} color="#ffffff" />
                          <Text style={styles.adjSaveText}>Save Adjustment</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Final Net Pay Summary Banner */}
            <View
              style={[
                styles.netBanner,
                { backgroundColor: isDark ? '#0f172a' : '#0f172a' },
              ]}
            >
              <View style={styles.netBannerTop}>
                <View>
                  <Text style={styles.netBannerLabel}>FINAL NET PAYABLE</Text>
                  <Text style={styles.netBannerFormula}>
                    Formula: base net pay + adjustment
                  </Text>
                </View>
                <Text style={styles.netBannerAmount}>
                  {adminPayrollService.formatInr(metrics.finalNetPay)}
                </Text>
              </View>
            </View>

            <View style={{ height: 34 }} />
          </ScrollView>
        </Animated.View>
      </AdaptiveKeyboardAvoidingView>
    </Modal>
  );
};

const MetricTile = ({
  label,
  value,
  subtitle,
  accent,
  isDark,
  onPress,
}: {
  label: string;
  value: string;
  subtitle?: string;
  accent?: string;
  isDark: boolean;
  onPress?: () => void;
}) => {
  const Wrapper: any = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      style={[
        styles.metricTile,
        {
          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.metricTop}>
        <Text
          style={[
            styles.metricLabel,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {onPress ? <Feather name="info" size={11} color={Brand.orange} /> : null}
      </View>
      <Text
        style={[
          styles.metricValue,
          { color: accent || (isDark ? '#ffffff' : '#0f172a') },
        ]}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.metricSub,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  periodLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginLeft: 6,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  profileCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#10b981',
  },
  empName: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  empSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  dailyRateBox: {
    alignItems: 'flex-end',
  },
  dailyRateLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  dailyRateValue: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  lifecycleBar: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
  lifeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  lifeBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  lifeBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  ledgerToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  ledgerToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricTile: {
    width: '48.6%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  metricSub: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 2,
  },
  ledgerBox: {
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  ledgerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ledgerTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  ledgerResetText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  emptyLedgerText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
  ledgerList: {
    maxHeight: 220,
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  ledgerDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  ledgerTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ledgerTagText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  deductionAlert: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  deductionAlertTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 16,
    marginBottom: 4,
  },
  deductionAlertDetail: {
    fontSize: 10.5,
    lineHeight: 16,
  },
  breakdownCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  breakdownTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  breakdownTotal: {
    fontSize: 15,
    fontWeight: '900',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  breakdownName: {
    fontSize: 12.5,
    fontWeight: '500',
    flex: 1,
    paddingRight: 8,
  },
  breakdownVal: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  adjReasonText: {
    fontSize: 11,
    marginTop: 2,
  },
  editAdjBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingTop: 4,
  },
  editAdjText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  adjEditor: {
    marginTop: 6,
  },
  adjFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 5,
  },
  adjInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
    fontWeight: '700',
  },
  adjReasonInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    minHeight: 58,
    textAlignVertical: 'top',
  },
  adjActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  adjCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjCancelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  adjSaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  adjSaveText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  netBanner: {
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
  },
  netBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  netBannerLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  netBannerFormula: {
    color: '#64748b',
    fontSize: 10.5,
    marginTop: 3,
  },
  netBannerAmount: {
    color: '#34d399',
    fontSize: 22,
    fontWeight: '900',
  },
});

