// Breadcrumb: bas_mobile/src/components/admin/users/RoleFormModal.tsx

import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { adminUserService } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

export interface RoleFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  portalGroups: string[];
  onSuccess: () => void;
}

export const RoleFormModal: React.FC<RoleFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  portalGroups,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [portalGroup, setPortalGroup] = useState('Staff');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
      setName('');
      setDescription('');
      setPortalGroup(portalGroups[0] || 'Staff');
      setErrorMsg('');
    }
  }, [visible, portalGroups]);

  if (!visible) return null;

  const handleSubmit = async () => {
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Role name is required.');
      hapticFeedback.error();
      return;
    }
    if (!apiUrl || !token) return;

    setSubmitting(true);
    hapticFeedback.medium();

    try {
      await adminUserService.createRole(apiUrl, token, {
        name: name.trim(),
        description: description.trim() || undefined,
        portalGroup,
      });

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || 'Failed to create role.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeWithAnimation}>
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
                    backgroundColor: isDark ? 'rgba(139, 92, 246, 0.15)' : '#f5f3ff',
                  },
                ]}
              >
                <Feather name="shield" size={12} color="#8b5cf6" />
                <Text style={styles.navTagText}>NEW ROLE DEFINITION</Text>
              </View>
              <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Create System Role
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

          {/* Form Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Role Name */}
            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Role Name <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="shield" size={14} color={isDark ? '#737373' : '#94a3b8'} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  placeholder="e.g. Audit Lead, Senior Tax Executive"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            {/* Portal Group */}
            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Target Portal Group <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View style={styles.portalChipsRow}>
                {portalGroups.map((pg) => {
                  const isSelected = portalGroup.toLowerCase() === pg.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={pg}
                      style={[
                        styles.portalChip,
                        {
                          backgroundColor: isSelected
                            ? '#8b5cf6'
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: isSelected ? '#8b5cf6' : isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setPortalGroup(pg);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={isSelected ? 'check-circle' : 'circle'}
                        size={13}
                        color={isSelected ? '#ffffff' : isDark ? '#737373' : '#94a3b8'}
                      />
                      <Text
                        style={[
                          styles.portalChipText,
                          {
                            color: isSelected ? '#ffffff' : isDark ? '#d4d4d4' : '#475569',
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {pg}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Description */}
            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                Description (Optional)
              </Text>
              <TextInput
                style={[
                  styles.textarea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Explain the scope and responsibilities granted by this role..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </View>
          </ScrollView>

          {/* Sticky Bottom Bar */}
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
                styles.cancelBtn,
                {
                  borderColor: isDark ? '#333333' : '#cbd5e1',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: '#8b5cf6' }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.7}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather name="plus" size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Create Role</Text>
                </>
              )}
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
    height: '65%',
    maxHeight: '65%',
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
    color: '#8b5cf6',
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  portalChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  portalChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  portalChipText: {
    fontSize: 12,
  },
  textarea: {
    minHeight: 80,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
});

