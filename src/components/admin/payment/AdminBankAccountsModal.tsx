// Breadcrumb: bas_mobile/src/components/admin/payment/AdminBankAccountsModal.tsx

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
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { BankAccount, adminPaymentService } from './adminPaymentService';

export interface AdminBankAccountsModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onChanged?: () => void;
}

export const AdminBankAccountsModal: React.FC<AdminBankAccountsModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  canCreate,
  canEdit,
  canDelete,
  onChanged,
}) => {
  const { isDark } = useTheme();
  const [view, setView] = useState<'list' | 'form'>('list');
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankType, setBankType] = useState<'CURRENT' | 'SAVINGS'>('CURRENT');
  const [branch, setBranch] = useState('');
  const [ifsc, setIfsc] = useState('');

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
    if (visible && apiUrl && token) {
      setView('list');
      setSearch('');
      loadAccounts();
    }
  }, [visible, apiUrl, token]);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const list = await adminPaymentService.getBankAccounts(apiUrl, token);
      setAccounts(
        [...list].sort((a, b) =>
          `${a.bankName} ${a.accountHolderName}`.localeCompare(
            `${b.bankName} ${b.accountHolderName}`
          )
        )
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load bank accounts.');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (b) =>
        b.bankName.toLowerCase().includes(q) ||
        b.accountHolderName.toLowerCase().includes(q) ||
        b.accountNumber.toLowerCase().includes(q) ||
        (b.ifsc || '').toLowerCase().includes(q)
    );
  }, [accounts, search]);

  const openForm = (acc?: BankAccount) => {
    hapticFeedback.selection();
    if (acc) {
      setEditingId(acc.id);
      setBankName(acc.bankName || '');
      setAccountHolderName(acc.accountHolderName || '');
      setAccountNumber(acc.accountNumber || '');
      setBankType(
        String(acc.bankType || 'CURRENT').toUpperCase() === 'SAVINGS'
          ? 'SAVINGS'
          : 'CURRENT'
      );
      setBranch(acc.branch || '');
      setIfsc(acc.ifsc || '');
    } else {
      setEditingId(null);
      setBankName('');
      setAccountHolderName('');
      setAccountNumber('');
      setBankType('CURRENT');
      setBranch('');
      setIfsc('');
    }
    setView('form');
  };

  const handleSave = async () => {
    if (
      !bankName.trim() ||
      !accountHolderName.trim() ||
      !accountNumber.trim() ||
      !ifsc.trim()
    ) {
      Alert.alert(
        'Missing Fields',
        'Bank name, account holder, account number, and IFSC are required.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        bankName: bankName.trim(),
        accountHolderName: accountHolderName.trim(),
        accountNumber: accountNumber.trim(),
        bankType,
        branch: branch.trim(),
        ifsc: ifsc.trim().toUpperCase(),
      };

      if (editingId) {
        await adminPaymentService.updateBankAccount(
          apiUrl,
          token,
          editingId,
          payload
        );
      } else {
        await adminPaymentService.createBankAccount(apiUrl, token, payload);
      }

      hapticFeedback.success();
      await loadAccounts();
      onChanged?.();
      setView('list');
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Save Failed', err?.message || 'Unable to save bank account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (acc: BankAccount) => {
    Alert.alert(
      'Delete Bank Account',
      `Remove ${acc.bankName} (••••${acc.accountNumber.slice(-4)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminPaymentService.deleteBankAccount(
                apiUrl,
                token,
                acc.id
              );
              hapticFeedback.success();
              await loadAccounts();
              onChanged?.();
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Could not remove account.'
              );
            }
          },
        },
      ]
    );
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
            <View style={styles.headerLeft}>
              <Feather name="credit-card" size={16} color={Brand.orange} />
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {view === 'list'
                  ? 'Receiving Bank Accounts'
                  : editingId
                    ? 'Edit Bank Account'
                    : 'Add Bank Account'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              onPress={
                view === 'form' ? () => setView('list') : closeWithAnimation
              }
            >
              <Feather
                name={view === 'form' ? 'arrow-left' : 'x'}
                size={18}
                color={isDark ? '#d4d4d4' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {view === 'list' ? (
            <ScrollView
              ref={scrollViewRef}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listBody}
            >
              <View style={styles.searchBarRow}>
                <TextInput
                  style={[
                    styles.searchInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  placeholder="Search bank, holder, IFSC..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={search}
                  onChangeText={setSearch}
                />
                {canCreate && (
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => openForm()}
                  >
                    <Feather name="plus" size={15} color="#ffffff" />
                    <Text style={styles.addBtnText}>Add</Text>
                  </TouchableOpacity>
                )}
              </View>

              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={Brand.orange}
                  style={{ marginVertical: 26 }}
                />
              ) : filtered.length === 0 ? (
                <View
                  style={[
                    styles.emptyBox,
                    { borderColor: isDark ? '#262626' : '#e2e8f0' },
                  ]}
                >
                  <Feather
                    name="credit-card"
                    size={26}
                    color={isDark ? '#525252' : '#94a3b8'}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: isDark ? '#8c8c8c' : '#64748b',
                    }}
                  >
                    No bank accounts found.
                  </Text>
                </View>
              ) : (
                filtered.map((acc) => (
                  <View
                    key={acc.id}
                    style={[
                      styles.accountCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <View style={styles.accInfo}>
                      <View style={styles.accTop}>
                        <Text
                          style={[
                            styles.accBank,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          numberOfLines={1}
                        >
                          {acc.bankName}
                        </Text>
                        <View
                          style={[
                            styles.typePill,
                            {
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.14)'
                                : '#eef2ff',
                            },
                          ]}
                        >
                          <Text style={styles.typeText}>
                            {acc.bankType || 'CURRENT'}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.accHolder,
                          { color: isDark ? '#d4d4d4' : '#334155' },
                        ]}
                      >
                        {acc.accountHolderName} • ••••
                        {acc.accountNumber.slice(-4)}
                      </Text>
                      <Text
                        style={[
                          styles.accIfsc,
                          { color: isDark ? '#8c8c8c' : '#64748b' },
                        ]}
                      >
                        IFSC: {acc.ifsc}
                        {acc.branch ? ` · ${acc.branch}` : ''}
                      </Text>
                    </View>

                    <View style={styles.accActions}>
                      {canEdit && (
                        <TouchableOpacity
                          style={[
                            styles.accIconBtn,
                            { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                          ]}
                          onPress={() => openForm(acc)}
                        >
                          <Feather
                            name="edit-2"
                            size={13}
                            color={isDark ? '#d4d4d4' : '#334155'}
                          />
                        </TouchableOpacity>
                      )}
                      {canDelete && (
                        <TouchableOpacity
                          style={[
                            styles.accIconBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#fef2f2',
                            },
                          ]}
                          onPress={() => handleDelete(acc)}
                        >
                          <Feather name="trash-2" size={13} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          ) : (
            <ScrollView
              ref={scrollViewRef}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.formBody,
                { paddingBottom: Math.max(androidPaddingBottom, 28) },
              ]}
            >
              <View
                onLayout={(e) =>
                  registerFieldY('bankName', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  BANK NAME *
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
                  placeholder="e.g., HDFC Bank"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={bankName}
                  onChangeText={setBankName}
                  onFocus={() => handleFieldFocus('bankName')}
                />
              </View>

              <View
                onLayout={(e) =>
                  registerFieldY('holder', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  ACCOUNT HOLDER NAME *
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
                  placeholder="Registered entity or person name"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={accountHolderName}
                  onChangeText={setAccountHolderName}
                  onFocus={() => handleFieldFocus('holder')}
                />
              </View>

              <View
                onLayout={(e) =>
                  registerFieldY('accNo', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  ACCOUNT NUMBER *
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
                  placeholder="Account digits"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  keyboardType="numeric"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  onFocus={() => handleFieldFocus('accNo')}
                />
              </View>

              <View>
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  ACCOUNT TYPE
                </Text>
                <View style={styles.typeToggleRow}>
                  {(['CURRENT', 'SAVINGS'] as const).map((t) => {
                    const active = bankType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[
                          styles.typeToggleBtn,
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
                        onPress={() => setBankType(t)}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
                          }}
                        >
                          {t}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View
                onLayout={(e) => registerFieldY('ifsc', e.nativeEvent.layout.y)}
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  IFSC CODE *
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
                  placeholder="e.g., HDFC0001234"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  autoCapitalize="characters"
                  value={ifsc}
                  onChangeText={setIfsc}
                  onFocus={() => handleFieldFocus('ifsc')}
                />
              </View>

              <View
                onLayout={(e) =>
                  registerFieldY('branch', e.nativeEvent.layout.y)
                }
              >
                <Text
                  style={[
                    styles.label,
                    { color: isDark ? '#8c8c8c' : '#64748b' },
                  ]}
                >
                  BRANCH (OPTIONAL)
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
                  placeholder="Branch city or area"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={branch}
                  onChangeText={setBranch}
                  onFocus={() => handleFieldFocus('branch')}
                />
              </View>

              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                  onPress={() => setView('list')}
                  disabled={saving}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: isDark ? '#d4d4d4' : '#475569',
                    }}
                  >
                    Back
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
                    <Text style={styles.saveText}>
                      {editingId ? 'Update Account' : 'Add Account'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBody: {
    padding: 18,
    gap: 12,
    paddingBottom: 32,
  },
  searchBarRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
    fontWeight: '600',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 12,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  accInfo: {
    flex: 1,
    gap: 3,
  },
  accTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accBank: {
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  typePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#6366f1',
  },
  accHolder: {
    fontSize: 12,
    fontWeight: '600',
  },
  accIfsc: {
    fontSize: 11,
    fontWeight: '500',
  },
  accActions: {
    flexDirection: 'row',
    gap: 6,
  },
  accIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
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
  typeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeToggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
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

