// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminMarkAttendanceModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Animated,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import {
  AttendanceEmployee,
  AttendanceStatus,
  adminAttendanceService,
  NON_PUNCH_STATUSES,
} from './adminAttendanceService';
import { useAuth } from '../../../context/AuthContext';
import { hapticFeedback } from '../../../utils/haptics';
import { AdaptiveKeyboardAvoidingView } from '../../common';

export interface AdminMarkAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: AttendanceEmployee[];
  onSuccess: () => void;
  defaultDate?: Date;
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; icon: string }[] = [
  { value: 'PRESENT', label: 'Present', icon: 'check-circle' },
  { value: 'LATE', label: 'Late', icon: 'clock' },
  { value: 'HALF_DAY', label: 'Half Day', icon: 'pie-chart' },
  { value: 'ON_LEAVE', label: 'On Leave', icon: 'calendar' },
  { value: 'ABSENT', label: 'Absent', icon: 'x-circle' },
  { value: 'WFH', label: 'WFH', icon: 'home' },
];

const getCurrentTimeString = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const getDepartmentLabel = (
  dept: string | { id?: string; name?: string } | null | undefined,
): string => {
  if (!dept) return '';
  if (typeof dept === 'string') return dept;
  return typeof dept.name === 'string' ? dept.name : '';
};

