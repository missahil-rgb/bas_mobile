// Breadcrumb: bas_mobile/src/components/admin/help/AdminHelpCreateModal.tsx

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
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { FileAttachment } from '../../../utils/uploadHelper';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminHelpTemplate,
  HELP_CATEGORIES,
  HELP_PRIORITIES,
  HelpEmployeeOption,
  adminHelpService,
} from './adminHelpService';

export interface AdminHelpCreateModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  employees: HelpEmployeeOption[];
  templates: AdminHelpTemplate[];
  onCreated: () => void;
}

const getDefaultDueDateStr = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const addDaysDateStr = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const AdminHelpCreateModal: React.FC<AdminHelpCreateModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  employees,
  templates,
  onCreated,
}) => {
  const { isDark } = useTheme();

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('NONE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [resolverId, setResolverId] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [dueDateStr, setDueDateStr] = useState(getDefaultDueDateStr);
  const [attachment, setAttachment] = useState<FileAttachment | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    if (visible) {
      setTitle('');
      setDescription('');
      setCategory('GENERAL');
      setPriority('MEDIUM');
      setResolverId('');
      setEmployeeSearch('');
      setDueDateStr(getDefaultDueDateStr());
      setAttachment(null);
      const def = templates.find((t) => t.isDefault);
      setSelectedTemplateId(def ? def.id : 'NONE');
    }
  }, [visible, templates]);

  const activeTemplateFields = useMemo(() => {
    if (selectedTemplateId === 'NONE') return [];
    const found = templates.find((t) => t.id === selectedTemplateId);
    return found?.fields || [];
  }, [selectedTemplateId, templates]);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return employees.slice(0, 40);
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        (e.department || '').toLowerCase().includes(q)
    );
  }, [employees, employeeSearch]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.userId === resolverId) || null,
    [employees, resolverId]
  );

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        setAttachment({
          uri: asset.uri,
          name: asset.name || 'attachment',
          type: asset.mimeType || 'application/octet-stream',
          size: asset.size,
        });
      }
    } catch (err: any) {
      Alert.alert(
        'Attachment Failed',
        err?.message || 'Unable to pick attachment.'
      );
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Subject', 'Please provide a brief issue title.');
      return;
    }
    if (!description.trim()) {
      Alert.alert(
        'Missing Description',
        'Please describe the issue or request details.'
      );
      return;
    }
    if (!resolverId) {
      Alert.alert(
        'Missing Assignee',
        'Please select a colleague to assign this slip to.'
      );
      return;
    }

    let dueIso: string | null = null;
    if (dueDateStr.trim()) {
      const parsed = new Date(`${dueDateStr.trim()}T19:00:00`);
      if (isNaN(parsed.getTime())) {
        Alert.alert(
          'Invalid Due Date',
          'Use YYYY-MM-DD format (e.g., 2026-11-28) or clear the field.'
        );
        return;
      }
      dueIso = parsed.toISOString();
    }

    setSubmitting(true);
    try {
      await adminHelpService.createRequest(apiUrl, token, {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        resolverId,
        dueDate: dueIso,
        dynamicFields: activeTemplateFields,
        file: attachment,
      });
      hapticFeedback.success();
      Alert.alert('Success', 'Help Slip raised successfully!');
      onCreated();
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create Help Slip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={closeWithAnimation}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        <TouchableOpacity
          style={styles.backdrop}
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
          <View style={styles.handleWrap} {...panResponder.panHandlers}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerLeft}>
              <Feather name="help-circle" size={17} color={Brand.orange} />
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Raise Help Slip
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={17}
                color={isDark ? '#d4d4d4' : '#475569'}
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
            {/* Template Selector */}
            {templates.length > 0 && (
              <View
                style={[
                  styles.templateBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.1)'
                      : '#eef2ff',
                    borderColor: isDark
                      ? 'rgba(99, 102, 241, 0.3)'
                      : '#c7d2fe',
                  },
                ]}
              >
                <Text style={styles.templateLabel}>REQUEST TEMPLATE</Text>
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipStrip}
                >
                  {templates.map((t) => {
                    const active = selectedTemplateId === t.id;
                    return (
                      <TouchableOpacity
                        key={t.id}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? '#6366f1'
                              : isDark
                                ? '#141414'
                                : '#ffffff',
                            borderColor: active
                              ? '#6366f1'
                              : isDark
                                ? '#333333'
                                : '#cbd5e1',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedTemplateId(t.id);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: active
                                ? '#ffffff'
                                : isDark
                                  ? '#e5e5e5'
                                  : '#334155',
                            },
                          ]}
                        >
                          {t.name}
                          {t.isDefault ? ' (Default)' : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          selectedTemplateId === 'NONE'
                            ? '#6366f1'
                            : isDark
                              ? '#141414'
                              : '#ffffff',
                        borderColor:
                          selectedTemplateId === 'NONE'
                            ? '#6366f1'
                            : isDark
                              ? '#333333'
                              : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setSelectedTemplateId('NONE');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color:
                            selectedTemplateId === 'NONE'
                              ? '#ffffff'
                              : isDark
                                ? '#e5e5e5'
                                : '#334155',
                        },
                      ]}
                    >
                      General Query (No Form)
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
                {activeTemplateFields.length > 0 && (
                  <Text
                    style={[
                      styles.templateNote,
                      { color: isDark ? '#a5b4fc' : '#4f46e5' },
                    ]}
                  >
                    {activeTemplateFields.length} proof{' '}
                    {activeTemplateFields.length === 1 ? 'field' : 'fields'}{' '}
                    attached for assignee completion.
                  </Text>
                )}
              </View>
            )}

            {/* Subject */}
            <View
              onLayout={(e) =>
                registerFieldY('title', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                SUBJECT *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Brief issue title..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={title}
                onChangeText={setTitle}
                onFocus={() => handleFieldFocus('title')}
              />
            </View>

            {/* Category */}
            <View>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                CATEGORY
              </Text>
              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipStrip}
              >
                {HELP_CATEGORIES.map((cat) => {
                  const active = category === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active
                            ? Brand.orange
                            : isDark
                              ? '#2e2e2e'
                              : '#cbd5e1',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setCategory(cat.key);
                      }}
                    >
                      <Feather
                        name={cat.icon}
                        size={12}
                        color={
                          active
                            ? '#ffffff'
                            : isDark
                              ? '#a3a3a3'
                              : '#64748b'
                        }
                      />
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#334155',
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

            {/* Priority */}
            <View>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                PRIORITY
              </Text>
              <View style={styles.priorityRow}>
                {HELP_PRIORITIES.map((p) => {
                  const active = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[
                        styles.priorityBtn,
                        {
                          backgroundColor: active
                            ? p.color
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active
                            ? p.color
                            : isDark
                              ? '#2e2e2e'
                              : '#cbd5e1',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setPriority(p.key);
                      }}
                    >
                      <Text
                        style={[
                          styles.priorityText,
                          {
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#475569',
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

            {/* Assignee Picker */}
            <View
              onLayout={(e) =>
                registerFieldY('assignee', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ASSIGN TO *
              </Text>

              {selectedEmployee && (
                <View
                  style={[
                    styles.selectedPersonPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark
                        ? 'rgba(16, 185, 129, 0.35)'
                        : '#a7f3d0',
                    },
                  ]}
                >
                  <Feather name="user-check" size={14} color="#10b981" />
                  <Text
                    style={[
                      styles.selectedPersonText,
                      { color: isDark ? '#34d399' : '#047857' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEmployee.name}{' '}
                    {selectedEmployee.username
                      ? `(@${selectedEmployee.username})`
                      : ''}
                  </Text>
                  <TouchableOpacity onPress={() => setResolverId('')}>
                    <Feather name="x" size={14} color="#10b981" />
                  </TouchableOpacity>
                </View>
              )}

              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Search colleague by name or username..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={employeeSearch}
                onChangeText={setEmployeeSearch}
                onFocus={() => handleFieldFocus('assignee')}
              />

              <ScrollView
                style={[
                  styles.empListBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
              >
                {filteredEmployees.length === 0 ? (
                  <Text
                    style={[
                      styles.empEmpty,
                      { color: isDark ? '#737373' : '#94a3b8' },
                    ]}
                  >
                    No matching colleagues found.
                  </Text>
                ) : (
                  filteredEmployees.map((emp) => {
                    const selected = resolverId === emp.userId;
                    return (
                      <TouchableOpacity
                        key={emp.userId}
                        style={[
                          styles.empItem,
                          {
                            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                            backgroundColor: selected
                              ? isDark
                                ? 'rgba(232, 92, 35, 0.14)'
                                : '#fff7ed'
                              : 'transparent',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setResolverId(emp.userId);
                        }}
                      >
                        <View style={styles.empMeta}>
                          <Text
                            style={[
                              styles.empName,
                              {
                                color: selected
                                  ? Brand.orange
                                  : isDark
                                    ? '#f5f5f5'
                                    : '#0f172a',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {emp.name}
                          </Text>
                          <Text
                            style={[
                              styles.empSub,
                              { color: isDark ? '#737373' : '#64748b' },
                            ]}
                            numberOfLines={1}
                          >
                            @{emp.username}
                            {emp.department ? ` · ${emp.department}` : ''}
                          </Text>
                        </View>
                        {selected && (
                          <Feather
                            name="check"
                            size={15}
                            color={Brand.orange}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </View>

            {/* Due Date */}
            <View
              onLayout={(e) =>
                registerFieldY('dueDate', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                DUE DATE (YYYY-MM-DD, 7:00 PM)
              </Text>
              <View style={styles.presetRow}>
                {[
                  { label: 'Tomorrow', val: addDaysDateStr(1) },
                  { label: '+3 Days', val: addDaysDateStr(3) },
                  { label: '+7 Days', val: addDaysDateStr(7) },
                  { label: 'None', val: '' },
                ].map((preset) => {
                  const active = dueDateStr === preset.val;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active
                            ? Brand.orange
                            : isDark
                              ? '#2e2e2e'
                              : '#cbd5e1',
                        },
                      ]}
                      onPress={() => setDueDateStr(preset.val)}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          {
                            color: active
                              ? '#ffffff'
                              : isDark
                                ? '#d4d4d4'
                                : '#475569',
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="YYYY-MM-DD (optional)"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={dueDateStr}
                onChangeText={setDueDateStr}
                onFocus={() => handleFieldFocus('dueDate')}
              />
            </View>

            {/* Description */}
            <View
              onLayout={(e) =>
                registerFieldY('description', e.nativeEvent.layout.y)
              }
            >
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                DESCRIPTION *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="Explain exact support required..."
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={description}
                onChangeText={setDescription}
                onFocus={() => {
                  handleFieldFocus('description');
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 120);
                }}
                multiline
              />
            </View>

            {/* Attachment */}
            <View>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ATTACHMENT (OPTIONAL)
              </Text>
              {attachment ? (
                <View
                  style={[
                    styles.fileCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather name="paperclip" size={15} color={Brand.orange} />
                  <Text
                    style={[
                      styles.fileName,
                      { color: isDark ? '#e5e5e5' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {attachment.name}
                  </Text>
                  <TouchableOpacity onPress={() => setAttachment(null)}>
                    <Feather name="x" size={16} color="#f43f5e" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                  onPress={handlePickDocument}
                >
                  <Feather
                    name="upload"
                    size={15}
                    color={isDark ? '#a3a3a3' : '#64748b'}
                  />
                  <Text
                    style={[
                      styles.uploadText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    Attach Screenshot or Document
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Submit */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { borderColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text
                  style={[
                    styles.cancelBtnText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="send" size={14} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Raise Slip</Text>
                  </>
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
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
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
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 14,
  },
  templateBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  templateLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    letterSpacing: 0.6,
  },
  templateNote: {
    fontSize: 11,
    fontWeight: '600',
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  chipStrip: {
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  selectedPersonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  selectedPersonText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  empListBox: {
    maxHeight: 150,
    marginTop: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  empEmpty: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    padding: 14,
  },
  empItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  empMeta: {
    flex: 1,
    gap: 2,
    paddingRight: 8,
  },
  empName: {
    fontSize: 13,
    fontWeight: '700',
  },
  empSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
  },
  fileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});

