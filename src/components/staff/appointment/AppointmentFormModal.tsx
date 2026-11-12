import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import {
  Appointment,
  ClientItem,
  DepartmentItem,
  appointmentService,
} from './appointmentService';
import {
  APPOINTMENT_TYPE,
  APPOINTMENT_PRIORITY,
  APPOINTMENT_STATUS,
} from './appointmentConstants';

interface AppointmentFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clients: ClientItem[];
  departments: DepartmentItem[];
  currentEmployeeId: string;
  apiUrl: string;
  token: string | null;
  initialData?: Appointment | null;
}

const TYPE_OPTIONS = Object.keys(APPOINTMENT_TYPE);
const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUS_OPTIONS = [
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
  'RESCHEDULED',
];

const HOURS = ['08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06', '07'];
const MINUTES = ['00', '15', '30', '45'];

export const AppointmentFormModal: React.FC<AppointmentFormModalProps> = ({
  visible,
  onClose,
  onSuccess,
  clients = [],
  departments = [],
  currentEmployeeId,
  apiUrl,
  token,
  initialData,
}) => {
  const { theme, isDark } = useTheme();
  const isEditMode = !!initialData;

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

  const [loading, setLoading] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [attendeeType, setAttendeeType] = useState<'CLIENT' | 'GUEST'>('CLIENT');
  const [clientId, setClientId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCompany, setGuestCompany] = useState('');

  const [departmentId, setDepartmentId] = useState('');
  const [type, setType] = useState<string>('INTERNAL');
  const [priority, setPriority] = useState<string>('MEDIUM');
  const [status, setStatus] = useState<string>('SCHEDULED');

  const [locationType, setLocationType] = useState<'OFFLINE' | 'ONLINE'>('OFFLINE');
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [description, setDescription] = useState('');

  // Date & Time states
  const [startDateStr, setStartDateStr] = useState('');
  const [startHour, setStartHour] = useState('10');
  const [startMinute, setStartMinute] = useState('00');
  const [startPeriod, setStartPeriod] = useState<'AM' | 'PM'>('AM');

  const [endDateStr, setEndDateStr] = useState('');
  const [endHour, setEndHour] = useState('11');
  const [endMinute, setEndMinute] = useState('00');
  const [endPeriod, setEndPeriod] = useState<'AM' | 'PM'>('AM');

  // Sub-pickers
  const [showDatePicker, setShowDatePicker] = useState<'START' | 'END' | null>(null);
  const [showTimePicker, setShowTimePicker] = useState<'START' | 'END' | null>(null);
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [showDeptPicker, setShowDeptPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);

  // Availability status: 'unchecked' | 'checking' | 'available' | 'conflict'
  const [availability, setAvailability] = useState<{
    status: 'unchecked' | 'checking' | 'available' | 'conflict';
    message: string;
  }>({
    status: 'unchecked',
    message: '',
  });

  // Helper to parse ISO date into separate date, hour, min, period
  const parseIsoToParts = (isoStr?: string | null) => {
    if (!isoStr) {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return {
        dateStr: `${y}-${m}-${d}`,
        hour: '10',
        minute: '00',
        period: 'AM' as 'AM' | 'PM',
      };
    }
    const d = new Date(isoStr);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    let rawHour = d.getHours();
    const period: 'AM' | 'PM' = rawHour >= 12 ? 'PM' : 'AM';
    rawHour = rawHour % 12 || 12;
    const hour = String(rawHour).padStart(2, '0');
    const minute = String(Math.floor(d.getMinutes() / 15) * 15).padStart(2, '0');

    return {
      dateStr: `${y}-${m}-${day}`,
      hour,
      minute,
      period,
    };
  };

  // Convert separate parts back to full ISO string
  const partsToIsoString = (dateStr: string, hourStr: string, minStr: string, periodStr: 'AM' | 'PM'): string => {
    if (!dateStr) return '';
    let h = parseInt(hourStr, 10);
    if (periodStr === 'PM' && h < 12) h += 12;
    if (periodStr === 'AM' && h === 12) h = 0;
    const m = parseInt(minStr, 10);

    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day, h, m, 0);
    return dateObj.toISOString();
  };

  // Populate data when modal opens
  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      const isG = !initialData.clientId && !!initialData.guestName;
      setAttendeeType(isG ? 'GUEST' : 'CLIENT');
      setClientId(initialData.clientId || '');
      setGuestName(initialData.guestName || '');
      setGuestPhone(initialData.guestPhone || '');
      setGuestEmail(initialData.guestEmail || '');
      setGuestCompany(initialData.guestCompany || '');

      setDepartmentId(initialData.departmentId || '');
      setType(initialData.type || 'INTERNAL');
      setPriority(initialData.priority || 'MEDIUM');
      setStatus(initialData.status || 'SCHEDULED');

      const isOnline = !!initialData.meetingLink;
      setLocationType(isOnline ? 'ONLINE' : 'OFFLINE');
      setLocation(initialData.location || '');
      setMeetingLink(initialData.meetingLink || '');
      setDescription(initialData.description || initialData.notes || '');

      const startParts = parseIsoToParts(initialData.startTime);
      setStartDateStr(startParts.dateStr);
      setStartHour(startParts.hour);
      setStartMinute(startParts.minute);
      setStartPeriod(startParts.period);

      const endParts = parseIsoToParts(initialData.endTime);
      setEndDateStr(endParts.dateStr);
      setEndHour(endParts.hour);
      setEndMinute(endParts.minute);
      setEndPeriod(endParts.period);

      setAvailability({ status: 'available', message: 'Existing Slot' });
    } else {
      // Default new form
      setTitle('');
      setAttendeeType('CLIENT');
      setClientId('');
      setGuestName('');
      setGuestPhone('');
      setGuestEmail('');
      setGuestCompany('');

      setDepartmentId('');
      setType('INTERNAL');
      setPriority('MEDIUM');
      setStatus('SCHEDULED');

      setLocationType('OFFLINE');
      setLocation('Office');
      setMeetingLink('');
      setDescription('');

      const now = new Date();
      const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
      const startParts = parseIsoToParts(now.toISOString());
      const endParts = parseIsoToParts(nextHour.toISOString());

      setStartDateStr(startParts.dateStr);
      setStartHour(startParts.hour);
      setStartMinute(startParts.minute);
      setStartPeriod(startParts.period);

      setEndDateStr(endParts.dateStr);
      setEndHour(endParts.hour);
      setEndMinute(endParts.minute);
      setEndPeriod(endParts.period);

      setAvailability({ status: 'unchecked', message: '' });
    }
  }, [initialData, visible]);

  // Reset availability status when time changes
  const handleTimeChanged = () => {
    setAvailability({ status: 'unchecked', message: '' });
  };

  // Availability Check Action
  const performAvailabilityCheck = async (): Promise<boolean> => {
    const startIso = partsToIsoString(startDateStr, startHour, startMinute, startPeriod);
    const endIso = partsToIsoString(endDateStr, endHour, endMinute, endPeriod);

    if (!startIso || !endIso) {
      Alert.alert('Timing Required', 'Please set both Start and End time.');
      return false;
    }

    const startObj = new Date(startIso);
    const endObj = new Date(endIso);

    if (startObj >= endObj) {
      Alert.alert('Invalid Timing', 'End time must be after Start time.');
      return false;
    }

    setAvailability({ status: 'checking', message: 'Checking...' });

    try {
      const res = await appointmentService.checkSlot(
        apiUrl,
        token,
        currentEmployeeId,
        startIso,
        endIso,
        initialData?.id
      );

      if (res.available) {
        setAvailability({ status: 'available', message: 'Slot Available' });
        return true;
      } else {
        const msg = res.reason || 'Slot has a scheduling conflict';
        setAvailability({ status: 'conflict', message: msg });
        Alert.alert('Slot Unavailable', msg);
        return false;
      }
    } catch (e: any) {
      setAvailability({ status: 'conflict', message: e.message || 'Error checking slot' });
      return false;
    }
  };

  // Submit Handler
  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Subject / Title is required.');
      return;
    }

    if (attendeeType === 'GUEST' && !guestName.trim()) {
      Alert.alert('Validation Error', 'Guest Name is required for guest attendees.');
      return;
    }

    if (locationType === 'ONLINE' && !meetingLink.trim()) {
      Alert.alert('Validation Error', 'Meeting Link is required for online meetings.');
      return;
    }

    const startIso = partsToIsoString(startDateStr, startHour, startMinute, startPeriod);
    const endIso = partsToIsoString(endDateStr, endHour, endMinute, endPeriod);

    if (!startIso || !endIso) {
      Alert.alert('Validation Error', 'Please select both start and end time.');
      return;
    }

    if (new Date(startIso) >= new Date(endIso)) {
      Alert.alert('Validation Error', 'End time must be strictly after start time.');
      return;
    }

    // Auto verify availability if not already verified
    if (availability.status !== 'available') {
      const isFree = await performAvailabilityCheck();
      if (!isFree) return;
    }

    setLoading(true);

    try {
      const payload: any = {
        title: title.trim(),
        employeeId: currentEmployeeId,
        startTime: startIso,
        endTime: endIso,
        type,
        priority,
        description: description.trim(),
        departmentId: departmentId || null,
        status,
      };

      if (attendeeType === 'CLIENT') {
        payload.clientId = clientId || null;
        payload.guestName = null;
        payload.guestPhone = null;
        payload.guestEmail = null;
        payload.guestCompany = null;
      } else {
        payload.clientId = null;
        payload.guestName = guestName.trim();
        payload.guestPhone = guestPhone.trim() || null;
        payload.guestEmail = guestEmail.trim() || null;
        payload.guestCompany = guestCompany.trim() || null;
      }

      if (locationType === 'ONLINE') {
        payload.meetingLink = meetingLink.trim();
        payload.location = null;
      } else {
        payload.location = location.trim() || 'Office';
        payload.meetingLink = null;
      }

      if (isEditMode && initialData) {
        await appointmentService.updateAppointment(apiUrl, token, initialData.id, payload);
        if (Platform.OS === 'web') {
          window.alert('Appointment updated successfully!');
        } else {
          Alert.alert('Success', 'Appointment updated successfully!');
        }
      } else {
        await appointmentService.createAppointment(apiUrl, token, payload);
        if (Platform.OS === 'web') {
          window.alert('Appointment scheduled successfully!');
        } else {
          Alert.alert('Success', 'Appointment scheduled successfully!');
        }
      }

      onSuccess();
      closeWithAnimation();
    } catch (err: any) {
      const msg = err.message || 'Failed to save appointment.';
      if (Platform.OS === 'web') {
        window.alert(`Error: ${msg}`);
      } else {
        Alert.alert('Save Failed', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const selectedClient = clients.find((c) => c.id === clientId);
  const selectedClientLabel = selectedClient
    ? selectedClient.companyName || selectedClient.name || 'Client'
    : 'None (Internal)';

  const selectedDept = departments.find((d) => d.id === departmentId);
  const selectedDeptLabel = selectedDept ? selectedDept.name : 'None';

  const filteredClients = useMemo(() => {
    if (!clientSearch.trim()) return clients;
    const q = clientSearch.toLowerCase();
    return clients.filter(
      (c) =>
        (c.companyName || '').toLowerCase().includes(q) ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.firstName || '').toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardWrap}
      >
        <View style={styles.backdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleBackdropPress} />

          <Animated.View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
                transform: [{ translateY }],
              },
            ]}
            {...panResponder.panHandlers}
          >
            {/* Top Drag Handle */}
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            {/* Header */}
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: isDark ? '#262626' : '#f1f5f9',
                  backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                },
              ]}
            >
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                {isEditMode ? 'Edit Appointment' : 'New Appointment'}
              </Text>
              <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={closeWithAnimation}>
                <Feather name="x" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Scrollable Form Body */}
            <ScrollView
              contentContainerStyle={styles.scrollBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={handleScroll}
              onScrollEndDrag={handleScrollEndDrag}
            >
              {/* Status Update (Edit Mode only) */}
              {isEditMode && (
                <View
                  style={[
                    styles.statusBox,
                    {
                      backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
                      borderColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#ffedd5',
                    },
                  ]}
                >
                  <Text style={styles.statusBoxLabel}>APPOINTMENT STATUS</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
                    <View style={styles.chipsRow}>
                      {STATUS_OPTIONS.map((st) => {
                        const isSel = status === st;
                        return (
                          <TouchableOpacity
                            key={st}
                            style={[
                              styles.chipBtn,
                              isSel && styles.chipBtnActive,
                              { backgroundColor: isSel ? Brand.orange : isDark ? '#262626' : '#ffffff' },
                            ]}
                            onPress={() => setStatus(st)}
                          >
                            <Text
                              style={[
                                styles.chipBtnText,
                                { color: isSel ? '#ffffff' : theme.textSecondary },
                              ]}
                            >
                              {st.replace(/_/g, ' ')}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>
              )}

              {/* Subject Title */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                  Subject / Title <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.textInputWrap,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather name="edit-3" size={14} color={theme.textMuted} />
                  <TextInput
                    style={[styles.textInput, { color: theme.text }]}
                    placeholder="e.g. Q4 Financial Review Meeting"
                    placeholderTextColor={theme.textMuted}
                    value={title}
                    onChangeText={setTitle}
                  />
                </View>
              </View>

              {/* Attendee Selector */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Attendee</Text>
                  <View style={styles.switchTabs}>
                    <TouchableOpacity
                      style={[
                        styles.switchTab,
                        attendeeType === 'CLIENT' && styles.switchTabActive,
                      ]}
                      onPress={() => setAttendeeType('CLIENT')}
                    >
                      <Text
                        style={[
                          styles.switchTabText,
                          attendeeType === 'CLIENT' && styles.switchTabTextActive,
                        ]}
                      >
                        Client
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.switchTab,
                        attendeeType === 'GUEST' && styles.switchTabActive,
                      ]}
                      onPress={() => setAttendeeType('GUEST')}
                    >
                      <Text
                        style={[
                          styles.switchTabText,
                          attendeeType === 'GUEST' && styles.switchTabTextActive,
                        ]}
                      >
                        Guest / New
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {attendeeType === 'CLIENT' ? (
                  <TouchableOpacity
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setShowClientPicker(true)}
                  >
                    <Feather name="briefcase" size={14} color={theme.textMuted} />
                    <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                      {selectedClientLabel}
                    </Text>
                    <Feather name="chevron-down" size={14} color={theme.textMuted} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.guestInputsWrap}>
                    <View
                      style={[
                        styles.textInputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="user" size={14} color={theme.textMuted} />
                      <TextInput
                        style={[styles.textInput, { color: theme.text }]}
                        placeholder="Guest Name *"
                        placeholderTextColor={theme.textMuted}
                        value={guestName}
                        onChangeText={setGuestName}
                      />
                    </View>

                    <View style={styles.rowTwoCols}>
                      <View
                        style={[
                          styles.textInputWrap,
                          {
                            flex: 1,
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather name="phone" size={13} color={theme.textMuted} />
                        <TextInput
                          style={[styles.textInput, { color: theme.text }]}
                          placeholder="Phone"
                          placeholderTextColor={theme.textMuted}
                          value={guestPhone}
                          onChangeText={setGuestPhone}
                          keyboardType="phone-pad"
                        />
                      </View>

                      <View
                        style={[
                          styles.textInputWrap,
                          {
                            flex: 1,
                            backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather name="mail" size={13} color={theme.textMuted} />
                        <TextInput
                          style={[styles.textInput, { color: theme.text }]}
                          placeholder="Email"
                          placeholderTextColor={theme.textMuted}
                          value={guestEmail}
                          onChangeText={setGuestEmail}
                          keyboardType="email-address"
                          autoCapitalize="none"
                        />
                      </View>
                    </View>

                    <View
                      style={[
                        styles.textInputWrap,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                        },
                      ]}
                    >
                      <Feather name="globe" size={14} color={theme.textMuted} />
                      <TextInput
                        style={[styles.textInput, { color: theme.text }]}
                        placeholder="Organization / Company (Optional)"
                        placeholderTextColor={theme.textMuted}
                        value={guestCompany}
                        onChangeText={setGuestCompany}
                      />
                    </View>
                  </View>
                )}
              </View>

              {/* Department & Type */}
              <View style={styles.rowTwoCols}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Department</Text>
                  <TouchableOpacity
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setShowDeptPicker(true)}
                  >
                    <Feather name="grid" size={13} color={theme.textMuted} />
                    <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                      {selectedDeptLabel}
                    </Text>
                    <Feather name="chevron-down" size={13} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Type</Text>
                  <TouchableOpacity
                    style={[
                      styles.pickerBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setShowTypePicker(true)}
                  >
                    <Feather name="tag" size={13} color={theme.textMuted} />
                    <Text style={[styles.pickerBtnText, { color: theme.text }]} numberOfLines={1}>
                      {type.replace(/_/g, ' ')}
                    </Text>
                    <Feather name="chevron-down" size={13} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Priority Chips */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Priority</Text>
                <View style={styles.chipsRow}>
                  {PRIORITY_OPTIONS.map((p) => {
                    const isSel = priority === p;
                    return (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.priorityChip,
                          isSel && styles.priorityChipActive,
                          {
                            backgroundColor: isSel ? Brand.orange : isDark ? '#1a1a1a' : '#f8fafc',
                            borderColor: isSel ? Brand.orange : isDark ? '#2a2a2a' : '#e2e8f0',
                          },
                        ]}
                        onPress={() => setPriority(p)}
                      >
                        <Text
                          style={[
                            styles.priorityChipText,
                            { color: isSel ? '#ffffff' : theme.textSecondary },
                          ]}
                        >
                          {p}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Schedule Box & Slot Availability Check */}
              <View
                style={[
                  styles.scheduleBox,
                  {
                    backgroundColor: isDark ? '#1c1c1c' : '#ffffff',
                    borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.scheduleHeader}>
                  <Text style={[styles.scheduleHeaderTitle, { color: theme.text }]}>SCHEDULE & SLOTS</Text>
                  {/* Availability Badge */}
                  <View
                    style={[
                      styles.availBadge,
                      availability.status === 'available'
                        ? styles.availBadgeOk
                        : availability.status === 'conflict'
                        ? styles.availBadgeErr
                        : styles.availBadgeNeutral,
                    ]}
                  >
                    {availability.status === 'checking' ? (
                      <ActivityIndicator size="small" color="#64748b" />
                    ) : availability.status === 'available' ? (
                      <Feather name="check" size={11} color="#10b981" />
                    ) : availability.status === 'conflict' ? (
                      <Feather name="alert-triangle" size={11} color="#ef4444" />
                    ) : (
                      <Feather name="clock" size={11} color="#64748b" />
                    )}
                    <Text
                      style={[
                        styles.availBadgeText,
                        availability.status === 'available'
                          ? { color: '#10b981' }
                          : availability.status === 'conflict'
                          ? { color: '#ef4444' }
                          : { color: '#64748b' },
                      ]}
                    >
                      {availability.status === 'unchecked'
                        ? 'Unchecked'
                        : availability.message || availability.status}
                    </Text>
                  </View>
                </View>

                {/* Start Date & Time */}
                <View style={styles.timingRow}>
                  <Text style={[styles.timingRowLabel, { color: theme.textMuted }]}>START</Text>
                  <View style={styles.timingControls}>
                    <TouchableOpacity
                      style={[
                        styles.dateBtn,
                        {
                          backgroundColor: isDark ? '#262626' : '#f1f5f9',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowDatePicker('START')}
                    >
                      <Feather name="calendar" size={12} color={Brand.orange} />
                      <Text style={[styles.dateBtnText, { color: theme.text }]}>
                        {startDateStr || 'Select Date'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.timeBtn,
                        {
                          backgroundColor: isDark ? '#262626' : '#f1f5f9',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowTimePicker('START')}
                    >
                      <Feather name="clock" size={12} color="#3b82f6" />
                      <Text style={[styles.dateBtnText, { color: theme.text }]}>
                        {startHour}:{startMinute} {startPeriod}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* End Date & Time */}
                <View style={styles.timingRow}>
                  <Text style={[styles.timingRowLabel, { color: theme.textMuted }]}>END</Text>
                  <View style={styles.timingControls}>
                    <TouchableOpacity
                      style={[
                        styles.dateBtn,
                        {
                          backgroundColor: isDark ? '#262626' : '#f1f5f9',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowDatePicker('END')}
                    >
                      <Feather name="calendar" size={12} color={Brand.orange} />
                      <Text style={[styles.dateBtnText, { color: theme.text }]}>
                        {endDateStr || 'Select Date'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.timeBtn,
                        {
                          backgroundColor: isDark ? '#262626' : '#f1f5f9',
                          borderColor: isDark ? '#333333' : '#e2e8f0',
                        },
                      ]}
                      onPress={() => setShowTimePicker('END')}
                    >
                      <Feather name="clock" size={12} color="#3b82f6" />
                      <Text style={[styles.dateBtnText, { color: theme.text }]}>
                        {endHour}:{endMinute} {endPeriod}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Check Availability CTA */}
                <TouchableOpacity
                  style={[
                    styles.checkSlotBtn,
                    {
                      backgroundColor: isDark ? '#262626' : '#f8fafc',
                      borderColor: isDark ? '#363636' : '#e2e8f0',
                    },
                  ]}
                  activeOpacity={0.7}
                  onPress={performAvailabilityCheck}
                >
                  <Feather name="check-circle" size={13} color={Brand.orange} />
                  <Text style={[styles.checkSlotBtnText, { color: theme.text }]}>
                    Check Slot Availability
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Location Mode (In-Person vs Online) */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Location Mode</Text>
                  <View style={styles.switchTabs}>
                    <TouchableOpacity
                      style={[
                        styles.switchTab,
                        locationType === 'OFFLINE' && styles.switchTabActive,
                      ]}
                      onPress={() => setLocationType('OFFLINE')}
                    >
                      <Text
                        style={[
                          styles.switchTabText,
                          locationType === 'OFFLINE' && styles.switchTabTextActive,
                        ]}
                      >
                        In-Person
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.switchTab,
                        locationType === 'ONLINE' && styles.switchTabActive,
                      ]}
                      onPress={() => setLocationType('ONLINE')}
                    >
                      <Text
                        style={[
                          styles.switchTabText,
                          locationType === 'ONLINE' && styles.switchTabTextActive,
                        ]}
                      >
                        Online
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {locationType === 'OFFLINE' ? (
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                        borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather name="map-pin" size={14} color="#ef4444" />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="e.g. Conference Room A, HQ Floor 2"
                      placeholderTextColor={theme.textMuted}
                      value={location}
                      onChangeText={setLocation}
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.textInputWrap,
                      {
                        backgroundColor: isDark ? 'rgba(59, 130, 246, 0.08)' : '#eff6ff',
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.25)' : '#dbeafe',
                      },
                    ]}
                  >
                    <Feather name="video" size={14} color="#3b82f6" />
                    <TextInput
                      style={[styles.textInput, { color: theme.text }]}
                      placeholder="Meeting link: https://meet.google.com/..."
                      placeholderTextColor={theme.textMuted}
                      value={meetingLink}
                      onChangeText={setMeetingLink}
                      autoCapitalize="none"
                      keyboardType="url"
                    />
                  </View>
                )}
              </View>

              {/* Notes / Description */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Notes / Agenda</Text>
                <View
                  style={[
                    styles.textAreaWrap,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  <TextInput
                    style={[styles.textArea, { color: theme.text }]}
                    placeholder="Briefly describe meeting agenda or instructions..."
                    placeholderTextColor={theme.textMuted}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            </ScrollView>

            {/* Modal Actions Footer */}
            <View
              style={[
                styles.modalFooter,
                {
                  borderTopColor: isDark ? '#262626' : '#f1f5f9',
                  backgroundColor: isDark ? '#161616' : '#ffffff',
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
                ]}
                activeOpacity={0.8}
                onPress={closeWithAnimation}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, loading && { opacity: 0.7 }]}
                activeOpacity={0.85}
                disabled={loading}
                onPress={handleSubmit}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name={isEditMode ? 'check' : 'plus'} size={14} color="#ffffff" />
                    <Text style={styles.submitBtnText}>
                      {isEditMode ? 'Update Appointment' : 'Confirm Schedule'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <Modal transparent animationType="fade" visible={!!showDatePicker} onRequestClose={() => setShowDatePicker(null)}>
          <View style={styles.pickerModalBackdrop}>
            <View
              style={[
                styles.calendarSheet,
                { backgroundColor: isDark ? '#1c1c1c' : '#ffffff' },
              ]}
            >
              <Calendar
                selectedDate={showDatePicker === 'START' ? startDateStr : endDateStr}
                onSelectDate={(dt) => {
                  if (showDatePicker === 'START') {
                    setStartDateStr(dt);
                    if (!endDateStr || endDateStr < dt) {
                      setEndDateStr(dt);
                    }
                  } else {
                    setEndDateStr(dt);
                  }
                  setShowDatePicker(null);
                  handleTimeChanged();
                }}
                onClose={() => setShowDatePicker(null)}
                title={showDatePicker === 'START' ? 'Select Start Date' : 'Select End Date'}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Time Picker Modal */}
      {showTimePicker && (
        <Modal transparent animationType="fade" visible={!!showTimePicker} onRequestClose={() => setShowTimePicker(null)}>
          <View style={styles.pickerModalBackdrop}>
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
                <Text style={[styles.timePickerTitle, { color: theme.text }]}>
                  {showTimePicker === 'START' ? 'Select Start Time' : 'Select End Time'}
                </Text>
                <TouchableOpacity onPress={() => setShowTimePicker(null)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Hours Grid */}
              <Text style={[styles.timeSectionLabel, { color: theme.textMuted }]}>HOUR</Text>
              <View style={styles.timeGrid}>
                {HOURS.map((h) => {
                  const currentHour = showTimePicker === 'START' ? startHour : endHour;
                  const isSel = currentHour === h;
                  return (
                    <TouchableOpacity
                      key={h}
                      style={[
                        styles.timeSlotBtn,
                        isSel && styles.timeSlotBtnActive,
                        { backgroundColor: isSel ? Brand.orange : isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        if (showTimePicker === 'START') setStartHour(h);
                        else setEndHour(h);
                        handleTimeChanged();
                      }}
                    >
                      <Text style={[styles.timeSlotText, { color: isSel ? '#ffffff' : theme.text }]}>{h}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Minutes */}
              <Text style={[styles.timeSectionLabel, { color: theme.textMuted, marginTop: 12 }]}>MINUTE</Text>
              <View style={styles.timeGrid}>
                {MINUTES.map((m) => {
                  const currentMin = showTimePicker === 'START' ? startMinute : endMinute;
                  const isSel = currentMin === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.timeSlotBtn,
                        isSel && styles.timeSlotBtnActive,
                        { backgroundColor: isSel ? Brand.orange : isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        if (showTimePicker === 'START') setStartMinute(m);
                        else setEndMinute(m);
                        handleTimeChanged();
                      }}
                    >
                      <Text style={[styles.timeSlotText, { color: isSel ? '#ffffff' : theme.text }]}>{m}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* AM / PM */}
              <Text style={[styles.timeSectionLabel, { color: theme.textMuted, marginTop: 12 }]}>PERIOD</Text>
              <View style={styles.periodRow}>
                {(['AM', 'PM'] as const).map((period) => {
                  const curPeriod = showTimePicker === 'START' ? startPeriod : endPeriod;
                  const isSel = curPeriod === period;
                  return (
                    <TouchableOpacity
                      key={period}
                      style={[
                        styles.periodBtn,
                        isSel && styles.periodBtnActive,
                        { backgroundColor: isSel ? Brand.orange : isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        if (showTimePicker === 'START') setStartPeriod(period);
                        else setEndPeriod(period);
                        handleTimeChanged();
                      }}
                    >
                      <Text style={[styles.periodBtnText, { color: isSel ? '#ffffff' : theme.text }]}>{period}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.timeConfirmBtn}
                onPress={() => setShowTimePicker(null)}
              >
                <Text style={styles.timeConfirmBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Client Picker Modal */}
      {showClientPicker && (
        <Modal transparent animationType="fade" visible={showClientPicker} onRequestClose={() => setShowClientPicker(false)}>
          <View style={styles.pickerModalBackdrop}>
            <View
              style={[
                styles.optionsListCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.optionsListHeader}>
                <Text style={[styles.timePickerTitle, { color: theme.text }]}>Select Client</Text>
                <TouchableOpacity onPress={() => setShowClientPicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.clientSearchBox,
                  {
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                    borderColor: isDark ? '#333333' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="search" size={14} color={theme.textMuted} />
                <TextInput
                  style={[styles.clientSearchInput, { color: theme.text }]}
                  placeholder="Search clients..."
                  placeholderTextColor={theme.textMuted}
                  value={clientSearch}
                  onChangeText={setClientSearch}
                />
              </View>

              <ScrollView style={{ maxHeight: 300 }}>
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    !clientId && styles.optionItemActive,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    setClientId('');
                    setShowClientPicker(false);
                  }}
                >
                  <Text style={[styles.optionItemText, { color: theme.text }]}>None (Internal)</Text>
                  {!clientId && <Feather name="check" size={14} color={Brand.orange} />}
                </TouchableOpacity>

                {filteredClients.map((c) => {
                  const isSel = clientId === c.id;
                  const label = c.companyName || c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Client';
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.optionItem,
                        isSel && styles.optionItemActive,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        setClientId(c.id);
                        setShowClientPicker(false);
                      }}
                    >
                      <Text style={[styles.optionItemText, { color: theme.text }]}>{label}</Text>
                      {isSel && <Feather name="check" size={14} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Department Picker Modal */}
      {showDeptPicker && (
        <Modal transparent animationType="fade" visible={showDeptPicker} onRequestClose={() => setShowDeptPicker(false)}>
          <View style={styles.pickerModalBackdrop}>
            <View
              style={[
                styles.optionsListCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.optionsListHeader}>
                <Text style={[styles.timePickerTitle, { color: theme.text }]}>Select Department</Text>
                <TouchableOpacity onPress={() => setShowDeptPicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 300 }}>
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    !departmentId && styles.optionItemActive,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    setDepartmentId('');
                    setShowDeptPicker(false);
                  }}
                >
                  <Text style={[styles.optionItemText, { color: theme.text }]}>None</Text>
                  {!departmentId && <Feather name="check" size={14} color={Brand.orange} />}
                </TouchableOpacity>

                {departments.map((d) => {
                  const isSel = departmentId === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[
                        styles.optionItem,
                        isSel && styles.optionItemActive,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        setDepartmentId(d.id);
                        setShowDeptPicker(false);
                      }}
                    >
                      <Text style={[styles.optionItemText, { color: theme.text }]}>{d.name}</Text>
                      {isSel && <Feather name="check" size={14} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Type Picker Modal */}
      {showTypePicker && (
        <Modal transparent animationType="fade" visible={showTypePicker} onRequestClose={() => setShowTypePicker(false)}>
          <View style={styles.pickerModalBackdrop}>
            <View
              style={[
                styles.optionsListCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.optionsListHeader}>
                <Text style={[styles.timePickerTitle, { color: theme.text }]}>Select Appointment Type</Text>
                <TouchableOpacity onPress={() => setShowTypePicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 300 }}>
                {TYPE_OPTIONS.map((t) => {
                  const isSel = type === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.optionItem,
                        isSel && styles.optionItemActive,
                        { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        setType(t);
                        setShowTypePicker(false);
                      }}
                    >
                      <Text style={[styles.optionItemText, { color: theme.text }]}>{t.replace(/_/g, ' ')}</Text>
                      {isSel && <Feather name="check" size={14} color={Brand.orange} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    width: '100%',
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
  },
  scrollBody: {
    padding: 16,
    gap: 14,
  },
  statusBox: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBoxLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ea580c',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  chipsScroll: {
    flexDirection: 'row',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  chipBtnActive: {
    backgroundColor: Brand.orange,
  },
  chipBtnText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(100, 116, 139, 0.15)',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  switchTab: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  switchTabActive: {
    backgroundColor: Brand.orange,
  },
  switchTabText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  switchTabTextActive: {
    color: '#ffffff',
  },
  textInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  pickerBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  guestInputsWrap: {
    gap: 8,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityChipActive: {
    borderColor: Brand.orange,
  },
  priorityChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scheduleBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduleHeaderTitle: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  availBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  availBadgeOk: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  availBadgeErr: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  availBadgeNeutral: {
    backgroundColor: 'rgba(100, 116, 139, 0.12)',
  },
  availBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timingRowLabel: {
    width: 44,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  timingControls: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  dateBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  dateBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  checkSlotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 2,
  },
  checkSlotBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  textAreaWrap: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 72,
  },
  textArea: {
    fontSize: 12,
    fontWeight: '500',
    textAlignVertical: 'top',
    minHeight: 56,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  pickerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  calendarSheet: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 12,
    elevation: 8,
  },
  timePickerCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    elevation: 8,
  },
  timePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  timePickerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  timeSectionLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timeSlotBtn: {
    width: 44,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeSlotBtnActive: {
    backgroundColor: Brand.orange,
  },
  timeSlotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  periodBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBtnActive: {
    backgroundColor: Brand.orange,
  },
  periodBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  timeConfirmBtn: {
    backgroundColor: Brand.orange,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  timeConfirmBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  optionsListCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    elevation: 8,
  },
  optionsListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  clientSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  clientSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  optionItemActive: {
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
  },
  optionItemText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

