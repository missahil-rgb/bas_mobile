// Breadcrumb: bas_mobile/src/components/staff/grievance/CreateGrievanceModal.tsx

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
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  GrievanceCategory,
  GrievancePriority,
  CreateGrievancePayload,
  grievanceService,
} from './grievanceService';

export interface CreateGrievanceModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onCreated: () => void;
}

const CATEGORIES: { key: GrievanceCategory; label: string; icon: string }[] = [
  { key: 'HR', label: 'HR Policies', icon: 'users' },
  { key: 'PAYROLL', label: 'Payroll & Salary', icon: 'dollar-sign' },
  { key: 'FINANCE', label: 'Finance & Expense', icon: 'credit-card' },
  { key: 'IT', label: 'IT & Equipment', icon: 'cpu' },
  { key: 'WORKPLACE', label: 'Workplace & Safety', icon: 'shield' },
  { key: 'OTHER', label: 'General Dispute', icon: 'help-circle' },
];

const PRIORITIES: { key: GrievancePriority; label: string; color: string }[] = [
  { key: 'LOW', label: 'Low', color: '#10b981' },
  { key: 'MEDIUM', label: 'Medium', color: '#3b82f6' },
  { key: 'HIGH', label: 'High', color: '#ea580c' },
  { key: 'URGENT', label: 'Urgent', color: '#dc2626' },
];

