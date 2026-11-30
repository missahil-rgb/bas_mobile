// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientDetailModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  ClientGstProfile,
  ClientRecord,
  adminClientService,
  formatClientDate,
  formatClientTypeLabel,
  getClientDisplayTitle,
  getClientFullName,
  getClientLevelTheme,
  getClientStatusTheme,
} from './adminClientService';

export interface AdminClientDetailModalProps {
  visible: boolean;
  client: ClientRecord | null;
  apiUrl: string;
  token: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onClose: () => void;
  onEdit: (client: ClientRecord) => void;
  onToggleStatus: (client: ClientRecord) => void;
  onDelete: (client: ClientRecord) => void;
}

export const AdminClientDetailModal: React.FC<AdminClientDetailModalProps> = ({
  visible,
  client,
  apiUrl,
  token,
  canEdit = true,
  canDelete = true,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const [detailClient, setDetailClient] = useState<ClientRecord | null>(client);
  const [gstProfiles, setGstProfiles] = useState<ClientGstProfile[]>([]);
  const [loadingExtra, setLoadingExtra] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState<
    Record<string, boolean>
  >({});

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  useEffect(() => {
    if (!visible || !client) return;
    setDetailClient(client);
    setGstProfiles(client.gstProfiles || []);
    setRevealedPasswords({});

    if (!apiUrl || !token || !client.id) return;
    let active = true;
    setLoadingExtra(true);

    Promise.allSettled([
      adminClientService.getClientById(apiUrl, token, client.id),
      adminClientService.getGstProfiles(apiUrl, token, client.id),
    ])
      .then(([clientRes, gstRes]) => {
        if (!active) return;
        if (clientRes.status === 'fulfilled' && clientRes.value) {
          setDetailClient((prev) => ({ ...(prev || client), ...clientRes.value }));
        }
        if (gstRes.status === 'fulfilled' && Array.isArray(gstRes.value)) {
          setGstProfiles(gstRes.value);
        }
      })
      .finally(() => {
        if (active) setLoadingExtra(false);
      });

    return () => {
      active = false;
    };
  }, [visible, client, apiUrl, token]);

  if (!detailClient) return null;

  const displayTitle = getClientDisplayTitle(detailClient);
  const fullName = getClientFullName(detailClient);
  const statusTheme = getClientStatusTheme(detailClient.clientStatus);
  const levelTheme = getClientLevelTheme(detailClient.clientlevel);
  const isActive = (detailClient.clientStatus || '').toUpperCase() === 'ACTIVE';

  const openCall = (num?: string | null) => {
    if (!num) return;
    hapticFeedback.selection();
    Linking.openURL(`tel:${num}`).catch(() => {});
  };

  const openWhatsApp = (num?: string | null) => {
    if (!num) return;
    hapticFeedback.selection();
    const digits = num.replace(/[^0-9]/g, '');
    if (!digits) return;
    Linking.openURL(`https://wa.me/${digits}`).catch(() => {});
  };

  const openEmail = (mail?: string | null) => {
    if (!mail) return;
    hapticFeedback.selection();
    Linking.openURL(`mailto:${mail}`).catch(() => {});
  };

  const openWebsite = (url?: string | null) => {
    if (!url) return;
    hapticFeedback.selection();
    const target = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    Linking.openURL(target).catch(() => {});
  };

  const fullAddress = [
    detailClient.address,
    detailClient.city,
    detailClient.state,
    detailClient.pinCode ? `- ${detailClient.pinCode}` : '',
    detailClient.country,
  ]
    .filter(Boolean)
    .join(', ');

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
                    styles.idPill,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.idPillText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    {detailClient.displayId}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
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
                    style={[styles.badgeText, { color: statusTheme.color }]}
                  >
                    {statusTheme.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badgePill,
                    {
                      backgroundColor: isDark ? levelTheme.darkBg : levelTheme.bg,
                      borderColor: isDark
                        ? levelTheme.darkBorder
                        : levelTheme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: isDark
                          ? levelTheme.darkColor
                          : levelTheme.color,
                      },
                    ]}
                  >
                    {levelTheme.label}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.title,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {displayTitle}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {fullName} • {formatClientTypeLabel(detailClient.clientType)}
                {detailClient.fileNo ? ` • File ${detailClient.fileNo}` : ''}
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
            {/* Quick Contact Action Pills */}
            <View style={styles.quickActionRow}>
              <TouchableOpacity
                style={[
                  styles.quickActionBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : '#ecfdf5',
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.3)'
                      : '#a7f3d0',
                  },
                ]}
                onPress={() => openCall(detailClient.phoneNumber)}
              >
                <Feather name="phone" size={14} color="#10b981" />
                <Text style={[styles.quickActionText, { color: '#10b981' }]}>
                  Call
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.quickActionBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(34, 197, 94, 0.14)'
                      : '#f0fdf4',
                    borderColor: isDark
                      ? 'rgba(34, 197, 94, 0.3)'
                      : '#bbf7d0',
                  },
                ]}
                onPress={() => openWhatsApp(detailClient.phoneNumber)}
              >
                <Feather name="message-circle" size={14} color="#16a34a" />
                <Text style={[styles.quickActionText, { color: '#16a34a' }]}>
                  WhatsApp
                </Text>
              </TouchableOpacity>

              {detailClient.emailId ? (
                <TouchableOpacity
                  style={[
                    styles.quickActionBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.14)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59, 130, 246, 0.3)'
                        : '#bfdbfe',
                    },
                  ]}
                  onPress={() => openEmail(detailClient.emailId)}
                >
                  <Feather name="mail" size={14} color="#3b82f6" />
                  <Text style={[styles.quickActionText, { color: '#3b82f6' }]}>
                    Email
                  </Text>
                </TouchableOpacity>
              ) : null}

              {detailClient.website ? (
                <TouchableOpacity
                  style={[
                    styles.quickActionBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.3)'
                        : '#fed7aa',
                    },
                  ]}
                  onPress={() => openWebsite(detailClient.website)}
                >
                  <Feather name="globe" size={14} color={Brand.orange} />
                  <Text
                    style={[styles.quickActionText, { color: Brand.orange }]}
                  >
                    Website
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Contact Details Card */}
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
                CONTACT & ADDRESS
              </Text>

              <DetailRow
                icon="phone"
                label="Primary Phone"
                value={detailClient.phoneNumber}
                isDark={isDark}
                onPress={() => openCall(detailClient.phoneNumber)}
              />
              {detailClient.alternatePhoneNumber ? (
                <DetailRow
                  icon="phone-forwarded"
                  label="Alternate Phone"
                  value={detailClient.alternatePhoneNumber}
                  isDark={isDark}
                  onPress={() => openCall(detailClient.alternatePhoneNumber)}
                />
              ) : null}
              {detailClient.emailId ? (
                <DetailRow
                  icon="mail"
                  label="Primary Email"
                  value={detailClient.emailId}
                  isDark={isDark}
                  onPress={() => openEmail(detailClient.emailId)}
                />
              ) : null}
              {detailClient.alternateEmailId ? (
                <DetailRow
                  icon="inbox"
                  label="Alternate Email"
                  value={detailClient.alternateEmailId}
                  isDark={isDark}
                  onPress={() => openEmail(detailClient.alternateEmailId)}
                />
              ) : null}
              {detailClient.website ? (
                <DetailRow
                  icon="globe"
                  label="Website"
                  value={detailClient.website}
                  isDark={isDark}
                  onPress={() => openWebsite(detailClient.website)}
                />
              ) : null}
              <DetailRow
                icon="map-pin"
                label="Location"
                value={fullAddress || `${detailClient.city}, ${detailClient.state}`}
                isDark={isDark}
              />
              <DetailRow
                icon="calendar"
                label="Registered"
                value={formatClientDate(detailClient.createdAt)}
                isDark={isDark}
              />
            </View>

            {/* Linked Portal User if present */}
            {detailClient.user ? (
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
                  LINKED PORTAL ACCOUNT
                </Text>
                {detailClient.user.username ? (
                  <DetailRow
                    icon="at-sign"
                    label="Username"
                    value={detailClient.user.username}
                    isDark={isDark}
                  />
                ) : null}
                {detailClient.user.email ? (
                  <DetailRow
                    icon="user-check"
                    label="Account Email"
                    value={detailClient.user.email}
                    isDark={isDark}
                  />
                ) : null}
              </View>
            ) : null}

            {/* GST Profiles Section */}
            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.gstHeaderRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#a3a3a3' : '#64748b', marginBottom: 0 },
                  ]}
                >
                  GST PROFILES ({gstProfiles.length})
                </Text>
                {loadingExtra ? (
                  <ActivityIndicator size="small" color={Brand.orange} />
                ) : null}
              </View>

              {gstProfiles.length === 0 ? (
                <Text
                  style={[
                    styles.noGstText,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  No GST profiles attached to this client.
                </Text>
              ) : (
                gstProfiles.map((gst, idx) => {
                  const key = gst.id || String(idx);
                  const pwOpen = Boolean(revealedPasswords[key]);
                  return (
                    <View
                      key={key}
                      style={[
                        styles.gstItemCard,
                        {
                          backgroundColor: isDark ? '#1b1b1b' : '#ffffff',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                    >
                      <View style={styles.gstTopRow}>
                        <Text
                          style={[styles.gstinText, { color: Brand.orange }]}
                        >
                          {gst.gstin}
                        </Text>
                        {gst.state ? (
                          <Text
                            style={[
                              styles.gstStateTag,
                              {
                                color: isDark ? '#d4d4d4' : '#475569',
                                backgroundColor: isDark ? '#262626' : '#f1f5f9',
                              },
                            ]}
                          >
                            {gst.state}
                          </Text>
                        ) : null}
                      </View>

                      {gst.legalName ? (
                        <Text
                          style={[
                            styles.gstMetaLine,
                            { color: isDark ? '#e5e5e5' : '#1e293b' },
                          ]}
                        >
                          Legal: {gst.legalName}
                        </Text>
                      ) : null}
                      {gst.tradeName ? (
                        <Text
                          style={[
                            styles.gstMetaLine,
                            { color: isDark ? '#a3a3a3' : '#475569' },
                          ]}
                        >
                          Trade: {gst.tradeName}
                        </Text>
                      ) : null}
                      {gst.registrationDate ? (
                        <Text
                          style={[
                            styles.gstMetaLine,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Reg. Date: {formatClientDate(gst.registrationDate)}
                        </Text>
                      ) : null}
                      {gst.portalUsername ? (
                        <Text
                          style={[
                            styles.gstMetaLine,
                            { color: isDark ? '#a3a3a3' : '#475569' },
                          ]}
                        >
                          Portal User: {gst.portalUsername}
                        </Text>
                      ) : null}
                      {gst.portalPassword ? (
                        <View style={styles.pwRow}>
                          <Text
                            style={[
                              styles.gstMetaLine,
                              {
                                color: isDark ? '#a3a3a3' : '#475569',
                                flex: 1,
                              },
                            ]}
                          >
                            Password: {pwOpen ? gst.portalPassword : '••••••••'}
                          </Text>
                          <TouchableOpacity
                            onPress={() => {
                              hapticFeedback.selection();
                              setRevealedPasswords((prev) => ({
                                ...prev,
                                [key]: !prev[key],
                              }));
                            }}
                            style={styles.pwToggleBtn}
                          >
                            <Feather
                              name={pwOpen ? 'eye-off' : 'eye'}
                              size={14}
                              color={Brand.orange}
                            />
                            <Text style={styles.pwToggleText}>
                              {pwOpen ? 'Hide' : 'Show'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* Bottom Actions */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            {canEdit ? (
              <TouchableOpacity
                style={[
                  styles.statusToggleBtn,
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
                  onToggleStatus(detailClient);
                }}
              >
                <Feather
                  name={isActive ? 'user-x' : 'user-check'}
                  size={15}
                  color={isActive ? '#ef4444' : '#10b981'}
                />
                <Text
                  style={[
                    styles.statusToggleText,
                    { color: isActive ? '#ef4444' : '#10b981' },
                  ]}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </TouchableOpacity>
            ) : null}

            {canDelete ? (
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
                  onDelete(detailClient);
                }}
                accessibilityLabel="Delete client"
              >
                <Feather name="trash-2" size={16} color="#ef4444" />
              </TouchableOpacity>
            ) : null}

            {canEdit ? (
              <TouchableOpacity
                style={styles.editPrimaryBtn}
                onPress={() => {
                  hapticFeedback.selection();
                  closeWithAnimation();
                  onEdit(detailClient);
                }}
                activeOpacity={0.85}
              >
                <Feather name="edit-2" size={15} color="#ffffff" />
                <Text style={styles.editPrimaryText}>Edit Client</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.editPrimaryBtn}
                onPress={closeWithAnimation}
                activeOpacity={0.85}
              >
                <Text style={styles.editPrimaryText}>Close</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

interface DetailRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  isDark: boolean;
  onPress?: () => void;
}

const DetailRow: React.FC<DetailRowProps> = ({
  icon,
  label,
  value,
  isDark,
  onPress,
}) => (
  <TouchableOpacity
    disabled={!onPress}
    onPress={onPress}
    activeOpacity={0.7}
    style={styles.detailRow}
  >
    <Feather
      name={icon}
      size={14}
      color={onPress ? Brand.orange : isDark ? '#737373' : '#64748b'}
      style={styles.detailIcon}
    />
    <View style={styles.detailTextCol}>
      <Text
        style={[
          styles.detailLabel,
          { color: isDark ? '#737373' : '#64748b' },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.detailValue,
          {
            color: onPress ? Brand.orange : isDark ? '#f5f5f5' : '#0f172a',
          },
        ]}
      >
        {value}
      </Text>
    </View>
  </TouchableOpacity>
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
  idPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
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
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickActionText: {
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
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  detailIcon: {
    marginTop: 2,
  },
  detailTextCol: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 1,
  },
  gstHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noGstText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  gstItemCard: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  gstTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  gstinText: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  gstStateTag: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  gstMetaLine: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  pwRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  pwToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pwToggleText: {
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
  statusToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusToggleText: {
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

