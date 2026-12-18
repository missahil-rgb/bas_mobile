// Breadcrumb: bas_mobile/src/components/admin/gst/AdminGstCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  GstProfileRecord,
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
  const isDeleted = Boolean(profile.deletedAt) || profile.isActive === false;
  const statusTheme = getGstStatusTheme(profile.isActive, isDeleted);
  const hasPassword = Boolean(profile.portalPassword);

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
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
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

        {statusTheme ? (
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
        ) : null}
      </View>

      {/* Plain-text GSTIN & Portal Username rows (Trade/Legal shown in detail modal) */}
      <View style={styles.gstInfoBlock}>
        <View style={styles.gstInfoTopRow}>
          <Text
            style={[
              styles.gstInfoLabel,
              styles.gstInfoTopText,
              { color: isDark ? '#a8a29e' : '#64748b' },
            ]}
            numberOfLines={1}
          >
            GSTIN -{' '}
            <Text
              style={[
                styles.gstInfoValue,
                { color: isDark ? '#f5f5f4' : '#0f172a' },
              ]}
            >
              {profile.gstin}
            </Text>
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

        <Text
          style={[
            styles.gstInfoLabel,
            { color: isDark ? '#a8a29e' : '#64748b' },
          ]}
          numberOfLines={1}
        >
          PORTAL USERNAME -{' '}
          <Text
            style={[
              styles.gstInfoValue,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
          >
            {profile.portalUsername || '—'}
          </Text>
        </Text>
      </View>

      {/* Bottom Action Row: ONLY Edit & Delete (Reg. Date & full details appear on card tap) */}
      {!isDeleted && (onEdit || onDelete) ? (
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
          {onEdit ? (
            <TouchableOpacity
              style={[
                styles.editPillBtn,
                {
                  backgroundColor: isDark
                    ? primaryAlpha(0.12)
                    : Brand.orangeBg,
                  borderColor: isDark
                    ? primaryAlpha(0.30)
                    : Brand.orangeBorder,
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onEdit();
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Feather name="edit-2" size={12} color={Brand.orange} />
              <Text style={[styles.editPillText, { color: Brand.orange }]}>
                Edit
              </Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}

          {onDelete ? (
            <TouchableOpacity
              style={[
                styles.deletePillBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.35)'
                    : '#fecaca',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onDelete();
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Feather name="trash-2" size={12} color="#ef4444" />
              <Text style={styles.deletePillText}>Delete</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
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
  gstInfoBlock: {
    gap: 4,
    marginBottom: 10,
  },
  gstInfoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gstInfoTopText: {
    flex: 1,
  },
  gstInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  gstInfoValue: {
    fontSize: 12,
    fontWeight: '700',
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
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    gap: 8,
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  editPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  deletePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  deletePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ef4444',
  },
});
