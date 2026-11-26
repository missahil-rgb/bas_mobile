// Breadcrumb: bas_mobile/src/components/admin/department/DeleteDepartmentModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { AdminDepartment, adminDepartmentService } from './adminDepartmentService';
import { hapticFeedback } from '../../../utils/haptics';

export interface DeleteDepartmentModalProps {
  visible: boolean;
  department: AdminDepartment | null;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const DeleteDepartmentModal: React.FC<DeleteDepartmentModalProps> = ({
  visible,
  department,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose: () => {
      if (!isDeleting) {
        onClose();
      }
    },
  });

  if (!visible || !department) return null;

  const memberCount = department._count?.employees ?? department.employees?.length ?? 0;
  const subDeptCount = department._count?.subDepartments ?? department.subDepartments?.length ?? 0;

  const handleDelete = async () => {
    if (!apiUrl || !token || !department) return;

    hapticFeedback.medium();
    setIsDeleting(true);

    try {
      await adminDepartmentService.deleteDepartment(apiUrl, token, department.id);
      hapticFeedback.success();
      setIsDeleting(false);
      closeWithAnimation();
      setTimeout(() => {
        onSuccess();
      }, 250);
    } catch (err: any) {
      setIsDeleting(false);
      hapticFeedback.error();
      Alert.alert(
        'Deletion Failed',
        err.message || 'Could not delete the department. Please try again.'
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={isDeleting ? undefined : closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        {/* Backdrop Touchable */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={isDeleting ? undefined : handleBackdropPress}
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
          {...panResponder.panHandlers}
        >
          {/* Top Red Accent Stripe */}
          <View style={styles.topStripe} />

          {/* Swipe indicator handle */}
          <View style={styles.dragHandleWrapper}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          <View style={styles.contentWrap}>
            {/* Warning Icon Circle */}
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2',
                },
              ]}
            >
              <Feather name="alert-triangle" size={32} color="#ef4444" />
            </View>

            {/* Title */}
            <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              Delete Department?
            </Text>

            {/* Description Body */}
            <Text style={[styles.bodyText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Are you sure you want to permanently delete{' '}
              <Text style={[styles.boldText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                "{department.name}"
              </Text>
              ? This action cannot be undone.
            </Text>

            {/* Member or Sub-dept Warning Box if applicable */}
            {(memberCount > 0 || subDeptCount > 0) && (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#fffbeb',
                    borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : '#fde68a',
                  },
                ]}
              >
                <Feather
                  name="info"
                  size={15}
                  color="#d97706"
                  style={{ marginTop: 2, marginRight: 8 }}
                />
                <Text
                  style={[
                    styles.warningText,
                    { color: isDark ? '#fcd34d' : '#92400e' },
                  ]}
                >
                  This department currently has{' '}
                  <Text style={styles.warningBold}>
                    {memberCount} member{memberCount === 1 ? '' : 's'}
                  </Text>
                  {subDeptCount > 0 ? (
                    <>
                      {' '}and{' '}
                      <Text style={styles.warningBold}>
                        {subDeptCount} sub-unit{subDeptCount === 1 ? '' : 's'}
                      </Text>
                    </>
                  ) : null}
                  . Deleting it will detach all member associations.
                </Text>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={closeWithAnimation}
                disabled={isDeleting}
                activeOpacity={0.7}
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
                style={[
                  styles.deleteBtn,
                  { opacity: isDeleting ? 0.7 : 1 },
                ]}
                onPress={handleDelete}
                disabled={isDeleting}
                activeOpacity={0.85}
              >
                {isDeleting ? (
                  <View style={styles.btnInnerLoading}>
                    <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
                    <Text style={styles.deleteBtnText}>Deleting...</Text>
                  </View>
                ) : (
                  <View style={styles.btnInnerContent}>
                    <Feather name="trash-2" size={15} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.deleteBtnText}>Yes, Delete</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  topStripe: {
    height: 4,
    width: '100%',
    backgroundColor: '#ef4444',
  },
  dragHandleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  contentWrap: {
    paddingHorizontal: 24,
    paddingBottom: 34,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  boldText: {
    fontWeight: '700',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    width: '100%',
  },
  warningText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  warningBold: {
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  deleteBtn: {
    flex: 1.2,
    paddingVertical: 13,
    backgroundColor: '#dc2626',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnInnerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInnerLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