export const CreateGrievanceModal: React.FC<CreateGrievanceModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onCreated,
}) => {
  const { isDark } = useTheme();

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

  // Form State
  const [category, setCategory] = useState<GrievanceCategory>('HR');
  const [priority, setPriority] = useState<GrievancePriority>('MEDIUM');
  const [title, setTitle] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<{
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setCategory('HR');
    setPriority('MEDIUM');
    setTitle('');
    setSubcategory('');
    setDescription('');
    setAttachmentFile(null);
    setErrors({});
  };

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '*/*'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setAttachmentFile({
          uri: asset.uri,
          name: asset.name || 'evidence.pdf',
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch {
      Alert.alert('Error', 'Failed to pick evidence file.');
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!title.trim()) {
      errs.title = 'Concern title is required';
    }

    if (!description.trim()) {
      errs.description = 'Please detail your grievance description';
    } else if (description.trim().length < 15) {
      errs.description = 'Please provide sufficient detail (at least 15 characters)';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const payload: CreateGrievancePayload = {
        category,
        priority,
        title: title.trim(),
        subcategory: subcategory.trim() || undefined,
        description: description.trim(),
        file: attachmentFile,
      };

      await grievanceService.createGrievance(apiUrl, token, payload);
      Alert.alert(
        'Grievance Logged',
        'Your concern has been submitted confidentially and routed directly to HR leadership.'
      );
      resetForm();
      onCreated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit grievance');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.backdropOverlay}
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
          <View style={styles.sheetHandleWrapper}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header Bar */}
          <View
            style={[
              styles.headerBar,
              {
                borderBottomColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.15)'
                      : '#fef2f2',
                  },
                ]}
              >
                <Feather name="shield" size={16} color="#ef4444" />
              </View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                File Confidential Grievance
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Scrollable Body */}
          <ScrollView
            style={styles.scrollWrapper}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Confidentiality Notice */}
            <View
              style={[
                styles.confidentialBanner,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.1)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239, 68, 68, 0.25)'
                    : '#fecaca',
                },
              ]}
            >
              <Feather name="lock" size={14} color="#ef4444" style={{ marginTop: 1 }} />
              <Text style={styles.confidentialText}>
                Your report is protected under whistleblower and workplace confidentiality policies.
              </Text>
            </View>

            {/* Category Chips */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                GRIEVANCE CATEGORY <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View style={styles.chipsWrap}>
                {CATEGORIES.map((c) => {
                  const isSelected = category === c.key;
                  return (
                    <TouchableOpacity
                      key={c.key}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setCategory(c.key)}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={c.icon as any}
                        size={12}
                        color={isSelected ? '#ffffff' : isDark ? '#a3a3a3' : '#64748b'}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.categoryChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#d4d4d4'
                              : '#334155',
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Priority Chips */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                SEVERITY / PRIORITY
              </Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const isSelected = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[
                        styles.priorityChip,
                        {
                          backgroundColor: isSelected
                            ? p.color
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSelected
                            ? p.color
                            : isDark
                            ? '#262626'
                            : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setPriority(p.key)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.priorityChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                            fontWeight: isSelected ? '800' : '600',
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

            {/* Subject / Title */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CONCERN SUBJECT / TITLE <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.title
                      ? '#ef4444'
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
                  placeholder="e.g. Unfair overtime deduction, Team dispute"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={title}
                  onChangeText={(val) => {
                    setTitle(val);
                    if (errors.title) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.title;
                        return copy;
                      });
                    }
                  }}
                />
              </View>
              {errors.title ? (
                <Text style={styles.errorText}>{errors.title}</Text>
              ) : null}
            </View>

            {/* Specific Subcategory / Department Topic */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                SUBCATEGORY OR INVOLVED DEPT <Text style={styles.optionalText}>(optional)</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Finance desk, Shift timing, Facility lead"
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={subcategory}
                  onChangeText={setSubcategory}
                />
              </View>
            </View>

            {/* Detailed Description */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                INCIDENT DETAILS & TIMELINE <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.textAreaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: errors.description
                      ? '#ef4444'
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textArea,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Clearly explain what happened, who was involved, when it occurred, and desired resolution."
                  placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                  value={description}
                  onChangeText={(val) => {
                    setDescription(val);
                    if (errors.description) {
                      setErrors((p) => {
                        const copy = { ...p };
                        delete copy.description;
                        return copy;
                      });
                    }
                  }}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                />
              </View>
              {errors.description ? (
                <Text style={styles.errorText}>{errors.description}</Text>
              ) : null}
            </View>

            {/* Evidence Attachment */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                SUPPORTING EVIDENCE <Text style={styles.optionalText}>(PDF, Screenshot, Email)</Text>
              </Text>

              {attachmentFile ? (
                <View
                  style={[
                    styles.fileAttachedBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.12)'
                        : '#fef2f2',
                      borderColor: '#ef4444',
                    },
                  ]}
                >
                  <View style={styles.fileLeft}>
                    <Feather name="paperclip" size={17} color="#ef4444" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text
                        style={[
                          styles.fileNameText,
                          { color: isDark ? '#ffffff' : '#0f172a' },
                        ]}
                        numberOfLines={1}
                      >
                        {attachmentFile.name}
                      </Text>
                      {attachmentFile.size ? (
                        <Text
                          style={[
                            styles.fileSizeText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {(attachmentFile.size / 1024).toFixed(0)} KB • Attached
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => setAttachmentFile(null)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="trash-2" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadTrigger,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#cbd5e1',
                    },
                  ]}
                  onPress={handlePickDocument}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="upload-cloud"
                    size={20}
                    color={Brand.orange}
                    style={{ marginBottom: 6 }}
                  />
                  <Text
                    style={[
                      styles.uploadTriggerText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Attach Evidence File
                  </Text>
                  <Text
                    style={[
                      styles.uploadTriggerSub,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    Screenshots, PDFs, or communication exports
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={{ height: 28 }} />
          </ScrollView>

          {/* Submit Action Bar */}
          <View
            style={[
              styles.bottomActionBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: '#ef4444' }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="shield" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Submit Grievance</Text>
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
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: '90%',
    display: 'flex',
    flexDirection: 'column',
  },
  sheetHandleWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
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
  scrollWrapper: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  confidentialBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  confidentialText: {
    fontSize: 11,
    lineHeight: 16,
    color: '#ef4444',
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  optionalText: {
    fontWeight: '500',
    letterSpacing: 0,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 11,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  priorityChipText: {
    fontSize: 11,
  },
  inputBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
    justifyContent: 'center',
  },
  textInput: {
    fontSize: 13,
    fontWeight: '600',
  },
  textAreaBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    minHeight: 110,
  },
  textArea: {
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  uploadTrigger: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTriggerText: {
    fontSize: 13,
    fontWeight: '700',
  },
  uploadTriggerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  fileAttachedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  fileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  fileNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fileSizeText: {
    fontSize: 10,
    marginTop: 1,
  },
  bottomActionBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 20,
    borderTopWidth: 1,
    width: '100%',
  },
  submitBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 8,
    width: '100%',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});

