// Breadcrumb: bas_mobile/src/components/admin/payroll/AdminPayrollRunCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { PayrollRun, adminPayrollService } from './adminPayrollService';

export interface AdminPayrollRunCardProps {
  run: PayrollRun;
  busyAction?: 'lock' | 'unlock' | 'confirm' | 'download' | null;
  onPress: () => void;
  onLock: () => void;
  onUnlock: () => void;
  onConfirmPayment: () => void;
  onDownloadPayslip: () => void;
}

export const AdminPayrollRunCard: React.FC<AdminPayrollRunCardProps> = ({
  run,
  busyAction,
  onPress,
  onLock,
  onUnlock,
  onConfirmPayment,
  onDownloadPayslip,
}) => {
  const { isDark } = useTheme();
  const statusTheme = adminPayrollService.getStatusTheme(run.status, isDark);
  const metrics = adminPayrollService.getRunMetrics(run);

  const firstName = run.employee?.firstName || '';
  const lastName = run.employee?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Employee';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'E';
  const shortId = run.employeeId ? run.employeeId.slice(-6).toUpperCase() : 'N/A';
  const deptName = run.employee?.departmentName || 'General';
  const statusKey = (run.status || 'DRAFT').toUpperCase();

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
      {/* Top Row: Avatar + Employee Identity + Status Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.empName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {fullName}
            </Text>
            <View style={styles.subMetaRow}>
              <Text
                style={[
                  styles.subMetaText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {deptName} • ID: {shortId} • {run.month}/{run.year}
              </Text>
            </View>
          </View>
        </View>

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
      </View>

      {/* Net Pay & Deductions Summary Strip */}
      <View
        style={[
          styles.summaryBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.summaryCol}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            NET PAYABLE
          </Text>
          <Text style={[styles.netPayValue, { color: '#10b981' }]}>
            {adminPayrollService.formatInr(metrics.netPayRow)}
          </Text>
        </View>

        <View style={styles.summaryColCenter}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            DEDUCTIONS
          </Text>
          <Text style={[styles.deductionValue, { color: '#ef4444' }]}>
            - {adminPayrollService.formatInr(metrics.totalRowDeductions)}
          </Text>
        </View>

        <View style={styles.summaryColRight}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            DAILY / DAYS
          </Text>
          <Text
            style={[
              styles.rateValue,
              { color: isDark ? '#e5e5e5' : '#334155' },
            ]}
          >
            {adminPayrollService.formatInr(metrics.dailyRate)} • {metrics.paidDays}d
          </Text>
        </View>
      </View>

      {/* Red Deduction Breakdown Banner (matches web mobile layout) */}
      {metrics.totalRowDeductions > 0 && metrics.breakdownString !== 'None' ? (
        <View
          style={[
            styles.deductionBreakdownBox,
            {
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
              borderColor: isDark ? 'rgba(239, 68, 68, 0.2)' : '#fecaca',
            },
          ]}
        >
          <Feather
            name="alert-circle"
            size={11}
            color="#ef4444"
            style={{ marginRight: 5 }}
          />
          <Text
            style={[
              styles.deductionBreakdownText,
              { color: isDark ? '#fca5a5' : '#b91c1c' },
            ]}
            numberOfLines={2}
          >
            <Text style={{ fontWeight: '800' }}>DEDUCTION: </Text>
            {metrics.breakdownString}
          </Text>
        </View>
      ) : null}

      {/* Overtime / Adjustment indicator pills if applicable */}
      {(metrics.overtimeAmount > 0 || metrics.finalAdjustment !== 0) ? (
        <View style={styles.extraTagsRow}>
          {metrics.overtimeAmount > 0 ? (
            <View
              style={[
                styles.extraPill,
                {
                  backgroundColor: isDark ? 'rgba(139, 92, 246, 0.12)' : '#f5f3ff',
                  borderColor: isDark ? 'rgba(139, 92, 246, 0.3)' : '#ddd6fe',
                },
              ]}
            >
              <Text style={[styles.extraPillText, { color: isDark ? '#c4b5fd' : '#6d28d9' }]}>
                OT: +{adminPayrollService.formatInr(metrics.overtimeAmount)} ({metrics.overtimeHours.toFixed(1)}h)
              </Text>
            </View>
          ) : null}

          {metrics.finalAdjustment !== 0 ? (
            <View
              style={[
                styles.extraPill,
                {
                  backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
                },
              ]}
            >
              <Text style={[styles.extraPillText, { color: isDark ? '#fbbf24' : '#b45309' }]}>
                Adj: {metrics.finalAdjustment >= 0 ? '+' : '-'}
                {adminPayrollService.formatInr(Math.abs(metrics.finalAdjustment))}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.bottomMetaRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <View style={styles.leftMetaInfo}>
          <Feather
            name="calendar"
            size={11}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.metaText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {metrics.workingDays} Work Days
            {metrics.lopDays > 0 ? ` • ${metrics.lopDays.toFixed(1)} LOP` : ''}
          </Text>
        </View>

        <View style={styles.actionButtonGroup}>
          {statusKey === 'DRAFT' ? (
            <TouchableOpacity
              style={[
                styles.lifecycleBtn,
                {
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff',
                  borderColor: isDark ? 'rgba(59, 130, 246, 0.32)' : '#bfdbfe',
                },
              ]}
              onPress={onLock}
              disabled={!!busyAction}
              activeOpacity={0.75}
            >
              {busyAction === 'lock' ? (
                <ActivityIndicator size="small" color="#3b82f6" />
              ) : (
                <>
                  <Feather name="lock" size={11} color="#3b82f6" />
                  <Text style={[styles.lifecycleBtnText, { color: '#3b82f6' }]}>
                    Lock
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}

          {statusKey === 'LOCKED' ? (
            <>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
                  },
                ]}
                onPress={onUnlock}
                disabled={!!busyAction}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                {busyAction === 'unlock' ? (
                  <ActivityIndicator size="small" color="#f59e0b" />
                ) : (
                  <Feather name="unlock" size={12} color="#f59e0b" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.lifecycleBtn,
                  {
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
                    borderColor: isDark ? 'rgba(16, 185, 129, 0.32)' : '#a7f3d0',
                  },
                ]}
                onPress={onConfirmPayment}
                disabled={!!busyAction}
                activeOpacity={0.75}
              >
                {busyAction === 'confirm' ? (
                  <ActivityIndicator size="small" color="#10b981" />
                ) : (
                  <>
                    <Feather name="check-circle" size={11} color="#10b981" />
                    <Text style={[styles.lifecycleBtnText, { color: '#10b981' }]}>
                      Mark Paid
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : null}

          <TouchableOpacity
            style={[
              styles.iconBtn,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
            onPress={onDownloadPayslip}
            disabled={!!busyAction}
            activeOpacity={0.75}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            {busyAction === 'download' ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather
                name="download"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.detailsBtn, { backgroundColor: Brand.orange }]}
            onPress={onPress}
            activeOpacity={0.82}
          >
            <Feather name="eye" size={10} color="#ffffff" style={{ marginRight: 4 }} />
            <Text style={styles.detailsBtnText}>Details</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  empName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  subMetaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  summaryCol: {
    flex: 1.1,
  },
  summaryColCenter: {
    flex: 1,
    alignItems: 'center',
  },
  summaryColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  netPayValue: {
    fontSize: 14.5,
    fontWeight: '900',
  },
  deductionValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  rateValue: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  deductionBreakdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 8,
  },
  deductionBreakdownText: {
    fontSize: 10.5,
    flex: 1,
    lineHeight: 14,
  },
  extraTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  extraPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  extraPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 10,
  },
  leftMetaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  metaText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifecycleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  lifecycleBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  detailsBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});

