// Breadcrumb: bas_mobile/src/components/staff/asset/ReportIssueModal.tsx

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Asset, assetService } from './assetService';

export interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
  asset: Asset | null;
  mode: 'MAINTENANCE' | 'RETURN';
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  visible,
  onClose,
  asset,
  mode,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();

  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [submitting, setSubmitting] = useState(false);

  if (!asset) return null;

  const isReturn = mode === 'RETURN';
  const title = isReturn ? 'Request Asset Return' : 'Report Asset Issue';
  const tag = isReturn ? 'ASSET RETURN' : 'MAINTENANCE';

  const resetForm = () => {
    setReason('');
    setPriority('MEDIUM');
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
      Alert.alert(
        'Reason Required',
        isReturn
          ? 'Please state the reason for returning this asset.'
          : 'Please describe the problem or hardware fault.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isReturn) {
        await assetService.requestReturn(apiUrl, token, asset.id, reason.trim());
        Alert.alert('Return Requested', 'Your return request has been submitted for admin verification.');
      } else {
        await assetService.reportIssue(apiUrl, token, asset.id, {
          reason: reason.trim(),
          priority,
        });
        Alert.alert('Issue Reported', 'Asset maintenance ticket has been logged and assigned for inspection.');
      }

      resetForm();
      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Action Failed', err.message || 'Could not complete request.');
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
                      backgroundColor: isReturn
                        ? isDark
                          ? 'rgba(59, 130, 246, 0.15)'
                          : '#eff6ff'
                        : isDark
                        ? 'rgba(249, 115, 22, 0.15)'
                        : '#fff7ed',
                    },
                  ]}
                >
                  <Feather
                    name={isReturn ? 'corner-up-left' : 'tool'}
                    size={12}
                    color={isReturn ? '#3b82f6' : Brand.orange}
                  />
                  <Text
                    style={[
                      styles.navTagText,
                      { color: isReturn ? '#3b82f6' : Brand.orange },
                    ]}
                  >
                    {tag}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.navTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {title}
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
              style={styles.bodyContent}
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            >
            {/* Asset Mini Pill */}
            <View
              style={[
                styles.assetPill,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Feather name="box" size={14} color={Brand.orange} />
              <Text
                style={[
                  styles.assetPillCode,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {asset.assetCode}:
              </Text>
              <Text
                style={[
                  styles.assetPillName,
                  { color: isDark ? '#d4d4d4' : '#334155' },
                ]}
                numberOfLines={1}
              >
                {asset.name}
              </Text>
            </View>

            {/* If Maintenance: Priority selector */}
            {!isReturn && (
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.formLabel,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Issue Severity <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>

                <View style={styles.priorityRow}>
                  {['LOW', 'MEDIUM', 'HIGH'].map((p) => {
                    const isSelected = priority === p;
                    return (
                      <TouchableOpacity
                        key={p}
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
                        onPress={() => setPriority(p)}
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
                          {p}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Reason Input */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.formLabel,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isReturn ? 'Return Reason' : 'Problem Description'}{' '}
                <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              <View
                style={[
                  styles.textInputWrap,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    height: 100,
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder={
                    isReturn
                      ? 'Explain why this equipment is being returned (e.g. project handover, no longer needed, replacement received)...'
                      : 'Describe the issue (e.g. laptop battery not charging, display flickering, keyboard keys sticking)...'
                  }
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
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
                { backgroundColor: isReturn ? '#3b82f6' : Brand.orange },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name={isReturn ? 'corner-up-left' : 'check'}
                    size={16}
                    color="#ffffff"
                  />
                  <Text style={styles.submitBtnText}>
                    {isReturn ? 'Confirm Return Request' : 'Submit Issue'}
                  </Text>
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
    maxHeight: '80%',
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
  bodyContent: {
    padding: 16,
    gap: 14,
  },
  assetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  assetPillCode: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  assetPillName: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  priorityBtnText: {
    fontSize: 12,
  },
  textInputWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 8,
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

