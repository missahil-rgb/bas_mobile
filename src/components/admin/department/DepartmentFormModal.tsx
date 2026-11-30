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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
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
  const isEdit = !!department;

  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [headEmployeeId, setHeadEmployeeId] = useState('');
  const [parentDepartmentId, setParentDepartmentId] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  // Dropdown States
  const [headDropdownOpen, setHeadDropdownOpen] = useState(false);
  const [headSearch, setHeadSearch] = useState('');
  const [parentDropdownOpen, setParentDropdownOpen] = useState(false);
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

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
    setHeadDropdownOpen(false);
    setHeadSearch('');
    setParentDropdownOpen(false);
    setMemberPickerOpen(false);
    setMemberSearch('');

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

  // Filtered Head choices
  const filteredHeadOptions = useMemo(() => {
    if (!headSearch.trim()) return employees;
    const q = headSearch.toLowerCase().trim();
    return employees.filter(
      (e) =>
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.designation || '').toLowerCase().includes(q)
    );
  }, [employees, headSearch]);

  // Filtered Member choices
  const filteredMemberOptions = useMemo(() => {
    if (!memberSearch.trim()) return employees;
    const q = memberSearch.toLowerCase().trim();
    return employees.filter(
      (e) =>
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.designation || '').toLowerCase().includes(q)
    );
  }, [employees, memberSearch]);

  // Parent choices (exclude current department to avoid self-hierarchy loop)
  const availableParentDepartments = useMemo(() => {
    return allDepartments.filter((d) => d.id !== department?.id);
  }, [allDepartments, department]);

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
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeWithAnimation}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          onLayout={handleContainerLayout}
          {...panResponder.panHandlers}
        >
          {/* Top Pill Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handleBar, { backgroundColor: isDark ? '#333333' : '#d1d5db' }]} />
          </View>

          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: isDark ? '#262626' : '#f3f4f6' }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.modalTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {isEdit ? 'Edit Department' : 'Create Department'}
              </Text>
              <Text style={[styles.modalSubtitle, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                ORGANIZATIONAL UNIT • HIERARCHY & TEAM MEMBERS
              </Text>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}
            >
              <Feather name="x" size={18} color={isDark ? '#9ca3af' : '#64748b'} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollArea}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 240 + androidPaddingBottom },
            ]}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Message */}
            {errorMsg ? (
              <View
                style={[
                  styles.alertBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: '#ef4444',
                  },
                ]}
              >
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text style={[styles.alertText, { color: '#ef4444' }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Department Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                DEPARTMENT NAME <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWithIcon,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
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
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: parentDropdownOpen ? Brand.orange : (isDark ? '#333333' : '#e2e8f0'),
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  setParentDropdownOpen(!parentDropdownOpen);
                  setHeadDropdownOpen(false);
                  setMemberPickerOpen(false);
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
                  name={parentDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={parentDropdownOpen ? Brand.orange : (isDark ? '#9ca3af' : '#64748b')}
                />
              </TouchableOpacity>

              {/* Parent Dropdown Menu */}
              {parentDropdownOpen && (
                <View
                  style={[
                    styles.dropdownMenu,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                    <TouchableOpacity
                      style={[
                        styles.dropdownItem,
                        !parentDepartmentId && {
                          backgroundColor: isDark ? '#262626' : '#f8fafc',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setParentDepartmentId('');
                        setParentDropdownOpen(false);
                      }}
                    >
                      <Text style={{ color: isDark ? '#9ca3af' : '#64748b', fontSize: 13, fontStyle: 'italic' }}>
                        None (Top-level Department)
                      </Text>
                      {!parentDepartmentId && <Feather name="check" size={15} color={Brand.orange} />}
                    </TouchableOpacity>

                    {availableParentDepartments.map((dept) => {
                      const isSelected = dept.id === parentDepartmentId;
                      return (
                        <TouchableOpacity
                          key={dept.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.15)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setParentDepartmentId(dept.id);
                            setParentDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemTitle,
                              { color: isSelected ? Brand.orange : (isDark ? '#ffffff' : '#0f172a') },
                            ]}
                          >
                            {dept.name}
                          </Text>
                          {isSelected && <Feather name="check" size={15} color={Brand.orange} />}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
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
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: headDropdownOpen ? Brand.orange : (isDark ? '#333333' : '#e2e8f0'),
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  setHeadDropdownOpen(!headDropdownOpen);
                  setParentDropdownOpen(false);
                  setMemberPickerOpen(false);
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
                  name={headDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={headDropdownOpen ? Brand.orange : (isDark ? '#9ca3af' : '#64748b')}
                />
              </TouchableOpacity>

              {/* Head Search & Select Menu */}
              {headDropdownOpen && (
                <View
                  style={[
                    styles.dropdownMenu,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchWrapper,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="search" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                    <TextInput
                      style={[styles.dropdownSearchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="Search employees by name..."
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={headSearch}
                      onChangeText={setHeadSearch}
                      autoFocus
                    />
                  </View>

                  <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                    {filteredHeadOptions.length > 0 ? (
                      filteredHeadOptions.map((emp) => {
                        const isSelected = emp.id === headEmployeeId;
                        return (
                          <TouchableOpacity
                            key={emp.id}
                            style={[
                              styles.dropdownItem,
                              isSelected && {
                                backgroundColor: isDark
                                  ? 'rgba(99, 102, 241, 0.15)'
                                  : '#eff6ff',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setHeadEmployeeId(emp.id);
                              setHeadDropdownOpen(false);
                              setHeadSearch('');
                              // Auto-include head in members list if not already
                              if (!selectedMemberIds.includes(emp.id)) {
                                setSelectedMemberIds((prev) => [...prev, emp.id]);
                              }
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.dropdownItemTitle,
                                  { color: isSelected ? '#6366f1' : (isDark ? '#ffffff' : '#0f172a') },
                                ]}
                              >
                                {emp.firstName} {emp.lastName}
                              </Text>
                              <Text style={[styles.dropdownItemSub, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                                {emp.designation || 'Staff'} • {emp.email || 'Internal'}
                              </Text>
                            </View>
                            {isSelected && <Feather name="check" size={16} color="#6366f1" />}
                          </TouchableOpacity>
                        );
                      })
                    ) : (
                      <View style={styles.dropdownEmpty}>
                        <Text style={{ color: isDark ? '#9ca3af' : '#64748b', fontSize: 12 }}>
                          No employees found
                        </Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              )}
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
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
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

            {/* Assign Members (Multi-Select) */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: isDark ? '#9ca3af' : '#475569' }]}>
                ASSIGN TEAM MEMBERS ({selectedMemberIds.length} SELECTED)
              </Text>
              <TouchableOpacity
                style={[
                  styles.customSelectBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                    borderColor: memberPickerOpen ? Brand.orange : (isDark ? '#333333' : '#e2e8f0'),
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => {
                  setMemberPickerOpen(!memberPickerOpen);
                  setHeadDropdownOpen(false);
                  setParentDropdownOpen(false);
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
                  name={memberPickerOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={memberPickerOpen ? Brand.orange : (isDark ? '#9ca3af' : '#64748b')}
                />
              </TouchableOpacity>

              {/* Members Picker Multi-Select List */}
              {memberPickerOpen && (
                <View
                  style={[
                    styles.dropdownMenu,
                    {
                      backgroundColor: isDark ? '#1f1f1f' : '#ffffff',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchWrapper,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="search" size={14} color={isDark ? '#9ca3af' : '#64748b'} />
                    <TextInput
                      style={[styles.dropdownSearchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
                      placeholder="Search to add/remove members..."
                      placeholderTextColor={isDark ? '#6b7280' : '#94a3b8'}
                      value={memberSearch}
                      onChangeText={setMemberSearch}
                    />
                  </View>

                  <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                    {filteredMemberOptions.map((emp) => {
                      const isSelected = selectedMemberIds.includes(emp.id);
                      return (
                        <TouchableOpacity
                          key={emp.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => handleToggleMember(emp.id)}
                        >
                          <View
                            style={[
                              styles.checkboxCircle,
                              {
                                backgroundColor: isSelected
                                  ? Brand.orange
                                  : (isDark ? '#262626' : '#f1f5f9'),
                                borderColor: isSelected
                                  ? Brand.orange
                                  : (isDark ? '#404040' : '#d1d5db'),
                              },
                            ]}
                          >
                            {isSelected && <Feather name="check" size={11} color="#ffffff" />}
                          </View>

                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text
                              style={[
                                styles.dropdownItemTitle,
                                { color: isSelected ? Brand.orange : (isDark ? '#ffffff' : '#0f172a') },
                              ]}
                            >
                              {emp.firstName} {emp.lastName}
                            </Text>
                            <Text style={[styles.dropdownItemSub, { color: isDark ? '#9ca3af' : '#64748b' }]}>
                              {emp.designation || 'Staff'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Bottom Action Bar */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: isDark ? '#262626' : '#f3f4f6',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#333333' : '#d1d5db' }]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#9ca3af' : '#4b5563' }]}>
                CANCEL
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange, opacity: submitting ? 0.7 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'SAVE CHANGES' : 'CREATE DEPARTMENT'}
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 560,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 14,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '500',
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
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
