// Breadcrumb: bas_mobile/src/components/admin/roles/AdminRoleFormModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { RoleDefinition, adminRoleService } from './adminRoleService';

export interface AdminRoleFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  apiUrl: string;
  token: string | null;
  portalGroups: string[];
  roleToEdit?: RoleDefinition | null;
}

export const AdminRoleFormModal: React.FC<AdminRoleFormModalProps> = ({
  visible,
  onClose,
  onSuccess,
  apiUrl,
  token,
  portalGroups,
  roleToEdit,
}) => {
  const { isDark } = useTheme();
  const isEditing = Boolean(roleToEdit);
  const isSystemRole = Boolean(roleToEdit?.isSystem);

  const [name, setName] = useState('');
  const [portalGroup, setPortalGroup] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
    if (visible) {
      setError('');
      if (roleToEdit) {
        setName(roleToEdit.name || '');
        setPortalGroup(roleToEdit.portalGroup || portalGroups[0] || '');
        setDescription(roleToEdit.description || '');
        setIsActive(roleToEdit.isActive);
      } else {
        setName('');
        setPortalGroup('');
        setDescription('');
        setIsActive(true);
      }
    }
  }, [visible, roleToEdit, portalGroups]);

  const effectiveGroups =
    portalGroups.length > 0
      ? portalGroups
      : adminRoleService.getDefaultPortalGroups();

  const handleSubmit = async () => {
    if (!apiUrl || !token) return;
    if (isEditing && isSystemRole) {
      setError('Cannot modify system roles.');
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Role identifier is required.');
      return;
    }
    if (!portalGroup) {
      setError('Please choose an access category.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (isEditing && roleToEdit) {
        await adminRoleService.updateRole(apiUrl, token, roleToEdit.id, {
          name: trimmedName,
          description: description.trim(),
          portalGroup,
          isActive,
        });
      } else {
        await adminRoleService.createRole(apiUrl, token, {
          name: trimmedName,
          description: description.trim(),
          portalGroup,
        });
      }
      hapticFeedback.success();
      await onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      setError(err?.message || 'Failed to save role.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={{ flex: 1 }}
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
                {
                  borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.14)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather
                    name={isEditing ? 'edit-3' : 'cpu'}
                    size={18}
                    color={Brand.orange}
                  />
                </View>
                <View>
                  <Text
                    style={[
                      styles.headerTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {isEditing ? 'Edit Role' : 'New Role'}
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    CONFIGURE ACCESS LEVEL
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
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            contentContainerStyle={styles.scrollContent}
          >
            {isSystemRole ? (
              <View
                style={[
                  styles.systemBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.12)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.35)'
                      : '#fde68a',
                  },
                ]}
              >
                <Feather
                  name="lock"
                  size={15}
                  color="#f59e0b"
                  style={{ marginTop: 1 }}
                />
                <Text
                  style={[
                    styles.systemBannerText,
                    { color: isDark ? '#fcd34d' : '#92400e' },
                  ]}
                >
                  Core system roles cannot be renamed or edited. You can still
                  manage their capabilities from the Permissions screen.
                </Text>
              </View>
            ) : null}

            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            {/* Role Identifier */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              ROLE IDENTIFIER
            </Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  opacity: isSystemRole ? 0.6 : 1,
                },
              ]}
            >
              <Feather
                name="tag"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
                style={{ marginRight: 10 }}
              />
              <TextInput
                style={[
                  styles.textInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                placeholder="e.g. Senior HR Manager"
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={name}
                onChangeText={setName}
                editable={!isSystemRole}
              />
            </View>

            {/* Access Category / Portal Group */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              ACCESS CATEGORY
            </Text>
            <View style={styles.portalCardsRow}>
              {effectiveGroups.map((group) => {
                const isSelected = portalGroup === group;
                const pTheme = adminRoleService.getPortalTheme(group, isDark);

                return (
                  <TouchableOpacity
                    key={group}
                    disabled={isSystemRole}
                    onPress={() => {
                      hapticFeedback.selection();
                      setPortalGroup(group);
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.portalOptionCard,
                      {
                        backgroundColor: isSelected
                          ? pTheme.badgeBg
                          : isDark
                          ? '#1a1a1a'
                          : '#f8fafc',
                        borderColor: isSelected
                          ? pTheme.accentColor
                          : isDark
                          ? '#262626'
                          : '#e2e8f0',
                        opacity: isSystemRole && !isSelected ? 0.5 : 1,
                      },
                    ]}
                  >
                    {isSelected ? (
                      <View style={styles.selectedCheckIcon}>
                        <Feather
                          name="check-circle"
                          size={13}
                          color={pTheme.accentColor}
                        />
                      </View>
                    ) : null}

                    <View
                      style={[
                        styles.portalIconCircle,
                        {
                          backgroundColor: isSelected
                            ? pTheme.accentColor
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name={pTheme.icon}
                        size={14}
                        color={
                          isSelected
                            ? '#ffffff'
                            : isDark
                            ? '#a3a3a3'
                            : '#64748b'
                        }
                      />
                    </View>

                    <Text
                      style={[
                        styles.portalOptionText,
                        {
                          color: isSelected
                            ? pTheme.badgeText
                            : isDark
                            ? '#d4d4d4'
                            : '#475569',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {group}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Description */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 16 },
              ]}
            >
              DESCRIPTION
            </Text>
            <View
              style={[
                styles.textareaBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  opacity: isSystemRole ? 0.6 : 1,
                },
              ]}
            >
              <Feather
                name="align-left"
                size={15}
                color={isDark ? '#737373' : '#94a3b8'}
                style={{ marginTop: 2, marginRight: 10 }}
              />
              <TextInput
                style={[
                  styles.textareaInput,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
                placeholder="Briefly describe the purpose of this role..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!isSystemRole}
              />
            </View>

            {/* Active Status Switch (when editing non-system role) */}
            {isEditing && !isSystemRole ? (
              <View
                style={[
                  styles.switchRow,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Active Role Status
                  </Text>
                  <Text
                    style={[
                      styles.switchSubtitle,
                      { color: isDark ? '#737373' : '#64748b' },
                    ]}
                  >
                    Inactive roles cannot be assigned to new users.
                  </Text>
                </View>
                <Switch
                  value={isActive}
                  onValueChange={(val) => {
                    hapticFeedback.selection();
                    setIsActive(val);
                  }}
                  trackColor={{ false: '#94a3b8', true: Brand.orange }}
                  thumbColor="#ffffff"
                />
              </View>
            ) : null}
          </ScrollView>

          {/* Sticky Footer */}
          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                },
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
              onPress={handleSubmit}
              disabled={saving || isSystemRole || !name.trim() || !portalGroup}
              style={[
                styles.submitBtn,
                {
                  opacity:
                    saving || isSystemRole || !name.trim() || !portalGroup
                      ? 0.5
                      : 1,
                },
              ]}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="check" size={16} color="#ffffff" />
              )}
              <Text style={styles.submitBtnText}>
                {isEditing ? 'Save Changes' : 'Create Role'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    maxHeight: '90%',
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
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 18,
  },
  systemBanner: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  systemBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12.5,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
    marginLeft: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  portalCardsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  portalOptionCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    position: 'relative',
  },
  selectedCheckIcon: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  portalIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalOptionText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  textareaBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
  },
  textareaInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    minHeight: 64,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  switchSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

