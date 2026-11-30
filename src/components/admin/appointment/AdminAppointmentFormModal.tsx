// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentFormModal.tsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { AdminEmployee, AdminDepartment } from '../../../services/adminEmployeeService';
import {
  Appointment,
  AppointmentType,
  AppointmentPriority,
  AppointmentPayload,
  AppointmentClientRef,
  adminAppointmentService,
} from './adminAppointmentService';

export interface AdminAppointmentFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: Appointment | null;
  employees: AdminEmployee[];
  clients: AppointmentClientRef[];
  departments: AdminDepartment[];
  onSaved: (saved: Appointment, isEdit: boolean) => void;
}

const APPOINTMENT_TYPES: { type: AppointmentType; label: string }[] = [
  { type: 'INTERNAL', label: 'Internal' },
  { type: 'CONSULTATION', label: 'Consultation' },
  { type: 'MEETING', label: 'Meeting' },
  { type: 'SERVICE', label: 'Service' },
  { type: 'TRAINING', label: 'Training' },
  { type: 'CLIENT_VISIT', label: 'Client Visit' },
  { type: 'OTHER', label: 'Other' },
];

const PRIORITIES: { priority: AppointmentPriority; label: string }[] = [
  { priority: 'LOW', label: 'LOW' },
  { priority: 'MEDIUM', label: 'MED' },
  { priority: 'HIGH', label: 'HIG' },
  { priority: 'CRITICAL', label: 'CRI' },
];

const formatLocalDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatLocalTimeStr = (d: Date): string => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const formatDateTimeInput = (d: Date): string => {
  return `${formatLocalDateStr(d)} ${formatLocalTimeStr(d)}`;
};

const parseIsoString = (input: string): string | null => {
  if (!input || !input.trim()) return null;
  try {
    const parts = input.trim().replace('T', ' ').split(' ');
    const datePart = parts[0];
    const timePart = parts[1] || '10:00';

    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);

    if (
      isNaN(year) ||
      isNaN(month) ||
      isNaN(day) ||
      isNaN(hours) ||
      isNaN(minutes)
    ) {
      return null;
    }
    const d = new Date(year, month - 1, day, hours, minutes, 0, 0);
    return isNaN(d.getTime()) ? null : d.toISOString();
  } catch {
    return null;
  }
};

