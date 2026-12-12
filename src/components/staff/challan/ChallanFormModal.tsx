// Breadcrumb: bas_mobile/src/components/staff/challan/ChallanFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { TaxChallan, ClientOption } from './challanService';
import {
  CHALLAN_TYPES,
  PAYMENT_MODES,
  MONTH_NAMES,
} from './challanConstants';
import { Calendar } from '../../common/Calendar';
import { AdaptiveKeyboardAvoidingView } from '../../common';

interface ChallanFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: TaxChallan | null;
  clients: ClientOption[];
}

export const ChallanFormModal: React.FC<ChallanFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  initialData,
  clients = [],
}) => {
  const { theme, isDark } = useTheme();

  const isEditMode = !!initialData;
  const currentYear = new Date().getFullYear();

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

  // Form States
  const [clientId, setClientId] = useState('');
  const [firmName, setFirmName] = useState('');
  const [fileNo, setFileNo] = useState('');
  const [taxMonth, setTaxMonth] = useState('January');
  const [taxYear, setTaxYear] = useState(String(currentYear));
  const [challanType, setChallanType] = useState<string>('GST');

  // Inward (Client Payment)
  const [amountReceived, setAmountReceived] = useState('');
  const [receivedDate, setReceivedDate] = useState('');
  const [paymentMode, setPaymentMode] = useState<string>('Bank Transfer');
  const [bankReceiptName, setBankReceiptName] = useState('');

  // Outward (Tax Payment)
  const [challanAmount, setChallanAmount] = useState('');
  const [challanDate, setChallanDate] = useState('');
  const [challanRefNo, setChallanRefNo] = useState('');
  const [bankPaymentName, setBankPaymentName] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [showDatePicker, setShowDatePicker] = useState<
    'RECEIVED' | 'CHALLAN' | null
  >(null);

  // Initialize or reset form
  useEffect(() => {
    if (!visible) return;

    if (initialData) {
      setClientId(initialData.clientId || '');
      setFirmName(initialData.firmName || '');
      setFileNo(initialData.fileNo || '');
      setTaxMonth(initialData.taxMonth || 'January');
      setTaxYear(String(initialData.taxYear || currentYear));
      setChallanType(initialData.challanType || 'GST');

      setAmountReceived(
        initialData.amountReceived !== undefined
          ? String(initialData.amountReceived)
          : ''
      );
      setReceivedDate(
        initialData.receivedDate ? initialData.receivedDate.substring(0, 10) : ''
      );
      setPaymentMode(initialData.paymentMode || 'Bank Transfer');
      setBankReceiptName(initialData.bankReceiptName || '');

      setChallanAmount(
        initialData.challanAmount !== undefined
          ? String(initialData.challanAmount)
          : ''
      );
      setChallanDate(
        initialData.challanDate ? initialData.challanDate.substring(0, 10) : ''
      );
      setChallanRefNo(initialData.challanRefNo || '');
      setBankPaymentName(initialData.bankPaymentName || '');
    } else {
      setClientId('');
      setFirmName('');
      setFileNo('');
      setTaxMonth('January');
      setTaxYear(String(currentYear));
      setChallanType('GST');

      setAmountReceived('');
      const today = new Date().toISOString().substring(0, 10);
      setReceivedDate(today);
      setPaymentMode('Bank Transfer');
      setBankReceiptName('');

      setChallanAmount('');
      setChallanDate('');
      setChallanRefNo('');
      setBankPaymentName('');
    }
  }, [visible, initialData, currentYear]);

  // Real-time balance calculation
  const calculatedBalance = useMemo(() => {
    const rec = Number(amountReceived) || 0;
    const paid = Number(challanAmount) || 0;
    return rec - paid;
  }, [amountReceived, challanAmount]);

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients;
    const q = clientSearch.toLowerCase();
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.companyName && c.companyName.toLowerCase().includes(q)) ||
        (c.fileNo && c.fileNo.toLowerCase().includes(q))
    );
  }, [clients, clientSearch]);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === clientId);
  }, [clients, clientId]);

  const handleSelectClient = (c: ClientOption) => {
    setClientId(c.id);
    if (!firmName) {
      setFirmName(c.companyName || c.name);
    }
    if (!fileNo && c.fileNo) {
      setFileNo(c.fileNo);
    }
    setShowClientPicker(false);
  };

  const handleSubmit = async () => {
    if (!clientId && !firmName.trim()) {
      Alert.alert(
        'Required Field',
        'Please select a client or enter a firm name.'
      );
      return;
    }

    if (!taxMonth) {
      Alert.alert('Required Field', 'Please select a tax month.');
      return;
    }

    const yearNum = Number(taxYear);
    if (!yearNum || isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      Alert.alert('Invalid Year', 'Please enter a valid tax year (e.g. 2026).');
      return;
    }

    if (!receivedDate) {
      Alert.alert('Required Field', 'Received Date is required.');
      return;
    }

    try {
      setLoading(true);
      const payload: any = {
        clientId: clientId || undefined,
        firmName: firmName.trim() || selectedClient?.name || 'Tax Challan',
        fileNo: fileNo.trim() || undefined,
        taxMonth,
        taxYear: yearNum,
        challanType,
        amountReceived: Number(amountReceived) || 0,
        paymentMode,
        receivedDate: new Date(receivedDate).toISOString(),
        bankReceiptName: bankReceiptName.trim() || undefined,
        challanAmount: Number(challanAmount) || 0,
        challanDate: challanDate ? new Date(challanDate).toISOString() : null,
        challanRefNo: challanRefNo.trim() || undefined,
        bankPaymentName: bankPaymentName.trim() || undefined,
      };

      await onSubmit(payload);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save challan record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.keyboardWrap}
      >
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleBackdropPress}
          />

          {/* Bottom Sheet Container */}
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
            {/* Top Drag Handle */}
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Modal Header */}
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                },
              ]}
            >
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                {isEditMode ? 'Edit Tax Challan' : 'New Tax Challan'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                activeOpacity={0.7}
                onPress={closeWithAnimation}
              >
                <Feather name="x" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Scrollable Form Body */}
            <ScrollView
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            >
              {/* 1. Client Picker */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.inputLabel, { color: theme.textSecondary }]}
                >
                  Client Account
                </Text>
                <TouchableOpacity
                  style={[
                    styles.pickerBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setShowClientPicker(true)}
                >
                  <Feather
                    name="briefcase"
                    size={14}
                    color={theme.textMuted}
                  />
                  <Text
                    style={[
                      styles.pickerBtnText,
                      {
                        color: selectedClient
                          ? theme.text
                          : theme.textMuted,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedClient ? selectedClient.name : 'Select Client...'}
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={theme.textMuted}
                  />
                </TouchableOpacity>
              </View>

              {/* 2. Firm Name & File No */}
              <View style={styles.rowTwoCols}>
                <View style={{ flex: 1.2 }}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Firm Name <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="file-text"
                      size={14}
                      color={theme.textMuted}
                    />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="Trade / Firm Name"
                      placeholderTextColor={theme.textMuted}
                      value={firmName}
                      onChangeText={setFirmName}
                    />
                  </View>
                </View>

                <View style={{ flex: 0.8 }}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    File No
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="hash" size={13} color={theme.textMuted} />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="e.g. F-102"
                      placeholderTextColor={theme.textMuted}
                      value={fileNo}
                      onChangeText={setFileNo}
                    />
                  </View>
                </View>
              </View>

              {/* 3. Tax Month */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.inputLabel, { color: theme.textSecondary }]}
                >
                  Tax Month <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsScroll}
                >
                  {MONTH_NAMES.map((m) => {
                    const isSel = taxMonth === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        style={[
                          styles.chipItem,
                          isSel && styles.chipItemActive,
                          {
                            backgroundColor: isSel
                              ? Brand.orange
                              : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                            borderColor: isSel
                              ? Brand.orange
                              : isDark
                              ? '#2a2a2a'
                              : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setTaxMonth(m)}
                      >
                        <Text
                          style={[
                            styles.chipItemText,
                            {
                              color: isSel
                                ? '#ffffff'
                                : theme.textSecondary,
                            },
                          ]}
                        >
                          {m.substring(0, 3)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* 4. Tax Year & Challan Type */}
              <View style={styles.rowTwoCols}>
                <View style={{ flex: 0.9 }}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Tax Year <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="calendar"
                      size={13}
                      color={theme.textMuted}
                    />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="YYYY"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="numeric"
                      value={taxYear}
                      onChangeText={setTaxYear}
                    />
                  </View>
                </View>

                <View style={{ flex: 1.6 }}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Challan Type <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipsScroll}
                  >
                    {CHALLAN_TYPES.map((t) => {
                      const isSel = challanType === t;
                      return (
                        <TouchableOpacity
                          key={t}
                          style={[
                            styles.chipItem,
                            isSel && styles.chipItemActive,
                            {
                              backgroundColor: isSel
                                ? Brand.orange
                                : isDark
                                ? '#1a1a1a'
                                : '#f8fafc',
                              borderColor: isSel
                                ? Brand.orange
                                : isDark
                                ? '#2a2a2a'
                                : '#e2e8f0',
                            },
                          ]}
                          onPress={() => setChallanType(t)}
                        >
                          <Text
                            style={[
                              styles.chipItemText,
                              {
                                color: isSel
                                  ? '#ffffff'
                                  : theme.textSecondary,
                              },
                            ]}
                          >
                            {t}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              {/* 5. Section: Client Payment (Inward) */}
              <View
                style={[
                  styles.scheduleBox,
                  {
                    backgroundColor: isDark ? '#161616' : '#fcfcfc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.scheduleHeader}>
                  <Text
                    style={[styles.scheduleHeaderTitle, { color: '#10b981' }]}
                  >
                    CLIENT PAYMENT (INWARD)
                  </Text>
                  <Feather name="arrow-down-left" size={14} color="#10b981" />
                </View>

                {/* Amount Received */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Amount Received <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: '#10b981',
                      }}
                    >
                      ₹
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: theme.text, fontWeight: '700' },
                      ]}
                      placeholder="0.00"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="numeric"
                      value={amountReceived}
                      onChangeText={setAmountReceived}
                    />
                  </View>
                </View>

                {/* Received Date & Payment Mode */}
                <View style={styles.rowTwoCols}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Received Date <Text style={{ color: '#ef4444' }}>*</Text>
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setShowDatePicker('RECEIVED')}
                    >
                      <Feather
                        name="calendar"
                        size={13}
                        color={theme.textMuted}
                      />
                      <Text
                        style={[
                          styles.pickerBtnText,
                          {
                            color: receivedDate
                              ? theme.text
                              : theme.textMuted,
                          },
                        ]}
                      >
                        {receivedDate || 'YYYY-MM-DD'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Payment Mode
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipsScroll}
                    >
                      {PAYMENT_MODES.map((mode) => {
                        const isSel = paymentMode === mode;
                        return (
                          <TouchableOpacity
                            key={mode}
                            style={[
                              styles.chipItem,
                              isSel && styles.chipItemActive,
                              {
                                backgroundColor: isSel
                                  ? '#10b981'
                                  : isDark
                                  ? '#1a1a1a'
                                  : '#f8fafc',
                                borderColor: isSel
                                  ? '#10b981'
                                  : isDark
                                  ? '#2a2a2a'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => setPaymentMode(mode)}
                          >
                            <Text
                              style={[
                                styles.chipItemText,
                                {
                                  color: isSel
                                    ? '#ffffff'
                                    : theme.textSecondary,
                                },
                              ]}
                            >
                              {mode}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>

                {/* Bank / Receipt Info */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Bank / Receipt Details
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="credit-card"
                      size={13}
                      color={theme.textMuted}
                    />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="e.g. HDFC Bank - Ref #12345"
                      placeholderTextColor={theme.textMuted}
                      value={bankReceiptName}
                      onChangeText={setBankReceiptName}
                    />
                  </View>
                </View>
              </View>

              {/* 6. Section: Government Deposit (Outward) */}
              <View
                style={[
                  styles.scheduleBox,
                  {
                    backgroundColor: isDark ? '#161616' : '#fcfcfc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.scheduleHeader}>
                  <Text
                    style={[styles.scheduleHeaderTitle, { color: '#0284c7' }]}
                  >
                    GOVERNMENT DEPOSIT (OUTWARD)
                  </Text>
                  <Feather name="arrow-up-right" size={14} color="#0284c7" />
                </View>

                {/* Challan Amount Paid */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Challan Amount Paid
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: '#0284c7',
                      }}
                    >
                      ₹
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: theme.text, fontWeight: '700' },
                      ]}
                      placeholder="0.00"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="numeric"
                      value={challanAmount}
                      onChangeText={setChallanAmount}
                    />
                  </View>
                </View>

                {/* Payment Date & Challan Ref No */}
                <View style={styles.rowTwoCols}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Payment Date
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerBtn,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setShowDatePicker('CHALLAN')}
                    >
                      <Feather
                        name="calendar"
                        size={13}
                        color={theme.textMuted}
                      />
                      <Text
                        style={[
                          styles.pickerBtnText,
                          {
                            color: challanDate
                              ? theme.text
                              : theme.textMuted,
                          },
                        ]}
                      >
                        {challanDate || 'Select Date'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Challan Ref No
                    </Text>
                    <View
                      style={[
                        styles.textInputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather
                        name="tag"
                        size={13}
                        color={theme.textMuted}
                      />
                      <TextInput
                        style={[styles.textInput, { color: theme.text }]}
                        placeholder="Ref No"
                        placeholderTextColor={theme.textMuted}
                        value={challanRefNo}
                        onChangeText={setChallanRefNo}
                      />
                    </View>
                  </View>
                </View>

                {/* Paid Via Bank Name */}
                <View style={styles.inputGroup}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Paid Via (Bank Name)
                  </Text>
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="globe"
                      size={13}
                      color={theme.textMuted}
                    />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="e.g. State Bank of India"
                      placeholderTextColor={theme.textMuted}
                      value={bankPaymentName}
                      onChangeText={setBankPaymentName}
                    />
                  </View>
                </View>
              </View>

              {/* 7. Live Balance Preview */}
              <View
                style={[
                  styles.balanceBox,
                  {
                    backgroundColor: isDark
                      ? calculatedBalance === 0
                        ? 'rgba(16, 185, 129, 0.08)'
                        : 'rgba(234, 88, 12, 0.08)'
                      : calculatedBalance === 0
                      ? '#ecfdf5'
                      : Brand.orangeBg,
                    borderColor: isDark
                      ? calculatedBalance === 0
                        ? 'rgba(16, 185, 129, 0.2)'
                        : 'rgba(234, 88, 12, 0.2)'
                      : calculatedBalance === 0
                      ? '#a7f3d0'
                      : '#fed7aa',
                  },
                ]}
              >
                <View style={styles.balanceBoxHeader}>
                  <Text
                    style={[
                      styles.balanceBoxLabel,
                      {
                        color:
                          calculatedBalance === 0 ? '#10b981' : Brand.darkOrange,
                      },
                    ]}
                  >
                    {calculatedBalance === 0
                      ? 'FULLY SETTLED'
                      : 'NET BALANCE DUE'}
                  </Text>
                  <Text
                    style={[
                      styles.balanceBoxValue,
                      {
                        color:
                          calculatedBalance === 0 ? '#10b981' : Brand.darkOrange,
                      },
                    ]}
                  >
                    ₹{Math.round(calculatedBalance).toLocaleString('en-IN')}
                  </Text>
                </View>
                <Text
                  style={[styles.balanceBoxFormula, { color: theme.textMuted }]}
                >
                  Formula: Received (₹{Number(amountReceived) || 0}) − Paid (₹
                  {Number(challanAmount) || 0})
                </Text>
              </View>
            </ScrollView>

            {/* Modal Footer */}
            <View
              style={[
                styles.modalFooter,
                {
                  borderTopColor: isDark ? '#262626' : '#f1f5f9',
                  backgroundColor: isDark ? '#161616' : '#ffffff',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                activeOpacity={0.8}
                onPress={closeWithAnimation}
                disabled={loading}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
                activeOpacity={0.85}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="check" size={14} color="#ffffff" />
                    <Text style={styles.submitBtnText}>
                      {isEditMode ? 'Update Record' : 'Save Record'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </AdaptiveKeyboardAvoidingView>

      {/* Client Picker Modal Sheet */}
      {showClientPicker && (
        <Modal
          transparent
          animationType="fade"
          visible={showClientPicker}
          onRequestClose={() => setShowClientPicker(false)}
        >
          <TouchableOpacity
            style={styles.clientPickerBackdrop}
            activeOpacity={1}
            onPress={() => setShowClientPicker(false)}
          >
            <View
              style={[
                styles.clientPickerSheet,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.clientPickerHeader}>
                <Text style={[styles.clientPickerTitle, { color: theme.text }]}>
                  Select Client
                </Text>
                <TouchableOpacity onPress={() => setShowClientPicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Search input in picker */}
              <View
                style={[
                  styles.clientSearchBox,
                  {
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="search" size={14} color={theme.textMuted} />
                <TextInput
                  style={[styles.clientSearchInput, { color: theme.text }]}
                  placeholder="Search client name, company or file..."
                  placeholderTextColor={theme.textMuted}
                  value={clientSearch}
                  onChangeText={setClientSearch}
                  autoFocus
                />
              </View>

              <ScrollView style={{ maxHeight: 300 }}>
                {filteredClients.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                      No clients found
                    </Text>
                  </View>
                ) : (
                  filteredClients.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.clientPickerItem,
                        {
                          borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                        },
                      ]}
                      onPress={() => handleSelectClient(c)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.clientPickerItemName,
                            { color: theme.text },
                          ]}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                        {c.companyName ? (
                          <Text
                            style={[
                              styles.clientPickerItemSub,
                              { color: theme.textSecondary },
                            ]}
                            numberOfLines={1}
                          >
                            {c.companyName}
                          </Text>
                        ) : null}
                      </View>
                      {clientId === c.id && (
                        <Feather name="check" size={16} color="#10b981" />
                      )}
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Date Picker Modal */}
      {showDatePicker && (
        <Modal
          transparent
          animationType="fade"
          visible={!!showDatePicker}
          onRequestClose={() => setShowDatePicker(null)}
        >
          <View style={styles.calendarModalBackdrop}>
            <View
              style={[
                styles.calendarModalCard,
                { backgroundColor: isDark ? '#1c1c1c' : '#ffffff' },
              ]}
            >
              <Calendar
                selectedDate={
                  showDatePicker === 'RECEIVED' ? receivedDate : challanDate
                }
                onSelectDate={(dt) => {
                  if (showDatePicker === 'RECEIVED') {
                    setReceivedDate(dt);
                  } else {
                    setChallanDate(dt);
                  }
                  setShowDatePicker(null);
                }}
                onClose={() => setShowDatePicker(null)}
                title={
                  showDatePicker === 'RECEIVED'
                    ? 'Select Received Date'
                    : 'Select Payment Date'
                }
              />
            </View>
          </View>
        </Modal>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    width: '100%',
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
  },
  scrollBody: {
    padding: 16,
    gap: 14,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  textInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  pickerBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 6,
  },
  chipItem: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipItemActive: {
    backgroundColor: Brand.orange,
    borderColor: Brand.orange,
  },
  chipItemText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scheduleBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduleHeaderTitle: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  balanceBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  balanceBoxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceBoxLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  balanceBoxValue: {
    fontSize: 16,
    fontWeight: '900',
  },
  balanceBoxFormula: {
    fontSize: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  clientPickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  clientPickerSheet: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  clientPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
  },
  clientPickerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  clientSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  clientSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  clientPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  clientPickerItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  clientPickerItemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  calendarModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  calendarModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    overflow: 'hidden',
  },
});
