// Breadcrumb: bas_mobile/src/components/admin/parcel/AdminParcelCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  Parcel,
  formatParcelInr,
  getParcelFlowTheme,
  getParcelRelativeTime,
  getReceiverDisplayName,
  getSenderDisplayName,
} from './adminParcelService';

export interface AdminParcelCardProps {
  parcel: Parcel;
  canEdit?: boolean;
  canDelete?: boolean;
  onPress: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const AdminParcelCard: React.FC<AdminParcelCardProps> = ({
  parcel,
  canEdit = true,
  canDelete = true,
  onPress,
  onEdit,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const flowTheme = getParcelFlowTheme(parcel.flow);
  const senderName = getSenderDisplayName(parcel);
  const receiverName = getReceiverDisplayName(parcel);
  const relativeDate = getParcelRelativeTime(parcel.date || parcel.createdAt);
  const isInward = (parcel.flow || '').toUpperCase() === 'INWARD';
  const relevantAddress = isInward
    ? parcel.dispatchAddress
    : parcel.deliveryAddress;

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
      {/* Top Row matching AdminReferralCard */}
      <View style={styles.topRow}>
        <View style={styles.titleSection}>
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
            <Feather name={flowTheme.icon} size={17} color={Brand.orange} />
          </View>

          <View style={styles.titleWrapper}>
            <Text
              style={[
                styles.courierType,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
              numberOfLines={1}
            >
              {parcel.typeOfPost || 'COURIER'}
            </Text>

            <View style={styles.metaSubRow}>
              <Feather
                name="hash"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.trackingText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {parcel.trackingNumber || 'No Tracking ID'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightTopCol}>
          <View
            style={[
              styles.flowBadge,
              {
                backgroundColor: flowTheme.bg,
                borderColor: flowTheme.border,
              },
            ]}
          >
            <Feather
              name={flowTheme.icon}
              size={10}
              color={flowTheme.color}
              style={{ marginRight: 3 }}
            />
            <Text style={[styles.flowBadgeText, { color: flowTheme.color }]}>
              {flowTheme.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Sender -> Receiver Pill Box matching AdminReferralCard */}
      <View
        style={[
          styles.partiesBox,
          {
            backgroundColor: isDark ? '#1c1917' : '#f8fafc',
            borderColor: isDark ? '#292524' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.partyLine}>
          <Text
            style={[
              styles.partyRole,
              { color: isDark ? '#a8a29e' : '#64748b' },
            ]}
          >
            From
          </Text>
          <Text
            style={[
              styles.partyValue,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {senderName}
          </Text>
        </View>

        <Feather
          name="arrow-right"
          size={12}
          color={Brand.orange}
          style={{ marginHorizontal: 6 }}
        />

        <View style={styles.partyLine}>
          <Text
            style={[
              styles.partyRole,
              { color: isDark ? '#a8a29e' : '#64748b' },
            ]}
          >
            To
          </Text>
          <Text
            style={[
              styles.partyValue,
              { color: isDark ? '#f5f5f4' : '#0f172a' },
            ]}
            numberOfLines={1}
          >
            {receiverName}
          </Text>
        </View>
      </View>

      {/* Purpose Snippet */}
      {parcel.purpose ? (
        <Text
          style={[
            styles.purposeSnippet,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          "{parcel.purpose}"
        </Text>
      ) : null}

      {/* Bottom Meta Row: Cost, Address Indicator, Relative Date & Actions */}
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
        <View style={styles.metaLeftGroup}>
          <View
            style={[
              styles.costPill,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5',
              },
            ]}
          >
            <Text
              style={[
                styles.costText,
                { color: isDark ? '#34d399' : '#047857' },
              ]}
            >
              {formatParcelInr(parcel.cost)}
            </Text>
          </View>

          {relevantAddress ? (
            <View style={styles.metaItem}>
              <Feather
                name="map-pin"
                size={10}
                color={isDark ? '#737373' : '#94a3b8'}
              />
              <Text
                style={[
                  styles.metaText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {relevantAddress}
              </Text>
            </View>
          ) : null}

          <View style={styles.metaItem}>
            <Feather
              name="clock"
              size={10}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.metaText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              {relativeDate}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionGroup}>
          {canEdit && onEdit ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onEdit();
              }}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="edit-2"
                size={12}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          ) : null}

          {canDelete && onDelete ? (
            <TouchableOpacity
              style={[
                styles.iconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onDelete();
              }}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="trash-2" size={12} color="#ef4444" />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[styles.detailsBtn, { backgroundColor: Brand.orange }]}
            onPress={() => {
              hapticFeedback.selection();
              onPress();
            }}
            activeOpacity={0.82}
          >
            <Text style={styles.detailsBtnText}>Details</Text>
          </TouchableOpacity>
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
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleWrapper: {
    flex: 1,
  },
  courierType: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  metaSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  trackingText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rightTopCol: {
    alignItems: 'flex-end',
  },
  flowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  flowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  partiesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  partyLine: {
    flex: 1,
    minWidth: 0,
  },
  partyRole: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  partyValue: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  purposeSnippet: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  metaLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  costPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  costText: {
    fontSize: 11,
    fontWeight: '800',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: 110,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionGroup: {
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
  detailsBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});

