// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeaveDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  LeaveRequest,
  LeaveType,
  leaveService,
} from '../../staff/leave/leaveService';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminLeaveDetailModalProps {
  visible: boolean;
  leave: LeaveRequest | null;
  leaveTypes?: LeaveType[];
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onApprove: (leave: LeaveRequest) => void;
  onReject: (leave: LeaveRequest) => void;
}

export const AdminLeaveDetailModal: React.FC<AdminLeaveDetailModalProps> = ({
  visible,
  leave,
  leaveTypes,
  onClose,
  apiUrl,
  token,
  onApprove,
  onReject,
}) => {
  const { isDark } = useTheme();
  const [downloading, setDownloading] = useState(false);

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

  if (!leave) return null;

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
  const isRejected = (leave.status || '').toUpperCase() === 'REJECTED';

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

  const matchingPolicy = leaveTypes?.find(
    (t) => t.id === leave.leaveTypeId || t.id === leave.leaveType?.id
  );

  const durationStr = leave.isHalfDay
    ? `Half Day (${leave.halfDayType === 'FIRST_HALF' ? 'First Half' : 'Second Half'})`
    : leave.isLateComing
      ? 'Late Coming Permission'
      : leave.isEarlyLeave
        ? 'Early Leaving Permission'
        : `${leave.totalDays} ${leave.totalDays === 1 ? 'Day' : 'Days'} Total`;

  const handleDownloadDoc = async () => {
    if (!leave.documentUrl || !apiUrl) return;
    hapticFeedback.selection();
    setDownloading(true);
    try {
      const fileNameFromUrl = leave.documentUrl.split('/').pop()?.split('?')[0];
      const fileName = fileNameFromUrl || `leave_document_${leave.id}.pdf`;

      await downloadFileToDevice({
        urlOrPath: leave.documentUrl,
        fileName,
        apiUrl,
        token: token || undefined,
      });
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download document.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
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
          {/* Drag Handle */}
          <View style={styles.grabberWrapper}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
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
                Leave Request Dossier
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Requested {leaveService.formatDateRange(leave.createdAt)} ({relativeDate})
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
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
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Identity Card */}
            <View
              style={[
                styles.identityCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.identityTop}>
                <View
                  style={[
                    styles.avatarBox,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.15)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? primaryAlpha(0.3)
                        : '#fed7aa',
                    },
                  ]}
                >
                  <Text style={[styles.avatarText, { color: Brand.orange }]}>
                    {initial}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.fullName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {employeeName}
                  </Text>
                  <View style={styles.inlineRow}>
                    <Feather
                      name="briefcase"
                      size={11}
                      color={Brand.orange}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.inlineText,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      {department}
                    </Text>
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
                    size={11}
                    color={statusTheme.color}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: statusTheme.color },
                    ]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>
              </View>

              {/* Leave Type and Duration Highlight Box */}
              <View
                style={[
                  styles.attributionBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="calendar"
                  size={14}
                  color={Brand.orange}
                  style={{ marginRight: 8 }}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.attribLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    {leave.leaveType?.name || 'Leave Request'}
                  </Text>
                  <Text
                    style={[
                      styles.attribName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {dateRangeStr} ({durationStr})
                  </Text>
                </View>
              </View>
            </View>

            {/* Rejection Alert Box (if rejected) */}
            {isRejected && (leave.cancellationReason || leave.approvalHistory?.[0]?.note) ? (
              <View
                style={[
                  styles.rejectBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather
                  name="alert-octagon"
                  size={16}
                  color="#ef4444"
                  style={{ marginTop: 2, marginRight: 8 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rejectTitle}>Rejection Note</Text>
                  <Text
                    style={[
                      styles.rejectReason,
                      { color: isDark ? '#fca5a5' : '#b91c1c' },
                    ]}
                  >
                    {leave.cancellationReason || leave.approvalHistory?.[0]?.note}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Particulars Section Card */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather name="layers" size={14} color={Brand.orange} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Leave Particulars
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Leave Category
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                >
                  {leave.leaveType?.name || 'General'} ({leave.leaveType?.code || 'LEAVE'})
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Total Duration
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                  ]}
                >
                  {durationStr}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  Applied Date
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {leaveService.formatDateRange(leave.createdAt)}
                </Text>
              </View>

              <View style={[styles.detailRow, { alignItems: 'flex-start' }]}>
                <Text
                  style={[
                    styles.detailLabel,
                    { color: isDark ? '#737373' : '#64748b', marginTop: 2 },
                  ]}
                >
                  Reason
                </Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: isDark ? '#ffffff' : '#0f172a',
                      flex: 1,
                      textAlign: 'right',
                    },
                  ]}
                >
                  {leave.reason || 'No description provided'}
                </Text>
              </View>
            </View>

            {/* Governing Leave Policy Section */}
            {matchingPolicy ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Feather name="shield" size={14} color="#10b981" />
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Governing Leave Policy
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Policy
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                    ]}
                  >
                    {matchingPolicy.name} ({matchingPolicy.code})
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Remuneration
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      {
                        color: matchingPolicy.isPaid ? '#10b981' : isDark ? '#a3a3a3' : '#64748b',
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {matchingPolicy.isPaid ? 'Paid Leave' : 'Unpaid Leave'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Annual Quota
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '700' },
                    ]}
                  >
                    {matchingPolicy.annualEntitlement ?? 0} Days/Year
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Notice Required
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {matchingPolicy.minNoticeDays ? `${matchingPolicy.minNoticeDays} Days Notice` : 'Immediate'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Allow Half-Day
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: matchingPolicy.allowHalfDay ? '#10b981' : '#ef4444' },
                    ]}
                  >
                    {matchingPolicy.allowHalfDay ? 'Allowed' : 'Not Allowed'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Attachment Requirement
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: matchingPolicy.requiresDocument ? Brand.orange : isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {matchingPolicy.requiresDocument ? 'Mandatory Attachment' : 'Optional'}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Document Attachment Section */}
            {leave.documentUrl ? (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Feather name="paperclip" size={14} color={Brand.orange} />
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Supporting Document
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.docRow,
                    {
                      backgroundColor: isDark ? '#262626' : '#f8fafc',
                      borderColor: isDark ? '#404040' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleDownloadDoc}
                  activeOpacity={0.7}
                >
                  <View style={styles.docLeft}>
                    <Feather name="file-text" size={15} color={Brand.orange} />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text
                        style={[
                          styles.docName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {leave.documentUrl.split('/').pop()?.split('?')[0] || 'Medical / Leave Document'}
                      </Text>
                      <Text
                        style={[
                          styles.docSub,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Tap to download / view
                      </Text>
                    </View>
                  </View>

                  {downloading ? (
                    <ActivityIndicator size="small" color={Brand.orange} />
                  ) : (
                    <Feather
                      name="download"
                      size={15}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Bottom Spacing */}
            <View style={{ height: 30 }} />
          </ScrollView>

          {/* Action Footer (Pending: Approve & Reject; Approved before date passed: Reject) */}
          {isPending ? (
            <View
              style={[
                styles.actionFooter,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.footerBtn,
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
                  closeWithAnimation();
                  onReject(leave);
                }}
                activeOpacity={0.8}
              >
                <Feather name="x-circle" size={15} color="#ef4444" />
                <Text style={styles.rejectBtnText}>Reject Request</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.footerBtn,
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
                  closeWithAnimation();
                  onApprove(leave);
                }}
                activeOpacity={0.8}
              >
                <Feather name="check-circle" size={15} color="#10b981" />
                <Text style={styles.approveBtnText}>Approve Request</Text>
              </TouchableOpacity>
            </View>
          ) : canRejectApproved ? (
            <View
              style={[
                styles.actionFooter,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.footerBtn,
                  styles.rejectBtn,
                  {
                    flex: 1,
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
                  closeWithAnimation();
                  onReject(leave);
                }}
                activeOpacity={0.8}
              >
                <Feather name="x-circle" size={15} color="#ef4444" />
                <Text style={styles.rejectBtnText}>Reject Leave Request</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  grabber: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    flexShrink: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  identityCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
    fontSize: 18,
    fontWeight: '800',
  },
  fullName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  attributionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  attribLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  attribName: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  rejectBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  rejectTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
    marginBottom: 2,
  },
  rejectReason: {
    fontSize: 12,
    lineHeight: 17,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  docName: {
    fontSize: 12,
    fontWeight: '600',
  },
  docSub: {
    fontSize: 10,
    marginTop: 1,
  },
  actionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  rejectBtn: {},
  rejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  approveBtn: {},
  approveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10b981',
  },
});
