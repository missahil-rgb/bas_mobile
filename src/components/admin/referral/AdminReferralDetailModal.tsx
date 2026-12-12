// Breadcrumb: bas_mobile/src/components/admin/referral/AdminReferralDetailModal.tsx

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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  ReferralCandidate,
  referralService,
} from '../../staff/referral/referralService';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';

export interface AdminReferralDetailModalProps {
  visible: boolean;
  referral: ReferralCandidate | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onOpenStatusModal: () => void;
  onDeleted: (id: string) => void;
}

export const AdminReferralDetailModal: React.FC<AdminReferralDetailModalProps> = ({
  visible,
  referral,
  onClose,
  apiUrl,
  token,
  onOpenStatusModal,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  if (!referral) return null;

  const statusTheme = referralService.getStatusTheme(referral.currentStatus);
  const formattedDate = referralService.formatDate(referral.createdAt);
  const relativeDate = referralService.getRelativeTime(referral.createdAt);
  const initial = (referral.fullName || 'C').charAt(0).toUpperCase();

  const referrerName = referral.referredBy
    ? `${referral.referredBy.firstName || ''} ${referral.referredBy.lastName || ''}`.trim()
    : 'Direct Submission';

  const handleCall = () => {
    if (referral.phone) {
      Linking.openURL(`tel:${referral.phone}`).catch(() => {});
    }
  };

  const handleWhatsApp = () => {
    if (referral.phone) {
      const cleanPhone = referral.phone.replace(/[^0-9]/g, '');
      Linking.openURL(`https://wa.me/${cleanPhone}`).catch(() => {});
    }
  };

  const handleEmail = () => {
    if (referral.email) {
      Linking.openURL(`mailto:${referral.email}`).catch(() => {});
    }
  };

  const handleDownloadResume = async () => {
    if (!referral.resumeUrl || !apiUrl || !token) return;

    setDownloading(true);
    try {
      const filename = referral.resumeUrl.split('/').pop() || `${referral.fullName.replace(/\s+/g, '_')}_Resume.pdf`;

      await downloadFileToDevice({
        urlOrPath: referral.resumeUrl,
        fileName: filename,
        apiUrl,
        token,
        mimeType: 'application/pdf',
      });
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Could not download resume.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = () => {
    if (!apiUrl || !token || !referral) return;

    const performDelete = async () => {
      setDeleting(true);
      try {
        await referralService.deleteReferral(apiUrl, token, referral.id);
        onDeleted(referral.id);
        closeWithAnimation();
        if (Platform.OS === 'web') {
          window.alert('Referral deleted successfully.');
        } else {
          Alert.alert('Deleted', 'Referral has been removed.');
        }
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to delete referral.');
      } finally {
        setDeleting(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete referral for "${referral.fullName}"?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Referral',
        `Are you sure you want to delete the referral record for "${referral.fullName}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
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
                Candidate Dossier
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Submitted {formattedDate} ({relativeDate})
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
            {/* Candidate Identity Card */}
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
                    {referral.fullName}
                  </Text>
                  {referral.location ? (
                    <View style={styles.inlineRow}>
                      <Feather
                        name="map-pin"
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
                        {referral.location}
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

              {/* Referrer Attribution */}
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
                  name="user-check"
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
                    Referred by Employee
                  </Text>
                  <Text
                    style={[
                      styles.attribName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {referrerName}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Contact Bar */}
            <View style={styles.contactBar}>
              {referral.phone ? (
                <>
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
                      Call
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
                </>
              ) : null}

              {referral.email ? (
                <TouchableOpacity
                  style={[
                    styles.contactBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleEmail}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="mail"
                    size={14}
                    color="#3b82f6"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.contactBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Email
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Resume Attachment Section */}
            <Text
              style={[
                styles.sectionHeading,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              RESUME DOCUMENT
            </Text>
            {referral.resumeUrl ? (
              <TouchableOpacity
                style={[
                  styles.resumeCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={handleDownloadResume}
                activeOpacity={0.7}
                disabled={downloading}
              >
                <View style={styles.resumeIconBox}>
                  <Feather name="file-text" size={18} color="#6366f1" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.resumeName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    Candidate Resume
                  </Text>
                  <Text
                    style={[
                      styles.resumeHint,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Tap to save PDF to Bizzomation folder
                  </Text>
                </View>
                {downloading ? (
                  <ActivityIndicator size="small" color="#6366f1" />
                ) : (
                  <Feather name="download" size={16} color="#6366f1" />
                )}
              </TouchableOpacity>
            ) : (
              <View
                style={[
                  styles.noResumeBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="file"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.noResumeText,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  No resume file uploaded
                </Text>
              </View>
            )}

            {/* Recommendation & Notes */}
            {referral.notes ? (
              <>
                <Text
                  style={[
                    styles.sectionHeading,
                    {
                      color: isDark ? '#8c8c8c' : '#64748b',
                      marginTop: 14,
                    },
                  ]}
                >
                  REFERRAL NOTES & REMARKS
                </Text>
                <View
                  style={[
                    styles.notesBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.notesText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {referral.notes}
                  </Text>
                </View>
              </>
            ) : null}

            {/* Actions Bar */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[
                  styles.primaryActionBtn,
                  { backgroundColor: Brand.orange },
                ]}
                onPress={() => {
                  closeWithAnimation();
                  onOpenStatusModal();
                }}
                activeOpacity={0.88}
              >
                <Feather
                  name="edit-3"
                  size={15}
                  color="#ffffff"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.primaryActionBtnText}>
                  Change Pipeline Status
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  {
                    borderColor: isDark ? '#3b1c1c' : '#fee2e2',
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.08)'
                      : '#fef2f2',
                  },
                ]}
                onPress={handleDelete}
                disabled={deleting}
                activeOpacity={0.7}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <Feather
                      name="trash-2"
                      size={15}
                      color="#ef4444"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.deleteBtnText}>Delete Referral</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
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
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  identityCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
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
    fontWeight: '700',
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
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  attribLabel: {
    fontSize: 10,
    fontWeight: '600',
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
    marginBottom: 16,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  resumeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resumeName: {
    fontSize: 13,
    fontWeight: '700',
  },
  resumeHint: {
    fontSize: 11,
    marginTop: 1,
  },
  noResumeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  noResumeText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  notesBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
  },
  actionButtons: {
    gap: 10,
    marginTop: 8,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  deleteBtnText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '700',
  },
});
