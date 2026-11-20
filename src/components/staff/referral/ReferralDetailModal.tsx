// Breadcrumb: bas_mobile/src/components/staff/referral/ReferralDetailModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { ReferralCandidate, referralService } from './referralService';
import { buildFileUrl } from '../../../utils/fileHelper';

export interface ReferralDetailModalProps {
  visible: boolean;
  onClose: () => void;
  referral: ReferralCandidate | null;
  apiUrl: string;
  token: string;
  onDeleted: () => void;
}

export const ReferralDetailModal: React.FC<ReferralDetailModalProps> = ({
  visible,
  onClose,
  referral,
  apiUrl,
  token,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const [deleting, setDeleting] = useState(false);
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

  if (!referral) return null;

  const statusTheme = referralService.getStatusTheme(referral.currentStatus);
  const formattedDate = referralService.formatDate(referral.createdAt);
  const initial = (referral.fullName || 'C').charAt(0).toUpperCase();

  const getResumeFileName = (url?: string) => {
    if (!url) return 'candidate_resume.pdf';
    const cleanUrl = url.split('?')[0];
    const parts = cleanUrl.split('/');
    const last = parts[parts.length - 1];
    return last ? decodeURIComponent(last) : 'candidate_resume.pdf';
  };

  const resumeFileName = getResumeFileName(referral.resumeUrl);
  const ext = (resumeFileName.split('.').pop() || 'DOC').toUpperCase();

  const handleCall = () => {
    if (referral.phone) {
      Linking.openURL(`tel:${referral.phone}`).catch(() => {
        Alert.alert('Cannot Call', 'Unable to initiate phone call.');
      });
    }
  };

  const handleEmail = () => {
    if (referral.email) {
      Linking.openURL(`mailto:${referral.email}`).catch(() => {
        Alert.alert('Cannot Email', 'Unable to open mail client.');
      });
    }
  };

  const handleOpenResume = () => {
    if (!referral.resumeUrl) return;
    const fullUrl = buildFileUrl(referral.resumeUrl, apiUrl);
    if (fullUrl) {
      Linking.openURL(fullUrl).catch(() => {
        Alert.alert('Cannot Open', 'Unable to open resume file.');
      });
    }
  };

  const handleDownloadResume = async () => {
    if (!referral.resumeUrl) return;
    const fullUrl = buildFileUrl(referral.resumeUrl, apiUrl);
    if (!fullUrl) {
      Alert.alert('Cannot Download', 'File URL is not available.');
      return;
    }

    setDownloading(true);

    try {
      if (Platform.OS === 'web') {
        if (typeof document !== 'undefined') {
          const link = document.createElement('a');
          link.href = fullUrl;
          link.download = resumeFileName;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          Alert.alert('Download Started', `Downloading "${resumeFileName}".`);
        } else {
          Linking.openURL(fullUrl);
        }
        return;
      }

      if (Platform.OS === 'android') {
        // Step 1: Download to temporary cache
        const tempUri = `${FileSystem.cacheDirectory}${resumeFileName}`;
        const downloadRes = await FileSystem.downloadAsync(fullUrl, tempUri, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (downloadRes.status !== 200 && downloadRes.status !== 304) {
          Linking.openURL(fullUrl).catch(() => {
            Alert.alert('Download Failed', `Server returned status ${downloadRes.status}`);
          });
          return;
        }

        // Step 2: Request folder location from user
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permissions.granted) {
          Alert.alert('Notice', 'Download cancelled: folder permission not granted.');
          return;
        }

        // Step 3: Read cached file as base64
        const base64Data = await FileSystem.readAsStringAsync(downloadRes.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // Step 4: MIME type detection
        const fileExt = resumeFileName.split('.').pop()?.toLowerCase();
        let mimeType = 'application/octet-stream';
        if (fileExt === 'pdf') mimeType = 'application/pdf';
        else if (fileExt === 'png') mimeType = 'image/png';
        else if (fileExt === 'jpg' || fileExt === 'jpeg') mimeType = 'image/jpeg';
        else if (fileExt === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (fileExt === 'doc') mimeType = 'application/msword';

        // Step 5: Create and write to target file
        const createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          resumeFileName,
          mimeType
        );

        await FileSystem.StorageAccessFramework.writeAsStringAsync(createdFileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });

        Alert.alert(
          'Download Complete',
          `"${resumeFileName}" has been saved successfully to your selected folder.`
        );
      } else {
        // iOS
        const docUri = `${FileSystem.documentDirectory}${resumeFileName}`;
        const downloadRes = await FileSystem.downloadAsync(fullUrl, docUri, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (downloadRes.status === 200 || downloadRes.status === 304) {
          Alert.alert('Download Complete', `"${resumeFileName}" saved to your Documents folder.`);
        } else {
          Linking.openURL(fullUrl).catch(() => {
            Alert.alert('Download Failed', 'Unable to download resume file.');
          });
        }
      }
    } catch (err: any) {
      console.error('Download error:', err);
      Linking.openURL(fullUrl).catch(() => {
        Alert.alert('Download Error', err.message || 'Unable to download file.');
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleDocOptions = () => {
    Alert.alert(
      'Candidate Document',
      `File: ${resumeFileName}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'View / Open', onPress: handleOpenResume },
        { text: 'Download to Device', onPress: handleDownloadResume },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Withdraw Referral',
      `Are you sure you want to withdraw the referral for ${referral.fullName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await referralService.deleteReferral(apiUrl, token, referral.id);
              Alert.alert('Withdrawn', 'Referral has been removed.');
              onDeleted();
              closeWithAnimation();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to withdraw referral');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.sheetHandleWrapper}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View
            style={[
              styles.headerBar,
              {
                borderBottomColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <Text
              style={[
                styles.headerTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Candidate Profile
            </Text>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollWrapper}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Candidate Header Profile Banner */}
            <View
              style={[
                styles.candidateBanner,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.avatarLarge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.15)'
                      : '#fff7ed',
                  },
                ]}
              >
                <Text style={styles.avatarLargeText}>{initial}</Text>
              </View>

              <View style={styles.candidateBannerText}>
                <Text
                  style={[
                    styles.candidateFullName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {referral.fullName}
                </Text>

                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.statusPill,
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
                        styles.statusPillText,
                        { color: statusTheme.color },
                      ]}
                    >
                      {statusTheme.label}
                    </Text>
                  </View>

                  <View style={styles.datePill}>
                    <Feather
                      name="calendar"
                      size={11}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.datePillText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      {formattedDate}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Contact Information Cards */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CONTACT INFORMATION
              </Text>

              {/* Phone */}
              {referral.phone ? (
                <TouchableOpacity
                  style={[
                    styles.infoRow,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleCall}
                  activeOpacity={0.7}
                >
                  <View style={styles.infoLeft}>
                    <View
                      style={[
                        styles.infoIconBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(249, 115, 22, 0.15)'
                            : '#fff7ed',
                        },
                      ]}
                    >
                      <Feather name="phone" size={15} color={Brand.orange} />
                    </View>
                    <View style={styles.infoTextBox}>
                      <Text
                        style={[
                          styles.infoLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Phone Number
                      </Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {referral.phone}
                      </Text>
                    </View>
                  </View>
                  <Feather name="phone-call" size={15} color={Brand.orange} />
                </TouchableOpacity>
              ) : null}

              {/* Email */}
              {referral.email ? (
                <TouchableOpacity
                  style={[
                    styles.infoRow,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleEmail}
                  activeOpacity={0.7}
                >
                  <View style={styles.infoLeft}>
                    <View
                      style={[
                        styles.infoIconBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(59, 130, 246, 0.15)'
                            : '#eff6ff',
                        },
                      ]}
                    >
                      <Feather name="mail" size={15} color="#3b82f6" />
                    </View>
                    <View style={styles.infoTextBox}>
                      <Text
                        style={[
                          styles.infoLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Email Address
                      </Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {referral.email}
                      </Text>
                    </View>
                  </View>
                  <Feather name="send" size={15} color="#3b82f6" />
                </TouchableOpacity>
              ) : null}

              {/* Location */}
              {referral.location ? (
                <View
                  style={[
                    styles.infoRow,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.infoLeft}>
                    <View
                      style={[
                        styles.infoIconBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(16, 185, 129, 0.15)'
                            : '#ecfdf5',
                        },
                      ]}
                    >
                      <Feather name="map-pin" size={15} color="#10b981" />
                    </View>
                    <View style={styles.infoTextBox}>
                      <Text
                        style={[
                          styles.infoLabel,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Candidate Location
                      </Text>
                      <Text
                        style={[
                          styles.infoValue,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                      >
                        {referral.location}
                      </Text>
                    </View>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Recommendation Notes */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                RECOMMENDATION NOTES
              </Text>
              <View
                style={[
                  styles.notesCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#fffbeb',
                    borderColor: isDark ? '#262626' : '#fde68a',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={15}
                  color={Brand.orange}
                  style={{ marginTop: 2 }}
                />
                <Text
                  style={[
                    styles.notesText,
                    { color: isDark ? '#f5f5f5' : '#92400e' },
                  ]}
                >
                  {referral.notes || 'No recommendation notes provided.'}
                </Text>
              </View>
            </View>

            {/* Candidate Resume / Document Attachment Card */}
            {referral.resumeUrl ? (
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  CANDIDATE RESUME / DOCUMENT
                </Text>
                <View
                  style={[
                    styles.resumeCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.resumeMainRow}
                    onPress={handleDocOptions}
                    activeOpacity={0.7}
                  >
                    <View style={styles.resumeLeft}>
                      <View
                        style={[
                          styles.resumeIconBox,
                          {
                            backgroundColor: isDark
                              ? 'rgba(99, 102, 241, 0.15)'
                              : '#eef2ff',
                          },
                        ]}
                      >
                        <Feather name="file-text" size={18} color="#6366f1" />
                      </View>
                      <View style={styles.resumeTextBox}>
                        <View style={styles.resumeHeaderRow}>
                          <Text
                            style={[
                              styles.resumeTitle,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            {resumeFileName}
                          </Text>
                          <View
                            style={[
                              styles.extBadge,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(99, 102, 241, 0.2)'
                                  : 'rgba(99, 102, 241, 0.1)',
                              },
                            ]}
                          >
                            <Text style={styles.extBadgeText}>{ext}</Text>
                          </View>
                        </View>
                        <Text
                          style={[
                            styles.resumeSub,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                          numberOfLines={1}
                        >
                          Candidate attached document
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* Quick Action Buttons Row: View & Download */}
                  <View
                    style={[
                      styles.resumeActionsRow,
                      {
                        borderTopColor: isDark
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(0, 0, 0, 0.06)',
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={[
                        styles.resumeActionBtn,
                        {
                          backgroundColor: isDark ? '#262626' : '#f1f5f9',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                      onPress={handleOpenResume}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name="eye"
                        size={13}
                        color={isDark ? '#e2e8f0' : '#334155'}
                      />
                      <Text
                        style={[
                          styles.resumeActionBtnText,
                          { color: isDark ? '#e2e8f0' : '#334155' },
                        ]}
                      >
                        View
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.resumeActionBtn,
                        styles.resumeDownloadBtn,
                        {
                          backgroundColor: Brand.orange,
                          borderColor: Brand.orange,
                        },
                      ]}
                      onPress={handleDownloadResume}
                      disabled={downloading}
                      activeOpacity={0.8}
                    >
                      {downloading ? (
                        <>
                          <ActivityIndicator size="small" color="#ffffff" />
                          <Text
                            style={[
                              styles.resumeActionBtnText,
                              { color: '#ffffff' },
                            ]}
                          >
                            Downloading...
                          </Text>
                        </>
                      ) : (
                        <>
                          <Feather name="download" size={13} color="#ffffff" />
                          <Text
                            style={[
                              styles.resumeActionBtnText,
                              { color: '#ffffff' },
                            ]}
                          >
                            Download
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : null}

            <View style={{ height: 24 }} />
          </ScrollView>

          {/* Bottom Action Bar */}
          <View
            style={[
              styles.bottomActionBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            {referral.currentStatus === 'REFERRED' ? (
              <TouchableOpacity
                style={[
                  styles.actionBtnOutline,
                  { borderColor: '#ef4444' },
                ]}
                onPress={handleDelete}
                disabled={deleting}
                activeOpacity={0.7}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <>
                    <Feather name="trash-2" size={16} color="#ef4444" />
                    <Text style={[styles.actionBtnOutlineText, { color: '#ef4444' }]}>
                      Withdraw Referral
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.actionBtnSolid,
                  { backgroundColor: Brand.orange, width: '100%' },
                ]}
                onPress={closeWithAnimation}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnSolidText}>Done</Text>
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
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: '82%',
    display: 'flex',
    flexDirection: 'column',
  },
  sheetHandleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollWrapper: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  candidateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 18,
  },
  avatarLarge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarLargeText: {
    fontSize: 20,
    fontWeight: '800',
    color: Brand.orange,
  },
  candidateBannerText: {
    flex: 1,
  },
  candidateFullName: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePillText: {
    fontSize: 11,
    fontWeight: '500',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoTextBox: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  notesCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
    flex: 1,
  },
  resumeCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  resumeMainRow: {
    padding: 14,
  },
  resumeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resumeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resumeTextBox: {
    flex: 1,
  },
  resumeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  resumeTitle: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  extBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  extBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
  },
  resumeSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  resumeActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  resumeActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  resumeDownloadBtn: {},
  resumeActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bottomActionBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 20,
    borderTopWidth: 1,
    width: '100%',
  },
  actionBtnOutline: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    width: '100%',
  },
  actionBtnOutlineText: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionBtnSolid: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionBtnSolidText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
