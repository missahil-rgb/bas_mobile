// Breadcrumb: bas_mobile/src/components/staff/activities/LogActivityModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
  FlatList,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import {
  ActivityEntityType,
  CreateActivityPayload,
  ActivityConfigItem,
  EntityLookupItem,
  EmployeeLiteItem,
} from '../../../services/crmActivityService';

interface LogActivityModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateActivityPayload) => Promise<void>;
  activityTypes: ActivityConfigItem[];
  outcomes: ActivityConfigItem[];
  leads: EntityLookupItem[];
  opportunities: EntityLookupItem[];
  contacts: EntityLookupItem[];
  employees: EmployeeLiteItem[];
  currentEmployeeId: string;
}

export const LogActivityModal: React.FC<LogActivityModalProps> = ({
  visible,
  onClose,
  onSubmit,
  activityTypes,
  outcomes,
  leads,
  opportunities,
  contacts,
  employees,
  currentEmployeeId,
}) => {
  const { isDark } = useTheme();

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

  // Form State
  const [activityTypeId, setActivityTypeId] = useState('');
  const [status, setStatus] = useState<'COMPLETED' | 'PENDING'>('COMPLETED');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [entityType, setEntityType] = useState<ActivityEntityType>('LEAD');
  const [entityId, setEntityId] = useState('');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState(currentEmployeeId);
  const [dueDateStr, setDueDateStr] = useState('');
  const [dueTimeStr, setDueTimeStr] = useState('11:00');
  const [outcomeId, setOutcomeId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Picker States
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showEntityPicker, setShowEntityPicker] = useState(false);
  const [entitySearch, setEntitySearch] = useState('');
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showOutcomePicker, setShowOutcomePicker] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      setActivityTypeId(activityTypes[0]?.id || '');
      setStatus('COMPLETED');
      setPriority('MEDIUM');
      setEntityType('LEAD');
      setEntityId('');
      setAssignedEmployeeId(currentEmployeeId);
      setOutcomeId('');
      setRemarks('');
      setDueTimeStr('11:00');

      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      setDueDateStr(`${yyyy}-${mm}-${dd}`);

      setShowTypePicker(false);
      setShowEntityPicker(false);
      setShowEmployeePicker(false);
      setShowOutcomePicker(false);
      setShowCalendar(false);
      setEntitySearch('');
      setEmployeeSearch('');
    }
  }, [visible, activityTypes, currentEmployeeId]);

  // Selected Type Label
  const selectedTypeObj = useMemo(() => {
    return activityTypes.find((t) => t.id === activityTypeId);
  }, [activityTypes, activityTypeId]);

  // Selected Entity Label
  const selectedEntityObj = useMemo(() => {
    let list: EntityLookupItem[] = [];
    if (entityType === 'LEAD') list = leads;
    else if (entityType === 'OPPORTUNITY') list = opportunities;
    else if (entityType === 'CONTACT') list = contacts;
    return list.find((item) => item.id === entityId);
  }, [entityType, leads, opportunities, contacts, entityId]);

  // Selected Employee Label
  const selectedEmployeeObj = useMemo(() => {
    return employees.find((e) => e.id === assignedEmployeeId);
  }, [employees, assignedEmployeeId]);

  // Selected Outcome Label
  const selectedOutcomeObj = useMemo(() => {
    return outcomes.find((o) => o.id === outcomeId);
  }, [outcomes, outcomeId]);

  // Filtered Entities for picker
  const filteredEntities = useMemo(() => {
    let list: EntityLookupItem[] = [];
    if (entityType === 'LEAD') list = leads;
    else if (entityType === 'OPPORTUNITY') list = opportunities;
    else if (entityType === 'CONTACT') list = contacts;

    if (!entitySearch.trim()) return list;
    const q = entitySearch.trim().toLowerCase();
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subLabel && item.subLabel.toLowerCase().includes(q))
    );
  }, [entityType, leads, opportunities, contacts, entitySearch]);

  // Filtered Employees for picker
  const filteredEmployees = useMemo(() => {
    if (!employeeSearch.trim()) return employees;
    const q = employeeSearch.trim().toLowerCase();
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(q) ||
        (emp.designation && emp.designation.toLowerCase().includes(q))
    );
  }, [employees, employeeSearch]);

  const handleSubmit = async () => {
    if (!activityTypeId) {
      Alert.alert('Required', 'Please select an Activity Type.');
      return;
    }
    if (!entityId) {
      Alert.alert('Required', 'Please select a specific Record.');
      return;
    }
    if (!assignedEmployeeId) {
      Alert.alert('Required', 'Please choose the Performed By / Assigned employee.');
      return;
    }

    try {
      setSubmitting(true);

      let dueAtIso: string | null = null;
      if (dueDateStr) {
        const timePart = dueTimeStr || '11:00';
        dueAtIso = new Date(`${dueDateStr}T${timePart}:00`).toISOString();
      }

      const payload: CreateActivityPayload = {
        activityTypeId,
        entityType,
        entityId,
        assignedEmployeeId,
        dueAt: dueAtIso,
        priority,
        status,
        remarks: remarks.trim() || undefined,
        outcomeId: outcomeId || undefined,
      };

      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to record activity');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={() => {
        if (showCalendar) setShowCalendar(false);
        else if (showTypePicker) setShowTypePicker(false);
        else if (showEntityPicker) setShowEntityPicker(false);
        else if (showEmployeePicker) setShowEmployeePicker(false);
        else if (showOutcomePicker) setShowOutcomePicker(false);
        else closeWithAnimation();
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.dismissArea}
          activeOpacity={1}
          onPress={() => {
            if (showCalendar) setShowCalendar(false);
            else if (showTypePicker) setShowTypePicker(false);
            else if (showEntityPicker) setShowEntityPicker(false);
            else if (showEmployeePicker) setShowEmployeePicker(false);
            else if (showOutcomePicker) setShowOutcomePicker(false);
            else handleBackdropPress();
          }}
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandleContainer}>
            <View
              style={[
                styles.dragHandle,
                { backgroundColor: isDark ? '#404040' : '#cbd5e1' },
              ]}
            />
          </View>

          {/* Modal Header */}
          <View
            style={[
              styles.headerRow,
              { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Log CRM Activity
              </Text>
              <Text style={styles.subtitleText}>
                Record calls, meetings, follow-ups or interactions
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeButton,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
            >
              <Feather
                name="x"
                size={18}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Scrollable Form Body */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
            {/* Status Mode Toggle: Completed vs Pending */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Activity Timing <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.segmentedControl,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    status === 'COMPLETED' && {
                      backgroundColor: isDark ? '#064e3b' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => setStatus('COMPLETED')}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="check-circle"
                    size={13}
                    color={status === 'COMPLETED' ? '#10b981' : isDark ? '#737373' : '#64748b'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          status === 'COMPLETED'
                            ? isDark
                              ? '#ffffff'
                              : '#059669'
                            : isDark
                            ? '#737373'
                            : '#64748b',
                        fontWeight: status === 'COMPLETED' ? '800' : '600',
                      },
                    ]}
                  >
                    Log Completed
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    status === 'PENDING' && {
                      backgroundColor: isDark ? '#1e1b4b' : '#ffffff',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.1,
                      shadowRadius: 2,
                      elevation: 2,
                    },
                  ]}
                  onPress={() => setStatus('PENDING')}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="clock"
                    size={13}
                    color={status === 'PENDING' ? '#6366f1' : isDark ? '#737373' : '#64748b'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color:
                          status === 'PENDING'
                            ? isDark
                              ? '#ffffff'
                              : '#4338ca'
                            : isDark
                            ? '#737373'
                            : '#64748b',
                        fontWeight: status === 'PENDING' ? '800' : '600',
                      },
                    ]}
                  >
                    Schedule Task
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Activity Type & Priority Row */}
            <View style={styles.rowTwoCol}>
              {/* Type Dropdown */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Activity Type <Text style={{ color: '#ef4444' }}>*</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowTypePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedTypeObj ? selectedTypeObj.name : 'Select Type'}
                  </Text>
                  <Feather name="chevron-down" size={14} color={isDark ? '#737373' : '#94a3b8'} />
                </TouchableOpacity>
              </View>

              {/* Priority */}
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Priority
                </Text>
                <View style={styles.priorityGroup}>
                  {(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => {
                    const isSelected = priority === p;
                    return (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.priorityPill,
                          {
                            backgroundColor: isSelected
                              ? p === 'HIGH'
                                ? '#ef4444'
                                : p === 'LOW'
                                ? '#64748b'
                                : '#f59e0b'
                              : isDark
                              ? '#262626'
                              : '#f1f5f9',
                          },
                        ]}
                        onPress={() => setPriority(p)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.priorityPillText,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                            },
                          ]}
                        >
                          {p[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Entity Type Toggle (Lead, Deal, Contact) */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Related Record Type <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <View
                style={[
                  styles.segmentedControl,
                  {
                    backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                {(
                  [
                    { key: 'LEAD', label: 'Lead', icon: 'target' },
                    { key: 'OPPORTUNITY', label: 'Opportunity', icon: 'trending-up' },
                    { key: 'CONTACT', label: 'Contact', icon: 'book-open' },
                  ] as const
                ).map((e) => {
                  const isSelected = entityType === e.key;
                  return (
                    <TouchableOpacity
                      key={e.key}
                      style={[
                        styles.segmentButton,
                        isSelected && {
                          backgroundColor: isDark ? '#262626' : '#ffffff',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.1,
                          shadowRadius: 2,
                          elevation: 2,
                        },
                      ]}
                      onPress={() => {
                        setEntityType(e.key);
                        setEntityId('');
                      }}
                      activeOpacity={0.8}
                    >
                      <Feather
                        name={e.icon as any}
                        size={12}
                        color={
                          isSelected
                            ? e.key === 'LEAD'
                              ? Brand.orange
                              : '#6366f1'
                            : isDark
                            ? '#737373'
                            : '#64748b'
                        }
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: isSelected
                              ? isDark
                                ? '#ffffff'
                                : '#0f172a'
                              : isDark
                              ? '#737373'
                              : '#64748b',
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {e.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Specific Record Selector */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Select {entityType === 'LEAD' ? 'Lead' : entityType === 'OPPORTUNITY' ? 'Opportunity' : 'Contact'}{' '}
                <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownSelect,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowEntityPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedEntityObj
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#64748b'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEntityObj
                      ? selectedEntityObj.label
                      : `Choose ${entityType.toLowerCase()}...`}
                  </Text>
                </View>
                <Feather name="chevron-down" size={14} color={isDark ? '#737373' : '#94a3b8'} />
              </TouchableOpacity>
            </View>

            {/* Performed By Employee */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Performed / Assigned By <Text style={{ color: '#ef4444' }}>*</Text>
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownSelect,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
                onPress={() => setShowEmployeePicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.dropdownValueRow}>
                  <Feather
                    name="user"
                    size={13}
                    color="#6366f1"
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedEmployeeObj ? selectedEmployeeObj.name : 'Select Employee'}
                  </Text>
                </View>
                <Feather name="chevron-down" size={14} color={isDark ? '#737373' : '#94a3b8'} />
              </TouchableOpacity>
            </View>

            {/* Log Date & Time (Two Columns) with Calendar Trigger */}
            <View style={styles.rowTwoCol}>
              <View style={[styles.formGroup, { flex: 1.2 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  {status === 'COMPLETED' ? 'Log Date' : 'Scheduled Date'}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowCalendar(true)}
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: showCalendar
                        ? '#6366f1'
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                    },
                  ]}
                >
                  <View style={styles.dropdownValueRow}>
                    <Feather
                      name="calendar"
                      size={13}
                      color="#6366f1"
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dropdownSelectText,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      numberOfLines={1}
                    >
                      {dueDateStr || 'YYYY-MM-DD'}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </TouchableOpacity>
              </View>

              <View style={[styles.formGroup, { flex: 0.8 }]}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Time
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      color: isDark ? '#ffffff' : '#0f172a',
                    },
                  ]}
                  value={dueTimeStr}
                  onChangeText={setDueTimeStr}
                  placeholder="11:00"
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                />
              </View>
            </View>

            {/* Outcome (Optional for Completed activities) */}
            {status === 'COMPLETED' && outcomes.length > 0 && (
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                  Activity Outcome <Text style={{ color: '#94a3b8' }}>(Optional)</Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownSelect,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setShowOutcomePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownSelectText,
                      {
                        color: selectedOutcomeObj
                          ? isDark
                            ? '#ffffff'
                            : '#0f172a'
                          : isDark
                          ? '#64748b'
                          : '#94a3b8',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedOutcomeObj ? selectedOutcomeObj.name : '-- No Outcome Selected --'}
                  </Text>
                  <Feather name="chevron-down" size={14} color={isDark ? '#737373' : '#94a3b8'} />
                </TouchableOpacity>
              </View>
            )}

            {/* Meeting / Call Notes */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: isDark ? '#d4d4d4' : '#334155' }]}>
                Meeting / Call Notes
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    color: isDark ? '#ffffff' : '#0f172a',
                  },
                ]}
                placeholder="What happened during this interaction? Any decisions or follow-up items?"
                placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderTopColor: isDark ? '#262626' : '#f1f5f9',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
              onPress={closeWithAnimation}
              disabled={submitting}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: Brand.orange }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Feather
                name={status === 'COMPLETED' ? 'check' : 'calendar'}
                size={15}
                color="#ffffff"
              />
              <Text style={styles.submitBtnText}>
                {submitting
                  ? 'Saving...'
                  : status === 'COMPLETED'
                  ? 'Log Activity'
                  : 'Schedule Task'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* --- Activity Type Picker --- */}
        {showTypePicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowTypePicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Select Activity Type
                </Text>
                <TouchableOpacity onPress={() => setShowTypePicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <FlatList
                data={activityTypes}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 260 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === activityTypeId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.15)'
                            : '#eff6ff',
                        },
                      ]}
                      onPress={() => {
                        setActivityTypeId(item.id);
                        setShowTypePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemTitle,
                          {
                            color: isSelected
                              ? '#6366f1'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && (
                        <Feather name="check" size={16} color="#6366f1" />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        )}

        {/* --- Specific Entity Picker --- */}
        {showEntityPicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowEntityPicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Choose {entityType}
                </Text>
                <TouchableOpacity onPress={() => setShowEntityPicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.pickerSearchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search records..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={entitySearch}
                  onChangeText={setEntitySearch}
                  autoCorrect={false}
                />
              </View>

              <FlatList
                data={filteredEntities}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 280 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === entityId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(234, 88, 12, 0.15)'
                            : Brand.orangeBg,
                        },
                      ]}
                      onPress={() => {
                        setEntityId(item.id);
                        setShowEntityPicker(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            {
                              color: isSelected
                                ? Brand.orange
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                        {item.subLabel ? (
                          <Text style={styles.pickerItemSubtitle} numberOfLines={1}>
                            {item.subLabel}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <Feather name="check" size={16} color={Brand.orange} />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={styles.pickerEmpty}>
                    <Text style={styles.pickerEmptyText}>No records found</Text>
                  </View>
                }
              />
            </View>
          </View>
        )}

        {/* --- Employee Picker --- */}
        {showEmployeePicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowEmployeePicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Choose Performed By Employee
                </Text>
                <TouchableOpacity onPress={() => setShowEmployeePicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.pickerSearchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={14}
                  color={isDark ? '#737373' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <TextInput
                  style={[
                    styles.pickerSearchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  placeholder="Search employees..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  value={employeeSearch}
                  onChangeText={setEmployeeSearch}
                  autoCorrect={false}
                />
              </View>

              <FlatList
                data={filteredEmployees}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 280 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === assignedEmployeeId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(99, 102, 241, 0.15)'
                            : '#eff6ff',
                        },
                      ]}
                      onPress={() => {
                        setAssignedEmployeeId(item.id);
                        setShowEmployeePicker(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            {
                              color: isSelected
                                ? '#6366f1'
                                : isDark
                                ? '#ffffff'
                                : '#0f172a',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        {item.designation ? (
                          <Text style={styles.pickerItemSubtitle} numberOfLines={1}>
                            {item.designation}
                          </Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <Feather name="check" size={16} color="#6366f1" />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        )}

        {/* --- Outcome Picker --- */}
        {showOutcomePicker && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerDismissArea}
              activeOpacity={1}
              onPress={() => setShowOutcomePicker(false)}
            />
            <View
              style={[
                styles.pickerCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.pickerHeader}>
                <Text
                  style={[
                    styles.pickerTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Select Outcome
                </Text>
                <TouchableOpacity onPress={() => setShowOutcomePicker(false)}>
                  <Feather name="x" size={18} color={isDark ? '#a3a3a3' : '#64748b'} />
                </TouchableOpacity>
              </View>

              <FlatList
                data={[{ id: '', name: '-- Clear Outcome --' }, ...outcomes]}
                keyExtractor={(item) => item.id || 'clear'}
                style={{ maxHeight: 260 }}
                renderItem={({ item }) => {
                  const isSelected = item.id === outcomeId;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerItem,
                        isSelected && {
                          backgroundColor: isDark
                            ? 'rgba(16, 185, 129, 0.15)'
                            : '#ecfdf5',
                        },
                      ]}
                      onPress={() => {
                        setOutcomeId(item.id);
                        setShowOutcomePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerItemTitle,
                          {
                            color: isSelected
                              ? '#059669'
                              : isDark
                              ? '#ffffff'
                              : '#0f172a',
                          },
                        ]}
                      >
                        {item.name}
                      </Text>
                      {isSelected && (
                        <Feather name="check" size={16} color="#059669" />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        )}

        {/* --- Interactive Calendar Modal --- */}
        {showCalendar && (
          <View style={styles.calendarOverlay}>
            <TouchableOpacity
              style={styles.calendarDismissArea}
              activeOpacity={1}
              onPress={() => setShowCalendar(false)}
            />
            <View
              style={[
                styles.calendarCard,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Calendar
                selectedDate={dueDateStr || new Date().toISOString().split('T')[0]}
                onSelectDate={(dt) => {
                  setDueDateStr(dt);
                  setShowCalendar(false);
                }}
                onClose={() => setShowCalendar(false)}
                title="Select Activity Date"
              />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 11.5,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    maxHeight: 520,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentText: {
    fontSize: 12,
  },
  dropdownSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dropdownValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 6,
  },
  dropdownSelectText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  textInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '500',
  },
  rowTwoCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priorityGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    gap: 6,
  },
  priorityPill: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  priorityPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 12.5,
    lineHeight: 18,
    minHeight: 80,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Pickers */
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  pickerDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 8,
  },
  pickerItemTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  pickerItemSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  pickerEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  pickerEmptyText: {
    color: '#94a3b8',
    fontSize: 12,
  },

  /* Calendar Overlay */
  calendarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 999,
  },
  calendarDismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
});

