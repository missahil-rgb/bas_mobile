// Breadcrumb: bas_mobile/src/components/staff/help/CreateTicketModal.tsx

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
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  HelpCategory,
  HelpPriority,
  EmployeeOption,
  CreateHelpPayload,
  helpService,
} from './helpService';

export interface CreateTicketModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onCreated: () => void;
}

const CATEGORIES: { key: HelpCategory; label: string; icon: string }[] = [
  { key: 'TECHNICAL_SUPPORT', label: 'Tech Support', icon: 'cpu' },
  { key: 'CODE_REVIEW', label: 'Code Review', icon: 'code' },
  { key: 'DOCUMENTATION', label: 'Docs', icon: 'file-text' },
  { key: 'CLIENT_HANDLING', label: 'Client Handling', icon: 'users' },
  { key: 'FINANCE_QUERY', label: 'Finance', icon: 'dollar-sign' },
  { key: 'HR_QUERY', label: 'HR Query', icon: 'user-check' },
  { key: 'GENERAL', label: 'General', icon: 'help-circle' },
];

const PRIORITIES: { key: HelpPriority; label: string; color: string }[] = [
  { key: 'LOW', label: 'Low', color: '#10b981' },
  { key: 'MEDIUM', label: 'Medium', color: '#f59e0b' },
  { key: 'HIGH', label: 'High', color: '#ef4444' },
  { key: 'URGENT', label: 'Urgent', color: '#dc2626' },
];

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onCreated,
}) => {
  const { theme, isDark } = useTheme();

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

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HelpCategory>('TECHNICAL_SUPPORT');
  const [priority, setPriority] = useState<HelpPriority>('MEDIUM');
  const [selectedResolverId, setSelectedResolverId] = useState<string>('');

  // Employees List
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');

  // Attachment
  const [fileAttachment, setFileAttachment] = useState<{
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null>(null);

  // Submitting
  const [submitting, setSubmitting] = useState(false);

  // Load employees when modal becomes visible
  useEffect(() => {
    if (visible && token && apiUrl) {
      loadEmployees();
    } else {
      // Reset form
      setTitle('');
      setDescription('');
      setCategory('TECHNICAL_SUPPORT');
      setPriority('MEDIUM');
      setSelectedResolverId('');
      setFileAttachment(null);
      setEmployeeSearch('');
    }
  }, [visible, token, apiUrl]);

  const loadEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const list = await helpService.fetchEmployees(apiUrl, token);
      setEmployees(list);
    } catch (err) {
      console.warn('Failed to load employees for ticket:', err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setFileAttachment({
          uri: asset.uri,
          name: asset.name || 'attachment.pdf',
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (e: any) {
      Alert.alert(
        'Attachment Failed',
        e.message || 'Unable to pick attachment.'
      );
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Field', 'Please provide a title for the ticket.');
      return;
    }
    if (!description.trim()) {
      Alert.alert(
        'Missing Field',
        'Please describe the issue or request details.'
      );
      return;
    }
    if (!selectedResolverId) {
      Alert.alert(
        'Missing Colleague',
        'Please select a colleague to assign this ticket to.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateHelpPayload = {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        resolverId: selectedResolverId,
        file: fileAttachment,
      };

      await helpService.createTicket(apiUrl, token, payload);
      Alert.alert('Success', 'Help ticket created successfully!');
      onCreated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter employees
  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.firstName || ''} ${emp.lastName || ''} ${emp.name || ''
      }`.toLowerCase();
    const username = emp.user?.username?.toLowerCase() || '';
    const q = employeeSearch.toLowerCase().trim();
    return fullName.includes(q) || username.includes(q);
  });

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
            <View>
              <Text
                style={[
                  styles.sheetTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Create Support Ticket
              </Text>
              <Text
                style={[
                  styles.sheetSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Submit an internal query, bug, or technical review.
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

          {/* Form Scroll View */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContent}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
          >
            {/* Title */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                TICKET TITLE <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="E.g. Database connection timeout on billing sync"
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            {/* Category Chips */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                CATEGORY
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsScroll}
              >
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      onPress={() => setCategory(cat.key)}
                      style={[
                        styles.chipBtn,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#2e2e2e'
                              : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={cat.icon as any}
                        size={12}
                        color={
                          isSelected
                            ? '#ffffff'
                            : isDark
                              ? '#a3a3a3'
                              : '#64748b'
                        }
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#475569',
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Priority Chips */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                PRIORITY
              </Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const isSelected = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      onPress={() => setPriority(p.key)}
                      style={[
                        styles.priorityBtn,
                        {
                          backgroundColor: isSelected
                            ? p.color
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: isSelected
                            ? p.color
                            : isDark
                              ? '#2e2e2e'
                              : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.priorityDot,
                          {
                            backgroundColor: isSelected
                              ? '#ffffff'
                              : p.color,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.priorityText,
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

            {/* Colleague / Resolver Selector */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                ASSIGN TO COLLEAGUE <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>

              {/* Quick Colleague Search if > 5 colleagues */}
              {employees.length > 5 && (
                <View
                  style={[
                    styles.empSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={13}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <TextInput
                    style={[
                      styles.empSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Search colleague name..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={employeeSearch}
                    onChangeText={setEmployeeSearch}
                  />
                  {employeeSearch.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setEmployeeSearch('')}
                    >
                      <Feather
                        name="x"
                        size={12}
                        color={isDark ? '#a3a3a3' : '#64748b'}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {loadingEmployees ? (
                <View style={styles.loadingEmpBox}>
                  <ActivityIndicator size="small" color={Brand.orange} />
                  <Text
                    style={[
                      styles.loadingEmpText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Loading colleagues...
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.colleaguesScroll}
                >
                  {filteredEmployees.map((emp) => {
                    const empUserId = emp.user?.id || emp.id;
                    const isSelected = selectedResolverId === empUserId;
                    const empName = `${emp.firstName || ''} ${emp.lastName || ''
                      }`.trim() || emp.name || emp.user?.username || 'Staff';

                    return (
                      <TouchableOpacity
                        key={emp.id}
                        onPress={() => setSelectedResolverId(empUserId)}
                        style={[
                          styles.empChip,
                          {
                            backgroundColor: isSelected
                              ? isDark
                                ? 'rgba(249, 115, 22, 0.15)'
                                : '#fff7ed'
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
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.empAvatar,
                            {
                              backgroundColor: isSelected
                                ? Brand.orange
                                : isDark
                                  ? '#333333'
                                  : '#e2e8f0',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.empAvatarText,
                              {
                                color: isSelected
                                  ? '#ffffff'
                                  : isDark
                                    ? '#d4d4d4'
                                    : '#475569',
                              },
                            ]}
                          >
                            {empName.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.empChipName,
                            {
                              color: isSelected
                                ? Brand.orange
                                : isDark
                                  ? '#e5e5e5'
                                  : '#334155',
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {empName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* Description */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                DESCRIPTION <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.textAreaInput,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Explain the background, error traces, or exact deliverable requested..."
                placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
              />
            </View>

            {/* Attachment Button */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#e5e5e5' : '#334155' },
                ]}
              >
                ATTACHMENT (OPTIONAL)
              </Text>

              {fileAttachment ? (
                <View
                  style={[
                    styles.attachedFileBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.attachedFileLeft}>
                    <Feather name="paperclip" size={14} color={Brand.orange} />
                    <Text
                      style={[
                        styles.attachedFileName,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {fileAttachment.name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setFileAttachment(null)}
                    style={styles.removeFileBtn}
                  >
                    <Feather name="trash-2" size={14} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.attachBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                  onPress={handlePickDocument}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="upload-cloud"
                    size={16}
                    color={Brand.orange}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.attachBtnText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Choose Document / Log Screenshot
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={{ height: 24 }} />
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
              style={[
                styles.cancelBtn,
                { borderColor: isDark ? '#333333' : '#e2e8f0' },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="send" size={14} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Create Ticket</Text>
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
    maxHeight: '92%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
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
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  sheetSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 14,
  },
  formContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  textInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
  },
  textAreaInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    minHeight: 85,
    textAlignVertical: 'top',
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 11,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 5,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontSize: 11,
  },
  empSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    height: 36,
    marginBottom: 8,
  },
  empSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  loadingEmpBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  loadingEmpText: {
    fontSize: 12,
  },
  colleaguesScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  empChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  empAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarText: {
    fontSize: 10,
    fontWeight: '800',
  },
  empChipName: {
    fontSize: 11,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 14,
  },
  attachBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  attachedFileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  attachedFileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    gap: 8,
  },
  attachedFileName: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  removeFileBtn: {
    padding: 4,
  },
  bottomActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
