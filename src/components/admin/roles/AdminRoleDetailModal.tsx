// Breadcrumb: bas_mobile/src/components/admin/roles/AdminRoleDetailModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  RoleDefinition,
  RoleDetail,
  Capability,
  adminRoleService,
} from './adminRoleService';
import { RoleUserAvatar } from './RoleUserAvatar';

export interface AdminRoleDetailModalProps {
  visible: boolean;
  role: RoleDefinition | null;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onConfigurePermissions: (role: RoleDefinition) => void;
  onEditRole: (role: RoleDefinition) => void;
  onDeleteRole: (role: RoleDefinition) => void;
}

export const AdminRoleDetailModal: React.FC<AdminRoleDetailModalProps> = ({
  visible,
  role,
  apiUrl,
  token,
  onClose,
  onConfigurePermissions,
  onEditRole,
  onDeleteRole,
}) => {
  const { isDark } = useTheme();
  const [detail, setDetail] = useState<RoleDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'permissions' | 'users'>('users');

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

  useEffect(() => {
    if (!visible || !role || !apiUrl || !token) {
      setDetail(null);
      return;
    }
    setDetailTab('users');
    setLoading(true);
    adminRoleService
      .getRoleById(apiUrl, token, role.id)
      .then((res) => setDetail(res))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [visible, role, apiUrl, token]);

  const activeRole = detail || role;

  const groupedRoleCaps = useMemo(() => {
    const map: Record<string, Capability[]> = {};
    (activeRole?.roleCaps || []).forEach((rc) => {
      if (!rc?.capability) return;
      const cat = (rc.capability.capabilityCategory || 'UNCATEGORIZED')
        .trim()
        .toUpperCase();
      if (!map[cat]) map[cat] = [];
      map[cat].push(rc.capability);
    });
    return map;
  }, [activeRole]);

  if (!activeRole) return null;

  const portalTheme = adminRoleService.getPortalTheme(
    activeRole.portalGroup,
    isDark
  );
  const assignedUsers = detail?.users || [];
  const capCount = activeRole.roleCaps?.length || 0;
  const memberCount = detail
    ? assignedUsers.length
    : Number(activeRole._count?.userRoles ?? 0);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle + Header */}
          <View {...panResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[
                styles.dragBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
            <View
              style={[
                styles.headerRow,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    { backgroundColor: portalTheme.iconBg },
                  ]}
                >
                  <Feather
                    name={portalTheme.icon}
                    size={18}
                    color={portalTheme.iconColor}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.titleLine}>
                    <Text
                      style={[
                        styles.headerTitle,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {activeRole.name}
                    </Text>
                    {activeRole.isSystem ? (
                      <View
                        style={[
                          styles.systemTag,
                          {
                            backgroundColor: isDark
                              ? 'rgba(245, 158, 11, 0.16)'
                              : '#fffbeb',
                          },
                        ]}
                      >
                        <Feather name="lock" size={9} color="#f59e0b" />
                        <Text style={styles.systemTagText}>SYSTEM</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.headerSub,
                      { color: portalTheme.badgeText },
                    ]}
                  >
                    {portalTheme.label} Portal •{' '}
                    {activeRole.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Description */}
            <View
              style={[
                styles.descBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.descLabel,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                ROLE SUMMARY
              </Text>
              <Text
                style={[
                  styles.descText,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
              >
                {activeRole.description ||
                  'Standard access level definition for system users.'}
              </Text>

              <View style={styles.metaStatsRow}>
                <View style={styles.metaStatChip}>
                  <Feather name="users" size={12} color={Brand.orange} />
                  <Text
                    style={[
                      styles.metaStatText,
                      { color: isDark ? '#e5e5e5' : '#0f172a' },
                    ]}
                  >
                    {memberCount} Assigned Members
                  </Text>
                </View>
                <View style={styles.metaStatChip}>
                  <Feather name="shield" size={12} color="#10b981" />
                  <Text
                    style={[
                      styles.metaStatText,
                      { color: isDark ? '#e5e5e5' : '#0f172a' },
                    ]}
                  >
                    {capCount} Permissions
                  </Text>
                </View>
              </View>
            </View>

            {/* Sub-Tab Toggle: Members vs Capabilities */}
            <View
              style={[
                styles.segmentContainer,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => {
                  hapticFeedback.selection();
                  setDetailTab('users');
                }}
                style={[
                  styles.segmentBtn,
                  detailTab === 'users' && {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                  },
                ]}
              >
                <Feather
                  name="users"
                  size={13}
                  color={
                    detailTab === 'users'
                      ? Brand.orange
                      : isDark
                        ? '#737373'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        detailTab === 'users'
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#737373'
                            : '#64748b',
                    },
                  ]}
                >
                  Assigned Users ({memberCount})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  hapticFeedback.selection();
                  setDetailTab('permissions');
                }}
                style={[
                  styles.segmentBtn,
                  detailTab === 'permissions' && {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                  },
                ]}
              >
                <Feather
                  name="key"
                  size={13}
                  color={
                    detailTab === 'permissions'
                      ? Brand.orange
                      : isDark
                        ? '#737373'
                        : '#64748b'
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        detailTab === 'permissions'
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                            ? '#737373'
                            : '#64748b',
                    },
                  ]}
                >
                  Permissions ({capCount})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Detail Tab Content */}
            {detailTab === 'users' ? (
              loading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" color={Brand.orange} />
                  <Text
                    style={[
                      styles.loadingText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Loading assigned members...
                  </Text>
                </View>
              ) : assignedUsers.length === 0 ? (
                <View
                  style={[
                    styles.emptySectionBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="user-x"
                    size={22}
                    color={isDark ? '#525252' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.emptySectionText,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    No users are currently assigned to this role.
                  </Text>
                </View>
              ) : (
                <View style={styles.usersList}>
                  {assignedUsers.map((u) => {
                    const sessionTheme = adminRoleService.getSessionBadgeTheme(
                      u.activeSessionsCount,
                      isDark
                    );
                    const fullName = `${u.firstName || ''} ${u.lastName || ''
                      }`.trim();

                    return (
                      <View
                        key={u.id}
                        style={[
                          styles.memberRow,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <RoleUserAvatar
                          profilePicture={u.profilePicture}
                          apiUrl={apiUrl}
                          firstName={u.firstName}
                          lastName={u.lastName}
                          username={u.username}
                          size={36}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.memberName,
                              { color: isDark ? '#ffffff' : '#0f172a' },
                            ]}
                            numberOfLines={1}
                          >
                            {fullName || u.username}
                          </Text>
                          <Text
                            style={[
                              styles.memberUsername,
                              { color: isDark ? '#737373' : '#64748b' },
                            ]}
                            numberOfLines={1}
                          >
                            @{u.username}
                            {u.email ? ` • ${u.email}` : ''}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.memberSessionBadge,
                            {
                              backgroundColor: sessionTheme.bg,
                              borderColor: sessionTheme.border,
                            },
                          ]}
                        >
                          <Feather
                            name={sessionTheme.icon}
                            size={10}
                            color={sessionTheme.color}
                            style={{ marginRight: 3 }}
                          />
                          <Text
                            style={[
                              styles.memberSessionText,
                              { color: sessionTheme.color },
                            ]}
                          >
                            {u.activeSessionsCount}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )
            ) : Object.keys(groupedRoleCaps).length === 0 ? (
              <View
                style={[
                  styles.emptySectionBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="shield-off"
                  size={22}
                  color={isDark ? '#525252' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.emptySectionText,
                    { color: isDark ? '#737373' : '#64748b' },
                  ]}
                >
                  This role does not have any permissions granted yet.
                </Text>
              </View>
            ) : (
              <View style={styles.capsGroupsWrap}>
                {Object.entries(groupedRoleCaps).map(([category, caps]) => (
                  <View
                    key={category}
                    style={[
                      styles.capGroupCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.capGroupTitle,
                        { color: isDark ? '#a3a3a3' : '#64748b' },
                      ]}
                    >
                      {category} ({caps.length})
                    </Text>
                    <View style={styles.capTagsRow}>
                      {caps.map((cap) => (
                        <View
                          key={cap.id}
                          style={[
                            styles.capChip,
                            {
                              backgroundColor: isDark
                                ? 'rgba(16, 185, 129, 0.14)'
                                : '#ecfdf5',
                              borderColor: isDark
                                ? 'rgba(16, 185, 129, 0.3)'
                                : '#a7f3d0',
                            },
                          ]}
                        >
                          <Feather
                            name="check"
                            size={10}
                            color="#10b981"
                            style={{ marginRight: 4 }}
                          />
                          <Text
                            style={[
                              styles.capChipText,
                              { color: isDark ? '#6ee7b7' : '#047857' },
                            ]}
                          >
                            {adminRoleService.formatCapLabel(cap.name)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Footer Action Bar */}
          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            {!activeRole.isSystem ? (
              <View style={styles.secondaryActionGroup}>
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    closeWithAnimation();
                    onEditRole(activeRole);
                  }}
                  style={[
                    styles.iconActionBtn,
                    {
                      backgroundColor: isDark ? '#222222' : '#f1f5f9',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="edit-2"
                    size={15}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    closeWithAnimation();
                    onDeleteRole(activeRole);
                  }}
                  style={[
                    styles.iconActionBtn,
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
                  <Feather name="trash-2" size={15} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.lockedHintRow}>
                <Feather name="lock" size={12} color="#f59e0b" />
                <Text style={styles.lockedHintText}>System Role Protected</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                closeWithAnimation();
                onConfigurePermissions(activeRole);
              }}
              style={styles.primaryCtaBtn}
              activeOpacity={0.85}
            >
              <Feather name="settings" size={14} color="#ffffff" />
              <Text style={styles.primaryCtaText}>Configure Access</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '90%',
    minHeight: '55%',
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  headerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  systemTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  systemTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#f59e0b',
  },
  headerSub: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  descBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  descLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  descText: {
    fontSize: 13,
    lineHeight: 18.5,
    fontWeight: '500',
    marginBottom: 10,
  },
  metaStatsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  metaStatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaStatText: {
    fontSize: 12,
    fontWeight: '700',
  },
  segmentContainer: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '800',
  },
  loadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  emptySectionBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptySectionText: {
    fontSize: 12.5,
    textAlign: 'center',
    fontWeight: '500',
  },
  usersList: {
    gap: 8,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 13,
    borderWidth: 1,
  },
  memberName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  memberUsername: {
    fontSize: 11.5,
    marginTop: 1,
  },
  memberSessionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  memberSessionText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  capsGroupsWrap: {
    gap: 10,
  },
  capGroupCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  capGroupTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  capTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  capChipText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  secondaryActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  lockedHintText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#f59e0b',
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryCtaText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

