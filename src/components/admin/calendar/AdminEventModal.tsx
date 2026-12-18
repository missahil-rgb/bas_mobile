// Breadcrumb: bas_mobile/src/components/admin/calendar/AdminEventModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  Platform,
  Alert,
  ActivityIndicator,
  FlatList,
  Linking,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { Calendar as CommonCalendar } from '../../common/Calendar';
import {
  AdminCalendarEvent,
  CalendarEmployeeOption,
  CalendarClientOption,
  adminCalendarService,
  formatDateKey,
  formatTimeLabel,
  getEmployeeDisplayName,
  getClientDisplayName,
  getEventVisuals,
  isSameDay,
} from './adminCalendarService';

export type AdminEventAssigneeType = 'SELF' | 'EMPLOYEE' | 'ALL' | 'CLIENT';
export type AdminEventCategory = 'Personal' | 'Meeting' | 'Work';

export interface AdminEventModalProps {
  visible: boolean;
  onClose: () => void;
  date: Date | null;
  events: AdminCalendarEvent[];
  employees: CalendarEmployeeOption[];
  clients: CalendarClientOption[];
  apiUrl: string;
  forceCreateMode?: boolean;
  initialViewMode?: 'DECISION' | 'VIEW' | 'CREATE';
  onSaved: () => void;
  onDeleted?: (deletedId: string) => void;
}

const EVENT_TYPE_OPTIONS: {
  label: AdminEventCategory;
  color: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
    { label: 'Personal', color: '#A855F7', icon: 'user' },
    { label: 'Meeting', color: '#3B82F6', icon: 'briefcase' },
    { label: 'Work', color: '#F97316', icon: 'globe' },
  ];

const ASSIGNEE_TYPES: { key: AdminEventAssigneeType; label: string }[] = [
  { key: 'SELF', label: 'SELF' },
  { key: 'EMPLOYEE', label: 'EMPLOYEE' },
  { key: 'ALL', label: 'ALL STAFF' },
  { key: 'CLIENT', label: 'CLIENT' },
];

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const MINUTE_STEPS = [0, 15, 30, 45];

