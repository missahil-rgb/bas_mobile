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
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { ASSET_CATEGORIES, ASSET_CATEGORY_LABELS, assetService } from './assetService';

export interface RequestAssetModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

const URGENCY_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;

export const RequestAssetModal: React.FC<RequestAssetModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State matching website
  const [formData, setFormData] = useState({
    category: '',
    urgency: 'MEDIUM',
    reason: '',
  });

  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const resetForm = () => {
    setFormData({ category: '', urgency: 'MEDIUM', reason: '' });
    setError(null);
    setShowCategoryPicker(false);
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
    setError(null);

    // 1. STRICT Client-Side Validation matching website
    if (!formData.category) {
      setError('Please select a category.');
      return;
    }
    if (formData.reason.trim().length < 10) {
      setError('Reason must be at least 10 characters long.');
      return;
    }

    setLoading(true);

    try {
      // Prepare Payload
      const payload = {
        category: formData.category,
        reason: formData.reason.trim(),
        priority: formData.urgency,
      };

      await assetService.submitAssetRequest(apiUrl, token, payload);

      onSuccess();
      closeWithAnimation();
      resetForm();
    } catch (err: any) {
      const genericMsg = err?.message || 'Failed to submit request';
      setError(genericMsg);
    } finally {
      setLoading(false);
    }
  };

  const isReasonWarning = formData.reason.length > 0 && formData.reason.length < 10;
  const isSubmitDisabled = loading || formData.reason.length < 10 || !formData.category;
  const selectedCategoryLabel = formData.category
    ? ASSET_CATEGORY_LABELS[formData.category] || formData.category
    : '';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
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
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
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

          {/* Modal Header matching website */}
          <View
            style={[
              styles.headerRow,
              {
                borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                backgroundColor: isDark ? '#171717' : '#f8fafc',
              },
            ]}
          >
            <View style={styles.headerTitleWrap}>
              <Feather name="alert-circle" size={18} color={Brand.orange} />
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Request New Asset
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
            {/* Error Banner */}
            {error ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.12)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.3)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather
                  name="alert-circle"
                  size={15}
                  color="#ef4444"
                  style={{ marginTop: 1 }}
                />
                <Text
                  style={[
                    styles.errorText,
                    { color: isDark ? '#f87171' : '#dc2626' },
                  ]}
                >
                  {error}
                </Text>
              </View>
            ) : null}

            {/* Asset Category Dropdown */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ASSET CATEGORY <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.dropdownTrigger,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor:
                      !formData.category && error
                        ? '#ef4444'
                        : isDark
                        ? '#262626'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowCategoryPicker((prev) => !prev)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dropdownTriggerText,
                    {
                      color: formData.category
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                        ? '#737373'
                        : '#94a3b8',
                    },
                  ]}
                >
                  {selectedCategoryLabel || 'Select a category...'}
                </Text>
                <Feather
                  name={showCategoryPicker ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>

              {/* Category Picker List */}
              {showCategoryPicker && (
                <View
                  style={[
                    styles.dropdownMenu,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  {ASSET_CATEGORIES.map((cat) => {
                    const isSelected = formData.category === cat.value;
                    return (
                      <TouchableOpacity
                        key={cat.value}
                        style={[
                          styles.dropdownItem,
                          isSelected && {
                            backgroundColor: isDark
                              ? 'rgba(234, 88, 12, 0.15)'
                              : '#fff7ed',
                          },
                        ]}
                        onPress={() => {
                          setFormData((prev) => ({
                            ...prev,
                            category: cat.value,
                          }));
                          setShowCategoryPicker(false);
                          if (error) setError(null);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            {
                              color: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#e5e5e5'
                                : '#1e293b',
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {cat.label}
                        </Text>
                        {isSelected && (
                          <Feather
                            name="check"
                            size={16}
                            color={Brand.orange}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Urgency Level Selection */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                URGENCY LEVEL
              </Text>

              <View style={styles.urgencyGrid}>
                {URGENCY_LEVELS.map((level) => {
                  const isSelected = formData.urgency === level;
                  return (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.urgencyBtn,
                        isSelected
                          ? {
                              backgroundColor: isDark ? '#262626' : '#1e293b',
                              borderColor: isDark ? '#525252' : '#0f172a',
                            }
                          : {
                              backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                              borderColor: isDark ? '#262626' : '#e2e8f0',
                            },
                      ]}
                      onPress={() =>
                        setFormData((prev) => ({ ...prev, urgency: level }))
                      }
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.urgencyBtnText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Reason Textarea */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                REASON / REQUIREMENTS <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View
                style={[
                  styles.textInputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isReasonWarning
                      ? '#f87171'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Please describe why you need this asset (min 10 chars)..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={formData.reason}
                  onChangeText={(text) => {
                    setFormData((prev) => ({ ...prev, reason: text }));
                    if (error && text.trim().length >= 10) setError(null);
                  }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {/* Character Count Hint */}
              <View style={styles.charCountRow}>
                <Text
                  style={[
                    styles.charCountText,
                    {
                      color: isReasonWarning
                        ? '#ef4444'
                        : isDark
                        ? '#737373'
                        : '#94a3b8',
                    },
                  ]}
                >
                  {formData.reason.length} / 10 characters minimum
                </Text>
              </View>
            </View>

            <View style={{ height: 16 }} />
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
                {
                  backgroundColor: Brand.orange,
                  opacity: isSubmitDisabled ? 0.6 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
              activeOpacity={0.8}
            >
              {loading ? (
                <View style={styles.submitBtnInner}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submitting Request...</Text>
                </View>
              ) : (
                <View style={styles.submitBtnInner}>
                  <Feather name="send" size={15} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submit Request</Text>
                </View>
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
    maxHeight: '90%',
    minHeight: '65%',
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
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
    padding: 20,
    gap: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  formGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  dropdownTriggerText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  dropdownMenu: {
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.15)',
  },
  dropdownItemText: {
    fontSize: 13,
  },
  urgencyGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  urgencyBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  urgencyBtnText: {
    fontSize: 12,
  },
  textInputWrap: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 110,
  },
  textInput: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    minHeight: 85,
  },
  charCountRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  charCountText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  footerActions: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  submitBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  submitBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
