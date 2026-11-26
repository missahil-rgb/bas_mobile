// Breadcrumb: bas_mobile/src/components/admin/roles/AdminDeleteRoleModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { hapticFeedback } from '../../../utils/haptics';
import { RoleDefinition } from './adminRoleService';

export interface AdminDeleteRoleModalProps {
  visible: boolean;
  role: RoleDefinition | null;
  onClose: () => void;
  onConfirm: (role: RoleDefinition) => Promise<void>;
}

export const AdminDeleteRoleModal: React.FC<AdminDeleteRoleModalProps> = ({
  visible,
  role,
  onClose,
  onConfirm,
}) => {
  const { isDark } = useTheme();
  const [deleting, setDeleting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!role) return null;

  const assignedCount = Number(role._count?.userRoles ?? 0);
  const blockReason = role.isSystem
    ? 'Core system roles are protected and cannot be deleted.'
    : assignedCount > 0
    ? `Cannot delete role with ${assignedCount} assigned ${
        assignedCount === 1 ? 'user' : 'users'
      }. Remove users first from the Users tab.`
    : null;

  const handleConfirm = async () => {
    if (blockReason || deleting) return;
    setDeleting(true);
    try {
      await onConfirm(role);
      hapticFeedback.success();
      closeWithAnimation();
    } catch {
      hapticFeedback.error();
    } finally {
      setDeleting(false);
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
          </View>

          <View style={styles.contentBox}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : '#fef2f2',
                },
              ]}
            >
              <Feather name="alert-triangle" size={28} color="#ef4444" />
            </View>

            <Text
              style={[
                styles.title,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Delete Role?
            </Text>

            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              You are about to delete the{' '}
              <Text
                style={{
                  fontWeight: '800',
                  color: isDark ? '#ffffff' : '#0f172a',
                }}
              >
                "{role.name}"
              </Text>{' '}
              role.
            </Text>

            {blockReason ? (
              <View
                style={[
                  styles.blockerCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather
                  name="shield-off"
                  size={16}
                  color="#ef4444"
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.blockerTitle}>Deletion Blocked</Text>
                  <Text
                    style={[
                      styles.blockerText,
                      { color: isDark ? '#fca5a5' : '#991b1b' },
                    ]}
                  >
                    {blockReason}
                  </Text>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.warningCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.12)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.32)'
                      : '#fde68a',
                  },
                ]}
              >
                <Feather
                  name="alert-triangle"
                  size={16}
                  color="#f59e0b"
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.warningTitle,
                      { color: isDark ? '#fbbf24' : '#92400e' },
                    ]}
                  >
                    Critical Warning
                  </Text>
                  <Text
                    style={[
                      styles.warningText,
                      { color: isDark ? '#fcd34d' : '#b45309' },
                    ]}
                  >
                    Any users associated with this role would permanently lose
                    its permissions. This action cannot be undone.
                  </Text>
                </View>
              </View>
            )}
          </View>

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
              disabled={deleting}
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
                {blockReason ? 'Close' : 'Cancel'}
              </Text>
            </TouchableOpacity>

            {!blockReason ? (
              <TouchableOpacity
                onPress={handleConfirm}
                disabled={deleting}
                style={[
                  styles.deleteBtn,
                  { opacity: deleting ? 0.6 : 1 },
                ]}
                activeOpacity={0.85}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="trash-2" size={14} color="#ffffff" />
                )}
                <Text style={styles.deleteBtnText}>
                  {deleting ? 'Deleting...' : 'Delete Role'}
                </Text>
              </TouchableOpacity>
            ) : null}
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
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    paddingBottom: 4,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  contentBox: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 20,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  blockerCard: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  blockerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
    marginBottom: 3,
  },
  blockerText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  warningCard: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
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
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  deleteBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

