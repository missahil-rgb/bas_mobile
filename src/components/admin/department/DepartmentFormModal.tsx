// Breadcrumb: bas_mobile/src/components/admin/department/DepartmentFormModal.tsx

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
  Platform,
  Animated,
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import {
  AdminDepartment,
  DepartmentEmployee,
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
  adminDepartmentService,
} from './adminDepartmentService';
import { hapticFeedback } from '../../../utils/haptics';

type DepartmentPickerKind = 'parent' | 'head' | 'members' | null;

export interface DepartmentFormModalProps {
  visible: boolean;
  department: AdminDepartment | null;
  allDepartments: AdminDepartment[];
  employees: DepartmentEmployee[];
  apiUrl: string;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const DepartmentFormModal: React.FC<DepartmentFormModalProps> = ({
  visible,
  department,
  allDepartments,
  employees,
  apiUrl,
  token,
  onClose,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const isEdit = !!department;

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [headEmployeeId, setHeadEmployeeId] = useState('');
  const [parentDepartmentId, setParentDepartmentId] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  // Full-sheet Overlay Picker State
  const [pickerKind, setPickerKind] = useState<DepartmentPickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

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

  // Reset or initialize form
  useEffect(() => {
    if (!visible) return;

    setErrorMsg('');
    setPickerKind(null);
    setPickerSearch('');

    if (department) {
      setName(department.name || '');
      setDescription(department.description || '');
      setHeadEmployeeId(department.headEmployeeId || '');
      setParentDepartmentId(department.parentDepartmentId || '');
      const existingMemberIds = (department.employees || []).map((e) => e.id);
      setSelectedMemberIds(existingMemberIds);
    } else {
      setName('');
      setDescription('');
      setHeadEmployeeId('');
      setParentDepartmentId('');
      setSelectedMemberIds([]);
    }
  }, [visible, department]);

  // Selected Head of Department object
  const selectedHead = useMemo(() => {
    return employees.find((e) => e.id === headEmployeeId) || null;
  }, [employees, headEmployeeId]);

  // Selected Parent Department object
  const selectedParent = useMemo(() => {
    return allDepartments.find((d) => d.id === parentDepartmentId) || null;
  }, [allDepartments, parentDepartmentId]);

  // Parent choices (exclude current department to avoid self-hierarchy loop)
  const availableParentDepartments = useMemo(() => {
    return allDepartments.filter((d) => d.id !== department?.id);
  }, [allDepartments, department]);

  const pickerOptions = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (pickerKind === 'parent') {
      const topLevelOption = {
        id: '',
        name: 'None (Top-level Department)',
        subtitle: 'No parent unit',
      };
      const deptRows = availableParentDepartments.map((d) => ({
        id: d.id,
        name: d.name,
        subtitle: (d as any).description || undefined,
      }));
      const combined = [topLevelOption, ...deptRows];
      if (!q) return combined;
      return combined.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q)
      );
    }

