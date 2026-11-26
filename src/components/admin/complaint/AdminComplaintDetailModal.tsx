// Breadcrumb: bas_mobile/src/components/admin/complaint/AdminComplaintDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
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
import { AdminComplaint, adminComplaintService } from './adminComplaintService';

export interface AdminComplaintDetailModalProps {
  visible: boolean;
  complaint: AdminComplaint | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  canEditStatus?: boolean;
  onOpenStatusModal: () => void;
}

export const AdminComplaintDetailModal: React.FC<
  AdminComplaintDetailModalProps
> = ({
  visible,
  complaint,
  onClose,
  apiUrl,
  token,
  canEditStatus = true,
  onOpenStatusModal,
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

  if (!complaint) return null;

  const statusTheme = adminComplaintService.getStatusTheme(complaint.status);
  const formattedDate = adminComplaintService.formatDate(complaint.createdAt);
  const relativeDate = adminComplaintService.getRelativeTime(complaint.createdAt);
  const initial = adminComplaintService.getInitials(complaint.clientName);
  const targetLabel = adminComplaintService.getTargetLabel(complaint);
  const isDept = complaint.targetType === 'DEPARTMENT';

  const handleCall = () => {
    if (complaint.phoneNumber) {
      Linking.openURL(`tel:${complaint.phoneNumber}`).catch(() => {});
    }
  };

  const handleWhatsApp = () => {
    if (complaint.phoneNumber) {
      const cleanPhone = complaint.phoneNumber.replace(/[^0-9]/g, '');
      Linking.openURL(`https://wa.me/${cleanPhone}`).catch(() => {});
    }
  };

  const handleDownloadAttachment = async () => {
    if (!complaint.fileUrl || !apiUrl || !token) return;
    setDownloading(true);
    try {
      const filename =
        complaint.fileUrl.split('/').pop() ||
        `${complaint.ticketNo || 'Complaint'}_Evidence.pdf`;
      await downloadFileToDevice({
        urlOrPath: complaint.fileUrl,
        fileName: filename,
        apiUrl,
        token,
        mimeType: 'application/octet-stream',
      });
    } catch (err: any) {
      Alert.alert(
        'Download Error',
        err?.message || 'Could not download attachment.'
      );
    } finally {
      setDownloading(false);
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
                {complaint.ticketNo} • {formattedDate} ({relativeDate})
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
                  {complaint.client?.companyName &&
                  complaint.client.companyName !== complaint.clientName ? (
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
                    {complaint.loggedBy?.username
                      ? `  (Logged by @${complaint.loggedBy.username})`
                      : ''}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Contact Bar matching AdminReferralDetailModal */}
            {complaint.phoneNumber ? (
              <View style={styles.contactBar}>
                <TouchableOpacity
                  style={[
                    styles.contactBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleCall}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="phone"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.contactBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Call ({complaint.phoneNumber})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.contactBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleWhatsApp}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="message-circle"
                    size={14}
                    color="#10b981"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.contactBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    WhatsApp
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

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
            {complaint.fileUrl ? (
              <TouchableOpacity
                style={[
                  styles.attachmentCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={handleDownloadAttachment}
                disabled={downloading}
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
                  >
                    Attached Evidence
                  </Text>
                  <Text
                    style={[
                      styles.attachmentSub,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                    numberOfLines={1}
                  >
                    Tap to download / preview document
                  </Text>
                </View>
                {downloading ? (
                  <ActivityIndicator size="small" color={Brand.orange} />
                ) : (
                  <Feather name="download" size={17} color={Brand.orange} />
                )}
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          {/* Footer Action Bar */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                paddingBottom: Platform.OS === 'ios' ? 28 : 18,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                {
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

            {canEditStatus && (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  hapticFeedback.selection();
                  closeWithAnimation();
                  onOpenStatusModal();
                }}
              >
                <Feather
                  name="edit-2"
                  size={15}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.primaryBtnText}>Update Status</Text>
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
  contactBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '700',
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
  footerBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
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

