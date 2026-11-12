// Breadcrumb: bas_mobile/src/components/staff/reimbursement/SubmitClaimModal.tsx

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
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  CATEGORY_LABELS,
  CreateReimbursementPayload,
  reimbursementService,
} from './reimbursementService';

export interface SubmitClaimModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export const SubmitClaimModal: React.FC<SubmitClaimModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 28 : 20);

  // Form States
  const [category, setCategory] = useState('TRAVEL');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attachedFiles, setAttachedFiles] = useState<
    Array<{ uri: string; name: string; type: string }>
  >([]);
  const [submitting, setSubmitting] = useState(false);

  // Categories list
  const [categories, setCategories] = useState<
    Array<{ label: string; value: string }>
  >([]);

  useEffect(() => {
    if (!visible || !apiUrl || !token) return;
    reimbursementService.fetchCategories(apiUrl, token).then(setCategories);
  }, [visible, apiUrl, token]);

  const resetForm = () => {
    setCategory('TRAVEL');
    setAmount('');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setAttachedFiles([]);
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

  // Pick Document / Receipt
  const handlePickReceipt = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setAttachedFiles((prev) => [
          ...prev,
          {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || 'application/octet-stream',
          },
        ]);
      }
    } catch (err: any) {
      Alert.alert('File Picker Error', err.message || 'Could not pick file.');
    }
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Claim
  const handleSubmit = async () => {
    const numAmount = parseFloat(amount.replace(/,/g, ''));
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Amount Required', 'Please enter a valid expense amount greater than ₹0.');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Description Required', 'Please describe the nature and justification of this expense.');
      return;
    }

    const payload: CreateReimbursementPayload = {
      category,
      amount: numAmount,
      description: description.trim(),
      date,
      files: attachedFiles,
    };

    setSubmitting(true);
    try {
      await reimbursementService.submitClaim(apiUrl, token, payload);
      Alert.alert('Claim Submitted', `Your reimbursement claim for ${reimbursementService.formatInr(numAmount)} has been submitted.`);
      resetForm();
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to submit reimbursement claim.');
    } finally {
      setSubmitting(false);
    }
  };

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

            {/* Modal Navbar */}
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
                  <Feather name="file-plus" size={12} color="#10b981" />
                  <Text style={styles.navTagText}>SUBMIT EXPENSE</Text>
                </View>
                <Text
                  style={[
                    styles.navTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  New Reimbursement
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
            {/* 1. Category Selector */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Expense Category <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catChipsScroll}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => {
                  const isSelected = category === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      style={[
                        styles.catChip,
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
                      onPress={() => setCategory(k)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#d4d4d4'
                              : '#475569',
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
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
                      +{reimbursementService.formatInr(qAmt)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* 3. Expense Date */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Expense Date (YYYY-MM-DD) <Text style={{ color: '#ef4444' }}>*</Text>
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
                  name="calendar"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                />
              </View>
            </View>

            {/* 4. Description / Reason */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Description / Purpose <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View
                style={[
                  styles.textInputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    height: 80,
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
                  placeholder="Provide details about the expense (e.g. travel route, client meeting purpose, invoice number)..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>

            {/* 5. Receipt Attachments */}
            <View style={styles.formGroup}>
              <View style={styles.attachmentHeaderRow}>
                <Text
                  style={[
                    styles.formLabel,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Bill / Receipt Attachments
                </Text>
                <TouchableOpacity
                  style={[
                    styles.attachBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#f1f5f9',
                      borderColor: isDark ? '#404040' : '#e2e8f0',
                    },
                  ]}
                  onPress={handlePickReceipt}
                  activeOpacity={0.7}
                >
                  <Feather name="paperclip" size={13} color={Brand.orange} />
                  <Text style={styles.attachBtnText}>Attach File</Text>
                </TouchableOpacity>
              </View>

              {attachedFiles.length > 0 ? (
                <View style={styles.attachedFilesList}>
                  {attachedFiles.map((file, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.attachedFileItem,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#262626' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="file" size={14} color={Brand.orange} />
                      <Text
                        style={[
                          styles.attachedFileName,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {file.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleRemoveFile(idx)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="trash-2" size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : (
                <Text
                  style={[
                    styles.noAttachHint,
                    { color: isDark ? '#737373' : '#94a3b8' },
                  ]}
                >
                  Attach bills, invoices or screenshots (PDF / Images) to speed up approval.
                </Text>
              )}
            </View>

            <View style={{ height: 24 }} />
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
                  <Feather name="send" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submit Claim</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
  catChipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 12,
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
  attachmentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  attachBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.orange,
  },
  attachedFilesList: {
    gap: 6,
    marginTop: 4,
  },
  attachedFileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  attachedFileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  noAttachHint: {
    fontSize: 11,
    marginTop: 2,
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
});