    if (pickerKind === 'head' || pickerKind === 'members') {
      const list = employees.map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`.trim(),
        subtitle: `${e.designation || 'Staff'} • ${e.email || 'Internal'}`,
      }));
      if (!q) return list;
      return list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q)
      );
    }

    return [];
  }, [pickerKind, pickerSearch, availableParentDepartments, employees]);

  // Toggle member selection
  const handleToggleMember = (empId: string) => {
    hapticFeedback.selection();
    setSelectedMemberIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (!apiUrl || !token) return;

    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Department name is required.');
      hapticFeedback.error();
      return;
    }
    if (!headEmployeeId) {
      setErrorMsg('Head of Department is required.');
      hapticFeedback.error();
      return;
    }

    setSubmitting(true);
    hapticFeedback.medium();

    try {
      if (isEdit && department) {
        const updatePayload: UpdateDepartmentPayload = {
          name: name.trim(),
          description: description.trim() || undefined,
          headEmployeeId: headEmployeeId || undefined,
          parentDepartmentId: parentDepartmentId || undefined,
          employeeIds: selectedMemberIds,
        };

        await adminDepartmentService.updateDepartment(apiUrl, token, department.id, updatePayload);
      } else {
        const createPayload: CreateDepartmentPayload = {
          name: name.trim(),
          description: description.trim() || undefined,
          headEmployeeId: headEmployeeId || undefined,
          parentDepartmentId: parentDepartmentId || undefined,
          employeeIds: selectedMemberIds,
        };

        await adminDepartmentService.createDepartment(apiUrl, token, createPayload);
      }

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || `Failed to ${isEdit ? 'update' : 'create'} department.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (pickerKind) {
          setPickerKind(null);
        } else {
          closeWithAnimation();
        }
      }}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flexSheet}
          >
            {/* Drag Handle */}
            <View {...panResponder.panHandlers} style={styles.handleZone}>
              <View
                style={[
                  styles.handleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Standard Management Modal Header */}
            <View
              style={[
                styles.header,
                { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              <View style={styles.headerTitleCol}>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {isEdit ? 'Edit Department' : 'Create Department'}
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  {isEdit
                    ? `${department?.name || 'Department'} • Update hierarchy, head & members`
                    : 'Set organizational unit, head & team members'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeWithAnimation}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            </View>

            {/* Error Banner */}
            {errorMsg ? (
              <View
                style={[
                  styles.alertBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.14)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.alertText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Scrollable Content */}
            <ScrollView
              ref={scrollViewRef}
              onLayout={handleContainerLayout}
              style={styles.flexSheet}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: 180 + androidPaddingBottom },
              ]}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >

            {/* Department Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                DEPARTMENT NAME <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWithIcon,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="briefcase" size={16} color={isDark ? '#6b7280' : '#94a3b8'} />
                <TextInput
                  style={[styles.inputField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  placeholder="e.g. Audit & Assurance"
                  placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            {/* Parent Department (Optional) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                PARENT DEPARTMENT (OPTIONAL)
              </Text>
              <TouchableOpacity
                style={[
                  styles.customSelectBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  hapticFeedback.selection();
                  setPickerSearch('');
                  setPickerKind('parent');
                }}
              >
                <Feather name="layers" size={16} color={isDark ? '#6b7280' : '#94a3b8'} style={{ marginRight: 8 }} />
                <Text
                  style={[
                    styles.selectBoxText,
                    {
                      color: selectedParent
                        ? (isDark ? '#ffffff' : '#0f172a')
                        : (isDark ? '#6b7280' : '#94a3b8'),
                      fontWeight: selectedParent ? '600' : '400',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedParent ? selectedParent.name : 'None (Top-level Department)'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={18}
                  color={isDark ? '#9ca3af' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* Head of Department (Required) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                HEAD OF DEPARTMENT <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.customSelectBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  hapticFeedback.selection();
                  setPickerSearch('');
                  setPickerKind('head');
                }}
              >
                <Feather name="user-check" size={16} color={isDark ? '#6b7280' : '#94a3b8'} style={{ marginRight: 8 }} />
                <Text
                  style={[
                    styles.selectBoxText,
                    {
                      color: selectedHead
                        ? (isDark ? '#ffffff' : '#0f172a')
                        : (isDark ? '#6b7280' : '#94a3b8'),
                      fontWeight: selectedHead ? '600' : '400',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedHead
                    ? `${selectedHead.firstName} ${selectedHead.lastName} (${selectedHead.designation || 'Staff'})`
                    : 'Select Head of Department...'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={18}
                  color={isDark ? '#9ca3af' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                DESCRIPTION
              </Text>
              <View
                style={[
                  styles.textAreaWrapper,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[styles.textAreaField, { color: isDark ? '#ffffff' : '#0f172a' }]}
                  placeholder="Outline responsibilities, scopes & functions of this unit..."
                  placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                  value={description}
                  onChangeText={setDescription}
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Assign Members (Multi-Select Full-Sheet Searchable Selector) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                ASSIGN TEAM MEMBERS ({selectedMemberIds.length} SELECTED)
              </Text>
              <TouchableOpacity
                style={[
                  styles.customSelectBox,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  hapticFeedback.selection();
                  setPickerSearch('');
                  setPickerKind('members');
                }}
              >
                <Feather name="users" size={16} color={isDark ? '#6b7280' : '#94a3b8'} style={{ marginRight: 8 }} />
                <Text
                  style={[
                    styles.selectBoxText,
                    {
                      color: selectedMemberIds.length > 0
                        ? (isDark ? '#ffffff' : '#0f172a')
                        : (isDark ? '#6b7280' : '#94a3b8'),
                      fontWeight: selectedMemberIds.length > 0 ? '600' : '400',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedMemberIds.length > 0
                    ? `${selectedMemberIds.length} Employee${selectedMemberIds.length === 1 ? '' : 's'} Assigned`
                    : 'Select employees to join this department...'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={18}
                  color={isDark ? '#9ca3af' : '#64748b'}
                />
              </TouchableOpacity>
            </View>
          </ScrollView>

            {/* Footer matching standard Management Modals */}
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                  paddingBottom: Math.max(insets.bottom, 14),
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={closeWithAnimation}
                disabled={submitting}
              >
                <Text style={[styles.cancelBtnText, { color: isDark ? '#e5e5e5' : '#475569' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  submitting && styles.saveBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Feather name="check" size={16} color="#ffffff" />
                )}
                <Text style={styles.saveBtnText}>
                  {submitting
                    ? 'Saving...'
                    : isEdit
                      ? 'Save Changes'
                      : 'Create Department'}
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>

          {/* In-modal Full-Sheet Searchable Selector Overlay */}
          {pickerKind ? (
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
                  onPress={() => setPickerKind(null)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
                  numberOfLines={1}
                >
                  {pickerKind === 'parent'
                    ? 'Select Parent Department'
                    : pickerKind === 'head'
                      ? 'Select Head of Department'
                      : 'Assign Team Members'}
                </Text>
                {pickerKind === 'members' ? (
                  <TouchableOpacity
                    onPress={() => {
                      hapticFeedback.selection();
                      setPickerKind(null);
                    }}
                    style={styles.pickerDoneBtn}
                  >
                    <Text style={styles.pickerDoneBtnText}>
                      {selectedMemberIds.length > 0
                        ? `Done (${selectedMemberIds.length})`
                        : 'Done'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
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
                    value={pickerSearch}
                    onChangeText={setPickerSearch}
                    placeholder={
                      pickerKind === 'parent'
                        ? 'Search departments...'
                        : 'Search employees by name or role...'
                    }
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    autoCapitalize="none"
                  />
                  {pickerSearch ? (
                    <TouchableOpacity onPress={() => setPickerSearch('')}>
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
                data={pickerOptions}
                keyExtractor={(item, idx) => `${pickerKind}-${item.id || 'none'}-${idx}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSelected =
                    pickerKind === 'parent'
                      ? item.id === parentDepartmentId
                      : pickerKind === 'head'
                        ? item.id === headEmployeeId
                        : selectedMemberIds.includes(item.id);

                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        if (pickerKind === 'parent') {
                          setParentDepartmentId(item.id);
                          setPickerKind(null);
                        } else if (pickerKind === 'head') {
                          setHeadEmployeeId(item.id);
                          if (!selectedMemberIds.includes(item.id)) {
                            setSelectedMemberIds((prev) => [...prev, item.id]);
                          }
                          setPickerKind(null);
                        } else {
                          handleToggleMember(item.id);
                        }
                      }}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: isSelected
                                ? Brand.orange
                                : isDark
                                  ? '#f5f5f5'
                                  : '#0f172a',
                              fontWeight: isSelected ? '700' : '600',
                            },
                          ]}
                        >
                          {item.name}
                        </Text>
                        {item.subtitle ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#9ca3af' : '#64748b' },
                            ]}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected ? (
                        <Feather name="check" size={17} color={Brand.orange} />
                      ) : null}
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
                      No options available.
                    </Text>
                  </View>
                }
              />
            </View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    height: '90%',
    overflow: 'hidden',
  },
  flexSheet: {
    flex: 1,
  },
  handleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#ef4444',
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
  },
  inputField: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  customSelectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  selectBoxText: {
    fontSize: 13.5,
    flex: 1,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 6,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  dropdownSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 4,
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  dropdownItemTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  dropdownEmpty: {
    padding: 16,
    alignItems: 'center',
  },
  checkboxCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textAreaWrapper: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 85,
  },
  textAreaField: {
    flex: 1,
    fontSize: 13.5,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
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
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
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
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  pickerDoneBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 9,
  },
  pickerDoneBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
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
    gap: 10,
  },
  pickerOptionCol: {
    flex: 1,
  },
  pickerOptionLabel: {
    fontSize: 14,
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
