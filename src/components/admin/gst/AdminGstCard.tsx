// Breadcrumb: bas_mobile/src/components/admin/gst/AdminGstCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  GstProfileRecord,
  formatGstDate,
  getGstClientName,
  getGstStatusTheme,
} from './adminGstService';

export interface AdminGstCardProps {
  profile: GstProfileRecord;
  onPress: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminGstCard: React.FC<AdminGstCardProps> = ({
  profile,
  onPress,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const clientName = getGstClientName(profile);
  const initial = clientName.charAt(0).toUpperCase() || 'G';
  const statusTheme = getGstStatusTheme(profile.isActive);
  const hasPassword = Boolean(profile.portalPassword);
  const phone = profile.contactNumber || profile.client?.phoneNumber;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row matching AdminReferralCard / AdminPaymentCard */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.avatarBox,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.15)'
                  : '#fff7ed',
              },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.nameWrapper}>
            <Text
              style={[
                styles.clientName,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {clientName}
            </Text>

            <View style={styles.subRow}>
              <Feather
                name={profile.state ? 'map-pin' : 'file-text'}
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.subText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {[
                  profile.state || 'India',
                  profile.client?.displayId || '',
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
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
            name={statusTheme.icon}
            size={10}
            color={statusTheme.color}
            style={{ marginRight: 3 }}
          />
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {/* Highlight Pill Row matching AdminReferralCard referrerRow */}
      <View
        style={[
          styles.gstHighlightRow,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <Feather name="hash" size={11} color={Brand.orange} />
        <Text
          style={[
            styles.gstHighlightText,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          <Text
            style={{
              color: isDark ? '#f5f5f4' : '#0f172a',
              fontWeight: '800',
            }}
          >
            {profile.gstin}
          </Text>
          {profile.portalUsername ? ` • ${profile.portalUsername}` : ''}
        </Text>

        <View style={styles.credPill}>
          <Feather
            name={hasPassword ? 'lock' : 'unlock'}
            size={10}
            color={hasPassword ? '#10b981' : '#94a3b8'}
          />
          <Text
            style={[
              styles.credPillText,
              { color: hasPassword ? '#10b981' : '#94a3b8' },
            ]}
          >
            {hasPassword ? 'Saved' : 'No Pass'}
          </Text>
        </View>
      </View>

      {/* Trade / Legal Name Snippet matching AdminReferralCard notesSnippet */}
      {profile.tradeName || profile.legalName ? (
        <Text
          style={[
            styles.snippetText,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          {profile.tradeName
            ? `Trade: "${profile.tradeName}"`
            : `Legal: "${profile.legalName}"`}
        </Text>
      ) : null}

      {/* Bottom Meta Row matching AdminReferralCard / AdminPaymentCard */}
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
        <View style={styles.leftMeta}>
          <View style={styles.metaItem}>
            <Feather
              name="calendar"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {profile.registrationDate
                ? `Reg ${formatGstDate(profile.registrationDate)}`
                : formatGstDate(profile.createdAt)}
            </Text>
          </View>
        </View>

        <View style={styles.actionButtonGroup}>
          {phone ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                Linking.openURL(`tel:${phone}`).catch(() => {});
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="phone"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          ) : null}

          {onEdit ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onEdit();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="edit-2"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          ) : null}

          {onDelete ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onDelete();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="trash-2" size={12} color="#ef4444" />
            </TouchableOpacity>
          ) : null}

          <View style={styles.manageChip}>
            <Text style={styles.manageChipText}>Details</Text>
            <Feather name="chevron-right" size={12} color="#ffffff" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  nameWrapper: {
    flex: 1,
  },
  clientName: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subText: {
    fontSize: 11,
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
    fontSize: 10.5,
    fontWeight: '800',
  },
  gstHighlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  gstHighlightText: {
    fontSize: 12,
    flex: 1,
    fontWeight: '500',
  },
  credPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  credPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  snippetText: {
    fontSize: 11.5,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    gap: 8,
  },
  leftMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Brand.orange,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  manageChipText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});
