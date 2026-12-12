// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeaveCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import {
  LeaveRequest,
  leaveService,
} from '../../staff/leave/leaveService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminLeaveCardProps {
  leave: LeaveRequest;
  onPress: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onDownloadDocument?: () => void;
}

export const AdminLeaveCard: React.FC<AdminLeaveCardProps> = ({
  leave,
  onPress,
  onApprove,
  onReject,
  onDownloadDocument,
}) => {
  const { isDark } = useTheme();

  const statusTheme = leaveService.getStatusTheme(leave.status);
  const relativeDate = leaveService.getRelativeTime(leave.createdAt);
  const dateRangeStr = leaveService.formatDateRange(leave.startDate, leave.endDate);

  const employeeName = leave.employee
    ? `${leave.employee.firstName || ''} ${leave.employee.lastName || ''}`.trim() ||
      leave.employee.username ||
      'Staff Member'
    : 'Staff Member';

  const department = leave.employee?.department || 'General Staff';
  const initial = (employeeName || 'S').charAt(0).toUpperCase();

  const isPending = (leave.status || '').toUpperCase() === 'PENDING';
  const isApproved = (leave.status || '').toUpperCase() === 'APPROVED';

  const isDateNotPassed = () => {
    const targetDateStr = leave.endDate || leave.startDate;
    if (!targetDateStr) return true;
    try {
      const end = new Date(targetDateStr);
      end.setHours(23, 59, 59, 999);
      return end.getTime() >= Date.now();
    } catch {
      return true;
    }
  };

  const canRejectApproved = isApproved && isDateNotPassed();
  const hasDocument = Boolean(leave.documentUrl);

  const durationStr = leave.isHalfDay
    ? `Half Day (${leave.halfDayType === 'FIRST_HALF' ? '1st' : '2nd'})`
    : leave.isLateComing
    ? 'Late Coming'
    : leave.isEarlyLeave
    ? 'Early Leave'
    : `${leave.totalDays} ${leave.totalDays === 1 ? 'Day' : 'Days'}`;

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
      {/* Top Row: Avatar + Employee Name + Duration + Status Badge */}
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
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.candidateName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {employeeName}
            </Text>
            <View style={styles.deptRow}>
              <Feather
                name="briefcase"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.deptText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {department}
              </Text>
            </View>
          </View>
        </View>

        {/* Right side: Duration & Status Badge */}
        <View style={styles.durationStatusCol}>
          <Text
            style={[
              styles.durationText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {durationStr}
          </Text>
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
              size={9}
              color={statusTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.statusText, { color: statusTheme.color }]}>
              {statusTheme.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Leave Type & Dates Bar */}
      <View
        style={[
          styles.datesBar,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="calendar" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.datesText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          <Text
            style={[
              styles.leaveTypeHighlight,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
          >
            {leave.leaveType?.name || 'Leave'}:{' '}
          </Text>
          {dateRangeStr}
        </Text>
      </View>

      {/* Reason Snippet */}
      {leave.reason ? (
        <Text
          style={[
            styles.notesSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{leave.reason}"
        </Text>
      ) : null}

      {/* Bottom Meta Bar: Attachments + Date + Quick Action Buttons */}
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
        {/* Left: Document & Relative Time */}
        <View style={styles.metaLeft}>
          {hasDocument ? (
            <TouchableOpacity
              style={styles.documentPill}
              onPress={onDownloadDocument || onPress}
              activeOpacity={0.75}
            >
              <Feather name="paperclip" size={10} color="#6366f1" />
              <Text style={styles.documentText}>Document</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.dateMeta}>
            <Feather
              name="clock"
              size={10}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.dateText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {relativeDate}
            </Text>
          </View>
        </View>

        {/* Right: Quick Action Buttons (Pending: Approve & Reject; Approved before date passed: Reject) */}
        {onReject && (isPending ? (
          <View style={styles.actionGroup}>
            <TouchableOpacity
              style={[
                styles.quickActionBtn,
                styles.rejectBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onReject();
              }}
              activeOpacity={0.8}
            >
              <Feather name="x" size={11} color="#ef4444" />
              <Text style={styles.rejectBtnText}>Reject</Text>
            </TouchableOpacity>

            {onApprove && (
              <TouchableOpacity
                style={[
                  styles.quickActionBtn,
                  styles.approveBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.18)'
                      : '#dcfce7',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.35)'
                      : '#bbf7d0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onApprove();
                }}
                activeOpacity={0.8}
              >
                <Feather name="check" size={11} color="#10b981" />
                <Text style={styles.approveBtnText}>Approve</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : canRejectApproved ? (
          <View style={styles.actionGroup}>
            <TouchableOpacity
              style={[
                styles.quickActionBtn,
                styles.rejectBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.3)'
                    : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onReject();
              }}
              activeOpacity={0.8}
            >
              <Feather name="x" size={11} color="#ef4444" />
              <Text style={styles.rejectBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        ) : null)}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  avatarText: {
    color: Brand.orange,
    fontSize: 14,
    fontWeight: '800',
  },
  nameWrapper: {
    flex: 1,
  },
  candidateName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  deptText: {
    fontSize: 11,
    fontWeight: '500',
  },
  durationStatusCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  durationText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  datesBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },
  datesText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  leaveTypeHighlight: {
    fontWeight: '700',
  },
  notesSnippet: {
    fontSize: 11,
    lineHeight: 15,
    fontStyle: 'italic',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  documentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  documentText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6366f1',
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dateText: {
    fontSize: 10,
    fontWeight: '500',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    gap: 3,
  },
  rejectBtn: {},
  rejectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  approveBtn: {},
  approveBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
});
