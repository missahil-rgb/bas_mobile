// Breadcrumb: bas_mobile/src/components/admin/roles/AdminUserRoleCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminUserRoleItem,
  RoleDefinition,
  adminRoleService,
} from './adminRoleService';
import { RoleUserAvatar } from './RoleUserAvatar';

export interface AdminUserRoleCardProps {
  user: AdminUserRoleItem;
  roles: RoleDefinition[];
  apiUrl: string;
  onModifyAccess: () => void;
}

export const AdminUserRoleCard: React.FC<AdminUserRoleCardProps> = ({
  user,
  roles,
  apiUrl,
  onModifyAccess,
}) => {
  const { isDark } = useTheme();
  const fullName =
    user.firstName || user.lastName
      ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
      : user.username;

  const sessionCount = Number(user.activeSessionsCount || 0);
  const sessionTheme = adminRoleService.getSessionBadgeTheme(
    sessionCount,
    isDark
  );

  const joinedDate = user.createdAt ? new Date(user.createdAt) : null;
  const joinedStr =
    joinedDate && !isNaN(joinedDate.getTime())
      ? joinedDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'N/A';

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
        onModifyAccess();
      }}
      activeOpacity={0.78}
    >
      {/* Top Row: Avatar + Identity + Active Session Pill */}
      <View style={styles.topRow}>
        <View style={styles.identitySection}>
          <RoleUserAvatar
            profilePicture={user.profilePicture}
            apiUrl={apiUrl}
            firstName={user.firstName}
            lastName={user.lastName}
            username={user.username}
            size={40}
          />

          <View style={styles.identityTextWrap}>
            <View style={styles.nameLine}>
              <Text
                style={[
                  styles.fullName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {fullName}
              </Text>
              {!user.isActive ? (
                <View
                  style={[
                    styles.inactiveBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                    },
                  ]}
                >
                  <Text style={styles.inactiveText}>INACTIVE</Text>
                </View>
              ) : null}
            </View>

            <Text
              style={[
                styles.usernameText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
              numberOfLines={1}
            >
              @{user.username}
              {user.designation ? ` • ${user.designation}` : ''}
            </Text>
          </View>
        </View>

        {/* Active Sessions Risk Pill (matches web thresholds 0/1/2/3+) */}
        <View
          style={[
            styles.sessionBadge,
            {
              backgroundColor: sessionTheme.bg,
              borderColor: sessionTheme.border,
            },
          ]}
        >
          <Feather
            name={sessionTheme.icon}
            size={11}
            color={sessionTheme.color}
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.sessionText, { color: sessionTheme.color }]}>
            {sessionCount} Active
          </Text>
        </View>
      </View>

      {/* Assigned Roles Container */}
      <View
        style={[
          styles.rolesBox,
          {
            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <Text
          style={[
            styles.rolesBoxTitle,
            { color: isDark ? '#737373' : '#94a3b8' },
          ]}
        >
          ASSIGNED ACCESS ROLES
        </Text>

        {user.roles && user.roles.length > 0 ? (
          <View style={styles.roleTagsRow}>
            {user.roles.map((roleName) => {
              const roleDef = roles.find((r) => r.name === roleName);
              const pTheme = adminRoleService.getPortalTheme(
                roleDef?.portalGroup,
                isDark
              );
              return (
                <View
                  key={roleName}
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor: pTheme.badgeBg,
                      borderColor: pTheme.badgeBorder,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.roleDot,
                      { backgroundColor: pTheme.dotColor },
                    ]}
                  />
                  <Text
                    style={[styles.roleBadgeText, { color: pTheme.badgeText }]}
                    numberOfLines={1}
                  >
                    {roleName}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.noRolesRow}>
            <Feather
              name="alert-circle"
              size={12}
              color={isDark ? '#f87171' : '#ef4444'}
            />
            <Text
              style={[
                styles.noRolesText,
                { color: isDark ? '#fca5a5' : '#b91c1c' },
              ]}
            >
              No roles assigned
            </Text>
          </View>
        )}
      </View>

      {/* Footer: Joined On + Modify Access CTA */}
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
        <View style={styles.joinedRow}>
          <Feather
            name="calendar"
            size={12}
            color={isDark ? '#737373' : '#94a3b8'}
          />
          <Text
            style={[
              styles.joinedText,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            Joined {joinedStr}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.modifyBtn}
          onPress={(e) => {
            e.stopPropagation();
            hapticFeedback.selection();
            onModifyAccess();
          }}
          activeOpacity={0.82}
        >
          <Feather
            name="sliders"
            size={12}
            color="#ffffff"
            style={{ marginRight: 5 }}
          />
          <Text style={styles.modifyBtnText}>Modify Access</Text>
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
    marginBottom: 10,
  },
  identitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  identityTextWrap: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullName: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  inactiveBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  inactiveText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#ef4444',
  },
  usernameText: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  sessionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  sessionText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  rolesBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
  rolesBoxTitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  roleTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  roleDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  roleBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  noRolesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  noRolesText: {
    fontSize: 11.5,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  joinedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  joinedText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  modifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  modifyBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
});

