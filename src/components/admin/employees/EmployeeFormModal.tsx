// Breadcrumb: bas_mobile/src/components/admin/employees/EmployeeFormModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import {
  AdminEmployee,
  AdminDepartment,
  CreateEmployeePayload,
  UpdateEmployeePayload,
} from '../../../services/adminEmployeeService';

interface EmployeeFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreateEmployeePayload | UpdateEmployeePayload, isEdit: boolean) => Promise<void>;
  employee: AdminEmployee | null;
  departments: AdminDepartment[];
}

const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED'];

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  employee,
  departments,
}) => {
  const { theme, isDark } = useTheme();
  const isEdit = !!employee;

  // Bottom Sheet gesture and dismiss logic matching LeaveApplyModal
  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
    backdropOpacity,
  } = useBottomSheetDismiss({
    visible,
    onClose,
  });

  // Form Fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [gender, setGender] = useState<string>('MALE');
  const [dateOfJoining, setDateOfJoining] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  const [submitting, setSubmitting] = useState(false);
  const [deptPickerOpen, setDeptPickerOpen] = useState(false);

  // Populate form on open
  useEffect(() => {
    if (visible) {
      if (employee) {
        setFirstName(employee.firstName || '');
        setLastName(employee.lastName || '');
        setEmail(employee.email || employee.user?.email || '');
        setPhoneNumber(employee.phoneNumber || '');
        setDesignation(employee.designation || '');
        setDepartmentId(
          employee.departmentId ||
          (typeof employee.department === 'object' ? employee.department?.id || '' : '')
        );
        setGender(employee.gender ? employee.gender.toUpperCase() : 'MALE');
        setDateOfJoining(employee.dateOfJoining ? employee.dateOfJoining.split('T')[0] : '');
        setDateOfBirth(employee.dateOfBirth ? employee.dateOfBirth.split('T')[0] : '');
        setAddress(employee.address || '');
        setStatus(employee.status || 'ACTIVE');
      } else {
        setFirstName('');
        setLastName('');
        setEmail('');
        setPhoneNumber('');
        setDesignation('');
        setDepartmentId(departments.length > 0 ? departments[0].id : '');
        setGender('MALE');
        setDateOfJoining(new Date().toISOString().split('T')[0]);
        setDateOfBirth('');
        setAddress('');
        setStatus('ACTIVE');
      }
      setDeptPickerOpen(false);
    }
  }, [visible, employee, departments]);

  const selectedDeptName = useMemo(() => {
    const d = departments.find((dep) => dep.id === departmentId);
    return d ? d.name : 'Select Department';
  }, [departments, departmentId]);

  const bg = isDark ? '#000000' : '#ffffff';
  const cardBg = isDark ? '#141414' : '#ffffff';
  const dividerColor = isDark ? '#1f1f1f' : '#f1f5f9';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';
  const orangeAccent = Brand.orange;

  const handleSubmit = async () => {
    if (!firstName.trim()) {
      Alert.alert('Required Field', 'Please enter employee first name.');
      return;
    }
    if (!lastName.trim()) {
      Alert.alert('Required Field', 'Please enter employee last name.');
      return;
    }
    if (!designation.trim()) {
      Alert.alert('Required Field', 'Please enter employee designation/role.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        designation: designation.trim(),
        gender,
        status,
      };

      if (email.trim()) payload.email = email.trim();
      if (phoneNumber.trim()) payload.phoneNumber = phoneNumber.trim();
      if (departmentId) payload.departmentId = departmentId;
      if (dateOfJoining) payload.dateOfJoining = dateOfJoining;
      if (dateOfBirth) payload.dateOfBirth = dateOfBirth;
      if (address.trim()) payload.address = address.trim();

      await onSubmit(payload, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save employee record');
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
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(0, 0, 0, 0.65)', opacity: backdropOpacity },
          ]}
        />
        <TouchableOpacity
          style={styles.touchOutside}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: cardBg,
              borderTopColor: dividerColor,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Top Drag Handle (Swiping/dragging down closes the sheet) */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar matching LeaveApplyModal */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: orangeAccent }]}>
                <Feather name={isEdit ? 'edit-2' : 'user-plus'} size={16} color="#ffffff" />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={[styles.modalTitle, { color: textColor }]}>
                  {isEdit ? 'Edit Employee Record' : 'Add New Employee'}
                </Text>
                <Text style={[styles.modalSub, { color: textMutedColor }]}>
                  {isEdit
                    ? `Update ${firstName || 'employee'} details`
                    : 'Fields with * are required'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={18} color={textColor} />
            </TouchableOpacity>
          </View>

          {/* Keyboard Aware Scrollable Form */}
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={[styles.formScroll, { backgroundColor: cardBg }]}
              contentContainerStyle={styles.formContent}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            >
              {/* Section 1: Basic Profile */}
                  <View style={styles.sectionHeader}>
                    <View style={[styles.headingAccentBar, { backgroundColor: orangeAccent }]} />
                    <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                      BASIC INFORMATION
                    </Text>
                  </View>

                  <View style={styles.nameRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>
                        First Name <Text style={{ color: '#ef4444' }}>*</Text>
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: cardBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="e.g. Rahul"
                        placeholderTextColor={textMutedColor}
                        value={firstName}
                        onChangeText={setFirstName}
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>
                        Last Name <Text style={{ color: '#ef4444' }}>*</Text>
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: cardBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="e.g. Verma"
                        placeholderTextColor={textMutedColor}
                        value={lastName}
                        onChangeText={setLastName}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>Email Address</Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: cardBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="e.g. rahul.verma@example.com"
                      placeholderTextColor={textMutedColor}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>Phone Number</Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: cardBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="e.g. 9876543210"
                      placeholderTextColor={textMutedColor}
                      keyboardType="phone-pad"
                      value={phoneNumber}
                      onChangeText={setPhoneNumber}
                    />
                  </View>

                  {/* Section 2: Department & Designation */}
                  <View style={[styles.sectionHeader, { marginTop: 14 }]}>
                    <View style={[styles.headingAccentBar, { backgroundColor: '#3b82f6' }]} />
                    <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                      WORK & EMPLOYMENT
                    </Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>
                      Designation / Role <Text style={{ color: '#ef4444' }}>*</Text>
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: cardBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="e.g. Senior Associate, Accounts Lead"
                      placeholderTextColor={textMutedColor}
                      value={designation}
                      onChangeText={setDesignation}
                    />
                  </View>

                  {/* Department Picker Dropdown */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>Department</Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerTrigger,
                        { backgroundColor: cardBg, borderColor: dividerColor },
                      ]}
                      onPress={() => setDeptPickerOpen(!deptPickerOpen)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.pickerTriggerText,
                          { color: departmentId ? textColor : textMutedColor },
                        ]}
                      >
                        {selectedDeptName}
                      </Text>
                      <Feather
                        name={deptPickerOpen ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={textMutedColor}
                      />
                    </TouchableOpacity>

                    {deptPickerOpen && (
                      <View
                        style={[
                          styles.deptOptionsContainer,
                          {
                            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                            borderColor: dividerColor,
                          },
                        ]}
                      >
                        {departments.length === 0 ? (
                          <Text style={[styles.noDeptText, { color: textMutedColor }]}>
                            No departments available
                          </Text>
                        ) : (
                          departments.map((dept) => {
                            const isSelected = dept.id === departmentId;
                            return (
                              <TouchableOpacity
                                key={dept.id}
                                style={[
                                  styles.deptOptionRow,
                                  isSelected && {
                                    backgroundColor: isDark
                                      ? 'rgba(249,115,22,0.15)'
                                      : '#fff7ed',
                                  },
                                ]}
                                onPress={() => {
                                  setDepartmentId(dept.id);
                                  setDeptPickerOpen(false);
                                }}
                              >
                                <Text
                                  style={[
                                    styles.deptOptionText,
                                    { color: isSelected ? Brand.orange : textColor },
                                    isSelected && { fontWeight: '700' },
                                  ]}
                                >
                                  {dept.name}
                                </Text>
                                {isSelected && <Feather name="check" size={14} color={Brand.orange} />}
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    )}
                  </View>

                  {/* Section 3: Demographic & Dates */}
                  <View style={[styles.sectionHeader, { marginTop: 14 }]}>
                    <View style={[styles.headingAccentBar, { backgroundColor: '#10b981' }]} />
                    <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                      DEMOGRAPHIC & DATES
                    </Text>
                  </View>

                  {/* Gender Chips */}
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>Gender</Text>
                    <View style={styles.genderRow}>
                      {GENDER_OPTIONS.map((g) => {
                        const isSelected = gender === g;
                        return (
                          <TouchableOpacity
                            key={g}
                            style={[
                              styles.genderChip,
                              {
                                backgroundColor: isSelected
                                  ? Brand.orange
                                  : isDark
                                    ? '#1a1a1a'
                                    : '#f1f5f9',
                                borderColor: isSelected ? Brand.orange : dividerColor,
                              },
                            ]}
                            onPress={() => setGender(g)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.genderChipText,
                                { color: isSelected ? '#ffffff' : textMutedColor },
                                isSelected && { fontWeight: '800' },
                              ]}
                            >
                              {g}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.nameRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>
                        Date of Joining (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: cardBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={textMutedColor}
                        value={dateOfJoining}
                        onChangeText={setDateOfJoining}
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>
                        Date of Birth (YYYY-MM-DD)
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: cardBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={textMutedColor}
                        value={dateOfBirth}
                        onChangeText={setDateOfBirth}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>Residential Address</Text>
                    <TextInput
                      style={[
                        styles.textArea,
                        {
                          backgroundColor: cardBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="Street address, city, state, pin code..."
                      placeholderTextColor={textMutedColor}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      value={address}
                      onChangeText={setAddress}
                    />
                  </View>

                  {/* Status Toggle */}
                  <View
                    style={[
                      styles.statusToggleCard,
                      { backgroundColor: cardBg, borderColor: dividerColor },
                    ]}
                  >
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={[styles.toggleTitle, { color: textColor }]}>Employment Status</Text>
                      <Text style={[styles.toggleDesc, { color: textMutedColor }]}>
                        {status === 'ACTIVE'
                          ? 'Active staff can log in and receive task assignments'
                          : 'Inactive staff cannot log in to the portal'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        {
                          backgroundColor:
                            status === 'ACTIVE'
                              ? '#10b981'
                              : isDark
                                ? '#333333'
                                : '#cbd5e1',
                        },
                      ]}
                      onPress={() => setStatus(status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.toggleThumb,
                          status === 'ACTIVE'
                            ? styles.toggleThumbActive
                            : styles.toggleThumbInactive,
                        ]}
                      />
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </KeyboardAvoidingView>

              {/* Sticky Bottom Bar */}
              <View style={[styles.bottomBar, { backgroundColor: cardBg, borderTopColor: dividerColor }]}>
                <TouchableOpacity
                  style={[styles.cancelBtn, { borderColor: dividerColor }]}
                  onPress={closeWithAnimation}
                  disabled={submitting}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelBtnText, { color: textMutedColor }]}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: orangeAccent }]}
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather name="check" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.saveBtnText}>
                        {isEdit ? 'Save Changes' : 'Create Employee'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  touchOutside: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    width: '100%',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
        headerTitleWrap: {
          flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
  },
        headerIcon: {
          width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
  },
        headerTextWrap: {
          flex: 1,
  },
        modalTitle: {
          fontSize: 17,
        fontWeight: '800',
  },
        modalSub: {
          fontSize: 11,
        fontWeight: '500',
  },
        closeBtn: {
          width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
  },
        formScroll: {
          flex: 1,
  },
        formContent: {
          padding: 16,
        paddingBottom: 36,
        gap: 12,
  },
        sectionHeader: {
          flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 6,
        marginBottom: 4,
  },
        headingAccentBar: {
          width: 3,
        height: 14,
        borderRadius: 2,
  },
        sectionHeading: {
          fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.8,
  },
        nameRow: {
          flexDirection: 'row',
        gap: 12,
  },
        inputGroup: {
          marginBottom: 4,
  },
        inputLabel: {
          fontSize: 12,
        fontWeight: '700',
        marginBottom: 6,
  },
        textInput: {
          height: 46,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
        fontSize: 13,
  },
        textArea: {
          minHeight: 75,
        borderRadius: 14,
        borderWidth: 1,
        padding: 12,
        fontSize: 13,
  },
        pickerTrigger: {
          height: 46,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
  },
        pickerTriggerText: {
          fontSize: 13,
        fontWeight: '600',
  },
        deptOptionsContainer: {
          borderRadius: 14,
        borderWidth: 1,
        marginTop: 6,
        overflow: 'hidden',
  },
        deptOptionRow: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
        deptOptionText: {
          fontSize: 13,
  },
        noDeptText: {
          padding: 14,
        fontSize: 12,
        textAlign: 'center',
  },
        genderRow: {
          flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
  },
        genderChip: {
          paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
  },
        genderChipText: {
          fontSize: 11,
  },
        statusToggleCard: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        marginTop: 6,
  },
        toggleTitle: {
          fontSize: 13,
        fontWeight: '800',
  },
        toggleDesc: {
          fontSize: 11,
        marginTop: 2,
        lineHeight: 15,
  },
        toggleBtn: {
          width: 48,
        height: 28,
        borderRadius: 14,
        padding: 2,
        justifyContent: 'center',
  },
        toggleThumb: {
          width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#ffffff',
  },
        toggleThumbActive: {
          alignSelf: 'flex-end',
  },
        toggleThumbInactive: {
          alignSelf: 'flex-start',
  },
        bottomBar: {
          flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 28 : 16,
        borderTopWidth: StyleSheet.hairlineWidth,
  },
        cancelBtn: {
          flex: 1,
        height: 46,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
  },
        cancelBtnText: {
          fontSize: 13,
        fontWeight: '700',
  },
        saveBtn: {
          flex: 2,
        height: 46,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
  },
        saveBtnText: {
          fontSize: 13,
        fontWeight: '800',
        color: '#ffffff',
  },
});
