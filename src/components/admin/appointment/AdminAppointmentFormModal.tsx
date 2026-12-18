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
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { Calendar } from '../../common/Calendar';
import { AdminEmployee, AdminDepartment } from '../../../services/adminEmployeeService';
import {
  Appointment,
  AppointmentType,
  AppointmentPriority,
  AppointmentPayload,
  AppointmentClientRef,
  adminAppointmentService,
} from './adminAppointmentService';

type AppointmentPickerKind = 'staff' | 'client' | 'department' | 'type' | null;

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

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES_STEP = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

interface DateTimeParts {
  dateStr: string;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

const dateToParts = (d: Date): DateTimeParts => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  let h = d.getHours();
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return {
    dateStr: `${y}-${m}-${day}`,
    hour: String(h).padStart(2, '0'),
    minute: String(d.getMinutes()).padStart(2, '0'),
    period,
  };
};

const partsToIsoString = (
  dateStr: string,
  hourStr: string,
  minStr: string,
  periodStr: 'AM' | 'PM'
): string | null => {
  if (!dateStr || !dateStr.trim()) return null;
  const [year, month, day] = dateStr.trim().split('-').map(Number);
  let h = parseInt(hourStr, 10);
  const min = parseInt(minStr, 10);
  if (
    isNaN(year) ||
    isNaN(month) ||
    isNaN(day) ||
    isNaN(h) ||
    isNaN(min)
  ) {
    return null;
  }
  if (periodStr === 'PM' && h !== 12) h += 12;
  if (periodStr === 'AM' && h === 12) h = 0;

  const d = new Date(year, month - 1, day, h, min, 0, 0);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
};