export const AdminMarkAttendanceModal: React.FC<AdminMarkAttendanceModalProps> = ({
  isOpen,
  onClose,
  employees,
  onSuccess,
  defaultDate,
}) => {
  const { isDark } = useTheme();
  const { user, token, apiUrl } = useAuth();

  const [employeeId, setEmployeeId] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(defaultDate || new Date());
  const [status, setStatus] = useState<AttendanceStatus>('PRESENT');
  const [checkInTime, setCheckInTime] = useState(getCurrentTimeString());
  const [checkOutTime, setCheckOutTime] = useState('');
  const [remarks, setRemarks] = useState('');

  const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({
    visible: isOpen,
    onClose,
  });

  const selectedDateYMD = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDate]);

  const isNonPunch = NON_PUNCH_STATUSES.includes(status);

  useEffect(() => {
    if (isOpen) {
      setEmployeeId('');
      setSelectedDate(defaultDate || new Date());
      setStatus('PRESENT');
      setCheckInTime(getCurrentTimeString());
      setCheckOutTime('');
      setRemarks('');
      setErrorMsg('');
      setLoading(false);
      setEmployeePickerOpen(false);
      setEmployeeSearch('');
      setDatePickerOpen(false);
    }
  }, [isOpen, defaultDate]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === employeeId) || null,
    [employees, employeeId]
  );

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        (e.name || '').toLowerCase().includes(q) ||
        (e.employeeId || '').toLowerCase().includes(q) ||
        getDepartmentLabel(e.department as string | { id?: string; name?: string } | null | undefined)
          .toLowerCase()
          .includes(q)
    );
  }, [employees, employeeSearch]);

  const handleStatusChange = (newStatus: AttendanceStatus) => {
    hapticFeedback.selection();
    setStatus(newStatus);
    setErrorMsg('');

    if (NON_PUNCH_STATUSES.includes(newStatus)) {
      setCheckInTime('');
      setCheckOutTime('');
    } else if (!checkInTime) {
      setCheckInTime(getCurrentTimeString());
    }
  };

  const handleStepDate = (days: number) => {
    hapticFeedback.selection();
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setSelectedDate(next);
  };

  const handleSubmit = async () => {
    setErrorMsg('');

    if (!employeeId) {
      setErrorMsg('Please select an employee.');
      hapticFeedback.error();
      return;
    }

    if (!isNonPunch && !checkInTime.trim()) {
      setErrorMsg('Check-In time is required for this status.');
      hapticFeedback.error();
      return;
    }

    // Time validation (if both in and out are present)
    if (!isNonPunch && checkInTime && checkOutTime) {
      const [inH, inM] = checkInTime.split(':').map(Number);
      const [outH, outM] = checkOutTime.split(':').map(Number);
      const inTotal = inH * 60 + (inM || 0);
      const outTotal = outH * 60 + (outM || 0);

      if (outTotal <= inTotal) {
        setErrorMsg('Check-Out time must be chronologically after Check-In time.');
        hapticFeedback.error();
        return;
      }
    }

    try {
      setLoading(true);
      hapticFeedback.medium();

      const adminName = user?.firstName
        ? `${user.firstName} ${user.lastName || ''}`.trim()
        : user?.username || 'Admin';

      const finalRemarks = remarks.trim()
        ? `[Manual Entry by ${adminName}] ${remarks.trim()}`
        : `[Manual Entry by ${adminName}]`;

      const dateStr = adminAttendanceService.formatDateInput(selectedDate);
      const dateIso = `${dateStr}T00:00:00.000Z`;

      const checkInIso =
        !isNonPunch && checkInTime.trim()
          ? `${dateStr}T${checkInTime.trim()}:00.000+05:30`
          : null;

      const checkOutIso =
        !isNonPunch && checkOutTime.trim()
          ? `${dateStr}T${checkOutTime.trim()}:00.000+05:30`
          : null;

      await adminAttendanceService.markAttendance(apiUrl, token || '', {
        employeeId,
        date: dateIso,
        checkInTime: checkInIso,
        checkOutTime: checkOutIso,
        status,
        remarks: finalRemarks,
        latitude: null,
        longitude: null,
      });

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || 'Failed to record attendance.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <AdaptiveKeyboardAvoidingView
        style={styles.backdrop}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.modalContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.handleZone}>
            <View
              style={[
                styles.handleBar,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View style={styles.headerTitleRow}>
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
                <Feather name="plus-circle" size={18} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Mark Attendance
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Manual Administrative Log
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeWithAnimation}
              disabled={loading}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#202020' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#e2e8f0' : '#334155'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Body */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Banner */}
            {errorMsg ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(244, 63, 94, 0.15)'
                      : '#fff1f2',
                    borderColor: isDark
                      ? 'rgba(244, 63, 94, 0.3)'
                      : '#fecdd3',
                  },
                ]}
              >
                <Feather name="alert-circle" size={16} color="#f43f5e" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Field: Employee Selector */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                SELECT EMPLOYEE <Text style={{ color: '#f43f5e' }}>*</Text>
              </Text>

              <TouchableOpacity
                style={[
                  styles.pickerTrigger,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setEmployeePickerOpen(true);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.pickerLeft}>
                  <Feather
                    name="user"
                    size={16}
                    color={selectedEmployee ? Brand.orange : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      {
                        color: selectedEmployee
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
                        fontWeight: selectedEmployee ? '600' : '400',
                      },
                    ]}
                  >
                    {selectedEmployee
                      ? `${selectedEmployee.name} (${selectedEmployee.employeeId || getDepartmentLabel(selectedEmployee.department as string | { id?: string; name?: string } | null | undefined) || 'Staff'})`
                      : 'Choose employee from staff list...'}
                  </Text>
                </View>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
            </View>

            {/* Field: Attendance Date */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                DATE <Text style={{ color: '#f43f5e' }}>*</Text>
              </Text>

              <View
                style={[
                  styles.dateStepperBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => handleStepDate(-1)}
                  style={[
                    styles.stepperMiniBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="chevron-left"
                    size={16}
                    color={isDark ? '#e2e8f0' : '#334155'}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dateDisplayCol}
                  onPress={() => {
                    hapticFeedback.selection();
                    setDatePickerOpen(true);
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.dateValueRow}>
                    <Feather
                      name="calendar"
                      size={14}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dateDisplayText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                    >
                      {adminAttendanceService.formatDisplayDate(selectedDate)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.dateDayText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {selectedDate.toLocaleDateString('en-US', {
                      weekday: 'short',
                    })}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleStepDate(1)}
                  style={[
                    styles.stepperMiniBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={isDark ? '#e2e8f0' : '#334155'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Field: Status Selector */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ATTENDANCE STATUS <Text style={{ color: '#f43f5e' }}>*</Text>
              </Text>

              <View style={styles.statusChipsGrid}>
                {STATUS_OPTIONS.map((item) => {
                  const isSelected = status === item.value;
                  const itemTheme = adminAttendanceService.getStatusTheme(
                    item.value
                  );

                  return (
                    <TouchableOpacity
                      key={item.value}
                      onPress={() => handleStatusChange(item.value)}
                      style={[
                        styles.statusSelectChip,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? itemTheme.darkBg
                              : itemTheme.bg
                            : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                          borderColor: isSelected
                            ? itemTheme.text
                            : isDark
                            ? '#2a2a2a'
                            : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name={item.icon as any}
                        size={13}
                        color={
                          isSelected
                            ? itemTheme.text
                            : isDark
                            ? '#737373'
                            : '#94a3b8'
                        }
                      />
                      <Text
                        style={[
                          styles.statusSelectText,
                          {
                            color: isSelected
                              ? itemTheme.text
                              : isDark
                              ? '#d4d4d4'
                              : '#475569',
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Timings or Non-Punch Notice */}
            {isNonPunch ? (
              <View
                style={[
                  styles.nonPunchBanner,
                  {
                    backgroundColor: isDark
                      ? 'rgba(147, 51, 234, 0.12)'
                      : '#faf5ff',
                    borderColor: isDark
                      ? 'rgba(147, 51, 234, 0.3)'
                      : '#f3e8ff',
                  },
                ]}
              >
                <Feather name="info" size={15} color="#9333ea" />
                <Text style={styles.nonPunchText}>
                  {status === 'ON_LEAVE' ? 'On Leave' : 'Absent'} status records
                  do not require Check-In or Check-Out timestamps.
                </Text>
              </View>
            ) : (
              <View style={styles.timingsRow}>
                {/* Check In */}
                <View style={styles.timeInputCol}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    CHECK IN (HH:mm) <Text style={{ color: '#f43f5e' }}>*</Text>
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Feather name="clock" size={14} color="#10b981" />
                    <TextInput
                      value={checkInTime}
                      onChangeText={setCheckInTime}
                      placeholder="09:30"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      keyboardType="numbers-and-punctuation"
                      maxLength={5}
                    />
                  </View>
                </View>

                {/* Check Out */}
                <View style={styles.timeInputCol}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    CHECK OUT (HH:mm)
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                      },
                    ]}
                  >
                    <Feather name="clock" size={14} color="#f43f5e" />
                    <TextInput
                      value={checkOutTime}
                      onChangeText={setCheckOutTime}
                      placeholder="18:30"
                      placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      keyboardType="numbers-and-punctuation"
                      maxLength={5}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Field: Remarks */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ADMIN REMARKS / REASON
              </Text>
              <View
                style={[
                  styles.textareaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2a2a2a' : '#cbd5e1',
                  },
                ]}
              >
                <TextInput
                  value={remarks}
                  onChangeText={setRemarks}
                  placeholder="e.g. Approved manual check-in due to field duty or biometric error..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  style={[
                    styles.textareaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  multiline
                  numberOfLines={3}
                />
              </View>
              <Text
                style={[
                  styles.hintText,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                Note: Will be audited and prefixed with [Manual Entry by Admin].
              </Text>
            </View>
          </ScrollView>

          {/* Footer Submit Button */}
          <View
            style={[
              styles.footer,
              {
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
                backgroundColor: isDark ? '#141414' : '#ffffff',
              },
            ]}
          >
            <TouchableOpacity
              onPress={closeWithAnimation}
              disabled={loading}
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#202020' : '#f1f5f9',
                  borderColor: isDark ? '#333333' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#e2e8f0' : '#334155' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              style={[
                styles.saveBtn,
                { backgroundColor: Brand.orange, opacity: loading ? 0.7 : 1 },
              ]}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#ffffff" />
                  <Text style={styles.saveBtnText}>Record Attendance</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>

        <DateRangeCalendar
          visible={datePickerOpen}
          onClose={() => setDatePickerOpen(false)}
          startDate={selectedDateYMD}
          endDate={selectedDateYMD}
          onApply={(range: DateRange) => {
            const target = range.startDate || range.endDate;
            if (target) {
              const [y, m, d] = target.split('-').map(Number);
              if (y && m && d) {
                setSelectedDate(new Date(y, m - 1, d));
              }
            }
            setDatePickerOpen(false);
          }}
          title="Select Attendance Date"
        />

        {/* Embedded Employee Search Picker Modal */}
        {employeePickerOpen && (
          <Modal
            visible={employeePickerOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setEmployeePickerOpen(false)}
          >
            <View style={styles.pickerBackdrop}>
              <View
                style={[
                  styles.pickerCard,
                  {
                    backgroundColor: isDark ? '#171717' : '#ffffff',
                    borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.pickerHeader}>
                  <Text
                    style={[
                      styles.pickerHeaderTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Select Staff Member
                  </Text>
                  <TouchableOpacity
                    onPress={() => setEmployeePickerOpen(false)}
                    style={styles.pickerCloseBtn}
                  >
                    <Feather
                      name="x"
                      size={18}
                      color={isDark ? '#e2e8f0' : '#334155'}
                    />
                  </TouchableOpacity>
                </View>

                {/* Search */}
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#202020' : '#f8fafc',
                      borderColor: isDark ? '#333333' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={15}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                  <TextInput
                    value={employeeSearch}
                    onChangeText={setEmployeeSearch}
                    placeholder="Search by name, ID or department..."
                    placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    autoFocus
                  />
                </View>

                {/* List */}
                <ScrollView style={styles.pickerList}>
                  {filteredEmployees.map((emp) => (
                    <TouchableOpacity
                      key={emp.id}
                      style={[
                        styles.pickerItem,
                        {
                          borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                          backgroundColor:
                            emp.id === employeeId
                              ? isDark
                                ? primaryAlpha(0.15)
                                : Brand.orangeBg
                              : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setEmployeeId(emp.id);
                        setEmployeePickerOpen(false);
                        setErrorMsg('');
                      }}
                    >
                      <View style={styles.pickerItemInfo}>
                        <Text
                          style={[
                            styles.pickerItemName,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {emp.name}
                        </Text>
                        <Text
                          style={[
                            styles.pickerItemSub,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          {emp.employeeId || 'ID N/A'} • {getDepartmentLabel(emp.department as string | { id?: string; name?: string } | null | undefined) || 'General'}
                        </Text>
                      </View>
                      {emp.id === employeeId && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  ))}
                  {filteredEmployees.length === 0 && (
                    <View style={styles.pickerEmpty}>
                      <Text
                        style={[
                          styles.pickerEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        No matching employees found.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>
        )}
      </AdaptiveKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  modalContainer: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 24,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  errorText: {
    color: '#f43f5e',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  pickerTrigger: {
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
    gap: 10,
    flex: 1,
  },
  pickerText: {
    fontSize: 13,
  },
  dateStepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
  },
  stepperMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDisplayCol: {
    alignItems: 'center',
  },
  dateValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateDisplayText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  dateDayText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusSelectText: {
    fontSize: 12,
  },
  nonPunchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  nonPunchText: {
    color: '#9333ea',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  timingsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  timeInputCol: {
    flex: 1,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    fontWeight: '600',
  },
  textareaBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    minHeight: 72,
  },
  textareaInput: {
    fontSize: 13,
    textAlignVertical: 'top',
    padding: 0,
  },
  hintText: {
    fontSize: 10.5,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    borderRadius: 20,
    borderWidth: 1,
    maxHeight: '75%',
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  pickerHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerCloseBtn: {
    padding: 4,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  pickerList: {
    paddingHorizontal: 16,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  pickerItemInfo: {
    flex: 1,
  },
  pickerItemName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  pickerItemSub: {
    fontSize: 11,
    marginTop: 2,
  },
  pickerEmpty: {
    padding: 24,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
  },
});
