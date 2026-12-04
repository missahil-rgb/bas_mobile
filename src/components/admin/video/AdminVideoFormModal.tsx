// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoFormModal.tsx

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
  Switch,
  Alert,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { hapticFeedback } from '../../../utils/haptics';
import { Calendar } from '../../common/Calendar';
import {
  VideoMeetingRecord,
  VideoParticipantOption,
  DEFAULT_TIMEZONE,
  TIMEZONE_OPTIONS,
  adminVideoService,
} from './adminVideoService';

type ParticipantPickerKind = 'staff' | 'client' | null;

export interface AdminVideoFormModalProps {
  visible: boolean;
  onClose: () => void;
  apiUrl: string;
  token: string;
  initialData?: VideoMeetingRecord | null;
  employees: VideoParticipantOption[];
  clients: VideoParticipantOption[];
  onSaved: (meeting: VideoMeetingRecord, isEdit: boolean) => void;
}

const QUICK_TIME_SLOTS = ['10:00', '11:30', '14:00', '16:00', '18:00'];

const toYmd = (d: Date): string => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const toHm = (d: Date): string => {
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
};

const parseDateAndTimeToIso = (dateYmd: string, timeHm: string): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateYmd.trim())) return null;
  const cleanTime = timeHm.trim();
  if (!/^\d{1,2}:\d{2}$/.test(cleanTime)) return null;
  const [y, m, d] = dateYmd.trim().split('-').map(Number);
  const [hh, mm] = cleanTime.split(':').map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  return isNaN(dt.getTime()) ? null : dt.toISOString();
};

