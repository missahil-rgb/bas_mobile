// Breadcrumb: bas_mobile/src/components/admin/grievance/AdminCreateGrievanceModal.tsx

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  GrievancePriority,
  adminGrievanceService,
} from './adminGrievanceService';
import { hapticFeedback } from '../../../utils/haptics';
import { AdaptiveKeyboardAvoidingView } from '../../common';

export interface AdminCreateGrievanceModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string | null;
  onSuccess: () => void;
}

const CATEGORIES = [
  { value: 'HR', label: 'HR & People', icon: 'users' },
  { value: 'PAYROLL', label: 'Payroll & Salary', icon: 'dollar-sign' },
  { value: 'FINANCE', label: 'Finance & Claims', icon: 'credit-card' },
  { value: 'IT', label: 'IT & Hardware', icon: 'monitor' },
  { value: 'WORKPLACE', label: 'Workplace & Facility', icon: 'briefcase' },
  { value: 'OTHER', label: 'General / Other', icon: 'help-circle' },
];

const PRIORITIES: { value: GrievancePriority; label: string; color: string }[] = [
  { value: 'LOW', label: 'Low', color: '#16a34a' },
  { value: 'MEDIUM', label: 'Medium', color: '#d97706' },
  { value: 'HIGH', label: 'High', color: Brand.darkOrange },
  { value: 'URGENT', label: 'Urgent', color: '#dc2626' },
];

