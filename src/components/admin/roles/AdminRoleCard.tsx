// Breadcrumb: bas_mobile/src/components/admin/roles/AdminRoleCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { RoleDefinition, adminRoleService } from './adminRoleService';

export interface AdminRoleCardProps {
  role: RoleDefinition;
  onPress: () => void;
  onConfigurePermissions: () => void;
  onDelete?: () => void;
}

export const AdminRoleCard: React.FC<AdminRoleCardProps> = ({
  role,
  onPress,
  onConfigurePermissions,
  onDelete,
}) => {
  const { isDark } = useTheme();
  const portalTheme = adminRoleService.getPortalTheme(role.portalGroup, isDark);

  const capCount = role.roleCaps?.length || 0;
  const userCount = Number(role._count?.userRoles ?? 0);
  const previewCaps = (role.roleCaps || []).slice(0, 3);
  const extraCount = Math.max(0, capCount - 3);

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
      {/* Top Row: Portal Icon + Role Name + Portal Badge */}
      <View style={styles.topRow}>
        <View style={styles.nameSection}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: portalTheme.iconBg },
            ]}
          >
            <Feather
              name={portalTheme.icon}
              size={16}
              color={portalTheme.iconColor}
            />
          </View>

          <View style={styles.nameWrapper}>
            <View style={styles.titleLine}>
              <Text
                style={[
                  styles.roleName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {role.name}
              </Text>

              {role.isSystem ? (
                <View
                  style={[
                    styles.systemPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.14)'
                        : '#fffbeb',
                      borderColor: isDark
                        ? 'rgba(245, 158, 11, 0.32)'
                        : '#fde68a',
                    },
                  ]}
                >
                  <Feather name="lock" size={9} color="#f59e0b" />
                  <Text style={styles.systemPillText}>SYSTEM</Text>
                </View>
              ) : null}

              {!role.isActive ? (
                <View
                  style={[
                    styles.inactivePill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.3)'
                        : '#fecaca',
                    },
                  ]}
                >
                  <Text style={styles.inactivePillText}>INACTIVE</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.subMetaRow}>
              <Text
                style={[
                  styles.subMetaText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
                numberOfLines={1}
              >
                {userCount} {userCount === 1 ? 'member' : 'members'} •{' '}
                {capCount} {capCount === 1 ? 'permission' : 'permissions'}
              </Text>
            </View>
          </View>
        </View>

        {/* Right Portal Group Pill */}
        <View
          style={[
            styles.portalBadge,
            {
              backgroundColor: portalTheme.badgeBg,
              borderColor: portalTheme.badgeBorder,
            },
          ]}
        >
          <View
            style={[styles.portalDot, { backgroundColor: portalTheme.dotColor }]}
          />
          <Text style={[styles.portalText, { color: portalTheme.badgeText }]}>
            {portalTheme.label}
          </Text>
        </View>
      </View>

      {/* Role Description */}
      <Text
        style={[
          styles.descriptionText,
          { color: isDark ? '#a3a3a3' : '#64748b' },
        ]}
        numberOfLines={2}
      >
        {role.description || 'Standard access level definition for system users.'}
      </Text>

      {/* Capabilities Preview Box (tapping opens Permissions matrix) */}
      <TouchableOpacity
        style={[
          styles.capBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
        activeOpacity={0.75}
        onPress={() => {
          hapticFeedback.selection();
          onConfigurePermissions();
        }}
      >
        <View style={styles.capBoxHeader}>
          <View style={styles.capBoxLabelRow}>
            <Feather
              name="lock"
              size={11}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.capBoxHeaderLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              PERMISSIONS
            </Text>
          </View>

          <View
            style={[
              styles.activeCountBadge,
              {
                backgroundColor: isDark ? '#262626' : '#ffffff',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.activeCountText,
                { color: isDark ? '#d4d4d4' : '#475569' },
              ]}
            >
              {capCount} Active
            </Text>
          </View>
        </View>

        {previewCaps.length > 0 ? (
          <View style={styles.capTagsWrap}>
            {previewCaps.map((rc) => (
              <View
                key={rc.capability.id}
                style={[
                  styles.capTag,
                  {
                    backgroundColor: portalTheme.badgeBg,
                    borderColor: portalTheme.badgeBorder,
                  },
                ]}
              >
                <Feather
                  name="check"
                  size={10}
                  color={portalTheme.badgeText}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[styles.capTagText, { color: portalTheme.badgeText }]}
                  numberOfLines={1}
                >
                  {adminRoleService.formatCapLabel(rc.capability.name)}
                </Text>
              </View>
            ))}

            {extraCount > 0 ? (
              <View
                style={[
                  styles.extraTag,
                  {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                    borderColor: isDark ? '#333333' : '#cbd5e1',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.extraTagText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  +{extraCount}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.noCapsRow}>
            <Feather
              name="zap"
              size={12}
              color={isDark ? '#737373' : '#94a3b8'}
            />
            <Text
              style={[
                styles.noCapsText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No active capabilities assigned
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Bottom Action Footer matching AdminReferralCard */}
      <View
        style={[
          styles.footerRow,
          {
            borderTopColor: isDark
              ? 'rgba(255,255,255,0.06)'
              : 'rgba(0,0,0,0.05)',
          },
        ]}
      >
        <View style={styles.leftActions}>
          {onDelete && !role.isSystem ? (
            <TouchableOpacity
              style={[
                styles.deleteIconBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.12)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.28)'
                    : '#fecaca',
                },
              ]}
              onPress={(e) => {
                e.stopPropagation();
                hapticFeedback.selection();
                onDelete();
              }}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="trash-2" size={13} color="#ef4444" />
            </TouchableOpacity>
          ) : null}

          <Text
            style={[
              styles.footerHintText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Tap card for members
          </Text>
        </View>

        <TouchableOpacity
          style={styles.configureBtn}
          onPress={(e) => {
            e.stopPropagation();
            hapticFeedback.selection();
            onConfigurePermissions();
          }}
          activeOpacity={0.82}
        >
          <Feather
            name="settings"
            size={12}
            color="#ffffff"
            style={{ marginRight: 5 }}
          />
          <Text style={styles.configureBtnText}>Configure Access</Text>
        </TouchableOpacity>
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
    gap: 10,
    marginBottom: 8,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameWrapper: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  roleName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  systemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  systemPillText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#f59e0b',
    letterSpacing: 0.4,
  },
  inactivePill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  inactivePillText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#ef4444',
    letterSpacing: 0.4,
  },
  subMetaRow: {
    marginTop: 2,
  },
  subMetaText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  portalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  portalDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  portalText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  descriptionText: {
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    marginBottom: 10,
  },
  capBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
  capBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  capBoxLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  capBoxHeaderLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  activeCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  activeCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
  capTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    maxWidth: '75%',
  },
  capTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  extraTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  extraTagText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  noCapsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  noCapsText: {
    fontSize: 11.5,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  configureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  configureBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
});