export const AdminEventModal: React.FC<AdminEventModalProps> = ({
  visible,
  onClose,
  date,
  events,
  employees,
  clients,
  apiUrl,
  forceCreateMode = false,
  initialViewMode,
  onSaved,
  onDeleted,
}) => {
  const { isDark } = useTheme();
  const router = useRouter();

  const [mode, setMode] = useState<'DECISION' | 'VIEW' | 'CREATE'>('CREATE');
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<AdminEventCategory>('Meeting');
  const [assigneeType, setAssigneeType] =
    useState<AdminEventAssigneeType>('SELF');
  const [selectedEmployee, setSelectedEmployee] =
    useState<CalendarEmployeeOption | null>(null);
  const [selectedClient, setSelectedClient] =
    useState<CalendarClientOption | null>(null);
  const [isDelegation, setIsDelegation] = useState(false);

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedHour, setSelectedHour] = useState<number>(10);
  const [selectedMinute, setSelectedMinute] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Full-sheet overlays & sub-pickers
  const [assigneePickerOpen, setAssigneePickerOpen] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);

  const activeBaseDate = useMemo(
    () => (date ? new Date(date) : new Date()),
    [date]
  );

  const todaysEvents = useMemo(
    () =>
      events.filter((e) => isSameDay(e.start, activeBaseDate)),
    [events, activeBaseDate]
  );

  useEffect(() => {
    if (!visible) return;

    setTitle('');
    setEventType('Meeting');
    setAssigneeType('SELF');
    setSelectedEmployee(null);
    setSelectedClient(null);
    setIsDelegation(false);
    setAssigneePickerOpen(false);
    setAssigneeSearch('');
    setDatePickerOpen(false);
    setTimePickerOpen(false);

    const activeDate = date ? new Date(date) : new Date();
    setSelectedDate(activeDate);

    const isMidnight =
      activeDate.getHours() === 0 && activeDate.getMinutes() === 0;
    if (isMidnight) {
      const now = new Date();
      setSelectedHour((now.getHours() + 1) % 24);
      setSelectedMinute(0);
    } else {
      setSelectedHour(activeDate.getHours());
      setSelectedMinute(0);
    }

    const dayCount = events.filter((e) => isSameDay(e.start, activeDate)).length;
    if (initialViewMode) {
      setMode(initialViewMode);
    } else if (forceCreateMode) {
      setMode('CREATE');
    } else if (dayCount > 0) {
      setMode('DECISION');
    } else {
      setMode('CREATE');
    }
  }, [visible, date, forceCreateMode, initialViewMode]);

  const cardBg = isDark ? '#141414' : '#ffffff';
  const inputBg = isDark ? '#1d1d1d' : '#f8fafc';
  const borderColor = isDark ? '#2a2a2a' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const formattedTime = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(selectedHour, selectedMinute, 0, 0);
    return formatTimeLabel(d);
  }, [selectedDate, selectedHour, selectedMinute]);

  const filteredAssigneeList = useMemo(() => {
    const q = assigneeSearch.trim().toLowerCase();
    if (assigneeType === 'EMPLOYEE') {
      return employees.filter((emp) => {
        if (!q) return true;
        return getEmployeeDisplayName(emp).toLowerCase().includes(q);
      });
    }
    if (assigneeType === 'CLIENT') {
      return clients.filter((cli) => {
        if (!cli.user && !cli.userId) return false;
        if (!q) return true;
        return getClientDisplayName(cli).toLowerCase().includes(q);
      });
    }
    return [];
  }, [assigneeType, employees, clients, assigneeSearch]);

  const selectedAssigneeLabel = useMemo(() => {
    if (assigneeType === 'EMPLOYEE' && selectedEmployee) {
      return getEmployeeDisplayName(selectedEmployee);
    }
    if (assigneeType === 'CLIENT' && selectedClient) {
      return getClientDisplayName(selectedClient);
    }
    return `Select ${assigneeType === 'EMPLOYEE' ? 'Employee' : 'Client'}...`;
  }, [assigneeType, selectedEmployee, selectedClient]);

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert('Missing Title', 'Please enter an event title.');
      return;
    }

    if (assigneeType === 'EMPLOYEE' && !selectedEmployee) {
      Alert.alert('Missing Assignee', 'Please select an employee.');
      return;
    }

    if (assigneeType === 'CLIENT' && !selectedClient) {
      Alert.alert('Missing Assignee', 'Please select a client.');
      return;
    }

    const typeColors: Record<AdminEventCategory, string> = {
      Personal: '#A855F7',
      Meeting: '#3B82F6',
      Work: Brand.orange,
    };

    const finalStart = new Date(selectedDate);
    finalStart.setHours(selectedHour, selectedMinute, 0, 0);
    const finalEnd = new Date(finalStart);
    finalEnd.setHours(finalEnd.getHours() + 1);

    setSubmitting(true);
    try {
      if (assigneeType === 'EMPLOYEE' && isDelegation && selectedEmployee) {
        await adminCalendarService.createDelegation(apiUrl, {
          title: trimmedTitle,
          priority: 'MEDIUM',
          assigneeId: selectedEmployee.id,
          startDate: finalStart.toISOString(),
          specificDueDate: finalEnd.toISOString(),
          description: `Delegated Task: ${eventType}`,
        });
      } else if (assigneeType === 'EMPLOYEE' && selectedEmployee) {
        await adminCalendarService.createPersonalEvent(apiUrl, {
          title: trimmedTitle,
          description: eventType,
          startDate: finalStart.toISOString(),
          endDate: finalEnd.toISOString(),
          isAllDay: false,
          assigneeId: selectedEmployee.id,
          color: typeColors[eventType] || '#3B82F6',
        });
      } else if (assigneeType === 'CLIENT' && selectedClient) {
        await adminCalendarService.createPersonalEvent(apiUrl, {
          title: trimmedTitle,
          description: eventType,
          startDate: finalStart.toISOString(),
          endDate: finalEnd.toISOString(),
          isAllDay: false,
          assigneeId: selectedClient.id,
          assigneeType: 'CLIENT',
          color: typeColors[eventType] || '#3B82F6',
        });
      } else if (assigneeType === 'ALL') {
        await adminCalendarService.createPersonalEvent(apiUrl, {
          title: trimmedTitle,
          description: eventType,
          startDate: finalStart.toISOString(),
          endDate: finalEnd.toISOString(),
          isAllDay: false,
          target: 'ALL_EMPLOYEES',
          color: typeColors[eventType] || '#3B82F6',
        });
      } else {
        await adminCalendarService.createPersonalEvent(apiUrl, {
          title: trimmedTitle,
          description: eventType,
          startDate: finalStart.toISOString(),
          endDate: finalEnd.toISOString(),
          isAllDay: false,
          color: typeColors[eventType] || '#3B82F6',
        });
      }

      hapticFeedback.success();
      onSaved();
      onClose();
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Save Failed', err?.message || 'Could not create event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTaskRedirect = (evt: AdminCalendarEvent) => {
    const type = String(evt.type || '').toUpperCase();
    onClose();

    if (type === 'WORK_MEMO' || type === 'MEMO' || type === 'FMS_TASK' || type === 'FMS') {
      router.push('/admin/memos' as any);
      return;
    }
    if (type === 'DELEGATION') {
      router.push('/admin/delegation' as any);
      return;
    }
    if (type === 'CHECKLIST_TASK' || type === 'CHECKLIST') {
      router.push('/admin/checklists' as any);
      return;
    }
    if (type === 'APPOINTMENT') {
      router.push('/admin/appointments' as any);
      return;
    }
  };

  const handleDeletePersonal = (evt: AdminCalendarEvent) => {
    Alert.alert(
      'Delete Event',
      `Are you sure you want to delete "${evt.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(evt.id);
            try {
              const targetId = evt.originalId || evt.id;
              await adminCalendarService.deletePersonalEvent(apiUrl, targetId);
              hapticFeedback.success();
              onDeleted?.(evt.id);
              onSaved();
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert('Delete Failed', err?.message || 'Unable to delete event.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  };

  const formatYmdDisplay = (d: Date) =>
    d.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.outsideDismiss}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.modalSheet,
            { backgroundColor: cardBg, borderTopColor: borderColor },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: borderColor }]} />
          </View>

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: borderColor }]}>
            <View style={styles.headerLeft}>
              {mode !== 'DECISION' && todaysEvents.length > 0 && (
                <TouchableOpacity
                  onPress={() => setMode('DECISION')}
                  style={[
                    styles.backBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                  ]}
                >
                  <Feather name="arrow-left" size={16} color={textColor} />
                </TouchableOpacity>
              )}
              <Text style={[styles.headerTitle, { color: textColor }]}>
                Admin Event
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
              ]}
            >
              <Feather name="x" size={18} color={mutedColor} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* MODE: DECISION */}
            {mode === 'DECISION' && (
              <View style={styles.decisionWrap}>
                <View style={styles.decisionHero}>
                  <View
                    style={[
                      styles.countCircle,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59,130,246,0.16)'
                          : '#eff6ff',
                      },
                    ]}
                  >
                    <Text style={styles.countCircleText}>
                      {todaysEvents.length}
                    </Text>
                  </View>
                  <Text style={[styles.decisionTitle, { color: textColor }]}>
                    Existing Events
                  </Text>
                  <Text style={[styles.decisionSub, { color: mutedColor }]}>
                    Action for {activeBaseDate.toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.decisionGrid}>
                  <TouchableOpacity
                    style={[
                      styles.decisionBtn,
                      { backgroundColor: inputBg, borderColor },
                    ]}
                    onPress={() => setMode('VIEW')}
                    activeOpacity={0.8}
                  >
                    <Feather name="list" size={24} color="#3b82f6" />
                    <Text style={[styles.decisionBtnText, { color: textColor }]}>
                      View List
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.decisionBtn,
                      { backgroundColor: inputBg, borderColor },
                    ]}
                    onPress={() => setMode('CREATE')}
                    activeOpacity={0.8}
                  >
                    <Feather name="plus" size={24} color={Brand.orange} />
                    <Text style={[styles.decisionBtnText, { color: textColor }]}>
                      Create New
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* MODE: VIEW */}
            {mode === 'VIEW' && (
              <View style={styles.viewWrap}>
                <View style={styles.viewTopRow}>
                  <Text style={[styles.sectionKicker, { color: mutedColor }]}>
                    TODAY&apos;S TIMELINE
                  </Text>
                  <View
                    style={[
                      styles.taskBadge,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59,130,246,0.18)'
                          : '#dbeafe',
                      },
                    ]}
                  >
                    <Text style={styles.taskBadgeText}>
                      {todaysEvents.length} Tasks
                    </Text>
                  </View>
                </View>

                {todaysEvents.length === 0 ? (
                  <Text style={[styles.emptyTimeline, { color: mutedColor }]}>
                    No events scheduled for this day.
                  </Text>
                ) : (
                  <View style={styles.timelineList}>
                    {todaysEvents.map((evt) => {
                      const type = String(evt.type || '').toUpperCase();
                      const visuals = getEventVisuals(evt, isDark);
                      const isTask = [
                        'WORK_MEMO',
                        'MEMO',
                        'DELEGATION',
                        'FMS_TASK',
                        'FMS',
                        'CHECKLIST_TASK',
                        'CHECKLIST',
                        'APPOINTMENT',
                      ].includes(type);
                      const memoNo = evt.meta?.memoNo || evt.memoNo || null;
                      const isPersonalEditable =
                        Boolean(evt.editable) ||
                        String(evt.id || '').startsWith('PERSONAL-');
                      const meetingLink = evt.meta?.meetingLink;

                      let redirectText = 'View Details';
                      if (type === 'WORK_MEMO' || type === 'MEMO')
                        redirectText = 'View Memo';
                      else if (type === 'DELEGATION')
                        redirectText = 'View Delegation';
                      else if (type === 'FMS_TASK' || type === 'FMS')
                        redirectText = 'View FMS in Memo';
                      else if (type === 'CHECKLIST_TASK' || type === 'CHECKLIST')
                        redirectText = 'View Checklist';
                      else if (type === 'APPOINTMENT')
                        redirectText = 'View Appointment';

                      return (
                        <View
                          key={evt.id}
                          style={[
                            styles.eventCard,
                            { backgroundColor: inputBg, borderColor },
                          ]}
                        >
                          <View style={styles.eventCardTop}>
                            <View
                              style={[
                                styles.eventTypeBadge,
                                { backgroundColor: visuals.chipBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.eventTypeBadgeText,
                                  { color: visuals.chipText },
                                ]}
                              >
                                {visuals.label}
                              </Text>
                            </View>

                            <Text
                              style={[styles.eventTimeText, { color: mutedColor }]}
                            >
                              {evt.allDay ? 'All Day' : formatTimeLabel(evt.start)}
                            </Text>
                          </View>

                          <Text
                            style={[styles.eventCardTitle, { color: textColor }]}
                          >
                            {evt.title}
                          </Text>

                          {memoNo ? (
                            <View
                              style={[
                                styles.memoPill,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(99,102,241,0.16)'
                                    : '#eef2ff',
                                  borderColor: isDark
                                    ? 'rgba(99,102,241,0.35)'
                                    : '#c7d2fe',
                                },
                              ]}
                            >
                              <Text style={styles.memoPillText}>
                                Memo No: {memoNo}
                              </Text>
                            </View>
                          ) : null}

                          {evt.meta?.location ? (
                            <Text
                              style={[styles.metaLine, { color: mutedColor }]}
                            >
                              Location: {evt.meta.location}
                            </Text>
                          ) : null}

                          <View style={styles.cardActionsRow}>
                            {isTask && (
                              <TouchableOpacity
                                style={[
                                  styles.redirectBtn,
                                  { backgroundColor: cardBg, borderColor },
                                ]}
                                onPress={() => handleTaskRedirect(evt)}
                                activeOpacity={0.8}
                              >
                                <Feather
                                  name="external-link"
                                  size={13}
                                  color="#3b82f6"
                                />
                                <Text
                                  style={[
                                    styles.redirectBtnText,
                                    { color: '#3b82f6' },
                                  ]}
                                >
                                  {redirectText}
                                </Text>
                              </TouchableOpacity>
                            )}

                            {meetingLink ? (
                              <TouchableOpacity
                                style={[
                                  styles.redirectBtn,
                                  { backgroundColor: cardBg, borderColor },
                                ]}
                                onPress={() => {
                                  const finalUrl = meetingLink.startsWith('http')
                                    ? meetingLink
                                    : `https://${meetingLink}`;
                                  Linking.openURL(finalUrl).catch(() =>
                                    Alert.alert('Unable to open link', finalUrl)
                                  );
                                }}
                                activeOpacity={0.8}
                              >
                                <Feather name="video" size={13} color={Brand.orange} />
                                <Text
                                  style={[
                                    styles.redirectBtnText,
                                    { color: Brand.orange },
                                  ]}
                                >
                                  Join Link
                                </Text>
                              </TouchableOpacity>
                            ) : null}

                            {isPersonalEditable && (
                              <TouchableOpacity
                                style={[
                                  styles.deleteBtn,
                                  {
                                    backgroundColor: isDark
                                      ? 'rgba(239,68,68,0.15)'
                                      : '#fee2e2',
                                  },
                                ]}
                                onPress={() => handleDeletePersonal(evt)}
                                disabled={deletingId === evt.id}
                              >
                                {deletingId === evt.id ? (
                                  <ActivityIndicator size="small" color="#ef4444" />
                                ) : (
                                  <Feather name="trash-2" size={14} color="#ef4444" />
                                )}
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                <TouchableOpacity
                  style={[
                    styles.addFromViewBtn,
                    { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => setMode('CREATE')}
                >
                  <Feather name="plus" size={15} color={textColor} />
                  <Text style={[styles.addFromViewText, { color: textColor }]}>
                    Add New Event
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* MODE: CREATE */}
            {mode === 'CREATE' && (
              <View style={styles.formWrap}>
                {/* Assign To Card */}
                <View
                  style={[
                    styles.assignBox,
                    {
                      backgroundColor: isDark
                        ? primaryAlpha(0.08)
                        : Brand.orangeBg,
                      borderColor: isDark
                        ? primaryAlpha(0.28)
                        : '#fed7aa',
                    },
                  ]}
                >
                  <View style={styles.assignHeader}>
                    <Feather name="user" size={13} color={Brand.orange} />
                    <Text style={[styles.assignHeaderText, { color: Brand.orange }]}>
                      ASSIGN TO
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.segmentBar,
                      {
                        backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                        borderColor: isDark ? '#2e2e2e' : '#fed7aa',
                      },
                    ]}
                  >
                    {ASSIGNEE_TYPES.map((opt) => {
                      const active = assigneeType === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          style={[
                            styles.segmentBtn,
                            active && { backgroundColor: Brand.orange },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setAssigneeType(opt.key);
                            setSelectedEmployee(null);
                            setSelectedClient(null);
                            setAssigneeSearch('');
                          }}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.segmentBtnText,
                              { color: active ? '#ffffff' : mutedColor },
                            ]}
                            numberOfLines={1}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {(assigneeType === 'EMPLOYEE' || assigneeType === 'CLIENT') && (
                    <TouchableOpacity
                      style={[
                        styles.selectorTrigger,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#fed7aa',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setAssigneeSearch('');
                        setAssigneePickerOpen(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.selectorTriggerText,
                          {
                            color:
                              (assigneeType === 'EMPLOYEE' && selectedEmployee) ||
                                (assigneeType === 'CLIENT' && selectedClient)
                                ? textColor
                                : mutedColor,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {selectedAssigneeLabel}
                      </Text>
                      <Feather name="chevron-right" size={16} color={mutedColor} />
                    </TouchableOpacity>
                  )}

                  {assigneeType === 'ALL' && (
                    <View
                      style={[
                        styles.allStaffNotice,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#fed7aa',
                        },
                      ]}
                    >
                      <Feather name="users" size={16} color={Brand.orange} />
                      <Text
                        style={[styles.allStaffText, { color: Brand.orange }]}
                      >
                        This event will be added to every employee&apos;s calendar.
                      </Text>
                    </View>
                  )}

                  {assigneeType === 'EMPLOYEE' && (
                    <View
                      style={[
                        styles.delegationRow,
                        {
                          backgroundColor: isDark ? '#141414' : '#ffffff',
                          borderColor: isDark ? '#2e2e2e' : '#fed7aa',
                        },
                      ]}
                    >
                      <View style={styles.delegationLeft}>
                        <Feather
                          name="zap"
                          size={15}
                          color={isDelegation ? Brand.orange : mutedColor}
                        />
                        <Text
                          style={[styles.delegationLabel, { color: textColor }]}
                        >
                          Delegation Task Mode
                        </Text>
                      </View>
                      <Switch
                        value={isDelegation}
                        onValueChange={(v) => {
                          hapticFeedback.selection();
                          setIsDelegation(v);
                        }}
                        trackColor={{
                          false: isDark ? '#333333' : '#cbd5e1',
                          true: Brand.orange,
                        }}
                        thumbColor="#ffffff"
                      />
                    </View>
                  )}
                </View>

                {/* Event Title */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: mutedColor }]}>
                    EVENT TITLE
                  </Text>
                  <TextInput
                    style={[
                      styles.titleInput,
                      {
                        backgroundColor: inputBg,
                        borderColor,
                        color: textColor,
                      },
                    ]}
                    placeholder="e.g. Project Setup"
                    placeholderTextColor={mutedColor}
                    value={title}
                    onChangeText={setTitle}
                  />
                </View>

                {/* Date & Time Row */}
                <View style={styles.dateTimeRow}>
                  <View style={styles.dateTimeCol}>
                    <Text style={[styles.fieldLabel, { color: mutedColor }]}>
                      DATE
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerBox,
                        { backgroundColor: inputBg, borderColor },
                      ]}
                      onPress={() => setDatePickerOpen(true)}
                      activeOpacity={0.8}
                    >
                      <Feather name="calendar" size={15} color={Brand.orange} />
                      <Text
                        style={[styles.pickerBoxText, { color: textColor }]}
                        numberOfLines={1}
                      >
                        {formatYmdDisplay(selectedDate)}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.dateTimeCol}>
                    <Text style={[styles.fieldLabel, { color: mutedColor }]}>
                      TIME
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerBox,
                        { backgroundColor: inputBg, borderColor },
                      ]}
                      onPress={() => setTimePickerOpen(true)}
                      activeOpacity={0.8}
                    >
                      <Feather name="clock" size={15} color={Brand.orange} />
                      <Text
                        style={[styles.pickerBoxText, { color: textColor }]}
                        numberOfLines={1}
                      >
                        {formattedTime}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Type Selection */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: mutedColor }]}>
                    TYPE
                  </Text>
                  <View style={styles.typeGrid}>
                    {EVENT_TYPE_OPTIONS.map((t) => {
                      const active = eventType === t.label;
                      return (
                        <TouchableOpacity
                          key={t.label}
                          style={[
                            styles.typeOptionBtn,
                            {
                              backgroundColor: active
                                ? isDark
                                  ? primaryAlpha(0.14)
                                  : Brand.orangeBg
                                : inputBg,
                              borderColor: active ? t.color : borderColor,
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setEventType(t.label);
                          }}
                          activeOpacity={0.8}
                        >
                          <Feather
                            name={t.icon}
                            size={14}
                            color={active ? t.color : mutedColor}
                          />
                          <Text
                            style={[
                              styles.typeOptionText,
                              { color: active ? textColor : mutedColor },
                            ]}
                          >
                            {t.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Confirm Button */}
                <TouchableOpacity
                  style={[
                    styles.confirmBtn,
                    submitting && { opacity: 0.7 },
                  ]}
                  onPress={handleSave}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.confirmBtnText}>Confirm Event</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Full-sheet Searchable Assignee Overlay */}
          {assigneePickerOpen && (
            <View
              style={[styles.fullOverlay, { backgroundColor: cardBg }]}
            >
              <View
                style={[
                  styles.overlayHeader,
                  { borderBottomColor: borderColor },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setAssigneePickerOpen(false)}
                  style={[
                    styles.backBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                  ]}
                >
                  <Feather name="arrow-left" size={17} color={textColor} />
                </TouchableOpacity>
                <Text style={[styles.overlayTitle, { color: textColor }]}>
                  Select {assigneeType === 'EMPLOYEE' ? 'Employee' : 'Client'}
                </Text>
              </View>

              <View style={styles.overlaySearchWrap}>
                <View
                  style={[
                    styles.overlaySearchBox,
                    { backgroundColor: inputBg, borderColor },
                  ]}
                >
                  <Feather name="search" size={15} color={mutedColor} />
                  <TextInput
                    style={[styles.overlaySearchInput, { color: textColor }]}
                    placeholder={`Search ${assigneeType === 'EMPLOYEE' ? 'employee' : 'client'}...`}
                    placeholderTextColor={mutedColor}
                    value={assigneeSearch}
                    onChangeText={setAssigneeSearch}
                    autoCapitalize="none"
                  />
                  {assigneeSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setAssigneeSearch('')}>
                      <Feather name="x" size={15} color={mutedColor} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <FlatList
                data={filteredAssigneeList as any[]}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isEmp = assigneeType === 'EMPLOYEE';
                  const name = isEmp
                    ? getEmployeeDisplayName(item)
                    : getClientDisplayName(item);
                  const selected = isEmp
                    ? selectedEmployee?.id === item.id
                    : selectedClient?.id === item.id;

                  return (
                    <TouchableOpacity
                      style={[
                        styles.overlayRow,
                        {
                          borderBottomColor: borderColor,
                          backgroundColor: selected
                            ? isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        if (isEmp) setSelectedEmployee(item);
                        else setSelectedClient(item);
                        setAssigneePickerOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.overlayRowText,
                          { color: selected ? Brand.orange : textColor },
                        ]}
                      >
                        {name}
                      </Text>
                      {selected && (
                        <Feather name="check" size={17} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.overlayEmpty}>
                    <Text style={{ color: mutedColor, fontSize: 13 }}>
                      No {assigneeType === 'EMPLOYEE' ? 'employees' : 'clients'} found
                    </Text>
                  </View>
                }
              />
            </View>
          )}

          {/* Date Picker Overlay */}
          {datePickerOpen && (
            <View
              style={[styles.fullOverlay, { backgroundColor: cardBg }]}
            >
              <View
                style={[
                  styles.overlayHeader,
                  { borderBottomColor: borderColor },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setDatePickerOpen(false)}
                  style={[
                    styles.backBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                  ]}
                >
                  <Feather name="arrow-left" size={17} color={textColor} />
                </TouchableOpacity>
                <Text style={[styles.overlayTitle, { color: textColor }]}>
                  Select Event Date
                </Text>
              </View>

              <ScrollView contentContainerStyle={{ padding: 16 }}>
                <CommonCalendar
                  selectedDate={formatDateKey(selectedDate)}
                  onSelectDate={(ymd) => {
                    const [y, m, d] = ymd.split('-').map(Number);
                    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
                      const next = new Date(y, m - 1, d);
                      setSelectedDate(next);
                    }
                    setDatePickerOpen(false);
                  }}
                />
              </ScrollView>
            </View>
          )}

          {/* Time Picker Overlay */}
          {timePickerOpen && (
            <View
              style={[styles.fullOverlay, { backgroundColor: cardBg }]}
            >
              <View
                style={[
                  styles.overlayHeader,
                  { borderBottomColor: borderColor },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setTimePickerOpen(false)}
                  style={[
                    styles.backBtn,
                    { backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                  ]}
                >
                  <Feather name="arrow-left" size={17} color={textColor} />
                </TouchableOpacity>
                <Text style={[styles.overlayTitle, { color: textColor }]}>
                  Select Start Time ({formattedTime})
                </Text>
              </View>

              <ScrollView contentContainerStyle={styles.timePickerBody}>
                <Text style={[styles.fieldLabel, { color: mutedColor }]}>
                  MINUTE
                </Text>
                <View style={styles.minuteRow}>
                  {MINUTE_STEPS.map((min) => {
                    const active = selectedMinute === min;
                    return (
                      <TouchableOpacity
                        key={min}
                        style={[
                          styles.minuteChip,
                          {
                            backgroundColor: active ? Brand.orange : inputBg,
                            borderColor: active ? Brand.orange : borderColor,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedMinute(min);
                        }}
                      >
                        <Text
                          style={[
                            styles.minuteChipText,
                            { color: active ? '#ffffff' : textColor },
                          ]}
                        >
                          :{String(min).padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text
                  style={[
                    styles.fieldLabel,
                    { color: mutedColor, marginTop: 14 },
                  ]}
                >
                  HOUR
                </Text>
                <View style={styles.hourGrid}>
                  {HOURS_24.map((h) => {
                    const active = selectedHour === h;
                    const suffix = h < 12 ? 'AM' : 'PM';
                    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
                    return (
                      <TouchableOpacity
                        key={h}
                        style={[
                          styles.hourChip,
                          {
                            backgroundColor: active ? Brand.orange : inputBg,
                            borderColor: active ? Brand.orange : borderColor,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedHour(h);
                          setTimePickerOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.hourChipText,
                            { color: active ? '#ffffff' : textColor },
                          ]}
                        >
                          {h12}:{String(selectedMinute).padStart(2, '0')} {suffix}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  outsideDismiss: { flex: 1 },
  modalSheet: {
    maxHeight: '90%',
    minHeight: 420,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: { width: 40, height: 4, borderRadius: 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: { padding: 18, paddingBottom: 34 },
  decisionWrap: { gap: 18, paddingVertical: 8 },
  decisionHero: { alignItems: 'center', gap: 6 },
  countCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  countCircleText: { fontSize: 22, fontWeight: '900', color: '#3b82f6' },
  decisionTitle: { fontSize: 17, fontWeight: '800' },
  decisionSub: { fontSize: 12.5, fontWeight: '500' },
  decisionGrid: { flexDirection: 'row', gap: 12 },
  decisionBtn: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
  },
  decisionBtnText: { fontSize: 13, fontWeight: '800' },
  viewWrap: { gap: 12 },
  viewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  taskBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  taskBadgeText: { fontSize: 11, fontWeight: '800', color: '#2563eb' },
  emptyTimeline: { fontSize: 13, textAlign: 'center', paddingVertical: 20 },
  timelineList: { gap: 10 },
  eventCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  eventCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  eventTypeBadgeText: { fontSize: 10.5, fontWeight: '800' },
  eventTimeText: { fontSize: 11, fontWeight: '600' },
  eventCardTitle: { fontSize: 14, fontWeight: '800' },
  memoPill: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  memoPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4f46e5',
  },
  metaLine: { fontSize: 11.5, fontWeight: '500' },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  redirectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  redirectBtnText: { fontSize: 12, fontWeight: '700' },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFromViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  addFromViewText: { fontSize: 13, fontWeight: '800' },
  formWrap: { gap: 16 },
  assignBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  assignHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  assignHeaderText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnText: { fontSize: 10.5, fontWeight: '800' },
  selectorTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  selectorTriggerText: { fontSize: 13, fontWeight: '700', flex: 1 },
  allStaffNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  allStaffText: { flex: 1, fontSize: 12, fontWeight: '700' },
  delegationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  delegationLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  delegationLabel: { fontSize: 12, fontWeight: '700' },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  titleInput: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '700',
  },
  dateTimeRow: { flexDirection: 'row', gap: 12 },
  dateTimeCol: { flex: 1, gap: 6 },
  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  pickerBoxText: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  typeGrid: { flexDirection: 'row', gap: 8 },
  typeOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  typeOptionText: { fontSize: 12.5, fontWeight: '700' },
  confirmBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  confirmBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  fullOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  overlayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  overlayTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  overlaySearchWrap: { padding: 14 },
  overlaySearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  overlaySearchInput: { flex: 1, fontSize: 13.5, fontWeight: '500' },
  overlayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  overlayRowText: { fontSize: 14, fontWeight: '700', flex: 1 },
  overlayEmpty: { alignItems: 'center', paddingVertical: 32 },
  timePickerBody: { padding: 16, paddingBottom: 32 },
  minuteRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  minuteChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  minuteChipText: { fontSize: 13, fontWeight: '800' },
  hourGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  hourChip: {
    width: '31.5%',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  hourChipText: { fontSize: 12.5, fontWeight: '700' },
});
