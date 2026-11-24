// Breadcrumb: bas_mobile/src/components/admin/penalty/AdminActionConfirmationModal.tsx

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';

interface AdminActionConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  type: 'PAID' | 'WAIVED' | null;
  data: { name: string; amount: string } | null;
  isLoading: boolean;
}

export const AdminActionConfirmationModal: React.FC<AdminActionConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  type,
  data,
  isLoading,
}) => {
  const { isDark } = useTheme();

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  if (!visible || !type || !data) return null;

  const isPaid = type === 'PAID';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        {/* Backdrop Touchable */}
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
          {...panResponder.panHandlers}
        >
          {/* Top Colored Accent Stripe */}
          <View
            style={[
              styles.topStripe,
              { backgroundColor: isPaid ? '#10b981' : '#64748b' },
            ]}
          />

          <View style={styles.contentWrap}>
            {/* Center Icon Circle */}
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isPaid
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.15)'
                      : '#ecfdf5'
                    : isDark
                    ? '#262626'
                    : '#f1f5f9',
                },
              ]}
            >
              {isPaid ? (
                <Feather name="check-circle" size={32} color="#10b981" />
              ) : (
                <Feather name="slash" size={30} color={isDark ? '#94a3b8' : '#64748b'} />
              )}
            </View>

            {/* Title */}
            <Text style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              Mark as {isPaid ? 'Paid' : 'Waived'}?
            </Text>

            {/* Description Body */}
            <Text style={[styles.bodyText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Are you sure you want to mark the penalty for{' '}
              <Text style={[styles.boldText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {data.name}
              </Text>{' '}
              of{' '}
              <Text style={[styles.boldText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {data.amount}
              </Text>{' '}
              as{' '}
              <Text
                style={[
                  styles.boldText,
                  { color: isPaid ? '#10b981' : isDark ? '#cbd5e1' : '#475569' },
                ]}
              >
                {type.toLowerCase()}
              </Text>
              ?
            </Text>

            <Text style={[styles.subHint, { color: isDark ? '#737373' : '#94a3b8' }]}>
              This action will update the dashboard records and mark the fine as resolved.
            </Text>

            {/* Buttons Row */}
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
                onPress={closeWithAnimation}
                disabled={isLoading}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelBtnText, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  { backgroundColor: isPaid ? '#10b981' : '#475569' },
                ]}
                onPress={onConfirm}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.confirmBtnText}>
                    Confirm {isPaid ? 'Payment' : 'Waiver'}
                  </Text>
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
    backgroundColor: 'rgba(0,0,0,0.65)',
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
  },
  contentWrap: {
    padding: 24,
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
    marginBottom: 10,
    textAlign: 'center',
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 6,
  },
  boldText: {
    fontWeight: '700',
  },
  subHint: {
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 24,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 1.2,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
