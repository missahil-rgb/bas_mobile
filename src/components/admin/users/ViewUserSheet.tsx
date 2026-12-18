// Breadcrumb: bas_mobile/src/components/admin/users/ViewUserSheet.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { AdminUser, RoleDefinition } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';
import { buildFileUrl } from '../../../utils/fileHelper';

export interface ViewUserSheetProps {
  visible: boolean;
  user: AdminUser | null;
  rolesList: RoleDefinition[];
  apiUrl?: string;
  onClose: () => void;
  onEdit: (user: AdminUser) => void;
  onResetPassword: (user: AdminUser) => void;
}

export const ViewUserSheet: React.FC<ViewUserSheetProps> = ({
  visible,
  user,
  rolesList,
  apiUrl,
  onClose,
  onEdit,
  onResetPassword,
}) => {
  const { isDark } = useTheme();
  const [avatarError, setAvatarError] = React.useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  const employeeFullName = user?.employee
    ? [user.employee.firstName, user.employee.lastName].filter(Boolean).join(' ').trim()
    : null;

  const clientFullName = user?.client
    ? user.client.companyName || user.client.name
    : null;

  const displayName =
    employeeFullName ||
    clientFullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
    user?.username ||
    'User Account';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

  const rawPicture =
    user?.profilePicture ||
    (user?.employee as any)?.profilePicture ||
    (user as any)?.avatar;

  const avatarUrl = React.useMemo(() => {
    if (!rawPicture || avatarError) return null;
    if (rawPicture.startsWith('http://') || rawPicture.startsWith('https://')) {
      return rawPicture;
    }
    return apiUrl ? buildFileUrl(rawPicture, apiUrl) : null;
  }, [rawPicture, apiUrl, avatarError]);

  if (!user) return null;

  const assignedRoleNames = user.roles || [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Sheet Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handle, { backgroundColor: isDark ? '#333333' : '#cbd5e1' }]} />
          </View>

          {/* Modal Navbar */}
          <View style={[styles.navRow, { borderBottomColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <View style={styles.navTitleWrap}>
              <View
                style={[
                  styles.navTag,
                  {
                    backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                  },
                ]}
              >
                <Feather name="user" size={12} color="#3b82f6" />
                <Text style={styles.navTagText}>ACCOUNT OVERVIEW</Text>
              </View>
              <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                {displayName}
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={18} color={isDark ? '#d4d4d4' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Sheet Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Top Profile Card */}
            <View
              style={[
                styles.profileBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.avatarWrap}>
                {avatarUrl && !avatarError ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    style={styles.avatarImg}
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

              <View style={styles.profileMeta}>
                <View style={styles.profileHeaderRow}>
                  <Text style={[styles.profileFullName, { color: isDark ? '#ffffff' : '#0f172a' }]} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <View
                    style={[
                      styles.statusPill,
                      user.isActive
                        ? {
                            backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
                            borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
                          }
                        : {
                            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
                            borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                          },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: user.isActive ? '#10b981' : '#ef4444' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: user.isActive ? '#10b981' : '#ef4444' },
                      ]}
                    >
                      {user.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.profileHandle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  @{user.username}
                </Text>
                <Text style={[styles.profileEmail, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {user.email}
                </Text>

                {user.createdAt && (
                  <Text style={[styles.createdAtText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                    Created on {new Date(user.createdAt).toLocaleDateString()}
                  </Text>
                )}
              </View>
            </View>

            {/* SECTION 1: LINKED ENTITY */}
            <View style={styles.sectionHeader}>
              <View style={[styles.accentBar, { backgroundColor: '#3b82f6' }]} />
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                LINKED PROFILE RECORD
              </Text>
            </View>

            {user.employee ? (
              <View
                style={[
                  styles.entityCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="briefcase" size={16} color={Brand.orange} />
                <View style={styles.entityCol}>
                  <Text style={[styles.entityTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Staff Member: {user.employee.firstName} {user.employee.lastName}
                  </Text>
                  <Text style={[styles.entitySub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    {user.employee.designation || 'Staff Designation'} •{' '}
                    {user.employee.department || 'Department Unassigned'}
                  </Text>
                </View>
              </View>
            ) : user.client ? (
              <View
                style={[
                  styles.entityCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="globe" size={16} color="#3b82f6" />
                <View style={styles.entityCol}>
                  <Text style={[styles.entityTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Client Entity: {user.client.companyName || user.client.name}
                  </Text>
                  <Text style={[styles.entitySub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    Contact Person: {user.client.name || 'N/A'}
                  </Text>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.entityCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="info" size={16} color={isDark ? '#737373' : '#94a3b8'} />
                <View style={styles.entityCol}>
                  <Text style={[styles.entityTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                    Standalone Account
                  </Text>
                  <Text style={[styles.entitySub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                    This account is not linked to any Employee or Client record.
                  </Text>
                </View>
              </View>
            )}

            {/* SECTION 2: ASSIGNED ROLES */}
            <View style={styles.sectionHeader}>
              <View style={[styles.accentBar, { backgroundColor: '#8b5cf6' }]} />
              <Text style={[styles.sectionTitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                ASSIGNED ROLES ({assignedRoleNames.length})
              </Text>
            </View>

            <View style={styles.rolesRow}>
              {assignedRoleNames.length > 0 ? (
                assignedRoleNames.map((roleName, i) => (
                  <View
                    key={i}
                    style={[
                      styles.roleChip,
                      {
                        backgroundColor: isDark ? 'rgba(139, 92, 246, 0.15)' : '#f5f3ff',
                        borderColor: isDark ? 'rgba(139, 92, 246, 0.3)' : '#ddd6fe',
                      },
                    ]}
                  >
                    <Feather name="shield" size={12} color="#8b5cf6" />
                    <Text style={styles.roleChipText}>{roleName}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.noneText, { color: isDark ? '#737373' : '#94a3b8' }]}>
                  No roles assigned to this account.
                </Text>
              )}
            </View>
          </ScrollView>

          {/* Sticky Bottom Actions */}
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.actionBtnSecondary,
                {
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                setTimeout(() => onResetPassword(user), 250);
              }}
              activeOpacity={0.7}
            >
              <Feather name="key" size={14} color="#3b82f6" />
              <Text style={[styles.actionBtnTextSec, { color: '#3b82f6' }]}>Reset Password</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, { backgroundColor: Brand.orange }]}
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                setTimeout(() => onEdit(user), 250);
              }}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={14} color="#ffffff" />
              <Text style={styles.actionBtnTextPri}>Edit Account</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    height: '85%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navTitleWrap: {
    gap: 3,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    gap: 4,
  },
  navTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#3b82f6',
    letterSpacing: 0.5,
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 30,
  },
  profileBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    alignItems: 'center',
  },
  avatarWrap: {
    width: 52,
    height: 52,
  },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  initialsBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 18,
    fontWeight: '800',
    color: Brand.orange,
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileFullName: {
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  profileHandle: {
    fontSize: 12,
    fontWeight: '600',
  },
  profileEmail: {
    fontSize: 12,
    fontWeight: '500',
  },
  createdAtText: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  accentBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  entityCol: {
    flex: 1,
    gap: 2,
  },
  entityTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  entitySub: {
    fontSize: 11.5,
  },
  rolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8b5cf6',
  },
  capsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  capItemText: {
    fontSize: 11,
    fontWeight: '600',
  },
  noneText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    borderTopWidth: 1,
  },
  actionBtnSecondary: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnTextSec: {
    fontSize: 13,
    fontWeight: '700',
  },
  actionBtnPrimary: {
    flex: 1.2,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnTextPri: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});