export const AdminAppointmentFormModal: React.FC<AdminAppointmentFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  initialData,
  employees,
  clients,
  departments,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEdit = Boolean(initialData);

  // Field 1: SUBJECT
  const [subject, setSubject] = useState('');

  // Field 2: ASSIGN TO (Staff Host)
  const [employeeId, setEmployeeId] = useState('');
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');

  // Field 3: ATTENDEE (Existing Client vs Guest / New)
  const [attendeeType, setAttendeeType] = useState<'CLIENT' | 'GUEST'>('CLIENT');
  const [clientId, setClientId] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');

  // Guest inputs
  const [guestName, setGuestName] = useState('');
  const [guestCompany, setGuestCompany] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  // Field 4: DEPARTMENT & TYPE
  const [departmentId, setDepartmentId] = useState('');
  const [deptDropdownOpen, setDeptDropdownOpen] = useState(false);
  const [type, setType] = useState<AppointmentType>('INTERNAL');
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);

  // Field 5: PRIORITY
  const [priority, setPriority] = useState<AppointmentPriority>('MEDIUM');

  // Field 6: SCHEDULE (Start, End & Availability)
  const [startStr, setStartStr] = useState('');
  const [endStr, setEndStr] = useState('');
  const [availability, setAvailability] = useState<{
    status: 'unchecked' | 'checking' | 'available' | 'conflict';
    message?: string;
  }>({ status: 'unchecked' });

  // Field 7: LOCATION
  const [locationType, setLocationType] = useState<'OFFLINE' | 'ONLINE'>('OFFLINE');
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');

  // Field 8: NOTES
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

  // Slide Animation & Drag-to-dismiss gesture matching AdminVisitorFormModal
  const translateY = useRef(new Animated.Value(600)).current;

  const closeWithAnimation = () => {
    Animated.timing(translateY, {
      toValue: 600,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) {
            translateY.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 90 || gesture.vy > 0.6) {
            closeWithAnimation();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 4,
            }).start();
          }
        },
      }),
    []
  );

  useEffect(() => {
    if (visible) {
      setStaffDropdownOpen(false);
      setStaffSearch('');
      setClientDropdownOpen(false);
      setClientSearch('');
      setDeptDropdownOpen(false);
      setTypeDropdownOpen(false);
      setAvailability({ status: 'unchecked' });

      if (initialData) {
        setSubject(initialData.title || '');
        setEmployeeId(initialData.employeeId || initialData.employee?.id || '');
        setDepartmentId(initialData.departmentId || initialData.employee?.department?.id || '');
        setType((initialData.type as AppointmentType) || 'INTERNAL');
        setPriority((initialData.priority as AppointmentPriority) || 'MEDIUM');

        if (initialData.clientId) {
          setAttendeeType('CLIENT');
          setClientId(initialData.clientId);
          setGuestName('');
          setGuestCompany('');
          setGuestPhone('');
          setGuestEmail('');
        } else if (
          initialData.guestName ||
          initialData.guestCompany ||
          initialData.guestPhone ||
          initialData.guestEmail
        ) {
          setAttendeeType('GUEST');
          setClientId('');
          setGuestName(initialData.guestName || '');
          setGuestCompany(initialData.guestCompany || '');
          setGuestPhone(initialData.guestPhone || '');
          setGuestEmail(initialData.guestEmail || '');
        } else {
          setAttendeeType('CLIENT');
          setClientId('');
          setGuestName('');
          setGuestCompany('');
          setGuestPhone('');
          setGuestEmail('');
        }

        try {
          const s = new Date(initialData.startTime);
          const e = new Date(initialData.endTime);
          if (!isNaN(s.getTime())) {
            setStartStr(formatDateTimeInput(s));
          }
          if (!isNaN(e.getTime())) {
            setEndStr(formatDateTimeInput(e));
          }
        } catch {
          const now = new Date();
          now.setMinutes(0, 0, 0);
          now.setHours(now.getHours() + 1);
          const end = new Date(now.getTime() + 60 * 60 * 1000);
          setStartStr(formatDateTimeInput(now));
          setEndStr(formatDateTimeInput(end));
        }

        if (initialData.meetingLink) {
          setLocationType('ONLINE');
          setMeetingLink(initialData.meetingLink);
          setLocation('');
        } else {
          setLocationType('OFFLINE');
          setLocation(initialData.location || '');
          setMeetingLink('');
        }

        setNotes(initialData.notes || initialData.description || '');
      } else {
        setSubject('');
        setEmployeeId('');
        setDepartmentId(departments.length > 0 ? departments[0].id : '');
        setType('INTERNAL');
        setPriority('MEDIUM');
        setAttendeeType('CLIENT');
        setClientId('');
        setGuestName('');
        setGuestCompany('');
        setGuestPhone('');
        setGuestEmail('');

        const now = new Date();
        now.setMinutes(0, 0, 0);
        now.setHours(now.getHours() + 1);
        const end = new Date(now.getTime() + 60 * 60 * 1000);
        setStartStr(formatDateTimeInput(now));
        setEndStr(formatDateTimeInput(end));

        setLocationType('OFFLINE');
        setLocation('');
        setMeetingLink('');
        setNotes('');
      }

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    }
  }, [visible, initialData, departments]);

  // Selected names
  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === employeeId);
  }, [employees, employeeId]);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === clientId);
  }, [clients, clientId]);

  const selectedDept = useMemo(() => {
    return departments.find((d) => d.id === departmentId);
  }, [departments, departmentId]);

  // Filtered employees for Host Selection
  const filteredEmployees = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    const activeEmps = employees.filter(
      (e) => (e.status || '').toUpperCase() === 'ACTIVE' || e.id === employeeId
    );
    if (!q) return activeEmps;
    return activeEmps.filter((e) => {
      const full = `${e.firstName || ''} ${e.lastName || ''}`.toLowerCase();
      const desig = (e.designation || '').toLowerCase();
      return full.includes(q) || desig.includes(q);
    });
  }, [employees, staffSearch, employeeId]);

  // Filtered clients
  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const name = (c.companyName || '').toLowerCase();
      const code = (c.clientCode || '').toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [clients, clientSearch]);

  // Availability check
  const handleCheckAvailability = async () => {
    hapticFeedback.selection();
    if (!employeeId) {
      Alert.alert('Required', 'Please select an Assignee / Staff member first.');
      return;
    }
    const startIso = parseIsoString(startStr);
    const endIso = parseIsoString(endStr);

    if (!startIso || !endIso) {
      Alert.alert(
        'Invalid Schedule',
        'Please enter valid Start & End times (YYYY-MM-DD HH:mm).'
      );
      return;
    }

    setAvailability({ status: 'checking' });
    try {
      const res = await adminAppointmentService.checkSlot(
        apiUrl,
        token,
        employeeId,
        startIso,
        endIso,
        initialData?.id
      );
      if (res.available) {
        setAvailability({
          status: 'available',
          message: 'Staff is free during this slot.',
        });
      } else {
        setAvailability({
          status: 'conflict',
          message:
            res.reason ||
            res.message ||
            'Time slot conflict.',
        });
      }
    } catch {
      setAvailability({
        status: 'available',
        message: 'Availability unchecked (server offline)',
      });
    }
  };

  const handleSave = async () => {
    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please enter appointment Subject.');
      return;
    }

    if (!employeeId) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please assign a staff member.');
      return;
    }

    const startIso = parseIsoString(startStr);
    const endIso = parseIsoString(endStr);
    if (!startIso || !endIso) {
      hapticFeedback.error();
      Alert.alert(
        'Validation Error',
        'Please provide valid Start and End times (YYYY-MM-DD HH:mm).'
      );
      return;
    }

    if (new Date(startIso) >= new Date(endIso)) {
      hapticFeedback.error();
      Alert.alert('Invalid Schedule', 'Start time must be before End time.');
      return;
    }

    if (attendeeType === 'GUEST' && !guestName.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Please enter Guest Name.');
      return;
    }

    if (locationType === 'ONLINE' && !meetingLink.trim()) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Please enter the online Meeting Link.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: AppointmentPayload = {
        title: trimmedSubject,
        employeeId,
        type,
        priority,
        startTime: startIso,
        endTime: endIso,
        departmentId: departmentId || undefined,
        notes: notes.trim() || undefined,
        description: notes.trim() || undefined,
      };

      if (attendeeType === 'CLIENT') {
        payload.clientId = clientId || null;
        payload.guestName = null;
        payload.guestCompany = null;
        payload.guestPhone = null;
        payload.guestEmail = null;
      } else {
        payload.clientId = null;
        payload.guestName = guestName.trim() || null;
        payload.guestCompany = guestCompany.trim() || null;
        payload.guestPhone = guestPhone.trim() || null;
        payload.guestEmail = guestEmail.trim() || null;
      }

      if (locationType === 'ONLINE') {
        payload.meetingLink = meetingLink.trim() || null;
        payload.location = null;
      } else {
        payload.location = location.trim() || 'Office';
        payload.meetingLink = null;
      }

      let result: Appointment;
      if (isEdit && initialData) {
        result = await adminAppointmentService.update(
          apiUrl,
          token,
          initialData.id,
          payload
        );
      } else {
        result = await adminAppointmentService.create(apiUrl, token, payload);
      }

      hapticFeedback.success();
      onSaved(result, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Save Failed',
        err?.message || 'Could not save appointment.'
      );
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
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={closeWithAnimation}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          onLayout={handleContainerLayout}
        >
          {/* Slide Down Drag Handle matching AdminVisitorFormModal */}
          <View {...headerPanResponder.panHandlers} style={styles.dragHandleBar}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header Bar matching AdminVisitorFormModal */}
          <View
            {...headerPanResponder.panHandlers}
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Edit Appointment' : 'New Appointment'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {isEdit
                  ? 'Update meeting details and schedule'
                  : 'Schedule consultation, client meeting, or training'}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeIconBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Form Scroll Area matching AdminVisitorFormModal */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.formScroll}
            contentContainerStyle={[
              styles.formScrollInner,
              { paddingBottom: 220 + androidPaddingBottom },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Field 1: SUBJECT */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('subject', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                SUBJECT <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. Quarterly GST Filing Review / Client Meet"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={subject}
                  onChangeText={setSubject}
                  onFocus={() => handleFieldFocus('subject')}
                />
              </View>
            </View>

            {/* Field 2: ASSIGN TO (Staff Host) */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                ASSIGN TO <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: staffDropdownOpen
                      ? Brand.orange
                      : isDark
                        ? '#262626'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setStaffDropdownOpen((prev) => !prev);
                  setClientDropdownOpen(false);
                  setDeptDropdownOpen(false);
                  setTypeDropdownOpen(false);
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="user-check"
                  size={15}
                  color={
                    selectedEmployee ? Brand.orange : isDark ? '#737373' : '#94a3b8'
                  }
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.pickerText,
                    selectedEmployee
                      ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                      : { color: isDark ? '#525252' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedEmployee
                    ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}${selectedEmployee.designation
                      ? ` (${selectedEmployee.designation})`
                      : ''
                    }`
                    : 'Select Staff...'}
                </Text>
                <Feather
                  name={staffDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {/* Staff Searchable Dropdown */}
              {staffDropdownOpen && (
                <View
                  style={[
                    styles.dropdownCard,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.dropdownSearchBox,
                      {
                        backgroundColor: isDark ? '#141414' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={13}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={{ marginRight: 6 }}
                    />
                    <TextInput
                      style={[
                        styles.dropdownSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search staff by name or role..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={staffSearch}
                      onChangeText={setStaffSearch}
                      autoCapitalize="none"
                    />
                  </View>

                  <ScrollView
                    nestedScrollEnabled
                    style={styles.dropdownList}
                    showsVerticalScrollIndicator
                  >
                    {filteredEmployees.length === 0 ? (
                      <Text
                        style={[
                          styles.dropdownEmptyText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        No matching staff found
                      </Text>
                    ) : (
                      filteredEmployees.map((emp) => {
                        const isSelected = emp.id === employeeId;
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
                            onPress={() => {
                              hapticFeedback.selection();
                              setEmployeeId(emp.id);
                              setStaffDropdownOpen(false);
                            }}
                          >
                            <View style={styles.dropdownItemContent}>
                              <Text
                                style={[
                                  styles.dropdownItemName,
                                  {
                                    color: isSelected
                                      ? Brand.orange
                                      : isDark
                                        ? '#ffffff'
                                        : '#0f172a',
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                              >
                                {emp.firstName} {emp.lastName}
                              </Text>
                              {emp.designation && (
                                <Text
                                  style={[
                                    styles.dropdownItemSub,
                                    { color: isDark ? '#a3a3a3' : '#64748b' },
                                  ]}
                                >
                                  {emp.designation}
                                </Text>
                              )}
                            </View>
                            {isSelected && (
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
              )}
            </View>

            {/* Field 3: ATTENDEE */}
            <View style={styles.fieldGroup}>
              <View style={styles.attendeeHeaderRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569', marginBottom: 0 },
                  ]}
                >
                  ATTENDEE
                </Text>

                {/* Attendee Toggle: Existing Client vs Guest / New */}
                <View
                  style={[
                    styles.segmentedToggle,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      attendeeType === 'CLIENT' && [
                        styles.segmentBtnActive,
                        { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
                      ],
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setAttendeeType('CLIENT');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        attendeeType === 'CLIENT'
                          ? { color: Brand.orange, fontWeight: '700' }
                          : { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      Existing Client
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      attendeeType === 'GUEST' && [
                        styles.segmentBtnActive,
                        { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
                      ],
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setAttendeeType('GUEST');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        attendeeType === 'GUEST'
                          ? { color: Brand.orange, fontWeight: '700' }
                          : { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      Guest / New
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Client Dropdown Mode */}
              {attendeeType === 'CLIENT' ? (
                <View style={{ marginTop: 6 }}>
                  <TouchableOpacity
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: clientDropdownOpen
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setClientDropdownOpen((prev) => !prev);
                      setStaffDropdownOpen(false);
                      setDeptDropdownOpen(false);
                      setTypeDropdownOpen(false);
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="briefcase"
                      size={15}
                      color={
                        selectedClient ? Brand.orange : isDark ? '#737373' : '#94a3b8'
                      }
                      style={styles.inputIcon}
                    />
                    <Text
                      style={[
                        styles.pickerText,
                        selectedClient
                          ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                          : { color: isDark ? '#525252' : '#94a3b8' },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedClient
                        ? selectedClient.companyName
                        : 'Select Client...'}
                    </Text>
                    <Feather
                      name={clientDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>

                  {/* Client Searchable Dropdown */}
                  {clientDropdownOpen && (
                    <View
                      style={[
                        styles.dropdownCard,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.dropdownSearchBox,
                          {
                            backgroundColor: isDark ? '#141414' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather
                          name="search"
                          size={13}
                          color={isDark ? '#737373' : '#94a3b8'}
                          style={{ marginRight: 6 }}
                        />
                        <TextInput
                          style={[
                            styles.dropdownSearchInput,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          placeholder="Search clients..."
                          placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                          value={clientSearch}
                          onChangeText={setClientSearch}
                          autoCapitalize="none"
                        />
                      </View>

                      <ScrollView
                        nestedScrollEnabled
                        style={styles.dropdownList}
                        showsVerticalScrollIndicator
                      >
                        {filteredClients.length === 0 ? (
                          <Text
                            style={[
                              styles.dropdownEmptyText,
                              { color: isDark ? '#737373' : '#94a3b8' },
                            ]}
                          >
                            No matching clients found
                          </Text>
                        ) : (
                          filteredClients.map((c) => {
                            const isSelected = c.id === clientId;
                            return (
                              <TouchableOpacity
                                key={c.id}
                                style={[
                                  styles.dropdownItem,
                                  isSelected && {
                                    backgroundColor: isDark
                                      ? 'rgba(249, 115, 22, 0.12)'
                                      : '#fff7ed',
                                  },
                                ]}
                                onPress={() => {
                                  hapticFeedback.selection();
                                  setClientId(c.id);
                                  setClientDropdownOpen(false);
                                }}
                              >
                                <View style={styles.dropdownItemContent}>
                                  <Text
                                    style={[
                                      styles.dropdownItemName,
                                      {
                                        color: isSelected
                                          ? Brand.orange
                                          : isDark
                                            ? '#ffffff'
                                            : '#0f172a',
                                        fontWeight: isSelected ? '700' : '500',
                                      },
                                    ]}
                                  >
                                    {c.companyName}
                                  </Text>
                                  {c.clientCode && (
                                    <Text
                                      style={[
                                        styles.dropdownItemSub,
                                        { color: isDark ? '#a3a3a3' : '#64748b' },
                                      ]}
                                    >
                                      {c.clientCode}
                                    </Text>
                                  )}
                                </View>
                                {isSelected && (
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
                  )}
                </View>
              ) : (
                /* Guest Form Inputs */
                <View style={{ marginTop: 6, gap: 10 }}>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="user"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Guest Full Name *"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={guestName}
                      onChangeText={setGuestName}
                    />
                  </View>

                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="phone"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Guest Phone Number"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={guestPhone}
                      onChangeText={setGuestPhone}
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="briefcase"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Guest Company / Org"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={guestCompany}
                      onChangeText={setGuestCompany}
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Field 4: DEPARTMENT & TYPE (Row) */}
            <View style={styles.rowTwoCols}>
              {/* Department */}
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  DEPARTMENT
                </Text>
                <TouchableOpacity
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: deptDropdownOpen
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setDeptDropdownOpen((prev) => !prev);
                    setTypeDropdownOpen(false);
                    setStaffDropdownOpen(false);
                    setClientDropdownOpen(false);
                  }}
                >
                  <Feather
                    name="grid"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedDept ? selectedDept.name : 'Select...'}
                  </Text>
                  <Feather
                    name={deptDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>

                {deptDropdownOpen && (
                  <View
                    style={[
                      styles.dropdownCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <ScrollView nestedScrollEnabled style={styles.dropdownList}>
                      {departments.map((d) => (
                        <TouchableOpacity
                          key={d.id}
                          style={[
                            styles.dropdownItem,
                            d.id === departmentId && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setDepartmentId(d.id);
                            setDeptDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemName,
                              {
                                color:
                                  d.id === departmentId
                                    ? Brand.orange
                                    : isDark
                                      ? '#ffffff'
                                      : '#0f172a',
                              },
                            ]}
                          >
                            {d.name}
                          </Text>
                          {d.id === departmentId && (
                            <Feather name="check" size={14} color={Brand.orange} />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Type */}
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  TYPE
                </Text>
                <TouchableOpacity
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: typeDropdownOpen
                        ? Brand.orange
                        : isDark
                          ? '#262626'
                          : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setTypeDropdownOpen((prev) => !prev);
                    setDeptDropdownOpen(false);
                    setStaffDropdownOpen(false);
                    setClientDropdownOpen(false);
                  }}
                >
                  <Feather
                    name="tag"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {type}
                  </Text>
                  <Feather
                    name={typeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>

                {typeDropdownOpen && (
                  <View
                    style={[
                      styles.dropdownCard,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                  >
                    <ScrollView nestedScrollEnabled style={styles.dropdownList}>
                      {APPOINTMENT_TYPES.map((t) => (
                        <TouchableOpacity
                          key={t.type}
                          style={[
                            styles.dropdownItem,
                            t.type === type && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setType(t.type);
                            setTypeDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemName,
                              {
                                color:
                                  t.type === type
                                    ? Brand.orange
                                    : isDark
                                      ? '#ffffff'
                                      : '#0f172a',
                              },
                            ]}
                          >
                            {t.label}
                          </Text>
                          {t.type === type && (
                            <Feather name="check" size={14} color={Brand.orange} />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>

            {/* Field 5: PRIORITY */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                PRIORITY
              </Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const isSelected = p.priority === priority;
                  return (
                    <TouchableOpacity
                      key={p.priority}
                      style={[
                        styles.priorityChip,
                        isSelected
                          ? {
                            backgroundColor: Brand.orange,
                            borderColor: Brand.orange,
                          }
                          : {
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setPriority(p.priority);
                      }}
                    >
                      <Text
                        style={[
                          styles.priorityChipText,
                          isSelected
                            ? { color: '#ffffff', fontWeight: '800' }
                            : { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Field 6: SCHEDULE (Start, End & Availability) */}
            <View
              style={styles.scheduleBox}
              onLayout={(e) => registerFieldY('schedule', e.nativeEvent.layout.y)}
            >
              <View style={styles.scheduleHeaderRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569', marginBottom: 0 },
                  ]}
                >
                  SCHEDULE
                </Text>

                {/* Status Indicator */}
                <View style={styles.availabilityStatusWrap}>
                  {availability.status === 'checking' && (
                    <ActivityIndicator size="small" color={Brand.orange} />
                  )}
                  {availability.status === 'available' && (
                    <View style={styles.availPillSuccess}>
                      <Feather name="check-circle" size={12} color="#10b981" />
                      <Text style={styles.availTextSuccess}>AVAILABLE</Text>
                    </View>
                  )}
                  {availability.status === 'conflict' && (
                    <View style={styles.availPillError}>
                      <Feather name="alert-circle" size={12} color="#ef4444" />
                      <Text style={styles.availTextError}>CONFLICT</Text>
                    </View>
                  )}
                  {availability.status === 'unchecked' && (
                    <Text
                      style={[
                        styles.availTextUnchecked,
                        { color: isDark ? '#737373' : '#94a3b8' },
                      ]}
                    >
                      UNCHECKED
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.rowTwoCols}>
                <View
                  style={[
                    styles.inputBox,
                    {
                      flex: 1,
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="calendar"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="Start (YYYY-MM-DD HH:mm)"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={startStr}
                    onChangeText={(val) => {
                      setStartStr(val);
                      setAvailability({ status: 'unchecked' });
                    }}
                    onFocus={() => handleFieldFocus('schedule')}
                  />
                </View>

                <View
                  style={[
                    styles.inputBox,
                    {
                      flex: 1,
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="clock"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="End (YYYY-MM-DD HH:mm)"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={endStr}
                    onChangeText={(val) => {
                      setEndStr(val);
                      setAvailability({ status: 'unchecked' });
                    }}
                    onFocus={() => handleFieldFocus('schedule')}
                  />
                </View>
              </View>

              {/* Check Availability Button */}
              <TouchableOpacity
                style={[
                  styles.checkAvailBtn,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={handleCheckAvailability}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.checkAvailBtnText,
                    { color: isDark ? '#d4d4d4' : '#475569' },
                  ]}
                >
                  CHECK AVAILABILITY
                </Text>
              </TouchableOpacity>
            </View>

            {/* Field 7: LOCATION */}
            <View style={styles.fieldGroup}>
              <View style={styles.attendeeHeaderRow}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569', marginBottom: 0 },
                  ]}
                >
                  LOCATION <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>

                {/* Location Toggle */}
                <View
                  style={[
                    styles.segmentedToggle,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      locationType === 'OFFLINE' && [
                        styles.segmentBtnActive,
                        { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
                      ],
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setLocationType('OFFLINE');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        locationType === 'OFFLINE'
                          ? { color: Brand.orange, fontWeight: '700' }
                          : { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      In-Person
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      locationType === 'ONLINE' && [
                        styles.segmentBtnActive,
                        { backgroundColor: isDark ? '#2a2a2a' : '#ffffff' },
                      ],
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setLocationType('ONLINE');
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        locationType === 'ONLINE'
                          ? { color: Brand.orange, fontWeight: '700' }
                          : { color: isDark ? '#737373' : '#64748b' },
                      ]}
                    >
                      Online
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ marginTop: 6 }}>
                {locationType === 'OFFLINE' ? (
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="map-pin"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="e.g. Conference Room 302 / Office"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={location}
                      onChangeText={setLocation}
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="link"
                      size={15}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="e.g. https://meet.google.com/xyz or Zoom URL"
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={meetingLink}
                      onChangeText={setMeetingLink}
                      autoCapitalize="none"
                    />
                  </View>
                )}
              </View>
            </View>

            {/* Field 8: NOTES matching AdminVisitorFormModal */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('notes', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                NOTES
              </Text>
              <View
                style={[
                  styles.inputBox,
                  styles.textAreaBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.textAreaInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Additional agenda or meeting details..."
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  onFocus={() => {
                    handleFieldFocus('notes');
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 120);
                  }}
                />
              </View>
            </View>
          </ScrollView>

          {/* Action Footer Bar matching AdminVisitorFormModal */}
          <View
            style={[
              styles.footerBar,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
              activeOpacity={0.8}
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
              style={[
                styles.submitBtn,
                { backgroundColor: Brand.orange },
                submitting && { opacity: 0.75 },
              ]}
              onPress={handleSave}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name={isEdit ? 'check' : 'calendar'}
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'Update Appointment' : 'Schedule Appointment'}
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
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  dragHandleBar: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flexGrow: 0,
  },
  formScrollInner: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 0,
    height: '100%',
  },
  pickerText: {
    flex: 1,
    fontSize: 13.5,
  },
  textAreaBox: {
    height: 84,
    paddingVertical: 10,
    alignItems: 'flex-start',
  },
  textAreaInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  dropdownCard: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    maxHeight: 180,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
    height: '100%',
  },
  dropdownList: {
    maxHeight: 130,
  },
  dropdownEmptyText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  dropdownItemContent: {
    flex: 1,
  },
  dropdownItemName: {
    fontSize: 13,
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  attendeeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segmentedToggle: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 2,
    gap: 3,
  },
  segmentBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  segmentBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '600',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  priorityChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scheduleBox: {
    marginBottom: 14,
  },
  scheduleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  availabilityStatusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availPillSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  availTextSuccess: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10b981',
  },
  availPillError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  availTextError: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ef4444',
  },
  availTextUnchecked: {
    fontSize: 10,
    fontWeight: '700',
  },
  checkAvailBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: -4,
  },
  checkAvailBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
