// Breadcrumb: bas_mobile/src/components/admin/penalty/AdminIssuePenaltyModal.tsx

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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Employees List
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);

  // Form State
  const [employeeId, setEmployeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [penaltyDate, setPenaltyDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Employee Picker Dropdown State
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [empSearch, setEmpSearch] = useState('');

  // Date Calendar Picker State
  const [showCalendarModal, setShowCalendarModal] = useState(false);

  // Fetch active employees when modal opens
  useEffect(() => {
    if (visible && apiUrl && token) {
      setFetchingEmployees(true);
      adminEmployeeService
        .getActive(apiUrl, token)
        .then((res) => {
          setEmployees(res);
        })
        .catch((err) => {
          console.warn('Failed to fetch active employees for penalty modal:', err);
        })
        .finally(() => {
          setFetchingEmployees(false);
        });
    }
  }, [visible, apiUrl, token]);

  const resetForm = () => {
    setEmployeeId('');
    setAmount('');
    setReason('');
    setPenaltyDate(new Date().toISOString().split('T')[0]);
    setShowEmployeePicker(false);
    setShowCalendarModal(false);
    setEmpSearch('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const selectedEmployee = employees.find((e) => e.id === employeeId);

  const filteredEmployees = employees.filter((e) => {
    if (!empSearch.trim()) return true;
    const q = empSearch.toLowerCase();
    const fullName = `${e.firstName} ${e.lastName || ''}`.toLowerCase();
    const des = (e.designation || '').toLowerCase();
    const dept = (typeof e.department === 'string' ? e.department : e.department?.name || '').toLowerCase();
    return fullName.includes(q) || des.includes(q) || dept.includes(q);
  });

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
      onSuccess();
      handleClose();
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

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleClose}
        />

        {/* Modal Card matching the website dialog */}
        <View
          style={[
            styles.cardContainer,
            {
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderColor: isDark ? '#334155' : '#f1f5f9',
            },
          ]}
        >
          {/* Card Header */}
          <View
            style={[
              styles.headerRow,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.4)' : '#fafafa',
                borderBottomColor: isDark ? '#334155' : '#f1f5f9',
              },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Issue Penalty
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                Record a disciplinary deduction
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#334155' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#cbd5e1' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Content */}
          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Error Banner */}
            {error && (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={14} color="#ef4444" style={{ marginTop: 1 }} />
                <Text style={[styles.errorText, { color: isDark ? '#f87171' : '#dc2626' }]}>
                  {error}
                </Text>
              </View>
            )}

            {/* Field 1: Employee Select */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                EMPLOYEE *
              </Text>

              <TouchableOpacity
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                    borderColor:
                      !employeeId && error
                        ? '#ef4444'
                        : isDark
                        ? '#334155'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowEmployeePicker((prev) => !prev)}
                activeOpacity={0.7}
              >
                <Feather
                  name="user"
                  size={15}
                  color="#94a3b8"
                  style={styles.leftIcon}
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
                        ? '#64748b'
                        : '#94a3b8',
                      fontWeight: selectedEmployee ? '700' : '400',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {selectedEmployee
                    ? `${selectedEmployee.firstName} ${selectedEmployee.lastName || ''} (${
                        selectedEmployee.designation || 'Staff'
                      })`
                    : fetchingEmployees
                    ? 'Loading active employees...'
                    : 'Select Employee...'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={16}
                  color="#94a3b8"
                />
              </TouchableOpacity>

              {/* Expandable Employee Dropdown */}
              {showEmployeePicker && (
                <View
                  style={[
                    styles.dropdownContainer,
                    {
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchRow,
                      {
                        backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                        borderBottomColor: isDark ? '#334155' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="search" size={14} color="#94a3b8" />
                    <TextInput
                      style={[
                        styles.dropdownSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search employee..."
                      placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                      value={empSearch}
                      onChangeText={setEmpSearch}
                      autoFocus
                    />
                    {Boolean(empSearch) && (
                      <TouchableOpacity onPress={() => setEmpSearch('')}>
                        <Feather name="x" size={14} color="#94a3b8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                    {filteredEmployees.length === 0 ? (
                      <View style={styles.emptyDropdown}>
                        <Text style={[styles.emptyText, { color: isDark ? '#64748b' : '#94a3b8' }]}>
                          No active employees found.
                        </Text>
                      </View>
                    ) : (
                      filteredEmployees.map((emp) => {
                        const isSelected = emp.id === employeeId;
                        const fullName = `${emp.firstName} ${emp.lastName || ''}`.trim();
                        const initial = emp.firstName?.charAt(0) || '?';

                        return (
                          <TouchableOpacity
                            key={emp.id}
                            style={[
                              styles.empRow,
                              isSelected && {
                                backgroundColor: isDark
                                  ? 'rgba(220, 38, 38, 0.15)'
                                  : '#fef2f2',
                              },
                            ]}
                            onPress={() => {
                              setEmployeeId(emp.id);
                              setShowEmployeePicker(false);
                              if (error) setError(null);
                            }}
                            activeOpacity={0.7}
                          >
                            <View style={styles.empRowLeft}>
                              <View
                                style={[
                                  styles.empAvatarCircle,
                                  {
                                    backgroundColor: isSelected
                                      ? '#dc2626'
                                      : isDark
                                      ? '#334155'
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
                                      color: isSelected
                                        ? '#dc2626'
                                        : isDark
                                        ? '#ffffff'
                                        : '#0f172a',
                                      fontWeight: isSelected ? '700' : '600',
                                    },
                                  ]}
                                >
                                  {fullName}
                                </Text>
                                <Text
                                  style={[
                                    styles.empRole,
                                    { color: isDark ? '#94a3b8' : '#64748b' },
                                  ]}
                                >
                                  {emp.designation || 'Staff'}
                                </Text>
                              </View>
                            </View>

                            {isSelected && (
                              <Feather name="check" size={16} color="#dc2626" />
                            )}
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Field 2 & 3: Two Columns (Amount & Date) */}
            <View style={styles.twoColRow}>
              {/* AMOUNT (₹) * */}
              <View style={styles.colHalf}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  AMOUNT (₹) *
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                      borderColor:
                        !amount && error
                          ? '#ef4444'
                          : isDark
                          ? '#334155'
                          : '#e2e8f0',
                    },
                  ]}
                >
                  <Text style={[styles.rupeeIcon, { color: '#94a3b8' }]}>₹</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="0.00"
                    placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                    value={amount}
                    onChangeText={(val) => {
                      setAmount(val);
                      if (error) setError(null);
                    }}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* DATE * */}
              <View style={styles.colHalf}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  DATE *
                </Text>
                <TouchableOpacity
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowCalendarModal(true)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="calendar"
                    size={15}
                    color="#94a3b8"
                    style={styles.leftIcon}
                  />
                  <Text
                    style={[
                      styles.dateText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {formatDateToDDMMYYYY(penaltyDate)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Field 4: REASON / DESCRIPTION * */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                REASON / DESCRIPTION *
              </Text>
              <View
                style={[
                  styles.textAreaBox,
                  {
                    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                    borderColor:
                      !reason.trim() && error
                        ? '#ef4444'
                        : isDark
                        ? '#334155'
                        : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={15}
                  color="#94a3b8"
                  style={styles.textAreaIcon}
                />
                <TextInput
                  style={[
                    styles.textAreaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Explanation for the penalty..."
                  placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                  value={reason}
                  onChangeText={(val) => {
                    setReason(val);
                    if (error) setError(null);
                  }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </ScrollView>

          {/* Footer Action Row matching the screenshot */}
          <View
            style={[
              styles.footerRow,
              {
                borderTopColor: isDark ? '#334155' : '#f1f5f9',
              },
            ]}
          >
            {/* CANCEL */}
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleClose}
              activeOpacity={0.7}
              disabled={loading}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                CANCEL
              </Text>
            </TouchableOpacity>

            {/* CONFIRM PENALTY */}
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={handleSubmit}
              activeOpacity={0.88}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Feather name="save" size={15} color="#ffffff" />
                  <Text style={styles.confirmBtnText}>CONFIRM PENALTY</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Calendar Picker Popup */}
        <Modal
          visible={showCalendarModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCalendarModal(false)}
        >
          <View style={styles.calModalOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setShowCalendarModal(false)}
            />
            <View style={styles.calModalContent}>
              <Calendar
                selectedDate={penaltyDate}
                onSelectDate={(dt) => {
                  setPenaltyDate(dt);
                  setShowCalendarModal(false);
                }}
                onClose={() => setShowCalendarModal(false)}
                title="Select Incident Date"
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
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 10,
    maxHeight: '90%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flexGrow: 0,
  },
  formContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 8,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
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
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
  },
  leftIcon: {
    marginRight: 10,
  },
  pickerText: {
    flex: 1,
    fontSize: 13,
  },
  dropdownContainer: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 6,
    maxHeight: 200,
    elevation: 4,
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderBottomWidth: 1,
    gap: 8,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12.5,
  },
  dropdownScroll: {
    maxHeight: 160,
  },
  emptyDropdown: {
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.12)',
  },
  empRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  empAvatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarText: {
    fontSize: 12,
    fontWeight: '800',
  },
  empTextContainer: {
    flex: 1,
  },
  empName: {
    fontSize: 13,
  },
  empRole: {
    fontSize: 10.5,
    marginTop: 1,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  colHalf: {
    flex: 1,
  },
  rupeeIcon: {
    fontSize: 15,
    fontWeight: '700',
    marginRight: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  dateText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  textAreaBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    minHeight: 96,
  },
  textAreaIcon: {
    marginTop: 2,
    marginRight: 10,
  },
  textAreaInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    minHeight: 70,
    paddingVertical: 0,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 14,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#dc2626',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  calModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  calModalContent: {
    width: '100%',
    maxWidth: 360,
  },
});
