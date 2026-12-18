// Breadcrumb: bas_mobile/src/components/admin/roles/AdminAssignUserRolesModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminUserRoleItem,
  RoleDefinition,
  adminRoleService,
} from './adminRoleService';
import { RoleUserAvatar } from './RoleUserAvatar';

export interface AdminAssignUserRolesModalProps {
  visible: boolean;
  user: AdminUserRoleItem | null;
  roles: RoleDefinition[];
  portalGroups: string[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

export const AdminAssignUserRolesModal: React.FC<
  AdminAssignUserRolesModalProps
> = ({
  visible,
  user,
  roles,
  portalGroups,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [roleSearch, setRoleSearch] = useState('');
  const [saving, setSaving] = useState(false);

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
    if (visible && user) {
      const userRoleNames = user.roles || [];
      const ids = roles
        .filter((r) => userRoleNames.includes(r.name))
        .map((r) => r.id);
      setSelectedRoleIds(ids);
      setRoleSearch('');
    }
  }, [visible, user, roles]);

  const activeAssignableRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return roles.filter((r) => {
      if (!r.isActive) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.portalGroup || '').toLowerCase().includes(q)
      );
    });
  }, [roles, roleSearch]);

  const effectiveGroups = useMemo(() => {
    const base =
      portalGroups.length > 0
        ? portalGroups
        : adminRoleService.getDefaultPortalGroups();
    const extras = Array.from(
      new Set(
        activeAssignableRoles
          .map((r) => r.portalGroup)
          .filter((g) => g && !base.some((b) => b.toLowerCase() === g.toLowerCase()))
      )
    );
    return [...base, ...extras];
  }, [portalGroups, activeAssignableRoles]);

  const toggleUserRole = (roleId: string) => {
    hapticFeedback.selection();
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId]
    );
  };

  const handleSave = async () => {
    if (!user || !apiUrl || !token || saving) return;
    if (selectedRoleIds.length === 0) {
      Alert.alert(
        'Role Required',
        'Please select at least one role for this user.'
      );
      return;
    }

    setSaving(true);
    try {
      await adminRoleService.assignRolesToUser(
        apiUrl,
        token,
        user.id,
        selectedRoleIds
      );
      await onSuccess();
      hapticFeedback.success();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Assignment Failed',
        err?.message || 'Failed to update user roles.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();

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
                <RoleUserAvatar
                  profilePicture={user.profilePicture}
                  apiUrl={apiUrl}
                  firstName={user.firstName}
                  lastName={user.lastName}
                  username={user.username}
                  size={40}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Access Control
                  </Text>
                  <Text
                    style={[
                      styles.headerSub,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                    numberOfLines={1}
                  >
                    Manage roles for {fullName || user.username} (@
                    {user.username})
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

          {/* Role Filter Input */}
          <View
            style={[
              styles.searchWrapContainer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#f8fafc',
                borderBottomColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name="search"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
                style={{ marginRight: 8 }}
              />
              <TextInput
                style={[
                  styles.searchInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                placeholder="Filter roles..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={roleSearch}
                onChangeText={setRoleSearch}
                autoCapitalize="none"
              />
              {roleSearch.length > 0 ? (
                <TouchableOpacity onPress={() => setRoleSearch('')}>
                  <Feather
                    name="x-circle"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.scrollContent}
          >
            {effectiveGroups.map((groupKey) => {
              const groupRoles = activeAssignableRoles.filter(
                (r) =>
                  (r.portalGroup || '').toLowerCase() ===
                  groupKey.toLowerCase()
              );
              if (groupRoles.length === 0) return null;
              const pTheme = adminRoleService.getPortalTheme(groupKey, isDark);

              return (
                <View key={groupKey} style={styles.groupSection}>
                  <View style={styles.groupHeaderRow}>
                    <View
                      style={[
                        styles.groupBadge,
                        {
                          backgroundColor: pTheme.badgeBg,
                          borderColor: pTheme.badgeBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.groupBadgeText,
                          { color: pTheme.badgeText },
                        ]}
                      >
                        {groupKey}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.groupDivider,
                        {
                          backgroundColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.groupRolesList}>
                    {groupRoles.map((role) => {
                      const isSelected = selectedRoleIds.includes(role.id);
                      return (
                        <TouchableOpacity
                          key={role.id}
                          onPress={() => toggleUserRole(role.id)}
                          activeOpacity={0.78}
                          style={[
                            styles.roleOptionCard,
                            {
                              backgroundColor: isSelected
                                ? isDark
                                  ? primaryAlpha(0.12)
                                  : Brand.orangeBg
                                : isDark
                                ? '#1a1a1a'
                                : '#ffffff',
                              borderColor: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.checkboxBox,
                              {
                                backgroundColor: isSelected
                                  ? Brand.orange
                                  : isDark
                                  ? '#141414'
                                  : '#f8fafc',
                                borderColor: isSelected
                                  ? Brand.orange
                                  : isDark
                                  ? '#404040'
                                  : '#cbd5e1',
                              },
                            ]}
                          >
                            {isSelected ? (
                              <Feather name="check" size={12} color="#ffffff" />
                            ) : null}
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.roleOptionTitle,
                                {
                                  color: isSelected
                                    ? isDark
                                      ? '#ffffff'
                                      : '#9a3412'
                                    : isDark
                                    ? '#e5e5e5'
                                    : '#0f172a',
                                },
                              ]}
                            >
                              {role.name}
                            </Text>
                            <Text
                              style={[
                                styles.roleOptionDesc,
                                { color: isDark ? '#737373' : '#64748b' },
                              ]}
                              numberOfLines={2}
                            >
                              {role.description || 'No description provided.'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.selectedCountText,
                  {
                    color:
                      selectedRoleIds.length === 0
                        ? '#ef4444'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {selectedRoleIds.length} role
                {selectedRoleIds.length === 1 ? '' : 's'} selected
              </Text>
              {selectedRoleIds.length === 0 ? (
                <Text style={styles.minWarningText}>Select at least 1 role</Text>
              ) : null}
            </View>

            <View style={styles.footerBtns}>
              <TouchableOpacity
                onPress={closeWithAnimation}
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
              >
                <Text
                  style={[
                    styles.cancelBtnText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSave}
                disabled={saving || selectedRoleIds.length === 0}
                style={[
                  styles.saveBtn,
                  {
                    opacity: saving || selectedRoleIds.length === 0 ? 0.5 : 1,
                  },
                ]}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="check-circle" size={14} color="#ffffff" />
                )}
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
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
    minHeight: '60%',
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  searchBar: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 24,
  },
  groupSection: {
    gap: 10,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  groupBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  groupBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  groupDivider: {
    flex: 1,
    height: 1,
  },
  groupRolesList: {
    gap: 8,
  },
  roleOptionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  roleOptionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  roleOptionDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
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
  selectedCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  minWarningText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#ef4444',
    marginTop: 1,
  },
  footerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
});

