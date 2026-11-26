// Breadcrumb: bas_mobile/src/components/admin/users/UserDeactivationModal.tsx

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
import { AdminUser, adminUserService } from './adminUserService';
import { hapticFeedback } from '../../../utils/haptics';

export interface UserDeactivationModalProps {
  visible: boolean;
  user: AdminUser | null;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onSuccess: () => void;
}

export const UserDeactivationModal: React.FC<UserDeactivationModalProps> = ({
  visible,
  user,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [reason, setReason] = useState('');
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

  const isDeactivating = user.isActive;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.username;

  const handleConfirm = async () => {
    if (!apiUrl || !token || !user) return;

    setSubmitting(true);
    hapticFeedback.medium();
    setErrorMsg('');

    try {
      await adminUserService.updateUser(apiUrl, token, user.id, {
        isActive: !isDeactivating,
      });

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || `Failed to ${isDeactivating ? 'deactivate' : 'activate'} user.`);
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
                    backgroundColor: isDeactivating
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.15)'
                        : '#fef2f2'
                      : isDark
                        ? 'rgba(16, 185, 129, 0.15)'
                        : '#ecfdf5',
                  },
                ]}
              >
                <Feather
                  name={isDeactivating ? 'slash' : 'check-circle'}
                  size={12}
                  color={isDeactivating ? '#ef4444' : '#10b981'}
                />
                <Text
                  style={[
                    styles.navTagText,
                    { color: isDeactivating ? '#ef4444' : '#10b981' },
                  ]}
                >
                  {isDeactivating ? 'DEACTIVATE ACCOUNT' : 'REACTIVATE ACCOUNT'}
                </Text>
              </View>
              <Text style={[styles.navTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {isDeactivating ? 'Suspend Login Access' : 'Restore Login Access'}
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

          {/* Modal Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Warning Card */}
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: isDeactivating
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.1)'
                      : '#fef2f2'
                    : isDark
                      ? 'rgba(16, 185, 129, 0.1)'
                      : '#ecfdf5',
                  borderColor: isDeactivating ? '#ef4444' : '#10b981',
                },
              ]}
            >
              <Feather
                name={isDeactivating ? 'alert-triangle' : 'shield'}
                size={20}
                color={isDeactivating ? '#ef4444' : '#10b981'}
              />
              <View style={styles.noticeCol}>
                <Text
                  style={[
                    styles.noticeTitle,
                    { color: isDeactivating ? '#ef4444' : '#10b981' },
                  ]}
                >
                  {isDeactivating
                    ? `Deactivating @${user.username}`
                    : `Reactivating @${user.username}`}
                </Text>
                <Text style={[styles.noticeText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                  {isDeactivating
                    ? `Suspending ${fullName}'s account will immediately revoke all active JWT sessions and block further login attempts.`
                    : `Restoring ${fullName}'s account will permit user login and re-enable all configured role permissions.`}
                </Text>
              </View>
            </View>

            {/* Reason Textarea (Optional) */}
            {isDeactivating && (
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  Administrative Justification / Reason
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
                  placeholder="Record note for deactivation (e.g. employee resignation, client account suspended)..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  numberOfLines={3}
                />
              </View>
            )}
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
              style={[
                styles.submitBtn,
                { backgroundColor: isDeactivating ? '#ef4444' : '#10b981' },
              ]}
              onPress={handleConfirm}
              disabled={submitting}
              activeOpacity={0.7}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather
                    name={isDeactivating ? 'slash' : 'check'}
                    size={15}
                    color="#ffffff"
                  />
                  <Text style={styles.submitBtnText}>
                    {isDeactivating ? 'Confirm Deactivation' : 'Confirm Activation'}
                  </Text>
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
    height: '60%',
    maxHeight: '60%',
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
  noticeBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  noticeCol: {
    flex: 1,
    gap: 4,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 17,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  textarea: {
    minHeight: 70,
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

