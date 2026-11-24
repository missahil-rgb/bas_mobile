// Breadcrumb: bas_mobile/src/components/admin/attendance/AdminEditAttendanceModal.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  AttendanceRecord,
  AttendanceStatus,
  adminAttendanceService,
  NON_PUNCH_STATUSES,
} from './adminAttendanceService';
import { useAuth } from '../../../context/AuthContext';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminEditAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  onSuccess: () => void;
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; icon: string }[] = [
  { value: 'PRESENT', label: 'Present', icon: 'check-circle' },
  { value: 'LATE', label: 'Late', icon: 'clock' },
  { value: 'HALF_DAY', label: 'Half Day', icon: 'pie-chart' },
  { value: 'ON_LEAVE', label: 'On Leave', icon: 'calendar' },
  { value: 'ABSENT', label: 'Absent', icon: 'x-circle' },
  { value: 'WFH', label: 'WFH', icon: 'home' },
];

const extractTimeFromIso = (isoString?: string | null) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

export const AdminEditAttendanceModal: React.FC<AdminEditAttendanceModalProps> = ({
  isOpen,
  onClose,
  record,
  onSuccess,
}) => {
  const { isDark } = useTheme();
  const { token, apiUrl } = useAuth();

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [status, setStatus] = useState<AttendanceStatus>('PRESENT');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isNonPunch = NON_PUNCH_STATUSES.includes(status);

  useEffect(() => {
    if (isOpen && record) {
      const recDate = new Date(record.date);
      setSelectedDate(Number.isNaN(recDate.getTime()) ? new Date() : recDate);
      setStatus(record.status || 'PRESENT');
      setCheckInTime(extractTimeFromIso(record.checkInTime));
      setCheckOutTime(extractTimeFromIso(record.checkOutTime));
      setAdminRemarks(record.adminRemarks || '');
      setErrorMsg('');
      setLoading(false);
    }
  }, [isOpen, record]);

  if (!isOpen || !record) return null;

  const handleStatusChange = (newStatus: AttendanceStatus) => {
    hapticFeedback.selection();
    setStatus(newStatus);
    setErrorMsg('');

    if (NON_PUNCH_STATUSES.includes(newStatus)) {
      setCheckInTime('');
      setCheckOutTime('');
    } else if (!checkInTime) {
      setCheckInTime('09:30');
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

    if (['PRESENT', 'LATE', 'HALF_DAY'].includes(status) && !checkInTime.trim()) {
      setErrorMsg('Check-In time is required for the selected status.');
      hapticFeedback.error();
      return;
    }

    if (!isNonPunch && checkInTime && checkOutTime) {
      const [inH, inM] = checkInTime.split(':').map(Number);
      const [outH, outM] = checkOutTime.split(':').map(Number);
      const inTotal = inH * 60 + (inM || 0);
      const outTotal = outH * 60 + (outM || 0);

      if (outTotal <= inTotal) {
        setErrorMsg('Check-Out time cannot be earlier than Check-In time.');
        hapticFeedback.error();
        return;
      }
    }

    try {
      setLoading(true);
      hapticFeedback.medium();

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

      await adminAttendanceService.updateAttendance(apiUrl, token || '', record.id, {
        status,
        date: dateIso,
        checkInTime: checkInIso,
        checkOutTime: checkOutIso,
        adminRemarks: adminRemarks.trim() || null,
      });

      hapticFeedback.success();
      onSuccess();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      setErrorMsg(err.message || 'Failed to update attendance record.');
    } finally {
      setLoading(false);
    }
  };

  const empName = record.employee?.name || 'Staff Member';

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.modalContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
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
                      ? 'rgba(249, 115, 22, 0.15)'
                      : '#fff7ed',
                  },
                ]}
              >
                <Feather name="edit-2" size={17} color={Brand.orange} />
              </View>
              <View>
                <Text
                  style={[
                    styles.headerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Edit Attendance Log
                </Text>
                <Text
                  style={[
                    styles.headerSubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {empName}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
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

          {/* Form Scroll Body */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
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

            {/* Employee Banner (Read-only) */}
            <View
              style={[
                styles.empCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                  borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.empBadgeIcon}>
                <Feather name="user-check" size={16} color={Brand.orange} />
              </View>
              <View style={styles.empCardInfo}>
                <Text
                  style={[
                    styles.empCardName,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {empName}
                </Text>
                <Text
                  style={[
                    styles.empCardSub,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  {record.employee?.designation || 'Staff'} •{' '}
                  {record.employee?.department || 'General'}
                  {record.employee?.employeeId
                    ? ` (${record.employee.employeeId})`
                    : ''}
                </Text>
              </View>
            </View>

            {/* Date Field */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ATTENDANCE DATE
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

                <View style={styles.dateDisplayCol}>
                  <Text
                    style={[
                      styles.dateDisplayText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {adminAttendanceService.formatDisplayDate(selectedDate)}
                  </Text>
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
                </View>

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

            {/* Status Field */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                STATUS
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

            {/* Punch Timings or Non-punch Notice */}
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
                  do not require Check-In or Check-Out times.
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
                    CHECK IN (HH:mm)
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

            {/* Original Remarks (View-Only if present) */}
            {record.remarks ? (
              <View style={styles.formGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  PREVIOUS REMARKS
                </Text>
                <View
                  style={[
                    styles.prevRemarkBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.prevRemarkText,
                      { color: isDark ? '#d4d4d4' : '#475569' },
                    ]}
                  >
                    {record.remarks}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Admin Remarks Field */}
            <View style={styles.formGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                ADMIN REMARKS / REASON FOR EDIT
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
                  value={adminRemarks}
                  onChangeText={setAdminRemarks}
                  placeholder="Explain reason for adjustment..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  style={[
                    styles.textareaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  multiline
                  numberOfLines={3}
                />
              </View>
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
              onPress={onClose}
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
                  <Feather name="save" size={16} color="#ffffff" />
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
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
  empCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    gap: 10,
  },
  empBadgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empCardInfo: {
    flex: 1,
  },
  empCardName: {
    fontSize: 14,
    fontWeight: '700',
  },
  empCardSub: {
    fontSize: 11,
    marginTop: 2,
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
  prevRemarkBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  prevRemarkText: {
    fontSize: 12,
    lineHeight: 17,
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
});
