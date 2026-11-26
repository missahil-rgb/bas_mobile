// Breadcrumb: bas_mobile/src/components/admin/users/AdminRoleCard.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { RoleDefinition } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminRoleCardProps {
  role: RoleDefinition;
  onEditPermissions: (role: RoleDefinition) => void;
  onDeleteRole?: (role: RoleDefinition) => void;
}

export const AdminRoleCard: React.FC<AdminRoleCardProps> = ({
  role,
  onEditPermissions,
  onDeleteRole,
}) => {
  const { isDark } = useTheme();

  const group = (role.portalGroup || 'Staff').toLowerCase();
  const isAdministration = group.includes('admin');
  const isStaff = group.includes('staff') || group.includes('employee');
  const isConsumer = group.includes('consumer') || group.includes('client');

  const groupColor = isAdministration
    ? '#8b5cf6'
    : isStaff
      ? '#10b981'
      : isConsumer
        ? '#3b82f6'
        : '#64748b';

  const groupBg = isDark
    ? isAdministration
      ? 'rgba(139, 92, 246, 0.15)'
      : isStaff
        ? 'rgba(16, 185, 129, 0.15)'
        : isConsumer
          ? 'rgba(59, 130, 246, 0.15)'
          : '#1f1f1f'
    : isAdministration
      ? '#f5f3ff'
      : isStaff
        ? '#ecfdf5'
        : isConsumer
          ? '#eff6ff'
          : '#f1f5f9';

  const isSystemRole = ['admin', 'superadmin', 'staff', 'client'].includes(
    role.name.toLowerCase()
  );

  const caps = role.capabilities || [];
  const previewCaps = caps.slice(0, 3);
  const remainingCaps = caps.length - previewCaps.length;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Header: Portal Group Tag + System Badge + Role Title */}
      <View style={styles.topRow}>
        <View style={styles.titleCol}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.groupTag,
                { backgroundColor: groupBg, borderColor: groupColor + '40' },
              ]}
            >
              <Feather name="layers" size={10} color={groupColor} />
              <Text style={[styles.groupTagText, { color: groupColor }]}>
                {(role.portalGroup || 'Staff').toUpperCase()}
              </Text>
            </View>

            {isSystemRole && (
              <View
                style={[
                  styles.systemTag,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.systemTagText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  SYSTEM
                </Text>
              </View>
            )}
          </View>

          <Text
            style={[
              styles.roleName,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {role.name}
          </Text>
        </View>

        <View style={styles.statsSummary}>
          <View style={styles.statChip}>
            <Feather name="shield" size={11} color={groupColor} />
            <Text style={[styles.statChipText, { color: isDark ? '#d4d4d4' : '#334155' }]}>
              {caps.length} Caps
            </Text>
          </View>
        </View>
      </View>

      {/* Description */}
      <Text
        style={[
          styles.descText,
          { color: isDark ? '#a3a3a3' : '#64748b' },
        ]}
        numberOfLines={2}
      >
        {role.description || 'Standard role configuration with default permissions.'}
      </Text>

      {/* Capabilities Preview Chips */}
      {caps.length > 0 && (
        <View style={styles.capsRow}>
          {previewCaps.map((c, i) => (
            <View
              key={i}
              style={[
                styles.capChip,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.capChipText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
                numberOfLines={1}
              >
                {c}
              </Text>
            </View>
          ))}
          {remainingCaps > 0 && (
            <View
              style={[
                styles.capChip,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text style={[styles.capChipText, { color: Brand.orange }]}>
                +{remainingCaps} more
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Bottom Action Row */}
      <View
        style={[
          styles.actionRow,
          {
            borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.permissionsBtn,
            { backgroundColor: isDark ? '#1c1c1c' : '#f8fafc' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onEditPermissions(role);
          }}
          activeOpacity={0.7}
        >
          <Feather name="sliders" size={13} color={Brand.orange} />
          <Text style={styles.permissionsBtnText}>Configure Permissions</Text>
        </TouchableOpacity>

        {!isSystemRole && onDeleteRole && (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => {
              hapticFeedback.selection();
              onDeleteRole(role);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="trash-2" size={14} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  titleCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  groupTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  groupTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  systemTag: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  systemTagText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  roleName: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  statsSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  descText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  capsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    maxWidth: '48%',
  },
  capChipText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  permissionsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: 12,
    gap: 6,
  },
  permissionsBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
});