export const AdminVideoFormModal: React.FC<AdminVideoFormModalProps> = ({
  visible,
  onClose,
  apiUrl,
  token,
  initialData,
  employees,
  clients,
  onSaved,
}) => {
  const { isDark } = useTheme();
  const isEdit = Boolean(initialData);

  const [title, setTitle] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [sendChatInvite, setSendChatInvite] = useState(true);

  const [tzDropdownOpen, setTzDropdownOpen] = useState(false);
  const [pickerKind, setPickerKind] = useState<ParticipantPickerKind>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    androidPaddingBottom,
    scrollViewRef,
    handleContainerLayout,
    registerFieldY,
    handleFieldFocus,
  } = useKeyboardOffset(visible);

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
          if (gesture.dy > 0) translateY.setValue(gesture.dy);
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
    if (!visible) return;
    setTzDropdownOpen(false);
    setPickerKind(null);
    setPickerSearch('');
    setShowCalendarModal(false);

    if (initialData) {
      setTitle(initialData.title || '');
      setTimezone(initialData.timezone || DEFAULT_TIMEZONE);
      const base = initialData.scheduledAt
        ? new Date(initialData.scheduledAt)
        : new Date();
      if (!isNaN(base.getTime())) {
        setDateStr(toYmd(base));
        setTimeStr(toHm(base));
      } else {
        const nextHour = new Date();
        nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0);
        setDateStr(toYmd(nextHour));
        setTimeStr(toHm(nextHour));
      }

      const existingIds = new Set<string>();
      for (const p of initialData.participants || []) {
        const pid = p.userId || p.id;
        if (pid) existingIds.add(String(pid));
      }
      if (initialData.participantId) {
        existingIds.add(String(initialData.participantId));
      }
      setSelectedParticipants(Array.from(existingIds));
      setSendChatInvite(true);
    } else {
      const nextHour = new Date();
      nextHour.setHours(nextHour.getHours() + 1, 0, 0, 0);
      setTitle('');
      setDateStr(toYmd(nextHour));
      setTimeStr(toHm(nextHour));
      setTimezone(DEFAULT_TIMEZONE);
      setSelectedParticipants([]);
      setSendChatInvite(true);
    }

    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 4,
    }).start();
  }, [visible, initialData]);

  const pickerItems = useMemo(() => {
    const source = pickerKind === 'staff' ? employees : pickerKind === 'client' ? clients : [];
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q)
    );
  }, [pickerKind, employees, clients, pickerSearch]);

  const selectedEmployeeChips = useMemo(() => {
    const empMap = new Map(employees.map((e) => [e.notifyId, e]));
    return selectedParticipants
      .map((id) => empMap.get(id))
      .filter((x): x is VideoParticipantOption => Boolean(x));
  }, [selectedParticipants, employees]);

  const selectedClientChips = useMemo(() => {
    const cliMap = new Map(clients.map((c) => [c.notifyId, c]));
    return selectedParticipants
      .map((id) => cliMap.get(id))
      .filter((x): x is VideoParticipantOption => Boolean(x));
  }, [selectedParticipants, clients]);

  const toggleParticipant = (notifyId: string) => {
    if (!notifyId) return;
    hapticFeedback.selection();
    setSelectedParticipants((prev) =>
      prev.includes(notifyId)
        ? prev.filter((id) => id !== notifyId)
        : [...prev, notifyId]
    );
  };

  const selectedTzLabel =
    TIMEZONE_OPTIONS.find((t) => t.value === timezone)?.label || timezone;

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      hapticFeedback.error();
      Alert.alert('Required Field', 'Please enter a meeting title.');
      return;
    }

    const scheduledIso = parseDateAndTimeToIso(dateStr, timeStr);
    if (!scheduledIso) {
      hapticFeedback.error();
      Alert.alert(
        'Invalid Date / Time',
        'Please pick a valid date and enter time in HH:mm (24-hour, e.g. 14:30) format.'
      );
      return;
    }

    setSaving(true);
    hapticFeedback.medium();
    try {
      let saved: VideoMeetingRecord;
      if (isEdit && initialData?.id) {
        saved = await adminVideoService.rescheduleMeeting(
          apiUrl,
          token,
          initialData.id,
          {
            title: trimmedTitle,
            scheduledAt: scheduledIso,
            timezone,
          }
        );

        // Also update participant selections in BAS if modified
        if (initialData.source !== 'ZOOM_SYNC') {
          try {
            saved = await adminVideoService.editMeeting(
              apiUrl,
              token,
              initialData.id,
              {
                title: trimmedTitle,
                scheduledAt: scheduledIso,
                participantIds: selectedParticipants,
                timezone,
              }
            );
          } catch { }
        }
      } else {
        saved = await adminVideoService.scheduleMeeting(apiUrl, token, {
          title: trimmedTitle,
          scheduledAt: scheduledIso,
          participantIds: selectedParticipants,
          sendChatInvite,
          timezone,
        });
      }

      hapticFeedback.success();
      onSaved(saved, isEdit);
      closeWithAnimation();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Save Failed',
        err?.message || 'Unable to schedule or update meeting.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (pickerKind) {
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
          {/* Pull-down Drag Handle Bar */}
          <View style={styles.dragHandleBar} {...headerPanResponder.panHandlers}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerBar,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {isEdit ? 'Reschedule Meeting' : 'Schedule Video Meeting'}
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: isDark ? '#737373' : '#64748b' },
                ]}
              >
                {isEdit
                  ? 'Update Zoom room schedule & participants'
                  : 'Create Zoom conference room & notify attendees'}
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

          <ScrollView
            ref={scrollViewRef}
            style={styles.formScroll}
            contentContainerStyle={[
              styles.formScrollInner,
              { paddingBottom: 240 + androidPaddingBottom },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Meeting Title */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('title', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                MEETING TITLE <Text style={{ color: '#ef4444' }}>*</Text>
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
                  name="video"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[
                    styles.textInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="e.g. GST & Tax Review Call - Client Name"
                  placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                  value={title}
                  onChangeText={setTitle}
                  onFocus={() => handleFieldFocus('title')}
                />
              </View>
            </View>

            {/* Date & Time Row */}
            <View
              style={styles.rowTwoCols}
              onLayout={(e) =>
                registerFieldY('schedule', e.nativeEvent.layout.y)
              }
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  DATE <Text style={{ color: '#ef4444' }}>*</Text>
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
                    setShowCalendarModal(true);
                  }}
                  activeOpacity={0.78}
                >
                  <Feather
                    name="calendar"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={[
                      styles.pickerText,
                      { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {dateStr || 'Pick Date'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.fieldLabel,
                    { color: isDark ? '#a3a3a3' : '#475569' },
                  ]}
                >
                  TIME (24H HH:MM) <Text style={{ color: '#ef4444' }}>*</Text>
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
                    name="clock"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                    style={{ marginRight: 8 }}
                  />
                  <TextInput
                    style={[
                      styles.textInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    placeholder="14:30"
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    value={timeStr}
                    onChangeText={setTimeStr}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                    onFocus={() => handleFieldFocus('schedule')}
                  />
                </View>
              </View>
            </View>

            {/* Quick Time Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickTimesRow}
            >
              {QUICK_TIME_SLOTS.map((slot) => {
                const active = timeStr === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    style={[
                      styles.quickTimeChip,
                      {
                        backgroundColor: active
                          ? Brand.orange
                          : isDark
                            ? '#1a1a1a'
                            : '#f8fafc',
                        borderColor: active
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setTimeStr(slot);
                    }}
                  >
                    <Text
                      style={[
                        styles.quickTimeText,
                        {
                          color: active
                            ? '#ffffff'
                            : isDark
                              ? '#a3a3a3'
                              : '#64748b',
                        },
                      ]}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Timezone Picker */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                TIMEZONE
              </Text>
              <TouchableOpacity
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: tzDropdownOpen
                      ? Brand.orange
                      : isDark
                        ? '#262626'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setTzDropdownOpen((prev) => !prev);
                  setPickerKind(null);
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="globe"
                  size={15}
                  color={Brand.orange}
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.pickerText,
                    { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedTzLabel}
                </Text>
                <Feather
                  name={tzDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {tzDropdownOpen && (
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
                    {TIMEZONE_OPTIONS.map((opt) => {
                      const isSel = opt.value === timezone;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.dropdownItem,
                            isSel && {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.12)'
                                : '#fff7ed',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setTimezone(opt.value);
                            setTzDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemName,
                              {
                                color: isSel
                                  ? Brand.orange
                                  : isDark
                                    ? '#ffffff'
                                    : '#0f172a',
                                fontWeight: isSel ? '700' : '500',
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          {isSel && (
                            <Feather name="check" size={14} color={Brand.orange} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Staff Members Selector (Full-sheet Searchable Picker matching Work Memos) */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('staff', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                INVITE STAFF MEMBERS (INTERNAL)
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
                  setTzDropdownOpen(false);
                  setPickerSearch('');
                  setPickerKind('staff');
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="users"
                  size={15}
                  color={
                    selectedEmployeeChips.length > 0
                      ? Brand.orange
                      : isDark
                        ? '#737373'
                        : '#94a3b8'
                  }
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.pickerText,
                    selectedEmployeeChips.length > 0
                      ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                      : { color: isDark ? '#525252' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedEmployeeChips.length > 0
                    ? `${selectedEmployeeChips.length} Staff Selected`
                    : 'Select internal team members...'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {selectedEmployeeChips.length > 0 && (
                <View style={styles.selectedChipsWrap}>
                  {selectedEmployeeChips.map((emp) => (
                    <TouchableOpacity
                      key={emp.notifyId}
                      style={[
                        styles.selectedChip,
                        {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.16)'
                            : '#eef2ff',
                          borderColor: isDark
                            ? 'rgba(99, 102, 241, 0.35)'
                            : '#c7d2fe',
                        },
                      ]}
                      onPress={() => toggleParticipant(emp.notifyId)}
                    >
                      <Text style={styles.selectedChipText}>{emp.name}</Text>
                      <Feather name="x" size={11} color="#6366f1" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Registered Clients Selector (Full-sheet Searchable Picker matching Work Memos) */}
            <View
              style={styles.fieldGroup}
              onLayout={(e) => registerFieldY('client', e.nativeEvent.layout.y)}
            >
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? '#a3a3a3' : '#475569' },
                ]}
              >
                INVITE REGISTERED CLIENTS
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
                  setTzDropdownOpen(false);
                  setPickerSearch('');
                  setPickerKind('client');
                }}
                activeOpacity={0.8}
              >
                <Feather
                  name="briefcase"
                  size={15}
                  color={
                    selectedClientChips.length > 0
                      ? Brand.orange
                      : isDark
                        ? '#737373'
                        : '#94a3b8'
                  }
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.pickerText,
                    selectedClientChips.length > 0
                      ? { color: isDark ? '#ffffff' : '#0f172a', fontWeight: '600' }
                      : { color: isDark ? '#525252' : '#94a3b8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedClientChips.length > 0
                    ? `${selectedClientChips.length} Client(s) Selected`
                    : 'Select registered clients...'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={16}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
              </TouchableOpacity>

              {selectedClientChips.length > 0 && (
                <View style={styles.selectedChipsWrap}>
                  {selectedClientChips.map((cli) => (
                    <TouchableOpacity
                      key={cli.notifyId}
                      style={[
                        styles.selectedChip,
                        {
                          backgroundColor: isDark
                            ? 'rgba(249, 115, 22, 0.16)'
                            : '#fff7ed',
                          borderColor: isDark
                            ? 'rgba(249, 115, 22, 0.35)'
                            : '#fed7aa',
                        },
                      ]}
                      onPress={() => toggleParticipant(cli.notifyId)}
                    >
                      <Text
                        style={[
                          styles.selectedChipText,
                          { color: Brand.orange },
                        ]}
                      >
                        {cli.name}
                      </Text>
                      <Feather name="x" size={11} color={Brand.orange} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Send Chat Invite Toggle (when scheduling new) */}
            {!isEdit && (
              <View
                style={[
                  styles.switchCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.switchIconBox}>
                  <Feather
                    name="message-square"
                    size={16}
                    color={sendChatInvite ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Send Inbox Chat Invite
                  </Text>
                  <Text
                    style={[
                      styles.switchDesc,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    Automatically message invited participants with link & schedule
                  </Text>
                </View>
                <Switch
                  value={sendChatInvite}
                  onValueChange={(v) => {
                    hapticFeedback.selection();
                    setSendChatInvite(v);
                  }}
                  trackColor={{
                    false: isDark ? '#333333' : '#cbd5e1',
                    true: Brand.orange,
                  }}
                  thumbColor="#ffffff"
                />
              </View>
            )}
          </ScrollView>

          {/* Footer Action Bar */}
          <View
            style={[
              styles.footerBar,
              { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { borderColor: isDark ? '#2e2e2e' : '#e2e8f0' },
              ]}
              onPress={closeWithAnimation}
              disabled={saving}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                {
                  backgroundColor: Brand.orange,
                  opacity: saving ? 0.7 : 1,
                },
              ]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name="check-circle"
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? 'Update Schedule' : 'Schedule & Notify'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* In-modal Searchable Selector Overlay matching AdminMemoFormModal */}
          {pickerKind ? (
            <View
              style={[
                styles.pickerOverlay,
                { backgroundColor: isDark ? '#0f0f0f' : '#ffffff' },
              ]}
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
                    size={17}
                    color={isDark ? '#e5e5e5' : '#334155'}
                  />
                </TouchableOpacity>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  numberOfLines={1}
                >
                  {pickerKind === 'staff'
                    ? 'Invite Staff Members'
                    : 'Invite Registered Clients'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    hapticFeedback.selection();
                    setPickerKind(null);
                  }}
                  style={styles.pickerDoneBtn}
                >
                  <Text style={styles.pickerDoneBtnText}>
                    {pickerKind === 'staff'
                      ? selectedEmployeeChips.length > 0
                        ? `Done (${selectedEmployeeChips.length})`
                        : 'Done'
                      : selectedClientChips.length > 0
                        ? `Done (${selectedClientChips.length})`
                        : 'Done'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.pickerSearchWrap}>
                <View
                  style={[
                    styles.pickerSearchBox,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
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
                        ? 'Search staff members...'
                        : 'Search registered clients...'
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
                        name="x"
                        size={15}
                        color={isDark ? '#737373' : '#64748b'}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <FlatList
                data={pickerItems}
                keyExtractor={(it, idx) => `${pickerKind}-${it.notifyId}-${idx}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSel = selectedParticipants.includes(item.notifyId);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        {
                          borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                          backgroundColor: isSel
                            ? isDark
                              ? 'rgba(249, 115, 22, 0.10)'
                              : '#fff7ed'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => toggleParticipant(item.notifyId)}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: isSel
                                ? Brand.orange
                                : isDark
                                  ? '#f5f5f5'
                                  : '#0f172a',
                              fontWeight: isSel ? '700' : '600',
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
                      {isSel ? (
                        <Feather name="check" size={17} color={Brand.orange} />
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
                      {pickerKind === 'staff'
                        ? 'No active staff members available.'
                        : 'No registered clients available.'}
                    </Text>
                  </View>
                }
              />
            </View>
          ) : null}
        </Animated.View>
      </View>

      {/* Date Calendar Picker Popup matching AdminIssuePenaltyModal */}
      <Modal
        visible={showCalendarModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCalendarModal(false)}
      >
        <View style={styles.calendarBackdrop}>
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
              selectedDate={dateStr}
              title="Select Meeting Date"
              onSelectDate={(d) => {
                setDateStr(d);
                setShowCalendarModal(false);
              }}
              onClose={() => setShowCalendarModal(false)}
            />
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
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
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
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: {
    flexGrow: 0,
  },
  formScrollInner: {
    paddingHorizontal: 18,
    paddingTop: 14,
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
    height: 45,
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
  rowTwoCols: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  quickTimesRow: {
    gap: 6,
    paddingBottom: 14,
  },
  quickTimeChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  quickTimeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  dropdownCard: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    maxHeight: 190,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 35,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
    height: '100%',
  },
  dropdownList: {
    maxHeight: 135,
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
  dropdownItemName: {
    fontSize: 13,
  },
  dropdownItemSub: {
    fontSize: 11,
    marginTop: 1,
  },
  selectedChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  selectedChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6366f1',
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  switchIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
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
  calendarBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarCard: {
    width: '100%',
    borderRadius: 20,
    padding: 12,
    maxWidth: 380,
  },
  pickerOverlay: {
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
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  pickerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
  },
  pickerDoneBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 9,
  },
  pickerDoneBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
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
