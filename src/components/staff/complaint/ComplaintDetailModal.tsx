// Breadcrumb: bas_mobile/src/components/staff/complaint/ComplaintDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { parseComplaintAttachments } from '../../admin/complaint/adminComplaintService';
import {
  Complaint,
  ComplaintStatus,
  complaintService,
} from './complaintService';
import { buildFileUrl } from '../../../utils/fileHelper';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

export interface ComplaintDetailModalProps {
  visible: boolean;
  onClose: () => void;
  complaint: Complaint | null;
  apiUrl: string;
  token: string;
  onUpdated: () => void;
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  visible,
  onClose,
  complaint,
  apiUrl,
  token,
  onUpdated,
}) => {
  const { isDark } = useTheme();
  const [updating, setUpdating] = useState(false);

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

  if (!complaint) return null;

  const statusTheme = complaintService.getStatusTheme(complaint.status);
  const formattedDate = complaintService.formatDate(complaint.createdAt);
  const firmName = complaint.client?.companyName;

  const targetLabel =
    complaint.targetType === 'DEPARTMENT'
      ? complaint.targetDept?.name || 'Department'
      : complaint.targetEmp
        ? `${complaint.targetEmp.firstName || ''} ${complaint.targetEmp.lastName || ''}`.trim()
        : 'Staff Member';

  const handleCall = () => {
    if (complaint.phoneNumber) {
      Linking.openURL(`tel:${complaint.phoneNumber}`).catch(() => {
        Alert.alert('Call Error', 'Unable to initiate phone call.');
      });
    }
  };

  const handleOpenFile = (url: string) => {
    const cleanPath = url.split('?')[0];
    const filename = cleanPath.split('/').pop() || undefined;
    downloadFileToDevice({
      urlOrPath: url,
      fileName: filename,
      apiUrl,
      token,
      openAfterDownload: true,
    });
  };

  const confirmStatusChange = (newStatus: ComplaintStatus, label: string) => {
    const execute = async () => {
      setUpdating(true);
      try {
        await complaintService.updateStatus(apiUrl, token, complaint.id, newStatus);
        onUpdated();
        closeWithAnimation();
      } catch (err: any) {
        Alert.alert('Update Failed', err.message || 'Could not change status');
      } finally {
        setUpdating(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to change status to "${label}"?`)) {
        execute();
      }
    } else {
      Alert.alert(
        'Confirm Status Change',
        `Are you sure you want to mark this escalation as "${label}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: execute },
        ]
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.modalContent,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Handle Bar */}
          <View style={styles.handleBar} />

          {/* Modal Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.refRow}>
                <Feather name="alert-triangle" size={13} color="#ef4444" />
                <Text style={styles.refText}>{complaint.ticketNo}</Text>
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
                <Text
                  style={[styles.statusText, { color: statusTheme.text }]}
                >
                  {statusTheme.label}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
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

          {/* Modal Scrollable Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* 1. Client Card with Phone Action */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Text
                  style={[
                    styles.cardHeaderTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  CLIENT DETAILS
                </Text>
                <Feather name="user" size={13} color={Brand.orange} />
              </View>

              <Text
                style={[
                  styles.clientNameLarge,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {complaint.clientName || 'Client Name'}
              </Text>

              {firmName ? (
                <View style={styles.metaRow}>
                  <Feather
                    name="briefcase"
                    size={12}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.metaText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {firmName}
                  </Text>
                </View>
              ) : null}

              {/* Phone call pill */}
              <View style={styles.phoneActionRow}>
                <View style={styles.phoneInfo}>
                  <Feather name="phone" size={13} color={Brand.orange} />
                  <Text
                    style={[
                      styles.phoneTextMain,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {complaint.phoneNumber || 'No phone recorded'}
                  </Text>
                </View>

                {complaint.phoneNumber ? (
                  <TouchableOpacity
                    style={styles.callButton}
                    onPress={handleCall}
                    activeOpacity={0.8}
                  >
                    <Feather name="phone-call" size={12} color="#ffffff" />
                    <Text style={styles.callButtonText}>Call Client</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* 2. Escalation Routing Details */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Text
                  style={[
                    styles.cardHeaderTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  ESCALATION ROUTING
                </Text>
                <Feather name="compass" size={13} color={Brand.orange} />
              </View>

              <View style={styles.routingRow}>
                <View style={styles.routingItem}>
                  <Text
                    style={[
                      styles.routingLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Assigned Target
                  </Text>
                  <View style={styles.targetBadge}>
                    <Feather
                      name={
                        complaint.targetType === 'DEPARTMENT'
                          ? 'grid'
                          : 'user'
                      }
                      size={11}
                      color={Brand.orange}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.targetValue,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {targetLabel}
                    </Text>
                  </View>
                </View>

                <View style={styles.routingItem}>
                  <Text
                    style={[
                      styles.routingLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Target Type
                  </Text>
                  <Text
                    style={[
                      styles.routingValueText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {complaint.targetType === 'DEPARTMENT'
                      ? 'Department Unit'
                      : 'Staff Member'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.routingDivider,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              <View style={styles.routingRow}>
                <View style={styles.routingItem}>
                  <Text
                    style={[
                      styles.routingLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Logged By
                  </Text>
                  <Text
                    style={[
                      styles.routingValueText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {complaint.loggedBy?.username ||
                      complaint.loggedBy?.firstName ||
                      'System / Staff'}
                  </Text>
                </View>

                <View style={styles.routingItem}>
                  <Text
                    style={[
                      styles.routingLabel,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Date Raised
                  </Text>
                  <Text
                    style={[
                      styles.routingValueText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {formattedDate}
                  </Text>
                </View>
              </View>
            </View>

            {/* 3. Statement / Description */}
            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Text
                  style={[
                    styles.cardHeaderTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  ISSUE STATEMENT
                </Text>
                <Feather name="file-text" size={13} color={Brand.orange} />
              </View>

              <Text
                style={[
                  styles.descriptionText,
                  { color: isDark ? '#e5e5e5' : '#1e293b' },
                ]}
              >
                {complaint.description}
              </Text>
            </View>

            {/* 4. Attachments (if any) */}
            {(() => {
              const attachments = parseComplaintAttachments(complaint.fileUrl);
              if (!attachments.length) return null;
              return (
                <View
                  style={[
                    styles.infoCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <Text
                      style={[
                        styles.cardHeaderTitle,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      {attachments.length > 1
                        ? `SUPPORTING DOCUMENTS (${attachments.length})`
                        : 'SUPPORTING DOCUMENT'}
                    </Text>
                    <Feather name="paperclip" size={13} color={Brand.orange} />
                  </View>

                  <View style={{ gap: 8 }}>
                    {attachments.map((attUrl, idx) => (
                      <TouchableOpacity
                        key={`${attUrl}-${idx}`}
                        style={[
                          styles.attachmentButton,
                          {
                            backgroundColor: isDark ? '#262626' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                          },
                        ]}
                        onPress={() => handleOpenFile(attUrl)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.attachmentLeft}>
                          <Feather name="file" size={16} color={Brand.orange} />
                          <Text
                            style={[
                              styles.attachmentName,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            {attUrl.split('?')[0].split('/').pop() ||
                              `Attachment ${idx + 1}`}
                          </Text>
                        </View>

                        <Feather
                          name="download"
                          size={14}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              );
            })()}

            {/* Bottom Spacing */}
            <View style={{ height: 16 }} />
          </ScrollView>

          {/* 5. Sticky Bottom Action Controls */}
          <View
            style={[
              styles.bottomActionBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            {updating ? (
              <View style={styles.loadingBar}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text
                  style={[
                    styles.loadingText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Updating status...
                </Text>
              </View>
            ) : (
              <View style={styles.actionsRow}>
                {complaint.status === 'OPEN' && (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#f59e0b',
                        },
                      ]}
                      onPress={() =>
                        confirmStatusChange('IN_PROGRESS', 'In Progress')
                      }
                      activeOpacity={0.85}
                    >
                      <Feather name="play" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Begin Working</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#10b981',
                        },
                      ]}
                      onPress={() =>
                        confirmStatusChange('RESOLVED', 'Resolved')
                      }
                      activeOpacity={0.85}
                    >
                      <Feather name="check-circle" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Resolve</Text>
                    </TouchableOpacity>
                  </>
                )}

                {complaint.status === 'IN_PROGRESS' && (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#10b981',
                        },
                      ]}
                      onPress={() =>
                        confirmStatusChange('RESOLVED', 'Resolved')
                      }
                      activeOpacity={0.85}
                    >
                      <Feather name="check-circle" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Mark Resolved</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#64748b',
                        },
                      ]}
                      onPress={() => confirmStatusChange('CLOSED', 'Closed')}
                      activeOpacity={0.85}
                    >
                      <Feather name="archive" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Close Ticket</Text>
                    </TouchableOpacity>
                  </>
                )}

                {complaint.status === 'RESOLVED' && (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#64748b',
                        },
                      ]}
                      onPress={() => confirmStatusChange('CLOSED', 'Closed')}
                      activeOpacity={0.85}
                    >
                      <Feather name="check" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Close Ticket</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: '#d97706',
                        },
                      ]}
                      onPress={() =>
                        confirmStatusChange('IN_PROGRESS', 'In Progress')
                      }
                      activeOpacity={0.85}
                    >
                      <Feather name="rotate-ccw" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Re-open</Text>
                    </TouchableOpacity>
                  </>
                )}

                {complaint.status === 'CLOSED' && (
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: '#ef4444',
                        width: '100%',
                      },
                    ]}
                    onPress={() => confirmStatusChange('OPEN', 'Open')}
                    activeOpacity={0.85}
                  >
                    <Feather name="rotate-ccw" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Re-open Escalation</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </Animated.View>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ef4444',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  infoCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  clientNameLarge: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  phoneActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
  },
  phoneInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phoneTextMain: {
    fontSize: 13,
    fontWeight: '700',
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  callButtonText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  routingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routingItem: {
    flex: 1,
  },
  routingLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 2,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  targetValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  routingValueText: {
    fontSize: 12,
    fontWeight: '700',
  },
  routingDivider: {
    height: 1,
    marginVertical: 10,
  },
  descriptionText: {
    fontSize: 13,
    lineHeight: 19,
  },
  attachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  attachmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomActionBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
  },
  loadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
