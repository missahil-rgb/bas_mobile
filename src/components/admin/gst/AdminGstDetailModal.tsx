// Breadcrumb: bas_mobile/src/components/admin/gst/AdminGstDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Share,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  GstProfileRecord,
  formatGstDate,
  formatGstDateTime,
  getGstClientName,
  getGstStatusTheme,
} from './adminGstService';

export interface AdminGstDetailModalProps {
  visible: boolean;
  profile: GstProfileRecord | null;
  onClose: () => void;
  onEdit: (profile: GstProfileRecord) => void;
  onToggleActive: (profile: GstProfileRecord) => void;
  onDelete: (profile: GstProfileRecord) => void;
}

export const AdminGstDetailModal: React.FC<AdminGstDetailModalProps> = ({
  visible,
  profile,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const [showPassword, setShowPassword] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (visible) {
      setShowPassword(false);
    }
  }, [visible, profile?.id]);

  if (!profile) return null;

  const clientName = getGstClientName(profile);
  const statusTheme = getGstStatusTheme(profile.isActive);
  const isActive = profile.isActive !== false;
  const createdDt = formatGstDateTime(profile.createdAt);

  const handleShareProfile = () => {
    hapticFeedback.selection();
    const lines = [
      `Client: ${clientName}`,
      `GSTIN: ${profile.gstin}`,
      profile.tradeName ? `Trade Name: ${profile.tradeName}` : '',
      profile.legalName ? `Legal Name: ${profile.legalName}` : '',
      profile.state ? `State: ${profile.state}` : '',
      profile.registrationDate
        ? `Reg. Date: ${formatGstDate(profile.registrationDate)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    Share.share({ title: `GSTIN ${profile.gstin}`, message: lines }).catch(
      () => {}
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Handle */}
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={styles.badgesRow}>
                <View
                  style={[
                    styles.gstinHeaderPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.35)'
                        : '#fed7aa',
                    },
                  ]}
                >
                  <Text style={styles.gstinHeaderText}>{profile.gstin}</Text>
                </View>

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
                    name={statusTheme.icon}
                    size={11}
                    color={statusTheme.color}
                  />
                  <Text
                    style={[styles.statusText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>

                {profile.state ? (
                  <View
                    style={[
                      styles.statePill,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stateText,
                        { color: isDark ? '#d4d4d4' : '#475569' },
                      ]}
                    >
                      {profile.state}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {clientName}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {profile.tradeName
                  ? `Trade Name: ${profile.tradeName}`
                  : profile.legalName
                    ? `Legal Name: ${profile.legalName}`
                    : 'Registered GST Profile'}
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
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Quick Actions */}
            <View style={styles.quickActionRow}>
              <TouchableOpacity
                style={[
                  styles.quickBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249, 115, 22, 0.12)'
                      : '#fff7ed',
                    borderColor: isDark
                      ? 'rgba(249, 115, 22, 0.3)'
                      : '#fed7aa',
                  },
                ]}
                onPress={handleShareProfile}
              >
                <Feather name="share-2" size={14} color={Brand.orange} />
                <Text style={[styles.quickBtnText, { color: Brand.orange }]}>
                  Share GSTIN
                </Text>
              </TouchableOpacity>

              {profile.contactNumber || profile.client?.phoneNumber ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.3)'
                        : '#a7f3d0',
                    },
                  ]}
                  onPress={() => {
                    const num =
                      profile.contactNumber || profile.client?.phoneNumber;
                    if (num) Linking.openURL(`tel:${num}`).catch(() => {});
                  }}
                >
                  <Feather name="phone" size={14} color="#10b981" />
                  <Text style={[styles.quickBtnText, { color: '#10b981' }]}>
                    Call Contact
                  </Text>
                </TouchableOpacity>
              ) : null}

              {profile.contactEmail || profile.client?.emailId ? (
                <TouchableOpacity
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.14)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59, 130, 246, 0.3)'
                        : '#bfdbfe',
                    },
                  ]}
                  onPress={() => {
                    const mail =
                      profile.contactEmail || profile.client?.emailId;
                    if (mail) Linking.openURL(`mailto:${mail}`).catch(() => {});
                  }}
                >
                  <Feather name="mail" size={14} color="#3b82f6" />
                  <Text style={[styles.quickBtnText, { color: '#3b82f6' }]}>
                    Email
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Portal Credentials Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                GST PORTAL ACCESS
              </Text>

              <InfoRow
                icon="user"
                label="Portal Username"
                value={profile.portalUsername || 'Not configured'}
                isDark={isDark}
              />

              <View style={styles.pwRowWrap}>
                <Feather
                  name="key"
                  size={14}
                  color={isDark ? '#737373' : '#64748b'}
                  style={styles.infoIcon}
                />
                <View style={styles.infoTextCol}>
                  <Text
                    style={[
                      styles.infoLabel,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Portal Password
                  </Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { color: isDark ? '#f5f5f5' : '#0f172a' },
                    ]}
                  >
                    {profile.portalPassword
                      ? showPassword
                        ? profile.portalPassword
                        : '••••••••••••'
                      : 'Not saved'}
                  </Text>
                </View>

                {profile.portalPassword ? (
                  <TouchableOpacity
                    style={[
                      styles.eyePill,
                      { backgroundColor: isDark ? '#222222' : '#e2e8f0' },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowPassword((prev) => !prev);
                    }}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={13}
                      color={Brand.orange}
                    />
                    <Text style={styles.eyePillText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* Registration & Entity Details */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                REGISTRATION & CONTACT DETAILS
              </Text>

              <InfoRow
                icon="briefcase"
                label="Legal Name"
                value={profile.legalName || 'Not specified'}
                isDark={isDark}
              />
              <InfoRow
                icon="tag"
                label="Trade Name"
                value={profile.tradeName || 'Not specified'}
                isDark={isDark}
              />
              <InfoRow
                icon="map-pin"
                label="State Jurisdiction"
                value={profile.state || 'Not specified'}
                isDark={isDark}
              />
              <InfoRow
                icon="calendar"
                label="Registration Date"
                value={formatGstDate(profile.registrationDate)}
                isDark={isDark}
              />
              <InfoRow
                icon="phone"
                label="GST Contact Phone"
                value={
                  profile.contactNumber ||
                  profile.client?.phoneNumber ||
                  'Not provided'
                }
                isDark={isDark}
              />
              <InfoRow
                icon="mail"
                label="GST Contact Email"
                value={
                  profile.contactEmail ||
                  profile.client?.emailId ||
                  'Not provided'
                }
                isDark={isDark}
              />
              <InfoRow
                icon="clock"
                label="Record Created"
                value={
                  createdDt.time
                    ? `${createdDt.date} at ${createdDt.time}`
                    : createdDt.date
                }
                isDark={isDark}
              />
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2'
                    : isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                  borderColor: isActive
                    ? 'rgba(239, 68, 68, 0.35)'
                    : 'rgba(16, 185, 129, 0.35)',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                onToggleActive(profile);
              }}
            >
              <Feather
                name={isActive ? 'slash' : 'check-circle'}
                size={14}
                color={isActive ? '#ef4444' : '#10b981'}
              />
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: isActive ? '#ef4444' : '#10b981' },
                ]}
              >
                {isActive ? 'Deactivate' : 'Activate'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deleteIconBtn,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#fef2f2',
                  borderColor: isDark ? '#2e2e2e' : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onDelete(profile);
              }}
              accessibilityLabel="Delete GST profile"
            >
              <Feather name="trash-2" size={16} color="#ef4444" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editPrimaryBtn}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                onEdit(profile);
              }}
            >
              <Feather name="edit-2" size={15} color="#ffffff" />
              <Text style={styles.editPrimaryText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

interface InfoRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  isDark: boolean;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value, isDark }) => (
  <View style={styles.infoRow}>
    <Feather
      name={icon}
      size={14}
      color={isDark ? '#737373' : '#64748b'}
      style={styles.infoIcon}
    />
    <View style={styles.infoTextCol}>
      <Text
        style={[
          styles.infoLabel,
          { color: isDark ? '#737373' : '#64748b' },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.infoValue,
          { color: isDark ? '#f5f5f5' : '#0f172a' },
        ]}
      >
        {value}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  gstinHeaderPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  gstinHeaderText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
    letterSpacing: 0.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  stateText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 24,
    gap: 14,
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pwRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoTextCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 1,
  },
  eyePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  eyePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  toggleBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteIconBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

