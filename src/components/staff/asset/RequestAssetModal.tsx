// Breadcrumb: bas_mobile/src/components/staff/asset/RequestAssetModal.tsx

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
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { ASSET_CATEGORY_LABELS, assetService } from './assetService';

export interface RequestAssetModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

const PRIORITIES = [
  { id: 'LOW', label: 'Low', color: '#64748b' },
  { id: 'MEDIUM', label: 'Medium', color: '#3b82f6' },
  { id: 'HIGH', label: 'High', color: '#ef4444' },
];

export const RequestAssetModal: React.FC<RequestAssetModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [category, setCategory] = useState('IT_HARDWARE');
  const [priority, setPriority] = useState('MEDIUM');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setCategory('IT_HARDWARE');
    setPriority('MEDIUM');
    setReason('');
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

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Alert.alert('Reason Required', 'Please explain why you need this asset equipment.');
      return;
    }

    setSubmitting(true);
    try {
      await assetService.submitAssetRequest(apiUrl, token, {
        category,
        reason: reason.trim(),
        priority,
      });
      Alert.alert('Request Submitted', 'Your asset request has been submitted to administration for review.');
      resetForm();
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Request Failed', err.message || 'Could not submit asset request.');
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
                  <Feather name="plus-circle" size={12} color="#10b981" />
                  <Text style={styles.navTagText}>EQUIPMENT REQUEST</Text>
                </View>
                <Text
                  style={[
                    styles.navTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Request Asset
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
            {/* Category */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Equipment Category <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catChipsScroll}
              >
                {Object.entries(ASSET_CATEGORY_LABELS).map(([k, label]) => {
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

            {/* Priority */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Urgency / Priority <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const isSelected = priority === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.priorityBtn,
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
                      onPress={() => setPriority(p.id)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.priorityBtnText,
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
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Reason */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Reason / Requirement Details <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View
                style={[
                  styles.textInputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    height: 100,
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
                  placeholder="Explain what equipment you require and project justification (e.g. Laptop upgrade for high-load development, second monitor, etc.)..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  numberOfLines={4}
                />
              </View>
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
                  <Text style={styles.submitBtnText}>Submit Asset Request</Text>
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
    maxHeight: '85%',
    minHeight: '60%',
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
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  priorityBtnText: {
    fontSize: 12,
  },
  textInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  footerActions: {
    paddingHorizontal: 16,
    paddingVertical: 12,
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

