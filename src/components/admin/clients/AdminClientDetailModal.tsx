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
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  ClientRecord,
  adminClientService,
  formatClientDateTime,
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
  onEdit?: (client: ClientRecord) => void;
  onToggleStatus?: (client: ClientRecord) => void;
  onDelete: (client: ClientRecord) => void;
}

export const AdminClientDetailModal: React.FC<AdminClientDetailModalProps> = ({
  visible,
  client,
  apiUrl,
  token,
  canDelete = true,
  onClose,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const [detailClient, setDetailClient] = useState<ClientRecord | null>(client);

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

    if (!apiUrl || !token || !client.id) return;
    let active = true;

    adminClientService
      .getClientById(apiUrl, token, client.id)
      .then((freshClient) => {
        if (active && freshClient) {
          setDetailClient((prev) => ({ ...(prev || client), ...freshClient }));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [visible, client, apiUrl, token]);

  if (!detailClient) return null;

  const displayTitle = getClientDisplayTitle(detailClient);
  const fullName = getClientFullName(detailClient);
  const statusTheme = getClientStatusTheme(detailClient.clientStatus);
  const levelTheme = getClientLevelTheme(detailClient.clientlevel);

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
                value={detailClient.phoneNumber || '—'}
                isDark={isDark}
              />
              {detailClient.alternatePhoneNumber ? (
                <DetailRow
                  icon="phone-forwarded"
                  label="Alternate Phone"
                  value={detailClient.alternatePhoneNumber}
                  isDark={isDark}
                />
              ) : null}
              {detailClient.emailId ? (
                <DetailRow
                  icon="mail"
                  label="Primary Email"
                  value={detailClient.emailId}
                  isDark={isDark}
                />
              ) : null}
              {detailClient.alternateEmailId ? (
                <DetailRow
                  icon="inbox"
                  label="Alternate Email"
                  value={detailClient.alternateEmailId}
                  isDark={isDark}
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
                label="Address"
                value={
                  fullAddress ||
                  [detailClient.city, detailClient.state].filter(Boolean).join(', ') ||
                  '—'
                }
                isDark={isDark}
              />
              <DetailRow
                icon="calendar"
                label="Registered"
                value={formatClientDateTime(detailClient.createdAt)}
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
          </ScrollView>

          {/* Bottom Action */}
          {canDelete ? (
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
                  styles.deletePrimaryBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  onDelete(detailClient);
                }}
                activeOpacity={0.85}
                accessibilityLabel="Delete client"
              >
                <Feather name="trash-2" size={16} color="#ef4444" />
                <Text style={styles.deletePrimaryText}>Delete Client</Text>
              </TouchableOpacity>
            </View>
          ) : null}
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
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  deletePrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deletePrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ef4444',
  },
});