export const AdminCreateGrievanceModal: React.FC<AdminCreateGrievanceModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  // Form states
  const [employeeId, setEmployeeId] = useState('');
  const [category, setCategory] = useState('HR');
  const [priority, setPriority] = useState<GrievancePriority>('MEDIUM');
  const [subcategory, setSubcategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    uri: string;
    name: string;
    type: string;
    size?: number;
  } | null>(null);

  const [employees, setEmployees] = useState<any[]>([]);
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [empSearch, setEmpSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const scrollViewRef = React.useRef<any>(null);

  const resetForm = () => {
    setEmployeeId('');
    setCategory('HR');
    setPriority('MEDIUM');
    setSubcategory('');
    setTitle('');
    setDescription('');
    setAttachedFile(null);
    setShowEmployeePicker(false);
    setEmpSearch('');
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

  // Load active employees list
  useEffect(() => {
    if (visible && apiUrl && token) {
      adminGrievanceService
        .getActiveEmployees(apiUrl, token)
        .then(setEmployees)
        .catch(() => { });
    }
  }, [visible, apiUrl, token]);

  // Pick file
  const handlePickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        const file = res.assets[0];
        setAttachedFile({
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
          size: file.size,
        });
        hapticFeedback.selection();
      }
    } catch (err) {
      console.warn('File pick canceled or failed:', err);
    }
  };

  // Submit
  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Required Field', 'Please provide a ticket title');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Required Field', 'Please provide a grievance description');
      return;
    }
    if (!apiUrl || !token) return;

    setSubmitting(true);
    try {
      await adminGrievanceService.createGrievance(apiUrl, token, {
        employeeId: employeeId || undefined,
        category,
        subcategory: subcategory.trim() || undefined,
        title: title.trim(),
        description: description.trim(),
        priority,
        file: attachedFile,
      });

      hapticFeedback.success();
      Alert.alert('Success', 'Grievance ticket filed successfully');
      resetForm();
      closeWithAnimation();
      onSuccess();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Submission Error', err?.message || 'Could not submit grievance');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEmployeeObj = employees.find((e) => e.id === employeeId);
  const employeeLabel = selectedEmployeeObj
    ? `${selectedEmployeeObj.firstName || ''} ${selectedEmployeeObj.lastName || ''}`.trim() +
    (selectedEmployeeObj.employeeId ? ` (${selectedEmployeeObj.employeeId})` : '')
    : 'Select Employee';

  const filteredEmployees = employees.filter((emp) => {
    if (!empSearch.trim()) return true;
    const q = empSearch.toLowerCase();
    const full = `${emp.firstName || ''} ${emp.lastName || ''} ${emp.employeeId || ''}`.toLowerCase();
    return full.includes(q);
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.backdrop}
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
              borderColor: isDark ? '#262626' : '#e2e8f0',
              paddingBottom: bottomInset,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer} {...panResponder.panHandlers}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIconBox,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.15)
                      : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="plus-circle" size={16} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  File Staff Grievance
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Confidential administrative case lodging
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Area */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollArea}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 240 + bottomInset }]}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Employee Selector */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155' }]}>
              SUBMITTING EMPLOYEE (ON BEHALF OF)
            </Text>

            <TouchableOpacity
              style={[
                styles.pickerButton,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
              onPress={() => {
                setEmpSearch('');
                setShowEmployeePicker(true);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.pickerLeft}>
                <Feather
                  name="user"
                  size={14}
                  color={employeeId ? '#6366f1' : isDark ? '#737373' : '#94a3b8'}
                />
                <Text
                  style={[
                    styles.pickerText,
                    {
                      color: employeeId
                        ? isDark
                          ? '#ffffff'
                          : '#0f172a'
                        : isDark
                          ? '#737373'
                          : '#94a3b8',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {employeeLabel}
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>

            {/* Category Selector */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 14 }]}>
              GRIEVANCE CATEGORY
            </Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const isSel = category === cat.value;
                return (
                  <TouchableOpacity
                    key={cat.value}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor: isSel
                          ? isDark
                            ? 'rgba(99, 102, 241, 0.2)'
                            : '#eef2ff'
                          : isDark
                            ? '#181818'
                            : '#ffffff',
                        borderColor: isSel
                          ? '#6366f1'
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setCategory(cat.value);
                    }}
                  >
                    <Feather
                      name={cat.icon as any}
                      size={13}
                      color={isSel ? '#6366f1' : isDark ? '#737373' : '#94a3b8'}
                    />
                    <Text
                      style={[
                        styles.categoryCardText,
                        {
                          color: isSel
                            ? isDark
                              ? '#ffffff'
                              : '#4f46e5'
                            : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                          fontWeight: isSel ? '700' : '500',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Priority Selector */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 14 }]}>
              URGENCY / PRIORITY
            </Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => {
                const isSel = priority === p.value;
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.priorityBtn,
                      {
                        backgroundColor: isSel
                          ? p.color
                          : isDark
                            ? '#181818'
                            : '#f8fafc',
                        borderColor: isSel
                          ? p.color
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setPriority(p.value);
                    }}
                  >
                    <Text
                      style={[
                        styles.priorityBtnText,
                        {
                          color: isSel ? '#ffffff' : isDark ? '#a3a3a3' : '#64748b',
                          fontWeight: isSel ? '700' : '500',
                        },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Title */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 14 }]}>
              TICKET TITLE *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder="e.g. Discrepancy in monthly allowance / Equipment malfunction"
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              value={title}
              onChangeText={setTitle}
            />

            {/* Subcategory */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 12 }]}>
              SUBCATEGORY (OPTIONAL)
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder="e.g. Salary Slips, Laptop Charger, Leave Adjustment"
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              value={subcategory}
              onChangeText={setSubcategory}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
            />

            {/* Description */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 12 }]}>
              DESCRIPTION & CONTEXT *
            </Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: isDark ? '#181818' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a',
                },
              ]}
              placeholder="Provide full confidential background, dates, involved parties, or requests..."
              placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
            />

            {/* Proof Attachment */}
            <Text style={[styles.inputLabel, { color: isDark ? '#e5e5e5' : '#334155', marginTop: 12 }]}>
              SUPPORTING DOCUMENT / PROOF (OPTIONAL)
            </Text>

            {attachedFile ? (
              <View
                style={[
                  styles.attachedCard,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.attachedCardLeft}>
                  <Feather name="file-text" size={16} color="#6366f1" />
                  <Text
                    style={[
                      styles.attachedFileName,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {attachedFile.name}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setAttachedFile(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x-circle" size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.uploadBox,
                  {
                    backgroundColor: isDark ? '#181818' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#cbd5e1',
                  },
                ]}
                onPress={handlePickFile}
                activeOpacity={0.7}
              >
                <Feather name="upload-cloud" size={20} color={isDark ? '#a3a3a3' : '#64748b'} />
                <Text style={[styles.uploadBoxText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                  Upload PDF, Photo, or Screenshot proof
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Submit Footer */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.submitBtn,
                {
                  backgroundColor: Brand.orange,
                  opacity: submitting ? 0.7 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" />
                  <Text style={styles.submitBtnText}>Create Grievance Ticket</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* In-modal Searchable Employee List Overlay (matching Work Memos) */}
          {showEmployeePicker ? (
            <View
              style={[
                styles.pickerOverlay,
                { backgroundColor: isDark ? '#0f0f0f' : '#ffffff' },
              ]}
            >
              <View
                style={[
                  styles.pickerHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setShowEmployeePicker(false)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Select Employee
                </Text>
              </View>

              <View style={styles.pickerSearchWrap}>
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    placeholder="Search staff by name or ID..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                  {empSearch ? (
                    <TouchableOpacity onPress={() => setEmpSearch('')}>
                      <Feather
                        name="x"
                        size={15}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <FlatList
                data={filteredEmployees.map((emp) => ({
                  id: emp.id,
                  label: `${emp.firstName || ''} ${emp.lastName || ''}`.trim(),
                  subtitle: emp.employeeId
                    ? `${emp.employeeId}${emp.designation ? ` · ${emp.designation}` : ''}`
                    : emp.designation || undefined,
                }))}
                keyExtractor={(it, idx) => `emp-${it.id}-${idx}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSel = employeeId === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setEmployeeId(item.id);
                        setShowEmployeePicker(false);
                      }}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: isSel
                                ? Brand.orange
                                : isDark
                                ? '#f5f5f5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {isSel && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text
                      style={[
                        styles.pickerEmptyText,
                        { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      No employees found.
                    </Text>
                  </View>
                }
              />
            </View>
          ) : null}
        </Animated.View>
      </AdaptiveKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    height: '92%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pickerText: {
    fontSize: 13,
  },
  dropdownBox: {
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
    padding: 8,
  },
  dropdownSearch: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    fontSize: 12,
    marginBottom: 6,
  },
  dropdownScroll: {
    maxHeight: 140,
  },
  dropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  dropdownItemText: {
    fontSize: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryCardText: {
    fontSize: 11,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  priorityBtnText: {
    fontSize: 11,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    minHeight: 85,
    textAlignVertical: 'top',
  },
  attachedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  attachedCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  attachedFileName: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadBoxText: {
    fontSize: 12,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  pickerOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  pickerOptionCol: {
    flex: 1,
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickerOptionSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  pickerEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
