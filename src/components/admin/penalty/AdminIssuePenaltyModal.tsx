// Breadcrumb: bas_mobile/src/components/admin/penalty/AdminIssuePenaltyModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { adminPenaltyService, IssuePenaltyPayload } from './adminPenaltyService';
import { adminEmployeeService, AdminEmployee } from '../../../services/adminEmployeeService';
import { Calendar } from '../../common/Calendar';

export interface AdminIssuePenaltyModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  onSuccess: () => void;
}

const formatDateToDDMMYYYY = (isoOrYMD: string): string => {
  if (!isoOrYMD) return '';
  const dateOnly = isoOrYMD.split('T')[0];
  const parts = dateOnly.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d}/${m}/${y}`;
  }
  return isoOrYMD;
};

export const AdminIssuePenaltyModal: React.FC<AdminIssuePenaltyModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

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

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Employees List
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);

  // Form State
  const [employeeId, setEmployeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [penaltyDate, setPenaltyDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  // Full-Screen Employee Picker Sheet State
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [empSearch, setEmpSearch] = useState('');

  // Date Calendar Picker State
  const [showCalendarModal, setShowCalendarModal] = useState(false);

  // Colors matching EmployeeFormModal / DeactivationModal
  const cardBg = isDark ? '#141414' : '#ffffff';
  const dividerColor = isDark ? '#1f1f1f' : '#f1f5f9';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const textMutedColor = isDark ? '#94a3b8' : '#64748b';
  const dangerAccent = '#ef4444';
  const orangeAccent = Brand.orange;

  // Fetch active employees when modal opens
  useEffect(() => {
    if (visible && apiUrl && token) {
      setFetchingEmployees(true);
      setError(null);
      adminEmployeeService
        .getActive(apiUrl, token)
        .then((res) => {
          setEmployees(res);
        })
        .catch((err) => {
          console.warn(
            'Failed to fetch active employees for penalty modal:',
            err
          );
        })
        .finally(() => {
          setFetchingEmployees(false);
        });
    }
  }, [visible, apiUrl, token]);

  // Reset form whenever modal visibility changes
  useEffect(() => {
    if (visible) {
      setEmployeeId('');
      setAmount('');
      setReason('');
      setPenaltyDate(new Date().toISOString().split('T')[0]);
      setShowEmployeePicker(false);
      setShowCalendarModal(false);
      setEmpSearch('');
      setError(null);
    }
  }, [visible]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === employeeId),
    [employees, employeeId]
  );

  const filteredEmployees = useMemo(() => {
    if (!empSearch.trim()) return employees;
    const q = empSearch.toLowerCase();
    return employees.filter((e) => {
      const fullName = `${e.firstName} ${e.lastName || ''}`.toLowerCase();
      const des = (e.designation || '').toLowerCase();
      const dept = (
        typeof e.department === 'string'
          ? e.department
          : e.department?.name || ''
      ).toLowerCase();
      return fullName.includes(q) || des.includes(q) || dept.includes(q);
    });
  }, [employees, empSearch]);

  const handleSubmit = async () => {
    if (!employeeId) {
      setError('Please select an employee.');
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Fine amount must be a positive number.');
      return;
    }
    if (!penaltyDate.trim()) {
      setError('Please select an incident date.');
      return;
    }
    if (!reason.trim()) {
      setError('Reason for penalty is required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: IssuePenaltyPayload = {
        employeeId,
        amount: numAmount,
        reason: reason.trim(),
        penaltyDate: new Date(penaltyDate).toISOString(),
      };

      await adminPenaltyService.issue(apiUrl, token, payload);
      hapticFeedback.success();
      onSuccess();
      closeWithAnimation();
      if (Platform.OS === 'web') {
        window.alert('Penalty issued successfully.');
      } else {
        Alert.alert('Success', 'Penalty issued successfully.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to issue penalty');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (showCalendarModal) {
          setShowCalendarModal(false);
          return;
        }
        if (showEmployeePicker) {
          setShowEmployeePicker(false);
          setEmpSearch('');
          return;
        }
        closeWithAnimation();
      }}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleContainerLayout}
      >
        {/* Animated Dim Backdrop */}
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

        {/* Modal Sheet (Expands to Full-Screen Sheet when selecting employee) */}
        <Animated.View
          style={[
            styles.modalSheet,
            showEmployeePicker
              ? [
                styles.fullScreenSheet,
                {
                  paddingTop: insets.top,
                  backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                },
              ]
              : {
                backgroundColor: cardBg,
                borderTopColor: dividerColor,
                paddingBottom: bottomInset,
              },
            { transform: [{ translateY }] },
          ]}
        >
          {showEmployeePicker ? (
            /* Full-Screen Select Employee Sheet */
            <View style={styles.fullSheetContainer}>
              <View
                style={[
                  styles.fullSheetHeader,
                  { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              >
                <TouchableOpacity
                  style={styles.backHeaderBtn}
                  onPress={() => {
                    setShowEmployeePicker(false);
                    setEmpSearch('');
                  }}
                >
                  <Feather name="arrow-left" size={18} color={textColor} />
                  <Text style={[styles.modalTitle, { color: textColor }]}>
                    Select Employee
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setShowEmployeePicker(false);
                    setEmpSearch('');
                  }}
                  style={[
                    styles.closeBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.06)'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Feather name="x" size={18} color={textColor} />
                </TouchableOpacity>
              </View>

              <View style={styles.fullSearchWrap}>
                <View
                  style={[
                    styles.fullSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#cbd5e1',
                    },
                  ]}
                >
                  <Feather name="search" size={15} color={textMutedColor} />
                  <TextInput
                    style={[styles.fullSearchInput, { color: textColor }]}
                    placeholder="Search employee by name, role, dept..."
                    placeholderTextColor={textMutedColor}
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    autoFocus
                    returnKeyType="search"
                  />
                  {Boolean(empSearch) && (
                    <TouchableOpacity onPress={() => setEmpSearch('')}>
                      <Feather
                        name="x-circle"
                        size={15}
                        color={textMutedColor}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                <Text
                  style={[styles.empCountHint, { color: textMutedColor }]}
                >
                  {filteredEmployees.length} active{' '}
                  {filteredEmployees.length === 1 ? 'employee' : 'employees'}
                </Text>
              </View>

              <FlatList
                data={filteredEmployees}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
                ListEmptyComponent={
                  <View style={styles.emptyDropdown}>
                    <Text style={[styles.emptyText, { color: textMutedColor }]}>
                      {fetchingEmployees
                        ? 'Loading active employees...'
                        : 'No active employees found.'}
                    </Text>
                  </View>
                }
                renderItem={({ item: emp }) => {
                  const isSelected = emp.id === employeeId;
                  const fullName =
                    `${emp.firstName} ${emp.lastName || ''}`.trim();
                  const initial = emp.firstName?.charAt(0) || 'E';
                  const deptLabel =
                    typeof emp.department === 'string'
                      ? emp.department
                      : emp.department?.name || 'General';

                  return (
                    <TouchableOpacity
                      style={[
                        styles.fullOptionRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSelected
                            ? isDark
                              ? 'rgba(239, 68, 68, 0.14)'
                              : '#fef2f2'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setEmployeeId(emp.id);
                        setShowEmployeePicker(false);
                        setEmpSearch('');
                        if (error) setError(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.optionRowLeft}>
                        <View
                          style={[
                            styles.empAvatarCircle,
                            {
                              backgroundColor: isSelected
                                ? dangerAccent
                                : isDark
                                  ? '#262626'
                                  : '#f1f5f9',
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
                                    ? '#cbd5e1'
                                    : '#475569',
                              },
                            ]}
                          >
                            {initial}
                          </Text>
                        </View>
                        <View style={styles.empTextContainer}>
                          <Text
                            style={[
                              styles.empName,
                              {
                                color: isSelected ? dangerAccent : textColor,
                                fontWeight: isSelected ? '700' : '600',
                              },
                            ]}
                          >
                            {fullName}
                          </Text>
                          <Text
                            style={[styles.empRole, { color: textMutedColor }]}
                          >
                            {emp.designation || 'Staff'} • {deptLabel}
                          </Text>
                        </View>
                      </View>

                      {isSelected && (
                        <Feather name="check" size={17} color={dangerAccent} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          ) : (
            /* Main Issue Penalty Form */
            <>
              {/* Top Drag Handle */}
              <View style={styles.handleWrap} {...panResponder.panHandlers}>
                <View
                  style={[
                    styles.dragHandle,
                    { backgroundColor: isDark ? '#4b5563' : '#cbd5e1' },
                  ]}
                />
              </View>

              {/* Modal Header Bar matching EmployeeFormModal */}
              <View style={styles.modalHeader}>
                <View style={styles.headerTitleWrap}>
                  <View
                    style={[styles.headerIcon, { backgroundColor: dangerAccent }]}
                  >
                    <Feather name="alert-octagon" size={16} color="#ffffff" />
                  </View>
                  <View style={styles.headerTextWrap}>
                    <Text style={[styles.modalTitle, { color: textColor }]}>
                      Issue Penalty
                    </Text>
                    <Text style={[styles.modalSub, { color: textMutedColor }]}>
                      Record a deduction for an employee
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

              {/* Scrollable Form Body */}
              <ScrollView
                ref={scrollViewRef}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={[styles.formScroll, { backgroundColor: cardBg }]}
                contentContainerStyle={[
                  styles.formContent,
                  { paddingBottom: 32 + androidPaddingBottom },
                ]}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
              >
                {/* Error Banner */}
                {error && (
                  <View
                    style={[
                      styles.errorBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(239, 68, 68, 0.12)'
                          : '#fef2f2',
                        borderColor: isDark
                          ? 'rgba(239, 68, 68, 0.3)'
                          : '#fecaca',
                      },
                    ]}
                  >
                    <Feather
                      name="alert-circle"
                      size={15}
                      color="#ef4444"
                      style={{ marginTop: 1 }}
                    />
                    <Text
                      style={[
                        styles.errorText,
                        { color: isDark ? '#f87171' : '#dc2626' },
                      ]}
                    >
                      {error}
                    </Text>
                  </View>
                )}

                {/* Section 1: Target Employee */}
                <View style={styles.sectionHeader}>
                  <View
                    style={[
                      styles.headingAccentBar,
                      { backgroundColor: dangerAccent },
                    ]}
                  />
                  <Text
                    style={[styles.sectionHeading, { color: textMutedColor }]}
                  >
                    TARGET EMPLOYEE
                  </Text>
                </View>

                {/* Employee Full-Screen Sheet Trigger */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: textColor }]}>
                    Select Employee <Text style={{ color: dangerAccent }}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.pickerTrigger,
                      {
                        backgroundColor: cardBg,
                        borderColor:
                          !employeeId && error ? dangerAccent : dividerColor,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setEmpSearch('');
                      setShowEmployeePicker(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.pickerLeftContent}>
                      <View
                        style={[
                          styles.avatarBadge,
                          {
                            backgroundColor: selectedEmployee
                              ? dangerAccent
                              : isDark
                                ? '#1e293b'
                                : '#f1f5f9',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.avatarBadgeText,
                            {
                              color: selectedEmployee
                                ? '#ffffff'
                                : isDark
                                  ? '#94a3b8'
                                  : '#64748b',
                            },
                          ]}
                        >
                          {selectedEmployee?.firstName?.[0]?.toUpperCase() ||
                            'E'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.pickerTriggerText,
                          {
                            color: selectedEmployee ? textColor : textMutedColor,
                          },
                          selectedEmployee && { fontWeight: '700' },
                        ]}
                        numberOfLines={1}
                      >
                        {selectedEmployee
                          ? `${selectedEmployee.firstName} ${selectedEmployee.lastName || ''
                          } (${selectedEmployee.designation || 'Staff'})`
                          : fetchingEmployees
                            ? 'Loading active employees...'
                            : 'Choose an employee...'}
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={16}
                      color={textMutedColor}
                    />
                  </TouchableOpacity>
                </View>

                {/* Section 2: Penalty Details */}
                <View style={[styles.sectionHeader, { marginTop: 14 }]}>
                  <View
                    style={[
                      styles.headingAccentBar,
                      { backgroundColor: orangeAccent },
                    ]}
                  />
                  <Text
                    style={[styles.sectionHeading, { color: textMutedColor }]}
                  >
                    PENALTY PARTICULARS
                  </Text>
                </View>

                {/* Two Column Row: Amount & Date */}
                <View style={styles.nameRow}>
                  {/* Fine Amount (₹) */}
                  <View
                    style={[styles.inputGroup, { flex: 1 }]}
                    onLayout={(e) =>
                      registerFieldY('amount', e.nativeEvent.layout.y)
                    }
                  >
                    <Text style={[styles.inputLabel, { color: textColor }]}>
                      Fine Amount (₹){' '}
                      <Text style={{ color: dangerAccent }}>*</Text>
                    </Text>
                    <View
                      style={[
                        styles.currencyInputWrap,
                        {
                          backgroundColor: cardBg,
                          borderColor:
                            !amount && error ? dangerAccent : dividerColor,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.currencyPrefix, { color: textMutedColor }]}
                      >
                        ₹
                      </Text>
                      <TextInput
                        style={[styles.textInputWithPrefix, { color: textColor }]}
                        placeholder="500.00"
                        placeholderTextColor={textMutedColor}
                        value={amount}
                        onChangeText={(val) => {
                          setAmount(val);
                          if (error) setError(null);
                        }}
                        keyboardType="numeric"
                        onFocus={() => handleFieldFocus('amount')}
                      />
                    </View>
                  </View>

                  {/* Incident Date */}
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.inputLabel, { color: textColor }]}>
                      Incident Date{' '}
                      <Text style={{ color: dangerAccent }}>*</Text>
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.datePickerTrigger,
                        { backgroundColor: cardBg, borderColor: dividerColor },
                      ]}
                      onPress={() => setShowCalendarModal(true)}
                      activeOpacity={0.7}
                    >
                      <Feather
                        name="calendar"
                        size={15}
                        color={textMutedColor}
                        style={{ marginRight: 8 }}
                      />
                      <Text
                        style={[styles.dateTriggerText, { color: textColor }]}
                      >
                        {formatDateToDDMMYYYY(penaltyDate)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Reason / Explanation */}
                <View
                  style={styles.inputGroup}
                  onLayout={(e) =>
                    registerFieldY('reason', e.nativeEvent.layout.y)
                  }
                >
                  <Text style={[styles.inputLabel, { color: textColor }]}>
                    Reason / Explanation{' '}
                    <Text style={{ color: dangerAccent }}>*</Text>
                  </Text>
                  <TextInput
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: cardBg,
                        borderColor:
                          !reason.trim() && error ? dangerAccent : dividerColor,
                        color: textColor,
                      },
                    ]}
                    placeholder="e.g. Uninformed leave on month-end closing, policy violation..."
                    placeholderTextColor={textMutedColor}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    value={reason}
                    onChangeText={(val) => {
                      setReason(val);
                      if (error) setError(null);
                    }}
                    onFocus={() => handleFieldFocus('reason')}
                  />
                </View>

                {/* Informational Policy Card matching DeactivationModal */}
                <View
                  style={[
                    styles.infoCard,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.08)'
                        : '#fff5f5',
                      borderColor: isDark
                        ? 'rgba(239, 68, 68, 0.2)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <Feather
                    name="info"
                    size={15}
                    color={dangerAccent}
                    style={{ marginTop: 1 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.infoTitle,
                        { color: isDark ? '#fca5a5' : '#991b1b' },
                      ]}
                    >
                      Penalty Notice
                    </Text>
                    <Text
                      style={[
                        styles.infoDesc,
                        { color: isDark ? '#f87171' : '#b91c1c' },
                      ]}
                    >
                      Issuing a penalty records a deduction under the employee's
                      ledger. It can be settled via payroll or marked as paid
                      manually.
                    </Text>
                  </View>
                </View>
              </ScrollView>

              {/* Sticky Bottom Action Bar matching EmployeeFormModal */}
              <View
                style={[
                  styles.bottomBar,
                  { backgroundColor: cardBg, borderTopColor: dividerColor },
                ]}
              >
                <TouchableOpacity
                  style={[styles.cancelBtn, { borderColor: dividerColor }]}
                  onPress={closeWithAnimation}
                  disabled={loading}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[styles.cancelBtnText, { color: textMutedColor }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: dangerAccent }]}
                  onPress={handleSubmit}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Feather
                        name="alert-octagon"
                        size={16}
                        color="#ffffff"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.saveBtnText}>Issue Penalty</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </Animated.View>

        {/* Date Calendar Picker Popup */}
        <Modal
          visible={showCalendarModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCalendarModal(false)}
        >
          <View style={styles.calendarModalBackdrop}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setShowCalendarModal(false)}
            />
            <View
              style={[
                styles.calendarCard,
                { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
              ]}
            >
              <Calendar
                selectedDate={penaltyDate}
                onSelectDate={(d) => {
                  setPenaltyDate(d);
                  setShowCalendarModal(false);
                  if (error) setError(null);
                }}
                onClose={() => setShowCalendarModal(false)}
              />
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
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
    height: '90%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  fullScreenSheet: {
    height: '100%',
    maxHeight: '100%',
    width: '100%',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderTopWidth: 0,
  },
  fullSheetContainer: {
    flex: 1,
  },
  fullSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fullSearchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 6,
  },
  fullSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  fullSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  empCountHint: {
    fontSize: 11,
    fontWeight: '600',
    paddingLeft: 2,
  },
  fullOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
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
    marginTop: 1,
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
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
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
  inputGroup: {
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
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
  pickerLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  pickerTriggerText: {
    fontSize: 13,
    flex: 1,
  },
  emptyDropdown: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  optionRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  empAvatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarText: {
    fontSize: 13,
    fontWeight: '700',
  },
  empTextContainer: {
    flex: 1,
  },
  empName: {
    fontSize: 13.5,
  },
  empRole: {
    fontSize: 11.5,
    marginTop: 1,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 12,
  },
  currencyInputWrap: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencyPrefix: {
    fontSize: 15,
    fontWeight: '700',
  },
  textInputWithPrefix: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  datePickerTrigger: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTriggerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 80,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  infoDesc: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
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
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  calendarModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
