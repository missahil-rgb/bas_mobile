// Breadcrumb: bas_mobile/src/components/admin/users/AdminUserCard.tsx

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Switch,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { AdminUser } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';
import { buildFileUrl } from '../../../utils/fileHelper';

export interface AdminUserCardProps {
  user: AdminUser;
  apiUrl?: string;
  onView?: (user: AdminUser) => void;
  onEdit: (user: AdminUser) => void;
  onResetPassword: (user: AdminUser) => void;
  onToggleStatus: (user: AdminUser) => void;
}

export const AdminUserCard: React.FC<AdminUserCardProps> = ({
  user,
  apiUrl,
  onView,
  onEdit,
  onResetPassword,
  onToggleStatus,
}) => {
  const { isDark } = useTheme();
  const [avatarError, setAvatarError] = useState(false);

  // Proper Employee Name Display
  const employeeFullName = user.employee
    ? [user.employee.firstName, user.employee.lastName].filter(Boolean).join(' ').trim()
    : null;

  const clientFullName = user.client
    ? user.client.companyName || user.client.name
    : null;

  const displayName =
    employeeFullName ||
    clientFullName ||
    [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
    user.username;

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

  // Avatar Image resolution
  const rawPicture =
    user.profilePicture ||
    (user.employee as any)?.profilePicture ||
    (user as any)?.avatar;

  const avatarUrl = useMemo(() => {
    if (!rawPicture || avatarError) return null;
    if (rawPicture.startsWith('http://') || rawPicture.startsWith('https://')) {
      return rawPicture;
    }
    return apiUrl ? buildFileUrl(rawPicture, apiUrl) : null;
  }, [rawPicture, apiUrl, avatarError]);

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
      {/* Top Header: Avatar + User & Employee Info (Clickable for Detail View) + Inline Status Toggle */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.headerLeftTouchable}
          onPress={() => {
            if (onView) {
              hapticFeedback.selection();
              onView(user);
            }
          }}
          activeOpacity={0.7}
        >
          <View style={styles.avatarWrap}>
            {avatarUrl && !avatarError ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImage}
                onError={() => setAvatarError(true)}
              />
            ) : (
              <View
                style={[
                  styles.initialsBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.15)
                      : Brand.orangeBg,
                    borderColor: isDark
                      ? primaryAlpha(0.3)
                      : Brand.orangeBorder,
                  },
                ]}
              >
                <Text style={styles.initialsText}>{initials}</Text>
              </View>
            )}
          </View>

          <View style={styles.userInfoCol}>
            <View style={styles.nameRow}>
              {/* Proper Employee Name */}
              <Text
                style={[
                  styles.fullName,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                numberOfLines={1}
              >
                {displayName}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={isDark ? '#6b7280' : '#94a3b8'}
                style={{ marginLeft: 3, marginTop: 2 }}
              />
            </View>

            {/* Username & Email Subtitle */}
            <Text
              style={[styles.usernameText, { color: isDark ? '#a3a3a3' : '#64748b' }]}
              numberOfLines={1}
            >
              @{user.username} • {user.email}
            </Text>

            {/* Linked Designation / Department tag if employee */}
            {user.employee && (user.employee.designation || user.employee.department) && (
              <Text
                style={[styles.designationText, { color: isDark ? '#d4d4d4' : '#475569' }]}
                numberOfLines={1}
              >
                {[user.employee.designation, user.employee.department].filter(Boolean).join(' • ')}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Quick Status Toggle Switch */}
        <View style={styles.switchWrap}>
          <Switch
            value={user.isActive}
            onValueChange={() => {
              hapticFeedback.selection();
              onToggleStatus(user);
            }}
            trackColor={{ false: '#334155', true: '#10b981' }}
            thumbColor="#ffffff"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
        </View>
      </View>

      {/* Roles Pill Tags */}
      <View style={styles.rolesRow}>
        {(user.roles || []).length > 0 ? (
          (user.roles || []).map((r, i) => (
            <View
              key={i}
              style={[
                styles.roleBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(139, 92, 246, 0.12)'
                    : '#f5f3ff',
                  borderColor: isDark
                    ? 'rgba(139, 92, 246, 0.25)'
                    : '#ddd6fe',
                },
              ]}
            >
              <Feather name="shield" size={10} color="#8b5cf6" />
              <Text style={styles.roleText}>{r}</Text>
            </View>
          ))
        ) : (
          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <Text
              style={[
                styles.roleText,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              No Roles Assigned
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Action Buttons Row: Edit and Password */}
      <View
        style={[
          styles.actionRow,
          {
            borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9',
          },
        ]}
      >
        {/* Edit Button */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onEdit(user);
          }}
          activeOpacity={0.7}
        >
          <Feather name="edit-2" size={13} color={Brand.orange} />
          <Text style={[styles.actionBtnText, { color: Brand.orange }]}>
            Edit
          </Text>
        </TouchableOpacity>

        <View
          style={[
            styles.actionDivider,
            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
          ]}
        />

        {/* Password Reset Button */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onResetPassword(user);
          }}
          activeOpacity={0.7}
        >
          <Feather name="key" size={13} color="#3b82f6" />
          <Text style={[styles.actionBtnText, { color: '#3b82f6' }]}>
            Password
          </Text>
        </TouchableOpacity>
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeftTouchable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 8,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  initialsBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: Brand.orange,
    fontSize: 15,
    fontWeight: '800',
  },
  userInfoCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fullName: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 6,
  },
  switchWrap: {
    justifyContent: 'center',
  },
  usernameText: {
    fontSize: 12,
    marginTop: 2,
  },
  designationText: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 3,
  },
  rolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#8b5cf6',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionDivider: {
    width: 1,
    height: 18,
  },
});
