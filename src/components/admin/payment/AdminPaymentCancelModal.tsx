// Breadcrumb: bas_mobile/src/components/admin/payment/AdminPaymentCancelModal.tsx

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
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  PaymentLog,
  adminPaymentService,
  formatInr,
} from './adminPaymentService';

export interface AdminPaymentCancelModalProps {
  visible: boolean;
  payment: PaymentLog | null;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onCancelled: (updated: PaymentLog) => void;
}

export const AdminPaymentCancelModal: React.FC<
  AdminPaymentCancelModalProps
> = ({ visible, payment, onClose, apiUrl, token, onCancelled }) => {
  const { isDark } = useTheme();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  useEffect(() => {
    if (visible) setReason('');
  }, [visible, payment]);

  if (!payment) return null;

  const handleConfirm = async () => {
    if (!reason.trim()) {
      Alert.alert('Reason Required', 'Please provide a cancellation reason.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await adminPaymentService.cancelPayment(
        apiUrl,
        token,
        payment.id,
        reason
      );
      hapticFeedback.success();
      onCancelled({
        ...payment,
        ...updated,
        status: 'CANCELLED',
        cancellationReason: reason.trim(),
      });
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Cancellation Failed', err?.message || 'Unable to cancel payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabberWrapper} {...panResponder.panHandlers}>
            <View
              style={[
                styles.grabber,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          <ScrollView
            ref={scrollViewRef}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: Math.max(androidPaddingBottom, 28) },
            ]}
          >
            <View style={styles.dangerBadge}>
              <Feather name="alert-triangle" size={24} color="#ef4444" />
            </View>

            <Text
              style={[
                styles.title,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Cancel Payment Receipt?
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Voiding <Text style={{ fontWeight: '800' }}>{payment.receiptNo}</Text> for{' '}
              <Text style={{ fontWeight: '800' }}>{formatInr(payment.amount)}</Text> cannot
              be undone.
            </Text>

            <View
              style={{ width: '100%' }}
              onLayout={(e) => registerFieldY('reason', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                CANCELLATION REASON *
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Enter exact reason for cancelling this payment..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={reason}
                onChangeText={setReason}
                onFocus={() => handleFieldFocus('reason')}
                multiline
              />
            </View>

            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.keepBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.keepText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Keep Receipt
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  (!reason.trim() || submitting) && { opacity: 0.55 },
                ]}
                onPress={handleConfirm}
                disabled={!reason.trim() || submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.confirmText}>Confirm Cancel</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    maxHeight: '85%',
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  grabberWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  body: {
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  dangerBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  textArea: {
    width: '100%',
    minHeight: 86,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
    fontSize: 13,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  keepBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepText: {
    fontSize: 13,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 1.5,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

