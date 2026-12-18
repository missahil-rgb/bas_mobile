// Breadcrumb: bas_mobile/src/components/admin/employees/EmployeeFormModal.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Alert,
  Animated,
  FlatList,
  Keyboard,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { Calendar } from '../../common/Calendar';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminEmployee,
  AdminDepartment,
  CreateEmployeePayload,
  UpdateEmployeePayload,
  AttendanceMode,
  OfficeLocation,
  EmployeeAttendanceConfigPayload,
  adminEmployeeService,
} from '../../../services/adminEmployeeService';

export type EmployeeFormTab = 'PROFILE' | 'SCHEDULE' | 'ATTENDANCE';

export interface EmployeeFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    data: CreateEmployeePayload | UpdateEmployeePayload,
    isEdit: boolean,
    attendanceConfig?: EmployeeAttendanceConfigPayload | null
  ) => Promise<void>;
  employee: AdminEmployee | null;
  departments: AdminDepartment[];
  apiUrl?: string;
  token?: string;
}

const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED'];

const ATTENDANCE_MODE_OPTIONS: {
  key: AttendanceMode;
  title: string;
  short: string;
  iconName: keyof typeof Feather.glyphMap;
}[] = [
  {
    key: 'IP_BASED',
    title: 'IP Based',
    short: 'Office IP',
    iconName: 'shield',
  },
  {
    key: 'GEO_FENCE',
    title: 'Lat-Long Based',
    short: 'Office radius',
    iconName: 'navigation',
  },
  {
    key: 'FIELD_LOCATION',
    title: 'Location Based',
    short: 'Approved location',
    iconName: 'map-pin',
  },
];

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  visible,
  onClose,
  onSubmit,
  employee,
  departments,
  apiUrl,
  token,
}) => {
  const { theme, isDark } = useTheme();
  const isEdit = !!employee;

  // Active Tab
  const [activeTab, setActiveTab] = useState<EmployeeFormTab>('PROFILE');

  // Bottom Sheet gesture and dismiss logic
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

  // Dynamic keyboard offset
  const {
    keyboardHeight,
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  const keyboardAvoidPadding =
    Platform.OS === 'ios' ? keyboardHeight : androidPaddingBottom;

  // Profile Form Fields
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
  const [isScorable, setIsScorable] = useState(true);

  // Schedule Settings Fields
  const [useEmployeeShift, setUseEmployeeShift] = useState(false);
  const [shiftStartTime, setShiftStartTime] = useState('');
  const [shiftEndTime, setShiftEndTime] = useState('');
  const [lateGraceMinutes, setLateGraceMinutes] = useState('');
  const [halfDayTime, setHalfDayTime] = useState('');
  const [earlyLeaveTime, setEarlyLeaveTime] = useState('');
  const [overtimeThresholdHours, setOvertimeThresholdHours] = useState('');

  // Attendance Rules Fields
  const [attendanceRequired, setAttendanceRequired] = useState(true);
  const [allowedModes, setAllowedModes] = useState<AttendanceMode[]>(['IP_BASED']);
  const [defaultMode, setDefaultMode] = useState<AttendanceMode | null>('IP_BASED');
  const [geofenceLocationId, setGeofenceLocationId] = useState<string | null>(null);
  const [requireFaceAuthForGeofence, setRequireFaceAuthForGeofence] = useState(false);
  const [requireFaceAuthForField, setRequireFaceAuthForField] = useState(false);

  // Office Locations & Config loading state
  const [officeLocations, setOfficeLocations] = useState<OfficeLocation[]>([]);
  const [configLoading, setConfigLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deptPickerOpen, setDeptPickerOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState('');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [activeDatePicker, setActiveDatePicker] = useState<'doj' | 'dob' | null>(null);

  const todayDateStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // Populate form on open & load attendance config
  useEffect(() => {
    if (!visible) return;

    setActiveTab('PROFILE');
    setDeptPickerOpen(false);
    setDeptSearch('');
    setLocationPickerOpen(false);
    setActiveDatePicker(null);

    // 1. Populate basic profile fields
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
      setIsScorable(employee.isScorable ?? true);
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
      setIsScorable(true);
    }

    // 2. Fetch office locations and employee attendance configuration
    let isMounted = true;
    const fetchDependencies = async () => {
      if (!apiUrl || !token) return;
      setConfigLoading(true);

      try {
        // Load locations
        const locations = await adminEmployeeService.getOfficeLocations(apiUrl, token);
        if (isMounted) setOfficeLocations(locations);

        // Load attendance configuration for this employee
        if (employee?.id) {
          const config = await adminEmployeeService.getEmployeeAttendanceConfig(
            apiUrl,
            token,
            employee.id
          );
          if (isMounted && config) {
            setAttendanceRequired(config.attendanceRequired ?? true);
            setAllowedModes(config.allowedModes?.length ? config.allowedModes : ['IP_BASED']);
            setDefaultMode(config.defaultMode || config.allowedModes?.[0] || 'IP_BASED');
            setGeofenceLocationId(config.geofenceLocationId || null);
            setRequireFaceAuthForGeofence(!!config.requireFaceAuthForGeofence);
            setRequireFaceAuthForField(!!config.requireFaceAuthForField);

            setUseEmployeeShift(!!config.useEmployeeShift);
            setShiftStartTime(config.shiftStartTime || '');
            setShiftEndTime(config.shiftEndTime || '');
            setLateGraceMinutes(
              config.lateGraceMinutes != null ? String(config.lateGraceMinutes) : ''
            );
            setHalfDayTime(config.halfDayTime || '');
            setEarlyLeaveTime(config.earlyLeaveTime || '');
            setOvertimeThresholdHours(
              config.overtimeThresholdHours != null ? String(config.overtimeThresholdHours) : ''
            );
          }
        } else {
          // Defaults for new employee
          if (isMounted) {
            setAttendanceRequired(true);
            setAllowedModes(['IP_BASED']);
            setDefaultMode('IP_BASED');
            setGeofenceLocationId(null);
            setRequireFaceAuthForGeofence(false);
            setRequireFaceAuthForField(false);
            setUseEmployeeShift(false);
            setShiftStartTime('09:30');
            setShiftEndTime('18:30');
            setLateGraceMinutes('15');
            setHalfDayTime('14:00');
            setEarlyLeaveTime('17:30');
            setOvertimeThresholdHours('9');
          }
        }
      } catch (err) {
        console.warn('[EmployeeFormModal] Failed to load attendance config/locations:', err);
      } finally {
        if (isMounted) setConfigLoading(false);
      }
    };

    fetchDependencies();
    return () => {
      isMounted = false;
    };
  }, [visible, employee, departments, apiUrl, token]);

  const selectedDeptName = useMemo(() => {
    const d = departments.find((dep) => dep.id === departmentId);
    return d ? d.name : 'Select Department';
  }, [departments, departmentId]);

  const selectedOfficeLocation = useMemo(() => {
    return officeLocations.find((loc) => loc.id === geofenceLocationId) || null;
  }, [officeLocations, geofenceLocationId]);

  const toggleAllowedMode = (mode: AttendanceMode) => {
    hapticFeedback.selection();
    let updated: AttendanceMode[];
    if (allowedModes.includes(mode)) {
      if (allowedModes.length === 1) {
        Alert.alert('Selection Error', 'At least one attendance mode must remain enabled.');
        return;
      }
      updated = allowedModes.filter((m) => m !== mode);
    } else {
      updated = [...allowedModes, mode];
    }
    setAllowedModes(updated);
    if (!updated.includes(defaultMode as AttendanceMode)) {
      setDefaultMode(updated[0]);
    }
  };

  const cardBg = isDark ? '#121212' : '#ffffff';
  const inputBg = isDark ? '#1a1a1a' : '#f8fafc';
  const dividerColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';
  const orangeAccent = Brand.orange;

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter((d) =>
      (d.name || '').toLowerCase().includes(q)
    );
  }, [departments, deptSearch]);

  const handleSubmit = async () => {
    if (!firstName.trim()) {
      setActiveTab('PROFILE');
      Alert.alert('Required Field', 'Please enter employee first name.');
      return;
    }
    if (!lastName.trim()) {
      setActiveTab('PROFILE');
      Alert.alert('Required Field', 'Please enter employee last name.');
      return;
    }
    if (!designation.trim()) {
      setActiveTab('PROFILE');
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
        isScorable,
      };

      if (email.trim()) payload.email = email.trim();
      if (phoneNumber.trim()) payload.phoneNumber = phoneNumber.trim();
      if (departmentId) payload.departmentId = departmentId;
      if (dateOfJoining) payload.dateOfJoining = dateOfJoining;
      if (dateOfBirth) payload.dateOfBirth = dateOfBirth;
      if (address.trim()) payload.address = address.trim();

      // Attendance & Schedule Config Payload
      const attendancePayload: EmployeeAttendanceConfigPayload = {
        employeeId: employee?.id || '',
        attendanceRequired,
        allowedModes: attendanceRequired ? (allowedModes.length ? allowedModes : ['IP_BASED']) : [],
        defaultMode: attendanceRequired ? (defaultMode || allowedModes[0] || 'IP_BASED') : null,
        geofenceLocationId:
          attendanceRequired && allowedModes.includes('GEO_FENCE')
            ? geofenceLocationId
            : null,
        geofenceRadius: selectedOfficeLocation ? selectedOfficeLocation.radius : null,
        requireFaceAuthForGeofence:
          attendanceRequired && allowedModes.includes('GEO_FENCE')
            ? requireFaceAuthForGeofence
            : false,
        requireFaceAuthForField:
          attendanceRequired && allowedModes.includes('FIELD_LOCATION')
            ? requireFaceAuthForField
            : false,
        useEmployeeShift: attendanceRequired ? useEmployeeShift : false,
        shiftStartTime: attendanceRequired && useEmployeeShift ? shiftStartTime || null : null,
        shiftEndTime: attendanceRequired && useEmployeeShift ? shiftEndTime || null : null,
        lateGraceMinutes:
          attendanceRequired && useEmployeeShift && lateGraceMinutes.trim()
            ? Number(lateGraceMinutes)
            : null,
        halfDayTime: attendanceRequired && useEmployeeShift ? halfDayTime || null : null,
        earlyLeaveTime: attendanceRequired && useEmployeeShift ? earlyLeaveTime || null : null,
        overtimeThresholdHours:
          attendanceRequired && useEmployeeShift && overtimeThresholdHours.trim()
            ? Number(overtimeThresholdHours)
            : null,
      };

      await onSubmit(payload, isEdit, attendancePayload);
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
      onRequestClose={() => {
        if (activeDatePicker) {
          setActiveDatePicker(null);
        } else if (deptPickerOpen) {
          setDeptPickerOpen(false);
        } else {
          closeWithAnimation();
        }
      }}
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
        >
          {/* Top Drag Handle */}
          <View {...panResponder.panHandlers} style={styles.handleWrap}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar */}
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
                    ? `Update profile, shifts & attendance rules for ${firstName || 'staff'}`
                    : 'Manage profile, schedule & attendance rules'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={18} color={textColor} />
            </TouchableOpacity>
          </View>

          {/* Segmented Tab Navigation Bar */}
          <View
            style={[
              styles.tabBarRow,
              { borderBottomColor: dividerColor, backgroundColor: cardBg },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'PROFILE' && styles.tabBtnActive,
                activeTab === 'PROFILE' && { borderBottomColor: orangeAccent },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('PROFILE');
                scrollViewRef.current?.scrollTo({ y: 0, animated: false });
              }}
              activeOpacity={0.7}
            >
              <Feather
                name="user"
                size={14}
                color={activeTab === 'PROFILE' ? orangeAccent : textMutedColor}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: activeTab === 'PROFILE' ? orangeAccent : textMutedColor },
                  activeTab === 'PROFILE' && { fontWeight: '800' },
                ]}
              >
                Profile
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'SCHEDULE' && styles.tabBtnActive,
                activeTab === 'SCHEDULE' && { borderBottomColor: orangeAccent },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('SCHEDULE');
                scrollViewRef.current?.scrollTo({ y: 0, animated: false });
              }}
              activeOpacity={0.7}
            >
              <Feather
                name="clock"
                size={14}
                color={activeTab === 'SCHEDULE' ? orangeAccent : textMutedColor}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: activeTab === 'SCHEDULE' ? orangeAccent : textMutedColor },
                  activeTab === 'SCHEDULE' && { fontWeight: '800' },
                ]}
              >
                Schedule
              </Text>
              {useEmployeeShift && (
                <View style={styles.activeDot} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'ATTENDANCE' && styles.tabBtnActive,
                activeTab === 'ATTENDANCE' && { borderBottomColor: orangeAccent },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setActiveTab('ATTENDANCE');
                scrollViewRef.current?.scrollTo({ y: 0, animated: false });
              }}
              activeOpacity={0.7}
            >
              <Feather
                name="check-circle"
                size={14}
                color={activeTab === 'ATTENDANCE' ? orangeAccent : textMutedColor}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: activeTab === 'ATTENDANCE' ? orangeAccent : textMutedColor },
                  activeTab === 'ATTENDANCE' && { fontWeight: '800' },
                ]}
              >
                Attendance
              </Text>
              {attendanceRequired && (
                <View style={styles.activeDot} />
              )}
            </TouchableOpacity>
          </View>

          {/* Scrollable Form Body */}
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={[styles.formScroll, { backgroundColor: cardBg }]}
            contentContainerStyle={[
              styles.formContent,
              { paddingBottom: 220 + keyboardAvoidPadding },
            ]}
            onLayout={handleContainerLayout}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {configLoading && (
              <View style={[styles.loadingBanner, { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' }]}>
                <ActivityIndicator size="small" color={orangeAccent} style={{ marginRight: 8 }} />
                <Text style={[styles.loadingText, { color: textMutedColor }]}>
                  Loading attendance & shift rules...
                </Text>
              </View>
            )}

            {/* TAB 1: PROFILE */}
            {activeTab === 'PROFILE' && (
              <View>
                {/* Basic Information Section */}
                <View style={styles.sectionHeader}>
                  <View style={[styles.headingAccentBar, { backgroundColor: orangeAccent }]} />
                  <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                    BASIC INFORMATION
                  </Text>
                </View>

                <View
                  style={styles.nameRow}
                  onLayout={(e) => registerFieldY('nameRow', e.nativeEvent.layout.y)}
                >
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>
                      First Name <Text style={{ color: '#ef4444' }}>*</Text>
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: inputBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="e.g. Rahul"
                      placeholderTextColor={textMutedColor}
                      value={firstName}
                      onChangeText={setFirstName}
                      onFocus={() => handleFieldFocus('nameRow')}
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
                          backgroundColor: inputBg,
                          borderColor: dividerColor,
                          color: textColor,
                        },
                      ]}
                      placeholder="e.g. Verma"
                      placeholderTextColor={textMutedColor}
                      value={lastName}
                      onChangeText={setLastName}
                      onFocus={() => handleFieldFocus('nameRow')}
                    />
                  </View>
                </View>

                <View
                  style={styles.inputGroup}
                  onLayout={(e) => registerFieldY('email', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.inputLabel, { color: textColor }]}>Email Address</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: inputBg,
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
                    onFocus={() => handleFieldFocus('email')}
                  />
                </View>

                <View
                  style={styles.inputGroup}
                  onLayout={(e) => registerFieldY('phoneNumber', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.inputLabel, { color: textColor }]}>Phone Number</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: inputBg,
                        borderColor: dividerColor,
                        color: textColor,
                      },
                    ]}
                    placeholder="e.g. 9876543210"
                    placeholderTextColor={textMutedColor}
                    keyboardType="phone-pad"
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    onFocus={() => handleFieldFocus('phoneNumber')}
                  />
                </View>

                {/* Work & Employment Section */}
                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                  <View style={[styles.headingAccentBar, { backgroundColor: '#3b82f6' }]} />
                  <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                    WORK & EMPLOYMENT
                  </Text>
                </View>

                <View
                  style={styles.inputGroup}
                  onLayout={(e) => registerFieldY('designation', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.inputLabel, { color: textColor }]}>
                    Designation / Role <Text style={{ color: '#ef4444' }}>*</Text>
                  </Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: inputBg,
                        borderColor: dividerColor,
                        color: textColor,
                      },
                    ]}
                    placeholder="e.g. Senior Associate, Accounts Lead"
                    placeholderTextColor={textMutedColor}
                    value={designation}
                    onChangeText={setDesignation}
                    onFocus={() => handleFieldFocus('designation')}
                  />
                </View>

                {/* Department Selector (Full-sheet Searchable Overlay matching Work Memos) */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: textColor }]}>Department</Text>
                  <TouchableOpacity
                    style={[
                      styles.pickerTrigger,
                      { backgroundColor: inputBg, borderColor: dividerColor },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setDeptSearch('');
                      setDeptPickerOpen(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.pickerTriggerText,
                        { color: departmentId ? textColor : textMutedColor },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedDeptName}
                    </Text>
                    <Feather
                      name="chevron-down"
                      size={16}
                      color={textMutedColor}
                    />
                  </TouchableOpacity>
                </View>

                {/* Employment Status Toggle */}
                <View
                  style={[
                    styles.statusToggleCard,
                    { backgroundColor: inputBg, borderColor: dividerColor },
                  ]}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={[styles.toggleTitle, { color: textColor }]}>Employment Status</Text>
                    <Text style={[styles.toggleDesc, { color: textMutedColor }]}>
                      {status === 'ACTIVE'
                        ? 'Active staff can log in and perform duties'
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
                    onPress={() => {
                      hapticFeedback.medium();
                      setStatus(status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
                    }}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        status === 'ACTIVE' ? styles.toggleThumbRight : styles.toggleThumbLeft,
                      ]}
                    />
                  </TouchableOpacity>
                </View>

                {/* Demographic & Dates Section */}
                <View style={[styles.sectionHeader, { marginTop: 16 }]}>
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
                          onPress={() => {
                            hapticFeedback.selection();
                            setGender(g);
                          }}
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

                <View
                  style={styles.dateFieldsRow}
                  onLayout={(e) => registerFieldY('dates', e.nativeEvent.layout.y)}
                >
                  <View style={[styles.dateCol, { flex: 1 }]}>
                    <Text
                      style={[styles.inputLabel, { color: textColor }]}
                      numberOfLines={1}
                    >
                      Date of Joining
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.dateInputBox,
                        {
                          backgroundColor: inputBg,
                          borderColor:
                            activeDatePicker === 'doj' ? Brand.orange : dividerColor,
                        },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        hapticFeedback.selection();
                        Keyboard.dismiss();
                        setActiveDatePicker('doj');
                      }}
                    >
                      <Feather
                        name="calendar"
                        size={15}
                        color={Brand.orange}
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={[
                          styles.dateTextInput,
                          {
                            color: dateOfJoining ? textColor : textMutedColor,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {dateOfJoining || 'Select date'}
                      </Text>
                      {dateOfJoining ? (
                        <TouchableOpacity
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={(e) => {
                            e.stopPropagation();
                            setDateOfJoining('');
                          }}
                        >
                          <Feather name="x" size={14} color={textMutedColor} />
                        </TouchableOpacity>
                      ) : (
                        <Feather name="chevron-down" size={14} color={textMutedColor} />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.dateCol, { flex: 1 }]}>
                    <Text
                      style={[styles.inputLabel, { color: textColor }]}
                      numberOfLines={1}
                    >
                      Date of Birth
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.dateInputBox,
                        {
                          backgroundColor: inputBg,
                          borderColor:
                            activeDatePicker === 'dob' ? Brand.orange : dividerColor,
                        },
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        hapticFeedback.selection();
                        Keyboard.dismiss();
                        setActiveDatePicker('dob');
                      }}
                    >
                      <Feather
                        name="calendar"
                        size={15}
                        color={Brand.orange}
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={[
                          styles.dateTextInput,
                          {
                            color: dateOfBirth ? textColor : textMutedColor,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {dateOfBirth || 'Select date'}
                      </Text>
                      {dateOfBirth ? (
                        <TouchableOpacity
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={(e) => {
                            e.stopPropagation();
                            setDateOfBirth('');
                          }}
                        >
                          <Feather name="x" size={14} color={textMutedColor} />
                        </TouchableOpacity>
                      ) : (
                        <Feather name="chevron-down" size={14} color={textMutedColor} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View
                  style={styles.inputGroup}
                  onLayout={(e) => registerFieldY('address', e.nativeEvent.layout.y)}
                >
                  <Text style={[styles.inputLabel, { color: textColor }]}>Residential Address</Text>
                  <TextInput
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: inputBg,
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
                    onFocus={() => {
                      handleFieldFocus('address');
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 120);
                    }}
                  />
                </View>

                {/* Leaderboard / Scorable Toggle (matching Portal) */}
                <View
                  style={[
                    styles.statusToggleCard,
                    { backgroundColor: inputBg, borderColor: dividerColor, marginTop: 4 },
                  ]}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={[styles.toggleTitle, { color: textColor }]}>
                      Include in Leaderboard (Scorable)
                    </Text>
                    <Text style={[styles.toggleDesc, { color: textMutedColor }]}>
                      Turn this off to hide the employee from the score leaderboard and disable scoring penalties.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: isScorable
                          ? '#10b981'
                          : isDark
                          ? '#333333'
                          : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.medium();
                      setIsScorable((prev) => !prev);
                    }}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        isScorable ? styles.toggleThumbRight : styles.toggleThumbLeft,
                      ]}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* TAB 2: SCHEDULE SETTINGS */}
            {activeTab === 'SCHEDULE' && (
              <View>
                <View style={styles.sectionHeader}>
                  <View style={[styles.headingAccentBar, { backgroundColor: '#8b5cf6' }]} />
                  <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                    EMPLOYEE SHIFT RULES
                  </Text>
                </View>

                {!attendanceRequired && (
                  <View
                    style={[
                      styles.disabledBanner,
                      {
                        backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
                        borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca',
                        marginBottom: 12,
                      },
                    ]}
                  >
                    <Feather
                      name="eye-off"
                      size={15}
                      color="#ef4444"
                      style={{ marginRight: 8, marginTop: 1 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.disabledBannerTitle,
                          { color: isDark ? '#f87171' : '#dc2626' },
                        ]}
                      >
                        Attendance Is Disabled
                      </Text>
                      <Text style={[styles.disabledBannerDesc, { color: textMutedColor }]}>
                        Custom shift rules are inactive because attendance tracking is disabled for this employee.
                      </Text>
                    </View>
                  </View>
                )}

                {/* Custom Shift Toggle Card */}
                <View
                  style={[
                    styles.statusToggleCard,
                    { backgroundColor: inputBg, borderColor: dividerColor },
                    !attendanceRequired && styles.attendanceOptionsBlurred,
                  ]}
                  pointerEvents={attendanceRequired ? 'auto' : 'none'}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={[styles.toggleTitle, { color: textColor }]}>
                      Use Employee-Specific Shift
                    </Text>
                    <Text style={[styles.toggleDesc, { color: textMutedColor }]}>
                      Override default payroll shift and define custom timing for this employee.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor:
                          useEmployeeShift && attendanceRequired
                            ? orangeAccent
                            : isDark
                            ? '#333333'
                            : '#cbd5e1',
                      },
                    ]}
                    disabled={!attendanceRequired}
                    onPress={() => {
                      hapticFeedback.medium();
                      setUseEmployeeShift(!useEmployeeShift);
                    }}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        useEmployeeShift && attendanceRequired
                          ? styles.toggleThumbRight
                          : styles.toggleThumbLeft,
                      ]}
                    />
                  </TouchableOpacity>
                </View>

                {(!useEmployeeShift || !attendanceRequired) && (
                  <View
                    style={[
                      styles.disabledBanner,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                        borderColor: dividerColor,
                        marginTop: 10,
                      },
                    ]}
                  >
                    <Feather
                      name="calendar"
                      size={15}
                      color={orangeAccent}
                      style={{ marginRight: 8, marginTop: 1 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.disabledBannerTitle,
                          { color: textColor },
                        ]}
                      >
                        Company Default Shift Policy Active
                      </Text>
                      <Text style={[styles.disabledBannerDesc, { color: textMutedColor }]}>
                        This employee follows standard company attendance timing. Options below are blurred. Enable 'Use Employee-Specific Shift' above to configure custom hours.
                      </Text>
                    </View>
                  </View>
                )}

                <View
                  style={[
                    styles.customShiftContainer,
                    { borderColor: dividerColor, marginTop: 10 },
                    (!useEmployeeShift || !attendanceRequired) && styles.attendanceOptionsBlurred,
                  ]}
                  pointerEvents={useEmployeeShift && attendanceRequired ? 'auto' : 'none'}
                >
                  <View
                    style={styles.nameRow}
                    onLayout={(e) => registerFieldY('shiftTimes', e.nativeEvent.layout.y)}
                  >
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Shift Start Time</Text>
                      <View style={[styles.iconInputBox, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                        <Feather name="clock" size={14} color={textMutedColor} style={{ marginRight: 8 }} />
                        <TextInput
                          style={[styles.boxInputText, { color: textColor }]}
                          placeholder="09:30"
                          placeholderTextColor={textMutedColor}
                          value={shiftStartTime}
                          onChangeText={setShiftStartTime}
                          onFocus={() => handleFieldFocus('shiftTimes')}
                        />
                      </View>
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Shift End Time</Text>
                      <View style={[styles.iconInputBox, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                        <Feather name="clock" size={14} color={textMutedColor} style={{ marginRight: 8 }} />
                        <TextInput
                          style={[styles.boxInputText, { color: textColor }]}
                          placeholder="18:30"
                          placeholderTextColor={textMutedColor}
                          value={shiftEndTime}
                          onChangeText={setShiftEndTime}
                          onFocus={() => handleFieldFocus('shiftTimes')}
                        />
                      </View>
                    </View>
                  </View>

                  <View
                    style={styles.nameRow}
                    onLayout={(e) => registerFieldY('graceHalfDay', e.nativeEvent.layout.y)}
                  >
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Late Grace (min)</Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: inputBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="15"
                        placeholderTextColor={textMutedColor}
                        keyboardType="numeric"
                        value={lateGraceMinutes}
                        onChangeText={setLateGraceMinutes}
                        onFocus={() => handleFieldFocus('graceHalfDay')}
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Half-Day Time</Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: inputBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="14:00"
                        placeholderTextColor={textMutedColor}
                        value={halfDayTime}
                        onChangeText={setHalfDayTime}
                        onFocus={() => handleFieldFocus('graceHalfDay')}
                      />
                    </View>
                  </View>

                  <View
                    style={styles.nameRow}
                    onLayout={(e) => registerFieldY('earlyOvertime', e.nativeEvent.layout.y)}
                  >
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Early Leave Time</Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: inputBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="17:30"
                        placeholderTextColor={textMutedColor}
                        value={earlyLeaveTime}
                        onChangeText={setEarlyLeaveTime}
                        onFocus={() => {
                          handleFieldFocus('earlyOvertime');
                          setTimeout(() => {
                            scrollViewRef.current?.scrollToEnd({ animated: true });
                          }, 120);
                        }}
                      />
                    </View>

                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={[styles.inputLabel, { color: textColor }]}>Overtime Threshold (hrs)</Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: inputBg,
                            borderColor: dividerColor,
                            color: textColor,
                          },
                        ]}
                        placeholder="9"
                        placeholderTextColor={textMutedColor}
                        keyboardType="numeric"
                        value={overtimeThresholdHours}
                        onChangeText={setOvertimeThresholdHours}
                        onFocus={() => {
                          handleFieldFocus('earlyOvertime');
                          setTimeout(() => {
                            scrollViewRef.current?.scrollToEnd({ animated: true });
                          }, 120);
                        }}
                      />
                    </View>
                  </View>

                  <View
                    style={[
                      styles.infoAlertBanner,
                      {
                        backgroundColor: isDark ? primaryAlpha(0.1) : Brand.orangeBg,
                        borderColor: isDark ? primaryAlpha(0.3) : '#fed7aa',
                      },
                    ]}
                  >
                    <Feather name="info" size={14} color={orangeAccent} style={{ marginRight: 8, marginTop: 1 }} />
                    <Text style={[styles.infoAlertText, { color: isDark ? '#fdba74' : Brand.deepOrange }]}>
                      These values override the default payroll shift only for this employee.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* TAB 3: ATTENDANCE RULES */}
            {activeTab === 'ATTENDANCE' && (
              <View>
                <View style={styles.sectionHeader}>
                  <View style={[styles.headingAccentBar, { backgroundColor: '#06b6d4' }]} />
                  <Text style={[styles.sectionHeading, { color: textMutedColor }]}>
                    ATTENDANCE RULES & GEOFENCE
                  </Text>
                </View>

                {/* Attendance Required Toggle */}
                <View
                  style={[
                    styles.statusToggleCard,
                    { backgroundColor: inputBg, borderColor: dividerColor },
                  ]}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={[styles.toggleTitle, { color: textColor }]}>Attendance Required</Text>
                    <Text style={[styles.toggleDesc, { color: textMutedColor }]}>
                      Turn this off if attendance punch tracking is not required for this employee.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: attendanceRequired
                          ? '#10b981'
                          : isDark
                          ? '#333333'
                          : '#cbd5e1',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.medium();
                      setAttendanceRequired((prev) => !prev);
                    }}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        attendanceRequired ? styles.toggleThumbRight : styles.toggleThumbLeft,
                      ]}
                    />
                  </TouchableOpacity>
                </View>

                {!attendanceRequired && (
                  <View
                    style={[
                      styles.disabledBanner,
                      {
                        backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
                        borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca',
                      },
                    ]}
                  >
                    <Feather
                      name="eye-off"
                      size={15}
                      color="#ef4444"
                      style={{ marginRight: 8, marginTop: 1 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.disabledBannerTitle,
                          { color: isDark ? '#f87171' : '#dc2626' },
                        ]}
                      >
                        Attendance Punch Tracking Disabled
                      </Text>
                      <Text style={[styles.disabledBannerDesc, { color: textMutedColor }]}>
                        Options below are blurred and read-only. Turn on 'Attendance Required' above to configure punch modes, geofence rules, and face authentication.
                      </Text>
                    </View>
                  </View>
                )}

                <View
                  style={[
                    styles.attendanceOptionsContainer,
                    !attendanceRequired && styles.attendanceOptionsBlurred,
                  ]}
                  pointerEvents={attendanceRequired ? 'auto' : 'none'}
                >
                    {/* Allowed Modes Selector */}
                    <Text style={[styles.inputLabel, { color: textColor, marginBottom: 8 }]}>
                      Allowed Punch Modes
                    </Text>
                    <View style={styles.modeCardsRow}>
                      {ATTENDANCE_MODE_OPTIONS.map((modeItem) => {
                        const isSelected = allowedModes.includes(modeItem.key);
                        return (
                          <TouchableOpacity
                            key={modeItem.key}
                            style={[
                              styles.modeCardItem,
                              {
                                backgroundColor: isSelected
                                  ? isDark
                                    ? primaryAlpha(0.12)
                                    : Brand.orangeBg
                                  : inputBg,
                                borderColor: isSelected ? orangeAccent : dividerColor,
                              },
                            ]}
                            onPress={() => toggleAllowedMode(modeItem.key)}
                            activeOpacity={0.75}
                          >
                            <View
                              style={[
                                styles.modeIconCircle,
                                {
                                  backgroundColor: isSelected
                                    ? orangeAccent
                                    : isDark
                                    ? '#262626'
                                    : '#e2e8f0',
                                },
                              ]}
                            >
                              <Feather
                                name={modeItem.iconName}
                                size={14}
                                color={isSelected ? '#ffffff' : textMutedColor}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.modeTitleText,
                                  { color: isSelected ? orangeAccent : textColor },
                                  isSelected && { fontWeight: '800' },
                                ]}
                                numberOfLines={1}
                              >
                                {modeItem.title}
                              </Text>
                              <Text style={[styles.modeShortText, { color: textMutedColor }]}>
                                {modeItem.short}
                              </Text>
                            </View>
                            {isSelected && (
                              <Feather name="check" size={14} color={orangeAccent} />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Default Mode Selector */}
                    {allowedModes.length > 0 && (
                      <View style={{ marginTop: 14 }}>
                        <Text style={[styles.inputLabel, { color: textColor, marginBottom: 8 }]}>
                          Default Punch Mode (Preselected)
                        </Text>
                        <View style={styles.defaultModeRow}>
                          {allowedModes.map((modeKey) => {
                            const option = ATTENDANCE_MODE_OPTIONS.find((m) => m.key === modeKey);
                            const isSelected = defaultMode === modeKey;
                            return (
                              <TouchableOpacity
                                key={modeKey}
                                style={[
                                  styles.radioChip,
                                  {
                                    backgroundColor: isSelected
                                      ? orangeAccent
                                      : isDark
                                      ? '#1a1a1a'
                                      : '#f1f5f9',
                                    borderColor: isSelected ? orangeAccent : dividerColor,
                                  },
                                ]}
                                onPress={() => {
                                  hapticFeedback.selection();
                                  setDefaultMode(modeKey);
                                }}
                                activeOpacity={0.7}
                              >
                                <Feather
                                  name={isSelected ? 'disc' : 'circle'}
                                  size={13}
                                  color={isSelected ? '#ffffff' : textMutedColor}
                                  style={{ marginRight: 6 }}
                                />
                                <Text
                                  style={[
                                    styles.radioChipText,
                                    { color: isSelected ? '#ffffff' : textColor },
                                    isSelected && { fontWeight: '800' },
                                  ]}
                                >
                                  {option?.title || modeKey}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    )}

                    {/* Geofence Configuration (If GEO_FENCE is selected) */}
                    {allowedModes.includes('GEO_FENCE') && (
                      <View style={[styles.rulesDetailCard, { borderColor: dividerColor, marginTop: 14 }]}>
                        <View style={styles.cardSectionHead}>
                          <Feather name="navigation" size={14} color={orangeAccent} style={{ marginRight: 6 }} />
                          <Text style={[styles.cardSectionHeadTitle, { color: textColor }]}>
                            Geofence Location & Radius
                          </Text>
                        </View>

                        {/* Office Location Picker */}
                        <View style={{ marginTop: 8 }}>
                          <Text style={[styles.inputLabel, { color: textColor }]}>Assigned Office Location</Text>
                          <TouchableOpacity
                            style={[
                              styles.pickerTrigger,
                              { backgroundColor: inputBg, borderColor: dividerColor },
                            ]}
                            onPress={() => setLocationPickerOpen(!locationPickerOpen)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.pickerTriggerText,
                                { color: geofenceLocationId ? textColor : textMutedColor },
                              ]}
                            >
                              {selectedOfficeLocation
                                ? `${selectedOfficeLocation.name} (${selectedOfficeLocation.radius}m)`
                                : officeLocations.length === 0
                                ? 'No locations configured'
                                : 'Select Office Location'}
                            </Text>
                            <Feather
                              name={locationPickerOpen ? 'chevron-up' : 'chevron-down'}
                              size={16}
                              color={textMutedColor}
                            />
                          </TouchableOpacity>

                          {locationPickerOpen && (
                            <View
                              style={[
                                styles.deptOptionsContainer,
                                {
                                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                                  borderColor: dividerColor,
                                },
                              ]}
                            >
                              {officeLocations.map((loc) => {
                                const isSel = loc.id === geofenceLocationId;
                                return (
                                  <TouchableOpacity
                                    key={loc.id}
                                    style={[
                                      styles.deptOptionRow,
                                      isSel && {
                                        backgroundColor: isDark
                                          ? primaryAlpha(0.15)
                                          : Brand.orangeBg,
                                      },
                                    ]}
                                    onPress={() => {
                                      setGeofenceLocationId(loc.id);
                                      setLocationPickerOpen(false);
                                    }}
                                  >
                                    <View style={{ flex: 1 }}>
                                      <Text
                                        style={[
                                          styles.deptOptionText,
                                          { color: isSel ? Brand.orange : textColor },
                                          isSel && { fontWeight: '700' },
                                        ]}
                                      >
                                        {loc.name}
                                      </Text>
                                      <Text style={[styles.locSubText, { color: textMutedColor }]}>
                                        Radius: {loc.radius}m {loc.address ? `• ${loc.address}` : ''}
                                      </Text>
                                    </View>
                                    {isSel && <Feather name="check" size={14} color={Brand.orange} />}
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          )}
                        </View>

                        {/* Applied Details Preview */}
                        {selectedOfficeLocation && (
                          <View
                            style={[
                              styles.locDetailsBox,
                              { backgroundColor: inputBg, borderColor: dividerColor },
                            ]}
                          >
                            <Text style={[styles.locDetailsTitle, { color: textColor }]}>
                              {selectedOfficeLocation.name}
                            </Text>
                            <Text style={[styles.locDetailsSub, { color: textMutedColor }]}>
                              Lat: {selectedOfficeLocation.latitude.toFixed(4)}, Long:{' '}
                              {selectedOfficeLocation.longitude.toFixed(4)} • Radius:{' '}
                              {selectedOfficeLocation.radius} meters
                            </Text>
                          </View>
                        )}

                        {/* Face Auth for Geofence Toggle */}
                        <View
                          style={[
                            styles.inlineOptionRow,
                            { borderTopColor: dividerColor, marginTop: 10, paddingTop: 10 },
                          ]}
                        >
                          <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.inlineOptionTitle, { color: textColor }]}>
                              Face Auth for Lat-Long Mode
                            </Text>
                            <Text style={[styles.inlineOptionDesc, { color: textMutedColor }]}>
                              Require face authentication along with geofence proximity check.
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.toggleBtnSmall,
                              {
                                backgroundColor: requireFaceAuthForGeofence
                                  ? orangeAccent
                                  : isDark
                                  ? '#333333'
                                  : '#cbd5e1',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setRequireFaceAuthForGeofence(!requireFaceAuthForGeofence);
                            }}
                            activeOpacity={0.8}
                          >
                            <View
                              style={[
                                styles.toggleThumbSmall,
                                requireFaceAuthForGeofence
                                  ? styles.toggleThumbSmallRight
                                  : styles.toggleThumbSmallLeft,
                              ]}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Field Location Configuration (If FIELD_LOCATION is selected) */}
                    {allowedModes.includes('FIELD_LOCATION') && (
                      <View style={[styles.rulesDetailCard, { borderColor: dividerColor, marginTop: 14 }]}>
                        <View style={styles.cardSectionHead}>
                          <Feather name="map-pin" size={14} color={orangeAccent} style={{ marginRight: 6 }} />
                          <Text style={[styles.cardSectionHeadTitle, { color: textColor }]}>
                            Field Location Rules
                          </Text>
                        </View>

                        <View style={[styles.inlineOptionRow, { marginTop: 8 }]}>
                          <View style={{ flex: 1, marginRight: 10 }}>
                            <Text style={[styles.inlineOptionTitle, { color: textColor }]}>
                              Face Auth for Field Location
                            </Text>
                            <Text style={[styles.inlineOptionDesc, { color: textMutedColor }]}>
                              Require face authentication for field users when punching location.
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.toggleBtnSmall,
                              {
                                backgroundColor: requireFaceAuthForField
                                  ? orangeAccent
                                  : isDark
                                  ? '#333333'
                                  : '#cbd5e1',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setRequireFaceAuthForField(!requireFaceAuthForField);
                            }}
                            activeOpacity={0.8}
                          >
                            <View
                              style={[
                                styles.toggleThumbSmall,
                                requireFaceAuthForField
                                  ? styles.toggleThumbSmallRight
                                  : styles.toggleThumbSmallLeft,
                              ]}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Quick Summary Grid */}
                    <View style={[styles.rulesDetailCard, { borderColor: dividerColor, marginTop: 14 }]}>
                      <View style={styles.cardSectionHead}>
                        <Feather name="file-text" size={14} color={orangeAccent} style={{ marginRight: 6 }} />
                        <Text style={[styles.cardSectionHeadTitle, { color: textColor }]}>
                          Quick Summary
                        </Text>
                      </View>

                      <View style={styles.summaryGrid}>
                        <View style={[styles.summaryTile, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                          <Text style={[styles.summaryTileLabel, { color: textMutedColor }]}>Attendance</Text>
                          <Text
                            style={[
                              styles.summaryTileValue,
                              { color: attendanceRequired ? textColor : '#ef4444' },
                            ]}
                          >
                            {attendanceRequired ? 'Required' : 'Disabled'}
                          </Text>
                        </View>

                        <View style={[styles.summaryTile, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                          <Text style={[styles.summaryTileLabel, { color: textMutedColor }]}>Shift Source</Text>
                          <Text style={[styles.summaryTileValue, { color: textColor }]}>
                            {useEmployeeShift ? 'Custom shift' : 'Company policy'}
                          </Text>
                        </View>

                        <View style={[styles.summaryTile, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                          <Text style={[styles.summaryTileLabel, { color: textMutedColor }]}>Default Mode</Text>
                          <Text style={[styles.summaryTileValue, { color: textColor }]}>
                            {defaultMode || 'Not set'}
                          </Text>
                        </View>

                        <View style={[styles.summaryTile, { backgroundColor: inputBg, borderColor: dividerColor }]}>
                          <Text style={[styles.summaryTileLabel, { color: textMutedColor }]}>Overtime Rule</Text>
                          <Text style={[styles.summaryTileValue, { color: textColor }]}>
                            {overtimeThresholdHours.trim() ? `${overtimeThresholdHours} hrs` : 'Default'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              )}
          </ScrollView>

          {/* Modal Footer with Actions */}
          <View
            style={[
              styles.modalFooter,
              { backgroundColor: cardBg, borderTopColor: dividerColor },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9', borderColor: dividerColor },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelBtnText, { color: textMutedColor }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                { backgroundColor: orangeAccent },
                submitting && { opacity: 0.7 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'Save Changes' : 'Create Employee'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* In-modal Searchable Department Selector Overlay */}
          {deptPickerOpen ? (
            <View
              style={[
                styles.deptOverlay,
                { backgroundColor: cardBg },
              ]}
            >
              <View
                style={[
                  styles.deptOverlayHeader,
                  { borderBottomColor: dividerColor },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setDeptPickerOpen(false)}
                  style={[
                    styles.deptOverlayBackBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text style={[styles.deptOverlayTitle, { color: textColor }]}>
                  Select Department
                </Text>
              </View>

              <View style={styles.deptSearchWrap}>
                <View
                  style={[
                    styles.deptSearchBox,
                    {
                      backgroundColor: inputBg,
                      borderColor: dividerColor,
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={15}
                    color={textMutedColor}
                  />
                  <TextInput
                    value={deptSearch}
                    onChangeText={setDeptSearch}
                    placeholder="Search departments..."
                    placeholderTextColor={textMutedColor}
                    style={[styles.deptSearchInput, { color: textColor }]}
                    autoCapitalize="none"
                  />
                  {deptSearch ? (
                    <TouchableOpacity onPress={() => setDeptSearch('')}>
                      <Feather name="x" size={15} color={textMutedColor} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <FlatList
                data={filteredDepartments}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSelected = item.id === departmentId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.deptOverlayRow,
                        {
                          borderBottomColor: dividerColor,
                          backgroundColor: isSelected
                            ? isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setDepartmentId(item.id);
                        setDeptPickerOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.deptOverlayRowLabel,
                          {
                            color: isSelected ? Brand.orange : textColor,
                            fontWeight: isSelected ? '700' : '600',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected ? (
                        <Feather name="check" size={17} color={Brand.orange} />
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.deptOverlayEmpty}>
                    <Text style={[styles.deptOverlayEmptyText, { color: textMutedColor }]}>
                      No departments available
                    </Text>
                  </View>
                }
              />
            </View>
          ) : null}

          {/* In-modal Calendar Date Picker Overlay (Date of Joining & Date of Birth) */}
          {activeDatePicker ? (
            <View
              style={[
                styles.deptOverlay,
                { backgroundColor: cardBg },
              ]}
            >
              <View
                style={[
                  styles.deptOverlayHeader,
                  { borderBottomColor: dividerColor },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setActiveDatePicker(null)}
                  style={[
                    styles.deptOverlayBackBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name="arrow-left"
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text style={[styles.deptOverlayTitle, { color: textColor }]}>
                  {activeDatePicker === 'doj'
                    ? 'Select Date of Joining'
                    : 'Select Date of Birth'}
                </Text>
              </View>

              <ScrollView
                contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                showsVerticalScrollIndicator={false}
              >
                <Calendar
                  selectedDate={activeDatePicker === 'doj' ? dateOfJoining : dateOfBirth}
                  maxDate={activeDatePicker === 'dob' ? todayDateStr : undefined}
                  onSelectDate={(selected) => {
                    hapticFeedback.selection();
                    if (activeDatePicker === 'doj') {
                      setDateOfJoining(selected);
                    } else {
                      setDateOfBirth(selected);
                    }
                    setActiveDatePicker(null);
                  }}
                />
              </ScrollView>
            </View>
          ) : null}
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalSheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTextWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  modalSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingHorizontal: 12,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  tabBtnActive: {
    borderBottomWidth: 2,
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Brand.orange,
    marginLeft: 4,
  },
  formScroll: {
    flexShrink: 1,
  },
  formContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  loadingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  headingAccentBar: {
    width: 3,
    height: 12,
    borderRadius: 2,
    marginRight: 6,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  textArea: {
    minHeight: 68,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 13,
  },
  pickerTrigger: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTriggerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  deptOptionsContainer: {
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: 180,
  },
  noDeptText: {
    padding: 12,
    fontSize: 12,
    textAlign: 'center',
  },
  deptOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  deptOptionText: {
    fontSize: 13,
  },
  locSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  statusToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  toggleBtn: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffffff',
  },
  toggleThumbLeft: {
    alignSelf: 'flex-start',
  },
  toggleThumbRight: {
    alignSelf: 'flex-end',
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genderChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  genderChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  customShiftContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  iconInputBox: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxInputText: {
    flex: 1,
    fontSize: 13,
  },
  infoAlertBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  infoAlertText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
  infoCardMuted: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  infoCardMutedText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  modeCardsRow: {
    gap: 8,
  },
  modeCardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  modeIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTitleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modeShortText: {
    fontSize: 11,
    marginTop: 1,
  },
  defaultModeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  radioChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  radioChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  rulesDetailCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  cardSectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardSectionHeadTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  locDetailsBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  locDetailsTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  locDetailsSub: {
    fontSize: 11,
    marginTop: 2,
  },
  inlineOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineOptionTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  inlineOptionDesc: {
    fontSize: 10.5,
    marginTop: 2,
  },
  toggleBtnSmall: {
    width: 36,
    height: 20,
    borderRadius: 10,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumbSmall: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  toggleThumbSmallLeft: {
    alignSelf: 'flex-start',
  },
  toggleThumbSmallRight: {
    alignSelf: 'flex-end',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  summaryTile: {
    width: '48%',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  summaryTileLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  summaryTileValue: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  dateFieldsRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  dateCol: {
    flex: 1,
  },
  dateInputBox: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTextInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    marginRight: 4,
  },
  attendanceOptionsContainer: {
    marginTop: 12,
  },
  attendanceOptionsBlurred: {
    opacity: 0.35,
  },
  disabledBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  disabledBannerTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  disabledBannerDesc: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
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
    height: 44,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  deptOverlay: {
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
  deptOverlayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  deptOverlayBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deptOverlayTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  deptSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  deptSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  deptSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  deptOverlayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  deptOverlayRowLabel: {
    fontSize: 14,
  },
  deptOverlayEmpty: {
    padding: 30,
    alignItems: 'center',
  },
  deptOverlayEmptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
