// Breadcrumb: bas_mobile/src/components/admin/payment/AdminPaymentEditModal.tsx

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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import {
  BankAccount,
  PaymentLog,
  adminPaymentService,
} from './adminPaymentService';

export interface AdminPaymentEditModalProps {
  visible: boolean;
  payment: PaymentLog | null;
  bankAccounts: BankAccount[];
  onClose: () => void;
  apiUrl: string;
  token: string;
  onUpdated: (updated: PaymentLog) => void;
}

const MODES = ['CASH', 'UPI', 'CHEQUE', 'NEFT'] as const;

export const AdminPaymentEditModal: React.FC<AdminPaymentEditModalProps> = ({
  visible,
  payment,
  bankAccounts,
  onClose,
  apiUrl,
  token,
  onUpdated,
}) => {
  const { isDark } = useTheme();

  const [editReason, setEditReason] = useState('');
  const [amount, setAmount] = useState('');
  const [modeOfPayment, setModeOfPayment] = useState('CASH');
  const [receivingAccount, setReceivingAccount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [remark, setRemark] = useState('');
  const [saving, setSaving] = useState(false);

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
    if (visible && payment) {
      setEditReason('');
      setAmount(String(payment.amount ?? ''));
      setModeOfPayment((payment.modeOfPayment || 'CASH').toUpperCase());
      setReceivingAccount(payment.receivingAccount || '');
      setPurpose(payment.purpose || '');
      setRemark(payment.remark || '');
    }
  }, [visible, payment]);

  if (!payment) return null;

  const handleSave = async () => {
    if (!editReason.trim()) {
      Alert.alert('Reason Required', 'Please specify a reason for editing this receipt.');
      return;
    }
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    if (!purpose.trim()) {
      Alert.alert('Purpose Required', 'Please enter payment purpose.');
      return;
    }

    setSaving(true);
    try {
      const updated = await adminPaymentService.editPayment(
        apiUrl,
        token,
        payment.id,
        {
          amount: parsedAmount,
          modeOfPayment,
          receivingAccount: receivingAccount.trim() || 'Cash in Hand',
          purpose: purpose.trim(),
          remark: remark.trim(),
          editReason: editReason.trim(),
        }
      );
      hapticFeedback.success();
      onUpdated({ ...payment, ...updated, isEdited: true });
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Update Failed', err?.message || 'Could not update payment.');
    } finally {
      setSaving(false);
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

          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Edit Receipt {payment.receiptNo}
              </Text>
              <Text
                style={[
                  styles.headerSub,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                Audit-logged modification with client notification
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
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
              { paddingBottom: 240 + androidPaddingBottom },
            ]}
          >
            {/* Reason for Edit */}
            <View
              onLayout={(e) =>
                registerFieldY('editReason', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                REASON FOR EDIT *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g., Corrected received amount or mode"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={editReason}
                onChangeText={setEditReason}
                onFocus={() => handleFieldFocus('editReason')}
              />
            </View>

            {/* Amount */}
            <View
              onLayout={(e) => registerFieldY('amount', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                AMOUNT (₹) *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Enter amount"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
                onFocus={() => handleFieldFocus('amount')}
              />
            </View>

            {/* Mode of Payment */}
            <View>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                PAYMENT MODE
              </Text>
              <View style={styles.modesRow}>
                {MODES.map((m) => {
                  const active = modeOfPayment === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.modeChip,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setModeOfPayment(m);
                        if (m === 'CASH') {
                          setReceivingAccount('Cash in Hand');
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.modeText,
                          {
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          },
                        ]}
                      >
                        {m}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Receiving Account */}
            <View
              onLayout={(e) =>
                registerFieldY('account', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                RECEIVING ACCOUNT
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g., Cash in Hand or Bank Name"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={receivingAccount}
                onChangeText={setReceivingAccount}
                onFocus={() => handleFieldFocus('account')}
              />

              {bankAccounts.length > 0 && modeOfPayment !== 'CASH' && (
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bankPresets}
                >
                  {bankAccounts.map((b) => {
                    const label = `${b.bankName} (${b.accountNumber.slice(-4)})`;
                    const active = receivingAccount === label;
                    return (
                      <TouchableOpacity
                        key={b.id}
                        style={[
                          styles.bankPresetChip,
                          {
                            backgroundColor: active
                              ? isDark
                                ? primaryAlpha(0.16)
                                : Brand.orangeBg
                              : isDark
                                ? '#1a1a1a'
                                : '#f1f5f9',
                            borderColor: active
                              ? Brand.orange
                              : isDark
                                ? '#2e2e2e'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setReceivingAccount(label)}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: active
                              ? Brand.orange
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          }}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* Purpose */}
            <View
              onLayout={(e) =>
                registerFieldY('purpose', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                PURPOSE *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="e.g., GST Filing / Audit Fee"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={purpose}
                onChangeText={setPurpose}
                onFocus={() => {
                  handleFieldFocus('purpose');
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 120);
                }}
              />
            </View>

            {/* Remark */}
            <View
              onLayout={(e) => registerFieldY('remark', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#8c8c8c' : '#64748b' },
                ]}
              >
                REMARK (OPTIONAL)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Additional note..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={remark}
                onChangeText={setRemark}
                onFocus={() => {
                  handleFieldFocus('remark');
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 120);
                }}
              />
            </View>

            {/* Buttons */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={saving}
              >
                <Text
                  style={[
                    styles.cancelText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveText}>Save Changes</Text>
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
    maxHeight: '90%',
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11,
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
  body: {
    padding: 18,
    gap: 14,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  modesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bankPresets: {
    gap: 6,
    marginTop: 8,
  },
  bankPresetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

