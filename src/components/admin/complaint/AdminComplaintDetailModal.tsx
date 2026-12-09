// Breadcrumb: bas_mobile/src/components/admin/complaint/AdminComplaintDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminComplaint,
  AdminComplaintStatus,
  adminComplaintService,
  parseComplaintAttachments,
} from './adminComplaintService';

export interface AdminComplaintDetailModalProps {
  visible: boolean;
  complaint: AdminComplaint | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  canEditStatus?: boolean;
  onOpenStatusModal?: () => void;
  onStatusUpdated?: (updated: AdminComplaint) => void;
}

const WORKFLOW_STAGES: {
  id: AdminComplaintStatus;
  label: string;
}[] = [
  { id: 'OPEN', label: 'Open' },
  { id: 'IN_PROGRESS', label: 'Progress' },
  { id: 'RESOLVED', label: 'Resolved' },
  { id: 'CLOSED', label: 'Closed' },
];

export const AdminComplaintDetailModal: React.FC<
  AdminComplaintDetailModalProps
> = ({
  visible,
  complaint,
  onClose,
  apiUrl,
  token,
  canEditStatus = true,
  onStatusUpdated,
}) => {
  const { isDark } = useTheme();
  const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null);
  const [currentStatus, setCurrentStatus] = useState<AdminComplaintStatus>('OPEN');
  const [pendingStatus, setPendingStatus] = useState<AdminComplaintStatus | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);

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
    if (complaint) {
      setCurrentStatus(
        ((complaint.status || 'OPEN').toUpperCase() as AdminComplaintStatus) || 'OPEN'
      );
      setPendingStatus(null);
    }
  }, [complaint, visible]);

  if (!complaint) return null;

  const statusTheme = adminComplaintService.getStatusTheme(currentStatus);
  const formattedDate = adminComplaintService.formatDate(complaint.createdAt);
  const initial = adminComplaintService.getInitials(complaint.clientName);
  const targetLabel = adminComplaintService.getTargetLabel(complaint);
  const isDept = complaint.targetType === 'DEPARTMENT';
  const attachments = parseComplaintAttachments(complaint.fileUrl);

  const handleConfirmStatusChange = async () => {
    if (!pendingStatus || !apiUrl || !token) return;
    setSavingStatus(true);
    try {
      const updated = await adminComplaintService.updateStatus(
        apiUrl,
        token,
        complaint.id,
        pendingStatus
      );
      hapticFeedback.success();
      const nextStatus = (updated?.status || pendingStatus) as AdminComplaintStatus;
      setCurrentStatus(nextStatus);
      setPendingStatus(null);
      if (onStatusUpdated) {
        onStatusUpdated({
          ...complaint,
          ...updated,
          status: nextStatus,
        });
      }
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Update Failed', err?.message || 'Could not update complaint status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDownloadAttachment = async (fileUrl: string, idx: number) => {
    if (!fileUrl || !apiUrl || !token) return;
    setDownloadingIndex(idx);
    try {
      const cleanPath = fileUrl.split('?')[0];
      const filename =
        cleanPath.split('/').pop() ||
        `${complaint.ticketNo || 'Complaint'}_Evidence_${idx + 1}.pdf`;
      await downloadFileToDevice({
        urlOrPath: fileUrl,
        fileName: filename,
        apiUrl,
        token,
        openAfterDownload: true,
      });
    } catch (err: any) {
      Alert.alert(
        'Download Error',
        err?.message || 'Could not download attachment.'
      );
    } finally {
      setDownloadingIndex(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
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
        >
          {/* Drag Handle (drag target only so ScrollView scrolls smoothly) */}
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header matching AdminReferralDetailModal */}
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
                Complaint Dossier
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                {complaint.ticketNo} • {formattedDate}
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
            {/* Client Identity Card matching AdminReferralDetailModal */}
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
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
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
                    {complaint.clientName || 'Client'}
                  </Text>
                  {complaint.client?.companyName ? (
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
                        {complaint.client.companyName}
                      </Text>
                    </View>
                  ) : null}
                  {complaint.phoneNumber ? (
                    <View style={styles.inlineRow}>
                      <Feather
                        name="phone"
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
                        {complaint.phoneNumber}
                      </Text>
                    </View>
                  ) : null}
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
                    name={statusTheme.icon}
                    size={11}
                    color={statusTheme.color}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[styles.statusText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>
              </View>

              {/* Target Attribution Box */}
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
                  name={isDept ? 'layers' : 'user-check'}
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
                    {isDept ? 'Escalated Against Department' : 'Assigned Staff'}
                  </Text>
                  <Text
                    style={[
                      styles.attribName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {targetLabel}
                  </Text>
                  {complaint.loggedBy?.username ? (
                    <Text
                      style={[
                        styles.loggedByText,
                        { color: isDark ? '#8c8c8c' : '#64748b' },
                      ]}
                    >
                      Logged by @{complaint.loggedBy.username}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Description Block */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Feather
                  name="message-square"
                  size={13}
                  color={Brand.orange}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  ISSUE DESCRIPTION
                </Text>
              </View>
              <Text
                style={[
                  styles.descBody,
                  { color: isDark ? '#f5f5f5' : '#0f172a' },
                ]}
              >
                {complaint.description || 'No description provided.'}
              </Text>
            </View>

            {/* Attached Evidence Block */}
            {attachments.length > 0 ? (
              <View style={{ gap: 8, marginBottom: 18 }}>
                {attachments.map((attUrl, idx) => {
                  const cleanName =
                    attUrl.split('?')[0].split('/').pop() ||
                    `Attached Evidence ${idx + 1}`;
                  const isBusy = downloadingIndex === idx;
                  return (
                    <TouchableOpacity
                      key={`${attUrl}-${idx}`}
                      style={[
                        styles.attachmentCard,
                        {
                          marginBottom: 0,
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => handleDownloadAttachment(attUrl, idx)}
                      disabled={isBusy}
                      activeOpacity={0.75}
                    >
                      <View style={styles.attachmentIcon}>
                        <Feather name="file-text" size={18} color="#6366f1" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.attachmentTitle,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          numberOfLines={1}
                        >
                          {attachments.length > 1
                            ? `Evidence ${idx + 1}: ${cleanName}`
                            : 'Attached Evidence'}
                        </Text>
                        <Text
                          style={[
                            styles.attachmentSub,
                            { color: isDark ? '#8c8c8c' : '#64748b' },
                          ]}
                          numberOfLines={1}
                        >
                          {attachments.length > 1
                            ? 'Tap to download / open file'
                            : cleanName}
                        </Text>
                      </View>
                      {isBusy ? (
                        <ActivityIndicator size="small" color={Brand.orange} />
                      ) : (
                        <Feather name="download" size={17} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </ScrollView>

          {/* Footer: Update Workflow Status (matching Portal ComplaintModal) */}
          <View
            style={[
              styles.footerWrap,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                paddingBottom: Platform.OS === 'ios' ? 28 : 18,
              },
            ]}
          >
            {canEditStatus ? (
              pendingStatus ? (
                <View
                  style={[
                    styles.confirmBox,
                    {
                      backgroundColor: isDark ? '#1c1917' : '#fff7ed',
                      borderColor: isDark ? 'rgba(249, 115, 22, 0.35)' : '#fed7aa',
                    },
                  ]}
                >
                  <View style={styles.confirmTop}>
                    <Feather name="alert-triangle" size={16} color={Brand.orange} />
                    <Text
                      style={[
                        styles.confirmText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      Change status from{' '}
                      <Text style={{ fontWeight: '800' }}>
                        {currentStatus.replace('_', ' ')}
                      </Text>{' '}
                      to{' '}
                      <Text style={{ fontWeight: '800', color: Brand.orange }}>
                        {pendingStatus.replace('_', ' ')}
                      </Text>
                      ?
                    </Text>
                  </View>

                  <View style={styles.confirmActions}>
                    <TouchableOpacity
                      style={[
                        styles.secondaryBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                          height: 40,
                        },
                      ]}
                      onPress={() => setPendingStatus(null)}
                      disabled={savingStatus}
                    >
                      <Text
                        style={[
                          styles.secondaryBtnText,
                          { color: isDark ? '#d4d4d4' : '#475569' },
                        ]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.primaryBtn, { height: 40 }]}
                      onPress={handleConfirmStatusChange}
                      disabled={savingStatus}
                    >
                      {savingStatus ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Confirm Update</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <Text
                    style={[
                      styles.workflowLabel,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    UPDATE WORKFLOW STATUS
                  </Text>
                  <View style={styles.workflowGrid}>
                    {WORKFLOW_STAGES.map((stage) => {
                      const active = currentStatus === stage.id;
                      const stageTheme = adminComplaintService.getStatusTheme(stage.id);
                      return (
                        <TouchableOpacity
                          key={stage.id}
                          style={[
                            styles.workflowBtn,
                            {
                              backgroundColor: active
                                ? stageTheme.color
                                : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                              borderColor: active
                                ? stageTheme.color
                                : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            if (stage.id === currentStatus) return;
                            hapticFeedback.selection();
                            setPendingStatus(stage.id);
                          }}
                          activeOpacity={0.78}
                        >
                          <Feather
                            name={active ? 'check-circle' : stageTheme.icon}
                            size={12}
                            color={active ? '#ffffff' : stageTheme.color}
                          />
                          <Text
                            style={[
                              styles.workflowBtnText,
                              {
                                color: active
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#475569',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {stage.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )
            ) : (
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  {
                    flex: undefined,
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
                onPress={closeWithAnimation}
              >
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Close
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  identityCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  fullName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  inlineText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  attributionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  attribLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  attribName: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  loggedByText: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  descBody: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 18,
  },
  attachmentIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  attachmentSub: {
    fontSize: 11,
    marginTop: 1,
  },
  footerWrap: {
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  workflowLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  workflowGrid: {
    flexDirection: 'row',
    gap: 7,
  },
  workflowBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  workflowBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  confirmBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  confirmTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confirmText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

