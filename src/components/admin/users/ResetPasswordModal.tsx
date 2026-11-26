// Breadcrumb: bas_mobile/src/components/admin/users/ResetPasswordModal.tsx

import React, { useState } from 'react';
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
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Brand } from '../../../constants/theme';
import { AdminUser, adminUserService } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

export interface ResetPasswordModalProps {
  visible: boolean;
  user: AdminUser | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onSuccess: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  visible,
  user,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [useDefaultPassword, setUseDefaultPassword] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

  if (!visible || !user) return null;

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.username;

  const handleReset = async () => {
    if (!apiUrl || !token || !user) return;

    setErrorMsg('');

    let passwordToSend: string | undefined = undefined;

    if (!useDefaultPassword) {
      if (!newPassword || newPassword.trim().length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        hapticFeedback.error();
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        hapticFeedback.error();
        return;
      }
      passwordToSend = newPassword.trim();
    } else {
      passwordToSend = 'Welcome@123';
    }

    setSubmitting(true);
    hapticFeedback.medium();

    try {
      await adminUserService.resetPassword(apiUrl, token, user.id, passwordToSend);
      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || 'Failed to reset password.');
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
            <View style={[styles.handleBar, { backgroundColor: isDark ? '#333333' : '#d1d5db' }]} />
          </View>

          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f3f4f6' }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconBadge, { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed' }]}>
                <Feather name="key" size={18} color={Brand.orange} />
              </View>
              <View>
                <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#111827' }]}>
                  Reset Password
                </Text>
                <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
                  {user.username} • {fullName}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1f1f1f' : '#f3f4f6' }]}
            >
              <Feather name="x" size={18} color={isDark ? '#9ca3af' : '#6b7280'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            {/* Error Message */}
            {errorMsg ? (
              <View style={[styles.alertBanner, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2', borderColor: '#ef4444' }]}>
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text style={[styles.alertText, { color: '#ef4444' }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Info Notice */}
            <View style={[styles.infoCard, { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.08)' : '#fffaf5', borderColor: isDark ? 'rgba(249, 115, 22, 0.2)' : '#fed7aa' }]}>
              <Feather name="info" size={16} color={Brand.orange} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.infoTitle, { color: isDark ? '#fed7aa' : '#9a3412' }]}>
                  Administrative Credential Reset
                </Text>
                <Text style={[styles.infoDesc, { color: isDark ? '#d1d5db' : '#4b5563' }]}>
                  Resetting the password will take effect immediately. The user will be required to log in with this new password.
                </Text>
              </View>
            </View>

            {/* Password Mode Toggle */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View style={[styles.accentPill, { backgroundColor: Brand.orange }]} />
                <Text style={[styles.sectionTitle, { color: isDark ? '#e5e7eb' : '#374151' }]}>
                  RESET OPTION
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.toggleOption,
                  {
                    backgroundColor: useDefaultPassword
                      ? (isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed')
                      : (isDark ? '#1a1a1a' : '#f9fafb'),
                    borderColor: useDefaultPassword ? Brand.orange : (isDark ? '#262626' : '#e5e7eb'),
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => {
                  hapticFeedback.selection();
                  setUseDefaultPassword(true);
                  setErrorMsg('');
                }}
              >
                <View style={styles.toggleLeft}>
                  <View style={[styles.radioOuter, { borderColor: useDefaultPassword ? Brand.orange : (isDark ? '#525252' : '#9ca3af') }]}>
                    {useDefaultPassword && <View style={[styles.radioInner, { backgroundColor: Brand.orange }]} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: isDark ? '#ffffff' : '#111827' }]}>
                      Use System Default
                    </Text>
                    <Text style={[styles.toggleSub, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
                      Sets temporary password to <Text style={{ fontWeight: '700', color: Brand.orange }}>Welcome@123</Text>
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleOption,
                  {
                    backgroundColor: !useDefaultPassword
                      ? (isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed')
                      : (isDark ? '#1a1a1a' : '#f9fafb'),
                    borderColor: !useDefaultPassword ? Brand.orange : (isDark ? '#262626' : '#e5e7eb'),
                    marginTop: 10,
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => {
                  hapticFeedback.selection();
                  setUseDefaultPassword(false);
                  setErrorMsg('');
                }}
              >
                <View style={styles.toggleLeft}>
                  <View style={[styles.radioOuter, { borderColor: !useDefaultPassword ? Brand.orange : (isDark ? '#525252' : '#9ca3af') }]}>
                    {!useDefaultPassword && <View style={[styles.radioInner, { backgroundColor: Brand.orange }]} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleTitle, { color: isDark ? '#ffffff' : '#111827' }]}>
                      Set Custom Password
                    </Text>
                    <Text style={[styles.toggleSub, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
                      Enter a custom secure password of your choice
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Custom Password Fields */}
            {!useDefaultPassword && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <View style={[styles.accentPill, { backgroundColor: Brand.orange }]} />
                  <Text style={[styles.sectionTitle, { color: isDark ? '#e5e7eb' : '#374151' }]}>
                    NEW CREDENTIALS
                  </Text>
                </View>

                {/* New Password */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: isDark ? '#d1d5db' : '#374151' }]}>
                    New Password <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: isDark ? '#1f1f1f' : '#f9fafb',
                        borderColor: isDark ? '#333333' : '#e5e7eb',
                      },
                    ]}
                  >
                    <Feather name="lock" size={16} color={isDark ? '#9ca3af' : '#6b7280'} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: isDark ? '#ffffff' : '#111827' }]}
                      placeholder="Min 6 characters"
                      placeholderTextColor={isDark ? '#525252' : '#9ca3af'}
                      secureTextEntry={!showPassword}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.eyeBtn}
                    >
                      <Feather
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={16}
                        color={isDark ? '#9ca3af' : '#6b7280'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Confirm Password */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.label, { color: isDark ? '#d1d5db' : '#374151' }]}>
                    Confirm Password <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: isDark ? '#1f1f1f' : '#f9fafb',
                        borderColor: isDark ? '#333333' : '#e5e7eb',
                      },
                    ]}
                  >
                    <Feather name="check" size={16} color={isDark ? '#9ca3af' : '#6b7280'} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: isDark ? '#ffffff' : '#111827' }]}
                      placeholder="Re-enter new password"
                      placeholderTextColor={isDark ? '#525252' : '#9ca3af'}
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.eyeBtn}
                    >
                      <Feather
                        name={showConfirmPassword ? 'eye-off' : 'eye'}
                        size={16}
                        color={isDark ? '#9ca3af' : '#6b7280'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Bottom Actions Bar */}
          <View style={[styles.footerBar, { borderTopColor: isDark ? '#262626' : '#f3f4f6', backgroundColor: isDark ? '#141414' : '#ffffff' }]}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#d1d5db' }]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#9ca3af' : '#4b5563' }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 },
              ]}
              onPress={handleReset}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.submitBtnText}>Reset Password</Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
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
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 460,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 14,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  infoDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  section: {
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  accentPill: {
    width: 3,
    height: 14,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  toggleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  fieldBlock: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  eyeBtn: {
    padding: 4,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