const formatDisplayDateStr = (ymd: string): string => {
  if (!ymd) return 'Select Date';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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

  // Field 3: ATTENDEE (Existing Client vs Guest / New)
  const [attendeeType, setAttendeeType] = useState<'CLIENT' | 'GUEST'>('CLIENT');
  const [clientId, setClientId] = useState('');

  // Full-screen Searchable Picker Sheet State (Assign To / Attendee / Department / Type)
  const [pickerKind, setPickerKind] = useState<AppointmentPickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Guest inputs
  const [guestName, setGuestName] = useState('');
  const [guestCompany, setGuestCompany] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  // Field 4: DEPARTMENT & TYPE
  const [departmentId, setDepartmentId] = useState('');
  const [type, setType] = useState<AppointmentType>('INTERNAL');

  // Field 5: PRIORITY
  const [priority, setPriority] = useState<AppointmentPriority>('MEDIUM');

  // Field 6: SCHEDULE (Calendar Date & Time Pickers + Availability)
  const [startDateStr, setStartDateStr] = useState('');
  const [startHour, setStartHour] = useState('10');
  const [startMinute, setStartMinute] = useState('00');
  const [startPeriod, setStartPeriod] = useState<'AM' | 'PM'>('AM');
  const [endDateStr, setEndDateStr] = useState('');
  const [endHour, setEndHour] = useState('11');
  const [endMinute, setEndMinute] = useState('00');
  const [endPeriod, setEndPeriod] = useState<'AM' | 'PM'>('AM');
  const [showDatePicker, setShowDatePicker] = useState<'START' | 'END' | null>(null);
  const [showTimePicker, setShowTimePicker] = useState<'START' | 'END' | null>(null);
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
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: () => false,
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
      setPickerKind(null);
      setPickerSearch('');
      setShowDatePicker(null);
      setShowTimePicker(null);
      setAvailability({ status: 'unchecked' });

      const setScheduleFromDates = (s: Date, e: Date) => {
        const sp = dateToParts(s);
        const ep = dateToParts(e);
        setStartDateStr(sp.dateStr);
        setStartHour(sp.hour);
        setStartMinute(sp.minute);
        setStartPeriod(sp.period);
        setEndDateStr(ep.dateStr);
        setEndHour(ep.hour);
        setEndMinute(ep.minute);
        setEndPeriod(ep.period);
      };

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

        const now = new Date();
        now.setMinutes(0, 0, 0);
        now.setHours(now.getHours() + 1);
        const defaultEnd = new Date(now.getTime() + 60 * 60 * 1000);
        const s = new Date(initialData.startTime);
        const e = new Date(initialData.endTime);
        setScheduleFromDates(
          !isNaN(s.getTime()) ? s : now,
          !isNaN(e.getTime()) ? e : defaultEnd
        );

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
        setScheduleFromDates(now, end);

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

  const selectedTypeLabel = useMemo(() => {
    return APPOINTMENT_TYPES.find((t) => t.type === type)?.label || type;
  }, [type]);

  const pickerItems = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (pickerKind === 'staff') {
      const activeEmps = employees.filter(
        (e) => (e.status || '').toUpperCase() === 'ACTIVE' || e.id === employeeId
      );
      const list = activeEmps.map((e) => ({
        id: e.id,
        name: `${e.firstName || ''} ${e.lastName || ''}`.trim(),
        subtitle: e.designation || undefined,
      }));
      if (!q) return list;
      return list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q)
      );
    }

    if (pickerKind === 'client') {
      const list = clients.map((c) => ({
        id: c.id,
        name: c.companyName || 'Client',
        subtitle: c.clientCode || undefined,
      }));
      if (!q) return list;
      return list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q)
      );
    }

    if (pickerKind === 'department') {
      const list = departments.map((d) => ({
        id: d.id,
        name: d.name,
        subtitle: undefined,
      }));
      if (!q) return list;
      return list.filter((item) => item.name.toLowerCase().includes(q));
    }

    if (pickerKind === 'type') {
      const list = APPOINTMENT_TYPES.map((t) => ({
        id: t.type,
        name: t.label,
        subtitle: t.type,
      }));
      if (!q) return list;
      return list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q)
      );
    }

    return [];
  }, [pickerKind, pickerSearch, employees, employeeId, clients, departments]);

  // Availability check
  const handleCheckAvailability = async () => {
    hapticFeedback.selection();
    if (!employeeId) {
      Alert.alert('Required', 'Please select an Assignee / Staff member first.');
      return;
    }
    const startIso = partsToIsoString(startDateStr, startHour, startMinute, startPeriod);
    const endIso = partsToIsoString(endDateStr, endHour, endMinute, endPeriod);

    if (!startIso || !endIso) {
      Alert.alert(
        'Invalid Schedule',
        'Please select valid Start & End dates and times.'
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
    if (trimmedSubject.length < 3) {
      hapticFeedback.error();
      Alert.alert(
        'Validation Error',
        'Appointment Subject must be at least 3 characters.'
      );
      return;
    }
    if (trimmedSubject.length > 100) {
      hapticFeedback.error();
      Alert.alert(
        'Validation Error',
        'Appointment Subject must be 100 characters or fewer.'
      );
      return;
    }

    if (!employeeId) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Please assign a staff member.');
      return;
    }

    const startIso = partsToIsoString(startDateStr, startHour, startMinute, startPeriod);
    const endIso = partsToIsoString(endDateStr, endHour, endMinute, endPeriod);
    if (!startIso || !endIso) {
      hapticFeedback.error();
      Alert.alert(
        'Validation Error',
        'Please select valid Start and End dates and times.'
      );
      return;
    }

    if (new Date(startIso) >= new Date(endIso)) {
      hapticFeedback.error();
      Alert.alert('Invalid Schedule', 'Start time must be before End time.');
      return;
    }

    const trimmedGuestName = guestName.trim();
    const trimmedGuestPhone = guestPhone.trim();
    const trimmedGuestEmail = guestEmail.trim();
    const trimmedGuestCompany = guestCompany.trim();
    const trimmedLocation = location.trim();
    const trimmedMeetingLink = meetingLink.trim();
    const trimmedNotes = notes.trim();

    if (attendeeType === 'GUEST') {
      if (!trimmedGuestName) {
        hapticFeedback.error();
        Alert.alert('Required Field', 'Please enter Guest Name.');
        return;
      }
      if (trimmedGuestName.length > 100) {
        hapticFeedback.error();
        Alert.alert('Validation Error', 'Guest Name must be 100 characters or fewer.');
        return;
      }
      if (trimmedGuestPhone.length > 20) {
        hapticFeedback.error();
        Alert.alert('Validation Error', 'Guest Phone must be 20 characters or fewer.');
        return;
      }
      if (trimmedGuestCompany.length > 100) {
        hapticFeedback.error();
        Alert.alert('Validation Error', 'Guest Company must be 100 characters or fewer.');
        return;
      }
      if (
        trimmedGuestEmail &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedGuestEmail)
      ) {
        hapticFeedback.error();
        Alert.alert('Validation Error', 'Please enter a valid Guest Email address.');
        return;
      }
    }

    if (locationType === 'ONLINE') {
      if (!trimmedMeetingLink) {
        hapticFeedback.error();
        Alert.alert('Required Field', 'Please enter the online Meeting Link.');
        return;
      }
      if (trimmedMeetingLink.length > 500) {
        hapticFeedback.error();
        Alert.alert('Validation Error', 'Meeting Link must be 500 characters or fewer.');
        return;
      }
    } else if (trimmedLocation.length > 100) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Location must be 100 characters or fewer.');
      return;
    }

    if (trimmedNotes.length > 1000) {
      hapticFeedback.error();
      Alert.alert('Validation Error', 'Notes must be 1000 characters or fewer.');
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
        notes: trimmedNotes || undefined,
        description: trimmedNotes ? trimmedNotes.slice(0, 500) : undefined,
      };

      if (attendeeType === 'CLIENT') {
        payload.clientId = clientId || null;
        payload.guestName = null;
        payload.guestCompany = null;
        payload.guestPhone = null;
        payload.guestEmail = null;
      } else {
        payload.clientId = null;
        payload.guestName = trimmedGuestName || null;
        payload.guestCompany = trimmedGuestCompany || null;
        payload.guestPhone = trimmedGuestPhone || null;
        payload.guestEmail = trimmedGuestEmail || null;
      }

      if (locationType === 'ONLINE') {
        payload.meetingLink = trimmedMeetingLink || null;
        payload.location = null;
      } else {
        payload.location = trimmedLocation || 'Office';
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
      onRequestClose={() => {
        if (showDatePicker) {
          setShowDatePicker(null);
        } else if (showTimePicker) {
          setShowTimePicker(null);
        } else if (pickerKind) {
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

            {/* Field 2: ASSIGN TO (Full-sheet Searchable Picker) */}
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
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setPickerSearch('');
                  setPickerKind('staff');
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
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>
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

              {/* Client Full-sheet Searchable Picker Mode */}
              {attendeeType === 'CLIENT' ? (
                <View style={{ marginTop: 6 }}>
                  <TouchableOpacity
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setPickerSearch('');
                      setPickerKind('client');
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
                      name="chevron-right"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                    />
                  </TouchableOpacity>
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

            {/* Field 4: DEPARTMENT & TYPE (Full-screen Picker Triggers) */}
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
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setPickerSearch('');
                    setPickerKind('department');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="grid"
                    size={14}
                    color={selectedDept ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      selectedDept
                        ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                        : { color: isDark ? '#525252' : '#94a3b8' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedDept ? selectedDept.name : 'Select...'}
                  </Text>
                  <Feather
                    name="chevron-right"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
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
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setPickerSearch('');
                    setPickerKind('type');
                  }}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="tag"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedTypeLabel}
                  </Text>
                  <Feather
                    name="chevron-right"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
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

              {/* Start Date & Time Picker Row */}
              <View style={styles.scheduleSubRow}>
                <Text style={[styles.scheduleSubLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  START
                </Text>
                <View style={styles.scheduleControls}>
                  <TouchableOpacity
                    style={[
                      styles.scheduleBtn,
                      {
                        flex: 1.2,
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowDatePicker('START');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="calendar" size={14} color={Brand.orange} />
                    <Text
                      style={[
                        styles.scheduleBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {formatDisplayDateStr(startDateStr)}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.scheduleBtn,
                      {
                        flex: 0.9,
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowTimePicker('START');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="clock" size={14} color="#3b82f6" />
                    <Text
                      style={[
                        styles.scheduleBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {startHour}:{startMinute} {startPeriod}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* End Date & Time Picker Row */}
              <View style={[styles.scheduleSubRow, { marginBottom: 10 }]}>
                <Text style={[styles.scheduleSubLabel, { color: isDark ? '#737373' : '#64748b' }]}>
                  END
                </Text>
                <View style={styles.scheduleControls}>
                  <TouchableOpacity
                    style={[
                      styles.scheduleBtn,
                      {
                        flex: 1.2,
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowDatePicker('END');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="calendar" size={14} color={Brand.orange} />
                    <Text
                      style={[
                        styles.scheduleBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {formatDisplayDateStr(endDateStr)}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.scheduleBtn,
                      {
                        flex: 0.9,
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setShowTimePicker('END');
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="clock" size={14} color="#3b82f6" />
                    <Text
                      style={[
                        styles.scheduleBtnText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {endHour}:{endMinute} {endPeriod}
                    </Text>
                  </TouchableOpacity>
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

      {/* Full-Screen Searchable Picker Sheet (Assign To / Attendee / Department / Type) */}
      <Modal
        visible={Boolean(pickerKind)}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setPickerKind(null)}
      >
        <SafeAreaView
          style={[
            styles.fullPickerContainer,
            { backgroundColor: isDark ? '#0a0a0a' : '#ffffff' },
          ]}
          edges={['top', 'bottom', 'left', 'right']}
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
                { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="arrow-left"
                size={18}
                color={isDark ? '#e5e5e5' : '#334155'}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pickerTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {pickerKind === 'staff'
                  ? 'Assign To Staff'
                  : pickerKind === 'client'
                    ? 'Select Attendee (Client)'
                    : pickerKind === 'department'
                      ? 'Select Department'
                      : 'Select Appointment Type'}
              </Text>
              <Text style={[styles.pickerSub, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
                {pickerItems.length} options available
              </Text>
            </View>
          </View>

          <View style={styles.pickerSearchWrap}>
            <View
              style={[
                styles.pickerSearchBox,
                {
                  backgroundColor: isDark ? '#141414' : '#f8fafc',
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
                  pickerKind === 'staff'
                    ? 'Search staff by name or role...'
                    : pickerKind === 'client'
                      ? 'Search clients by name or code...'
                      : pickerKind === 'department'
                        ? 'Search departments...'
                        : 'Search appointment type...'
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
                    name="x-circle"
                    size={16}
                    color={isDark ? '#737373' : '#64748b'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <FlatList
            data={pickerItems}
            keyExtractor={(item) => `${pickerKind}-${item.id}`}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const isSelected =
                pickerKind === 'staff'
                  ? item.id === employeeId
                  : pickerKind === 'client'
                    ? item.id === clientId
                    : pickerKind === 'department'
                      ? item.id === departmentId
                      : item.id === type;

              return (
                <TouchableOpacity
                  style={[
                    styles.pickerOptionRow,
                    {
                      borderBottomColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      backgroundColor: isSelected
                        ? isDark
                          ? primaryAlpha(0.12)
                          : Brand.orangeBg
                        : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    if (pickerKind === 'staff') {
                      setEmployeeId(item.id);
                      setAvailability({ status: 'unchecked' });
                    } else if (pickerKind === 'client') {
                      setClientId(item.id);
                    } else if (pickerKind === 'department') {
                      setDepartmentId(item.id);
                    } else if (pickerKind === 'type') {
                      setType(item.id as AppointmentType);
                    }
                    setPickerKind(null);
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
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {item.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? (
                    <View style={styles.fullPickerCheckBadge}>
                      <Feather name="check" size={14} color="#ffffff" />
                    </View>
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
                  No matching options found
                </Text>
              </View>
            }
          />
        </SafeAreaView>
      </Modal>

      {/* Schedule Date Calendar Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={Boolean(showDatePicker)}
        onRequestClose={() => setShowDatePicker(null)}
        statusBarTranslucent
      >
        <View style={styles.subModalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowDatePicker(null)}
          />
          <View
            style={[
              styles.calendarCardWrap,
              { backgroundColor: isDark ? '#1c1c1c' : '#ffffff' },
            ]}
          >
            <Calendar
              selectedDate={showDatePicker === 'START' ? startDateStr : endDateStr}
              minDate={showDatePicker === 'END' && startDateStr ? startDateStr : undefined}
              onSelectDate={(dt) => {
                hapticFeedback.selection();
                if (showDatePicker === 'START') {
                  setStartDateStr(dt);
                  if (!endDateStr || endDateStr < dt) {
                    setEndDateStr(dt);
                  }
                } else {
                  setEndDateStr(dt);
                }
                setAvailability({ status: 'unchecked' });
                setShowDatePicker(null);
              }}
              onClose={() => setShowDatePicker(null)}
              title={showDatePicker === 'START' ? 'Select Start Date' : 'Select End Date'}
            />
          </View>
        </View>
      </Modal>

      {/* Schedule Time Picker Modal */}
      <Modal
        transparent
        animationType="fade"
        visible={Boolean(showTimePicker)}
        onRequestClose={() => setShowTimePicker(null)}
        statusBarTranslucent
      >
        <View style={styles.subModalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowTimePicker(null)}
          />
          <View
            style={[
              styles.timePickerCard,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.timePickerHeader}>
              <Text style={[styles.timePickerTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {showTimePicker === 'START' ? 'Select Start Time' : 'Select End Time'}
              </Text>
              <TouchableOpacity onPress={() => setShowTimePicker(null)}>
                <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.timeSectionLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              HOUR
            </Text>
            <View style={styles.timeGrid}>
              {HOURS_12.map((h) => {
                const currentHour = showTimePicker === 'START' ? startHour : endHour;
                const isSel = currentHour === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[
                      styles.timeSlotBtn,
                      {
                        backgroundColor: isSel
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      if (showTimePicker === 'START') setStartHour(h);
                      else setEndHour(h);
                      setAvailability({ status: 'unchecked' });
                    }}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        { color: isSel ? '#ffffff' : isDark ? '#e5e5e5' : '#0f172a' },
                      ]}
                    >
                      {h}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text
              style={[
                styles.timeSectionLabel,
                { color: isDark ? '#a3a3a3' : '#64748b', marginTop: 12 },
              ]}
            >
              MINUTE
            </Text>
            <View style={styles.timeGrid}>
              {MINUTES_STEP.map((m) => {
                const currentMin = showTimePicker === 'START' ? startMinute : endMinute;
                const isSel = currentMin === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.timeSlotBtn,
                      {
                        backgroundColor: isSel
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      if (showTimePicker === 'START') setStartMinute(m);
                      else setEndMinute(m);
                      setAvailability({ status: 'unchecked' });
                    }}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        { color: isSel ? '#ffffff' : isDark ? '#e5e5e5' : '#0f172a' },
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.periodRow}>
              {(['AM', 'PM'] as const).map((p) => {
                const currentPeriod = showTimePicker === 'START' ? startPeriod : endPeriod;
                const isSel = currentPeriod === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.periodBtn,
                      {
                        backgroundColor: isSel
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      if (showTimePicker === 'START') setStartPeriod(p);
                      else setEndPeriod(p);
                      setAvailability({ status: 'unchecked' });
                    }}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        { color: isSel ? '#ffffff' : isDark ? '#e5e5e5' : '#0f172a' },
                      ]}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[styles.periodBtn, { backgroundColor: '#10b981', flex: 1.5 }]}
                onPress={() => setShowTimePicker(null)}
              >
                <Text style={[styles.timeSlotText, { color: '#ffffff' }]}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    overflow: 'hidden',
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
  scheduleSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  scheduleSubLabel: {
    width: 44,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  scheduleControls: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  scheduleBtn: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  scheduleBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  checkAvailBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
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
  fullPickerContainer: {
    flex: 1,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  pickerSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  fullPickerCheckBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  calendarCardWrap: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 18,
    overflow: 'hidden',
  },
  timePickerCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  timePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  timePickerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  timeSectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timeSlotBtn: {
    width: '23%',
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeSlotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
