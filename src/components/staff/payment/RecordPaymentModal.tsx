// Breadcrumb: bas_mobile/src/components/staff/payment/RecordPaymentModal.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  BankAccount,
  ClientOption,
  CreatePaymentPayload,
  paymentService,
} from './paymentService';

export interface RecordPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

// Exactly 4 modes of payment
const PAYMENT_MODES: Array<{
  id: string;
  label: string;
  icon: 'dollar-sign' | 'smartphone' | 'file-text' | 'send';
}> = [
  { id: 'CASH', label: 'Cash', icon: 'dollar-sign' },
  { id: 'UPI', label: 'UPI', icon: 'smartphone' },
  { id: 'CHEQUE', label: 'Cheque', icon: 'file-text' },
  { id: 'NEFT', label: 'NEFT', icon: 'send' },
];

const PURPOSE_SUGGESTIONS = [
  'GST Filing',
  'Audit Fees',
  'ITR Return',
  'Monthly Retainer',
  'Advance Payment',
  'Consultation',
];

const QUICK_AMOUNTS = [1000, 5000, 10000, 25000, 50000];

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 28 : 20);

  // Form states
  const [selectedClient, setSelectedClient] = useState<ClientOption | null>(null);
  const [amount, setAmount] = useState('');
  const [modeOfPayment, setModeOfPayment] = useState('CASH');
  const [receivingAccount, setReceivingAccount] = useState('Cash in Hand');
  const [purpose, setPurpose] = useState('');
  const [remark, setRemark] = useState('');

  // Dropdown options
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // In-modal client picker state (No nested modal!)
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState('');

  // In-modal bank picker state
  const [showBankPicker, setShowBankPicker] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);

  // Load clients and bank accounts on open
  useEffect(() => {
    if (!visible || !apiUrl || !token) return;

    let isMounted = true;
    setLoadingOptions(true);

    const loadData = async () => {
      try {
        const [clientList, banks] = await Promise.all([
          paymentService.fetchClients(apiUrl, token),
          paymentService.fetchBankAccounts(apiUrl, token),
        ]);

        if (isMounted) {
          setClients(clientList);
          setBankAccounts(banks);
        }
      } catch (err: any) {
        console.warn('Failed to load payment options:', err.message);
      } finally {
        if (isMounted) setLoadingOptions(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [visible, apiUrl, token]);

  // Adjust receiving account when mode changes
  const handleModeChange = (newMode: string) => {
    setModeOfPayment(newMode);
    if (newMode === 'CASH') {
      setReceivingAccount('Cash in Hand');
    } else if (receivingAccount === 'Cash in Hand' && bankAccounts.length > 0) {
      const firstBank = bankAccounts[0];
      setReceivingAccount(
        `${firstBank.bankName} (${firstBank.accountNumber.slice(-4)})`
      );
    }
  };

  // Memoized client filter with fast lowercase matching & alphabetical sort (A-Z)
  const filteredClients = useMemo(() => {
    const q = clientSearchQuery.trim().toLowerCase();
    const list = q
      ? clients.filter(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            (c.companyName && c.companyName.toLowerCase().includes(q)) ||
            (c.phone && c.phone.includes(q)) ||
            (c.fileNo && c.fileNo.toLowerCase().includes(q))
        )
      : clients;

    return [...list].sort((a, b) =>
      a.displayName.localeCompare(b.displayName, undefined, { sensitivity: 'base' })
    );
  }, [clients, clientSearchQuery]);

  // Reset form
  const resetForm = () => {
    setSelectedClient(null);
    setAmount('');
    setModeOfPayment('CASH');
    setReceivingAccount('Cash in Hand');
    setPurpose('');
    setRemark('');
    setClientSearchQuery('');
    setShowClientPicker(false);
    setShowBankPicker(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible,
    onClose: handleClose,
  });

  // Submit payment record
  const handleSubmit = async () => {
    if (!selectedClient) {
      Alert.alert('Client Required', 'Please select a client for this receipt.');
      return;
    }

    const numAmount = parseFloat(amount.replace(/,/g, ''));
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Valid Amount Required', 'Please enter a valid payment amount greater than ₹0.');
      return;
    }

    if (!purpose.trim()) {
      Alert.alert('Purpose Required', 'Please specify the purpose or service for this payment.');
      return;
    }

    if (!receivingAccount.trim()) {
      Alert.alert('Receiving Account Required', 'Please select or specify the receiving account.');
      return;
    }

    const payload: CreatePaymentPayload = {
      clientId: selectedClient.id,
      amount: numAmount,
      modeOfPayment,
      receivingAccount: receivingAccount.trim(),
      purpose: purpose.trim(),
      remark: remark.trim() || undefined,
    };

    setSubmitting(true);
    try {
      await paymentService.createPayment(apiUrl, token, payload);
      Alert.alert('Receipt Created', `Payment of ${paymentService.formatInr(numAmount)} has been logged successfully.`);
      resetForm();
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Creation Failed', err.message || 'Could not record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  // Render Client Item for Virtualized FlatList
  const renderClientItem = useCallback(
    ({ item }: { item: ClientOption }) => {
      const isSelected = selectedClient?.id === item.id;
      const initial = (item.displayName || 'C').trim().charAt(0).toUpperCase();

      return (
        <TouchableOpacity
          style={[
            styles.pickerItem,
            {
              backgroundColor: isSelected
                ? isDark
                  ? '#262626'
                  : '#f1f5f9'
                : 'transparent',
              borderBottomColor: isDark ? '#262626' : '#f1f5f9',
            },
          ]}
          onPress={() => {
            setSelectedClient(item);
            setShowClientPicker(false);
            setClientSearchQuery('');
          }}
          activeOpacity={0.7}
        >
          {/* Alphabet Initial Circle */}
          <View
            style={[
              styles.avatarBadge,
              {
                backgroundColor: isSelected
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#f1f5f9',
              },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                {
                  color: isSelected
                    ? '#ffffff'
                    : isDark
                    ? '#e5e5e5'
                    : '#475569',
                },
              ]}
            >
              {initial}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.pickerItemTitle,
                {
                  color: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#ffffff'
                    : '#0f172a',
                  fontWeight: isSelected ? '800' : '600',
                },
              ]}
              numberOfLines={1}
            >
              {item.displayName}
            </Text>
            {item.phone ? (
              <Text
                style={[
                  styles.pickerItemSub,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                Phone: {item.phone} {item.fileNo ? `• File: ${item.fileNo}` : ''}
              </Text>
            ) : null}
          </View>
          {isSelected && (
            <Feather name="check" size={16} color={Brand.orange} />
          )}
        </TouchableOpacity>
      );
    },
    [selectedClient, isDark]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
            {/* Sheet Handle */}
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

          {/* VIEW 1: FAST CLIENT PICKER (Zero lag, virtualized FlatList, no nested modal) */}
          {showClientPicker ? (
            <View style={styles.pickerView}>
              {/* Picker Header */}
              <View
                style={[
                  styles.navRow,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowClientPicker(false)}
                  style={styles.backBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather
                    name="arrow-left"
                    size={18}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.backBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Back
                  </Text>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    style={[
                      styles.navTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select Client
                  </Text>
                  <View style={styles.alphaTag}>
                    <Text style={styles.alphaTagText}>A–Z</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => setShowClientPicker(false)}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="x"
                    size={16}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              {/* Instant Search Bar */}
              <View
                style={[
                  styles.clientSearchBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={[
                    styles.clientSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search by client or company name..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={clientSearchQuery}
                  onChangeText={setClientSearchQuery}
                  autoFocus
                  returnKeyType="search"
                />
                {clientSearchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setClientSearchQuery('')}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather
                      name="x-circle"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Fast Virtualized FlatList */}
              <FlatList
                data={filteredClients}
                keyExtractor={(item) => item.id}
                renderItem={renderClientItem}
                style={styles.pickerList}
                contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
                initialNumToRender={15}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews={Platform.OS === 'android'}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      {loadingOptions
                        ? 'Loading client directory...'
                        : 'No matching clients found.'}
                    </Text>
                  </View>
                }
              />
            </View>
          ) : showBankPicker ? (
            /* VIEW 2: FAST BANK ACCOUNT PICKER */
            <View style={styles.pickerView}>
              <View
                style={[
                  styles.navRow,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowBankPicker(false)}
                  style={styles.backBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather
                    name="arrow-left"
                    size={18}
                    color={isDark ? '#ffffff' : '#0f172a'}
                  />
                  <Text
                    style={[
                      styles.backBtnText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Back
                  </Text>
                </TouchableOpacity>

                <Text
                  style={[
                    styles.navTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Receiving Bank
                </Text>

                <TouchableOpacity
                  onPress={() => setShowBankPicker(false)}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="x"
                    size={16}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.pickerList}
                contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
              >
                {bankAccounts.length === 0 ? (
                  <View style={styles.pickerEmpty}>
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      No bank accounts configured.
                    </Text>
                  </View>
                ) : (
                  bankAccounts.map((bank) => {
                    const label = `${bank.bankName} (${bank.accountNumber.slice(-4)})`;
                    const isSelected = receivingAccount.startsWith(bank.bankName);
                    return (
                      <TouchableOpacity
                        key={bank.id}
                        style={[
                          styles.pickerItem,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? '#262626'
                                : '#f1f5f9'
                              : 'transparent',
                            borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                          },
                        ]}
                        onPress={() => {
                          setReceivingAccount(label);
                          setShowBankPicker(false);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.pickerItemTitle,
                              {
                                color: isSelected
                                  ? Brand.orange
                                  : isDark
                                  ? '#ffffff'
                                  : '#0f172a',
                                fontWeight: isSelected ? '800' : '600',
                              },
                            ]}
                          >
                            {bank.bankName}
                          </Text>
                          <Text
                            style={[
                              styles.pickerItemSub,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            A/C: {bank.accountNumber} • {bank.accountHolderName} ({bank.bankType || 'Current'})
                          </Text>
                        </View>
                        {isSelected && (
                          <Feather name="check" size={16} color={Brand.orange} />
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </View>
          ) : (
            /* VIEW 3: MAIN RECORD PAYMENT FORM */
            <>
              {/* Modal Header */}
              <View
                style={[
                  styles.navRow,
                  { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                ]}
              >
                <View style={styles.navTitleWrap}>
                  <View
                    style={[
                      styles.navTag,
                      {
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.15)'
                          : '#ecfdf5',
                      },
                    ]}
                  >
                    <Feather name="plus-circle" size={12} color="#10b981" />
                    <Text style={styles.navTagText}>RECORD RECEIPT</Text>
                  </View>
                  <Text
                    style={[
                      styles.navTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Receive Payment
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={closeWithAnimation}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather
                    name="x"
                    size={18}
                    color={isDark ? '#d4d4d4' : '#475569'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                scrollEventThrottle={16}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
              >
                {/* 1. Client Picker */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Client <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => setShowClientPicker(true)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.pickerLeft}>
                      <Feather
                        name="briefcase"
                        size={16}
                        color={selectedClient ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerValueText,
                            {
                              color: selectedClient
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#737373'
                                : '#94a3b8',
                              fontWeight: selectedClient ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedClient
                            ? selectedClient.displayName
                            : 'Select client or business...'}
                        </Text>
                        {selectedClient?.phone ? (
                          <Text
                            style={[
                              styles.pickerSubText,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            Phone: {selectedClient.phone}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <Feather
                      name="chevron-down"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
                </View>

                {/* 2. Amount Input + Quick Chips */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Amount (₹) <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  <View
                    style={[
                      styles.amountInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text style={styles.currencySymbol}>₹</Text>
                    <TextInput
                      style={[
                        styles.amountInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="0"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      keyboardType="numeric"
                      value={amount}
                      onChangeText={(val) => {
                        const cleaned = val.replace(/[^0-9]/g, '');
                        setAmount(cleaned);
                      }}
                    />
                  </View>

                  {/* Quick Amount Chips */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.quickChipsScroll}
                  >
                    {QUICK_AMOUNTS.map((qAmt) => (
                      <TouchableOpacity
                        key={qAmt}
                        style={[
                          styles.quickChip,
                          {
                            backgroundColor: isDark ? '#262626' : '#f1f5f9',
                            borderColor: isDark ? '#404040' : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          const current = parseFloat(amount) || 0;
                          setAmount(String(current + qAmt));
                        }}
                      >
                        <Text
                          style={[
                            styles.quickChipText,
                            { color: isDark ? '#d4d4d4' : '#475569' },
                          ]}
                        >
                          +{paymentService.formatInr(qAmt)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* 3. Mode of Payment: EXACTLY 4 MODES (Cash, UPI, Cheque, NEFT) */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Payment Mode <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  <View style={styles.modeGrid}>
                    {PAYMENT_MODES.map((m) => {
                      const isSelected = modeOfPayment === m.id;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          style={[
                            styles.modeBtn,
                            {
                              backgroundColor: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#1a1a1a'
                                : '#f1f5f9',
                              borderColor: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                            },
                          ]}
                          onPress={() => handleModeChange(m.id)}
                          activeOpacity={0.7}
                        >
                          <Feather
                            name={m.icon}
                            size={14}
                            color={
                              isSelected
                                ? '#ffffff'
                                : isDark
                                ? '#a3a3a3'
                                : '#64748b'
                            }
                          />
                          <Text
                            style={[
                              styles.modeBtnText,
                              {
                                color: isSelected
                                  ? '#ffffff'
                                  : isDark
                                  ? '#d4d4d4'
                                  : '#475569',
                                fontWeight: isSelected ? '800' : '600',
                              },
                            ]}
                          >
                            {m.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 4. Receiving Account */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Receiving Account <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  {modeOfPayment === 'CASH' ? (
                    <View
                      style={[
                        styles.textInputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="inbox"
                        size={16}
                        color="#10b981"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        value={receivingAccount}
                        onChangeText={setReceivingAccount}
                        placeholder="Cash in Hand"
                        placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.pickerBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowBankPicker(true)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.pickerLeft}>
                        <Feather
                          name="credit-card"
                          size={16}
                          color={Brand.orange}
                        />
                        <Text
                          style={[
                            styles.pickerValueText,
                            {
                              color: isDark ? '#ffffff' : '#0f172a',
                              fontWeight: '700',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {receivingAccount || 'Select Receiving Bank...'}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-down"
                        size={16}
                        color={isDark ? '#737373' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {/* 5. Purpose of Payment + Suggestions */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Purpose / Service <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>

                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="bookmark"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="e.g. GST Filing, Audit Retainer, Consultation..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={purpose}
                      onChangeText={setPurpose}
                    />
                  </View>

                  {/* Purpose suggestions */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.quickChipsScroll}
                  >
                    {PURPOSE_SUGGESTIONS.map((sug) => (
                      <TouchableOpacity
                        key={sug}
                        style={[
                          styles.quickChip,
                          {
                            backgroundColor:
                              purpose === sug
                                ? isDark
                                  ? '#333333'
                                  : '#e2e8f0'
                                : isDark
                                ? '#262626'
                                : '#f1f5f9',
                            borderColor: isDark ? '#404040' : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setPurpose(sug)}
                      >
                        <Text
                          style={[
                            styles.quickChipText,
                            {
                              color: isDark ? '#d4d4d4' : '#475569',
                              fontWeight: purpose === sug ? '700' : '500',
                            },
                          ]}
                        >
                          {sug}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* 6. Remarks / Reference Notes */}
                <View style={styles.formGroup}>
                  <Text
                    style={[
                      styles.formLabel,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Remarks / Cheque No. / Notes (Optional)
                  </Text>

                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                        height: 68,
                        alignItems: 'flex-start',
                        paddingTop: 8,
                      },
                    ]}
                  >
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Enter transaction notes or cheque/reference numbers..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={remark}
                      onChangeText={setRemark}
                      multiline
                      numberOfLines={2}
                    />
                  </View>
                </View>

                <View style={{ height: 20 }} />
              </ScrollView>

              {/* Sticky Submit Button */}
              <View
                style={[
                  styles.footerActions,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                    paddingBottom: bottomInset,
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    { backgroundColor: Brand.orange },
                  ]}
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check" size={17} color="#ffffff" />
                      <Text style={styles.submitBtnText}>Record Payment</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    height: '90%',
    maxHeight: '92%',
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  navTitleWrap: {
    gap: 2,
  },
  navTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  navTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.5,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerValueText: {
    fontSize: 13,
  },
  pickerSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    height: 52,
  },
  currencySymbol: {
    fontSize: 22,
    fontWeight: '800',
    color: '#10b981',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    paddingVertical: 0,
  },
  quickChipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 6,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  // Mode Grid: 4 equal columns
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 5,
  },
  modeBtnText: {
    fontSize: 12,
  },
  textInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    height: 44,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  footerActions: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 12,
    gap: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  // In-modal Picker View Styles
  pickerView: {
    flex: 1,
  },
  clientSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  clientSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  pickerList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  pickerItemTitle: {
    fontSize: 13,
  },
  pickerItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  pickerEmpty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  pickerEmptyText: {
    fontSize: 12,
  },
  avatarBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  alphaTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
  },
  alphaTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
});
