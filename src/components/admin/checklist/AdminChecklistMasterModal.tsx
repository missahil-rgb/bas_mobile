// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistMasterModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import {
  ChecklistConfig,
  ChecklistDataField,
  ChecklistEmployeeRef,
  ChecklistGroup,
  ChecklistHolidayRef,
  ChecklistMaster,
  CreateChecklistMasterDTO,
  WEEKDAY_OPTIONS,
  formatPolicyLabel,
  getEmployeeFullName,
  getHolidayYmd,
  toYmdDate,
} from './adminChecklistService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminChecklistMasterModalProps {
  visible: boolean;
  initialData: ChecklistMaster | null;
  defaultGroupId?: string;
  groups: ChecklistGroup[];
  employees: ChecklistEmployeeRef[];
  holidays: ChecklistHolidayRef[];
  config: ChecklistConfig;
  onClose: () => void;
  onSubmit: (data: CreateChecklistMasterDTO) => Promise<void>;
}

const STEPS = [
  { key: 'general', label: '1. General' },
  { key: 'schedule', label: '2. Schedule' },
  { key: 'assignment', label: '3. Staff' },
  { key: 'data', label: '4. Fields' },
  { key: 'settings', label: '5. Rules' },
] as const;

type StepKey = (typeof STEPS)[number]['key'];

export const AdminChecklistMasterModal: React.FC<AdminChecklistMasterModalProps> = ({
  visible,
  initialData,
  defaultGroupId,
  groups,
  employees,
  holidays,
  config,
  onClose,
  onSubmit,
}) => {
  const { theme, isDark } = useTheme();

  const [activeStep, setActiveStep] = useState<StepKey>('general');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [staffSearch, setStaffSearch] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState<
    'validFrom' | 'validTo' | null
  >(null);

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

  // Form states matching bas_frontend ChecklistMasterModal 1:1
  const [groupId, setGroupId] = useState('');
  const [taskName, setTaskName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState('DAILY');
  const [interval, setInterval] = useState('1');
  const [weekDay, setWeekDay] = useState<number>(1);
  const [monthDay, setMonthDay] = useState('1');
  const [plannedTime, setPlannedTime] = useState('09:00');
  const [validFrom, setValidFrom] = useState(toYmdDate(new Date()));
  const [validTo, setValidTo] = useState<string | null>(null);
  const [primaryEmpId, setPrimaryEmpId] = useState('');
  const [buddyEmpId, setBuddyEmpId] = useState('');
  const [holidayPolicy, setHolidayPolicy] = useState('SKIP');
  const [weekendPolicy, setWeekendPolicy] = useState('SKIP');
  const [requiresProof, setRequiresProof] = useState(false);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [allowLate, setAllowLate] = useState(true);
  const [bufferMinutes, setBufferMinutes] = useState('30');
  const [weightage, setWeightage] = useState('1');
  const [lateScorePct, setLateScorePct] = useState('50');
  const [dataFields, setDataFields] = useState<ChecklistDataField[]>([]);

  const holidayDatesYmd = useMemo(
    () => holidays.map((h) => getHolidayYmd(h.date)).filter(Boolean),
    [holidays]
  );

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setActiveStep('general');
    setStaffSearch('');
    setDatePickerTarget(null);

    const allowedPolicies = (config.policies || ['SKIP', 'NEXT_WORKING_DAY']).filter(
      (p) => p !== 'PREVIOUS_WORKING_DAY'
    );

    if (initialData) {
      setGroupId(initialData.groupId || '');
      setTaskName(initialData.taskName || '');
      setDescription(initialData.description || '');
      setFrequency(initialData.frequency || config.frequencies?.[0] || 'DAILY');
      setInterval(String(initialData.interval || 1));
      setWeekDay(Number(initialData.weekDay ?? 1));
      setMonthDay(String(initialData.monthDay ?? 1));
      setPlannedTime(initialData.plannedTime || '09:00');
      setValidFrom(toYmdDate(initialData.validFrom) || toYmdDate(new Date()));
      setValidTo(initialData.validTo ? toYmdDate(initialData.validTo) : null);
      setPrimaryEmpId(initialData.primaryEmpId || '');
      setBuddyEmpId(initialData.buddyEmpId || '');
      setHolidayPolicy(initialData.holidayPolicy || allowedPolicies[0] || 'SKIP');
      setWeekendPolicy(initialData.weekendPolicy || allowedPolicies[0] || 'SKIP');
      setRequiresProof(Boolean(initialData.requiresProof));
      setRequiresApproval(Boolean(initialData.requiresApproval));
      setAllowLate(initialData.allowLate ?? true);
      setBufferMinutes(String(initialData.bufferMinutes ?? 30));
      setWeightage(String(initialData.weightage ?? 1));
      setLateScorePct(String(initialData.lateScorePct ?? 50));
      setDataFields(
        Array.isArray(initialData.dataFields) ? initialData.dataFields : []
      );
    } else {
      const initialGrp =
        defaultGroupId && defaultGroupId !== 'ALL'
          ? defaultGroupId
          : groups[0]?.id || '';
      setGroupId(initialGrp);
      setTaskName('');
      setDescription('');
      setFrequency(config.frequencies?.[0] || 'DAILY');
      setInterval('1');
      setWeekDay(1);
      setMonthDay('1');
      setPlannedTime('09:00');
      setValidFrom(toYmdDate(new Date()));
      setValidTo(null);
      setPrimaryEmpId('');
      setBuddyEmpId('');
      setHolidayPolicy(allowedPolicies[0] || 'SKIP');
      setWeekendPolicy(allowedPolicies[0] || 'SKIP');
      setRequiresProof(false);
      setRequiresApproval(false);
      setAllowLate(true);
      setBufferMinutes('30');
      setWeightage('1');
      setLateScorePct('50');
      setDataFields([]);
    }
  }, [visible, initialData, defaultGroupId, groups, config]);

  // Filter Employees strictly matching Selected Group's allowedEmployees rule
  const selectedGroupObj = useMemo(
    () => groups.find((g) => String(g.id) === String(groupId)),
    [groups, groupId]
  );

  const isRestrictedGroup = Boolean(
    selectedGroupObj?.allowedEmployees &&
      selectedGroupObj.allowedEmployees.length > 0
  );

  const eligibleEmployees = useMemo(() => {
    let list = employees;
    if (isRestrictedGroup && selectedGroupObj?.allowedEmployees) {
      const allowedSet = new Set(
        selectedGroupObj.allowedEmployees.map((a) => String(a.id))
      );
      const filtered = list.filter((e) => allowedSet.has(String(e.id)));
      if (filtered.length > 0) list = filtered;
    }

    const q = staffSearch.trim().toLowerCase();
    return list.filter((e) => {
      const isOk =
        e.status === 'ACTIVE' ||
        e.isActive === true ||
        e.id === primaryEmpId ||
        e.id === buddyEmpId;
      if (!isOk) return false;
      if (!q) return true;
      return (
        getEmployeeFullName(e).toLowerCase().includes(q) ||
        String(e.designation || '').toLowerCase().includes(q)
      );
    });
  }, [
    employees,
    isRestrictedGroup,
    selectedGroupObj,
    staffSearch,
    primaryEmpId,
    buddyEmpId,
  ]);

  const policyChoices = useMemo(
    () =>
      (config.policies || ['SKIP', 'NEXT_WORKING_DAY']).filter(
        (p) => p !== 'PREVIOUS_WORKING_DAY'
      ),
    [config.policies]
  );

  const frequencyChoices = config.frequencies?.length
    ? config.frequencies
    : ['DAILY', 'WEEKLY', 'MONTHLY'];

  const fieldTypeChoices = config.fieldTypes?.length
    ? config.fieldTypes
    : ['TEXT', 'NUMBER', 'YES_NO', 'PHOTO'];

  const addDataField = () => {
    hapticFeedback.selection();
    setDataFields((prev) => [
      ...prev,
      {
        id: `new_${Date.now()}_${prev.length}`,
        label: '',
        type: fieldTypeChoices[0] || 'TEXT',
        required: false,
      },
    ]);
  };

  const updateDataField = (
    idx: number,
    key: keyof ChecklistDataField,
    value: any
  ) => {
    setDataFields((prev) =>
      prev.map((df, i) => (i === idx ? { ...df, [key]: value } : df))
    );
  };

  const removeDataField = (idx: number) => {
    hapticFeedback.selection();
    setDataFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateAndSubmit = async () => {
    setErrorMsg(null);
    if (!groupId) {
      setErrorMsg('Please select a Checklist Group.');
      setActiveStep('general');
      return;
    }
    if (!taskName.trim()) {
      setErrorMsg('Task Name is required.');
      setActiveStep('general');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(plannedTime.trim())) {
      setErrorMsg('Planned Time must use HH:MM 24-hour format (e.g. 09:00).');
      setActiveStep('schedule');
      return;
    }
    if (!validFrom) {
      setErrorMsg('Start Date is required.');
      setActiveStep('schedule');
      return;
    }
    if (!primaryEmpId) {
      setErrorMsg('Please assign a Primary Owner.');
      setActiveStep('assignment');
      return;
    }
    if (dataFields.some((f) => !f.label.trim())) {
      setErrorMsg('All Custom Data Fields must have a label.');
      setActiveStep('data');
      return;
    }

    const parsedInterval = Math.max(1, Number(interval) || 1);
    const parsedMonthDay = Math.min(31, Math.max(1, Number(monthDay) || 1));

    const payload: CreateChecklistMasterDTO = {
      groupId,
      taskName: taskName.trim(),
      description: description.trim() || undefined,
      frequency,
      interval: parsedInterval,
      weekDay: frequency === 'WEEKLY' ? Number(weekDay) : undefined,
      monthDay: frequency === 'MONTHLY' ? parsedMonthDay : undefined,
      plannedTime: plannedTime.trim(),
      primaryEmpId,
      buddyEmpId: buddyEmpId || undefined,
      validFrom: new Date(validFrom).toISOString(),
      validTo: validTo ? new Date(validTo).toISOString() : null,
      holidayPolicy,
      weekendPolicy,
      requiresProof,
      requiresApproval,
      allowLate,
      bufferMinutes: Math.max(0, Number(bufferMinutes) || 0),
      weightage: Math.max(1, Number(weightage) || 1),
      lateScorePct: Math.min(100, Math.max(0, Number(lateScorePct) || 0)),
      dataFields: dataFields.map((df) => ({
        id: df.id.startsWith('new_') ? undefined : df.id,
        label: df.label.trim(),
        type: df.type,
        required: df.required,
      })),
    };

    setSaving(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save checklist rule.');
    } finally {
      setSaving(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === activeStep);

  const handleNext = () => {
    setErrorMsg(null);
    if (activeStep === 'general') {
      if (!groupId) {
        setErrorMsg('Please select a Checklist Group.');
        return;
      }
      if (!taskName.trim()) {
        setErrorMsg('Task Name is required.');
        return;
      }
    }
    if (stepIndex < STEPS.length - 1) {
      hapticFeedback.selection();
      setActiveStep(STEPS[stepIndex + 1].key);
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    if (stepIndex > 0) {
      hapticFeedback.selection();
      setActiveStep(STEPS[stepIndex - 1].key);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={closeWithAnimation}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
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
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                {initialData ? 'Edit Checklist Rule' : 'New Checklist Rule'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                5-step workflow matching Admin Checklist Master
              </Text>
            </View>
            <TouchableOpacity onPress={closeWithAnimation} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* 5 Step Stepper Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.stepperWrap, { borderBottomColor: theme.border }]}
            contentContainerStyle={styles.stepperContent}
          >
            {STEPS.map((st) => {
              const active = st.key === activeStep;
              return (
                <TouchableOpacity
                  key={st.key}
                  style={[
                    styles.stepTab,
                    active && { borderBottomColor: Brand.orange },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setErrorMsg(null);
                    setActiveStep(st.key);
                  }}
                >
                  <Text
                    style={[
                      styles.stepTabText,
                      {
                        color: active ? Brand.orange : theme.textSecondary,
                      },
                    ]}
                  >
                    {st.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={{ padding: 18, paddingBottom: 28 }}
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239,68,68,0.16)'
                      : '#fef2f2',
                  },
                ]}
              >
                <Feather name="alert-circle" size={15} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* STEP 1: GENERAL */}
            {activeStep === 'general' ? (
              <View style={styles.stepSection}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  CHECKLIST GROUP *
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  {groups.map((grp) => {
                    const active = groupId === grp.id;
                    return (
                      <TouchableOpacity
                        key={grp.id}
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setGroupId(grp.id);
                          setPrimaryEmpId('');
                          setBuddyEmpId('');
                        }}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {grp.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  TASK NAME *
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="e.g. Morning Cash Tally & Opening Check"
                  placeholderTextColor={theme.textMuted}
                  value={taskName}
                  onChangeText={setTaskName}
                />

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  DESCRIPTION / INSTRUCTIONS
                </Text>
                <TextInput
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  placeholder="Step-by-step SOP or instructions..."
                  placeholderTextColor={theme.textMuted}
                  value={description}
                  onChangeText={setDescription}
                />
              </View>
            ) : null}

            {/* STEP 2: SCHEDULE */}
            {activeStep === 'schedule' ? (
              <View style={styles.stepSection}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  FREQUENCY *
                </Text>
                <View style={styles.chipsWrap}>
                  {frequencyChoices.map((freq) => {
                    const active = frequency === freq;
                    return (
                      <TouchableOpacity
                        key={freq}
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setFrequency(freq);
                        }}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {freq}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      INTERVAL (EVERY N)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={interval}
                      onChangeText={setInterval}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      PLANNED TIME (HH:MM)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="09:00"
                      placeholderTextColor={theme.textMuted}
                      value={plannedTime}
                      onChangeText={setPlannedTime}
                    />
                  </View>
                </View>

                {frequency === 'WEEKLY' ? (
                  <>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      ON DAY OF WEEK
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipsRow}
                    >
                      {WEEKDAY_OPTIONS.map((d) => {
                        const active = weekDay === d.value;
                        return (
                          <TouchableOpacity
                            key={d.value}
                            style={[
                              styles.choiceChip,
                              {
                                backgroundColor: active
                                  ? '#0f172a'
                                  : theme.cardAlt,
                                borderColor: active ? '#0f172a' : theme.border,
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setWeekDay(d.value);
                            }}
                          >
                            <Text
                              style={[
                                styles.choiceChipText,
                                { color: active ? '#ffffff' : theme.text },
                              ]}
                            >
                              {d.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </>
                ) : null}

                {frequency === 'MONTHLY' ? (
                  <View>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      ON DAY OF MONTH (1 - 31)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={monthDay}
                      onChangeText={setMonthDay}
                    />
                  </View>
                ) : null}

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      START DATE *
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.dateBtn,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => setDatePickerTarget('validFrom')}
                    >
                      <Feather name="calendar" size={14} color={Brand.orange} />
                      <Text style={[styles.dateBtnText, { color: theme.text }]}>
                        {validFrom}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      END DATE (OPTIONAL)
                    </Text>
                    <View
                      style={[
                        styles.dateBtn,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          justifyContent: 'space-between',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}
                        onPress={() => setDatePickerTarget('validTo')}
                      >
                        <Feather name="calendar" size={14} color={theme.textSecondary} />
                        <Text
                          style={[
                            styles.dateBtnText,
                            { color: validTo ? theme.text : theme.textMuted },
                          ]}
                        >
                          {validTo || 'No Expiry'}
                        </Text>
                      </TouchableOpacity>
                      {validTo ? (
                        <TouchableOpacity onPress={() => setValidTo(null)}>
                          <Feather name="x" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>

                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  Gazetted holidays are automatically blocked in the date picker.
                </Text>
              </View>
            ) : null}

            {/* STEP 3: STAFF ASSIGNMENT */}
            {activeStep === 'assignment' ? (
              <View style={styles.stepSection}>
                <View
                  style={[
                    styles.infoBanner,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59,130,246,0.14)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59,130,246,0.3)'
                        : '#bfdbfe',
                    },
                  ]}
                >
                  <Feather
                    name={isRestrictedGroup ? 'shield' : 'users'}
                    size={15}
                    color="#2563eb"
                  />
                  <Text style={styles.infoBannerText}>
                    {isRestrictedGroup
                      ? 'Restricted Group: Showing authorized staff for this group.'
                      : 'Open Group: Assignment available across all active staff.'}
                  </Text>
                </View>

                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="Filter staff by name or designation..."
                  placeholderTextColor={theme.textMuted}
                  value={staffSearch}
                  onChangeText={setStaffSearch}
                />

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  PRIMARY OWNER *
                </Text>
                <View
                  style={[
                    styles.empListBox,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  {eligibleEmployees.map((emp) => {
                    const selected = primaryEmpId === emp.id;
                    return (
                      <TouchableOpacity
                        key={`p-${emp.id}`}
                        style={[
                          styles.empRow,
                          selected && {
                            backgroundColor: isDark
                              ? primaryAlpha(0.18)
                              : Brand.orangeBg,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setPrimaryEmpId(emp.id);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.empName, { color: theme.text }]}>
                            {getEmployeeFullName(emp)}
                          </Text>
                          {emp.designation ? (
                            <Text
                              style={[
                                styles.empDesig,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {emp.designation}
                            </Text>
                          ) : null}
                        </View>
                        {selected ? (
                          <Feather name="check-circle" size={16} color={Brand.orange} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  BUDDY / BACKUP OWNER (OPTIONAL)
                </Text>
                <View
                  style={[
                    styles.empListBox,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.empRow}
                    onPress={() => {
                      hapticFeedback.selection();
                      setBuddyEmpId('');
                    }}
                  >
                    <Text style={[styles.empName, { color: theme.textSecondary }]}>
                      None (No Buddy Backup)
                    </Text>
                    {!buddyEmpId ? (
                      <Feather name="check-circle" size={16} color="#10b981" />
                    ) : null}
                  </TouchableOpacity>
                  {eligibleEmployees.map((emp) => {
                    const selected = buddyEmpId === emp.id;
                    return (
                      <TouchableOpacity
                        key={`b-${emp.id}`}
                        style={[
                          styles.empRow,
                          selected && {
                            backgroundColor: isDark
                              ? 'rgba(16,185,129,0.16)'
                              : '#ecfdf5',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setBuddyEmpId(emp.id);
                        }}
                      >
                        <Text style={[styles.empName, { color: theme.text }]}>
                          {getEmployeeFullName(emp)}
                        </Text>
                        {selected ? (
                          <Feather name="check-circle" size={16} color="#10b981" />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* STEP 4: CUSTOM DATA FIELDS */}
            {activeStep === 'data' ? (
              <View style={styles.stepSection}>
                <View
                  style={[
                    styles.infoBanner,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59,130,246,0.14)'
                        : '#eff6ff',
                      borderColor: isDark
                        ? 'rgba(59,130,246,0.3)'
                        : '#bfdbfe',
                    },
                  ]}
                >
                  <Feather name="edit-3" size={14} color="#2563eb" />
                  <Text style={styles.infoBannerText}>
                    Define structured input fields employees must fill upon completion.
                  </Text>
                </View>

                {dataFields.map((df, idx) => (
                  <View
                    key={df.id}
                    style={[
                      styles.dataFieldCard,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.dfTop}>
                      <TextInput
                        style={[
                          styles.dfInput,
                          {
                            backgroundColor: theme.card,
                            borderColor: theme.border,
                            color: theme.text,
                          },
                        ]}
                        placeholder="Field Label (e.g. Cash Balance)"
                        placeholderTextColor={theme.textMuted}
                        value={df.label}
                        onChangeText={(txt) => updateDataField(idx, 'label', txt)}
                      />
                      <TouchableOpacity
                        onPress={() => removeDataField(idx)}
                        style={styles.dfDelete}
                      >
                        <Feather name="trash-2" size={15} color="#ef4444" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.dfBottom}>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 6 }}
                      >
                        {fieldTypeChoices.map((t) => {
                          const active = df.type === t;
                          return (
                            <TouchableOpacity
                              key={t}
                              style={[
                                styles.dfTypePill,
                                {
                                  backgroundColor: active
                                    ? '#0f172a'
                                    : theme.card,
                                  borderColor: active ? '#0f172a' : theme.border,
                                },
                              ]}
                              onPress={() => updateDataField(idx, 'type', t)}
                            >
                              <Text
                                style={[
                                  styles.dfTypeText,
                                  { color: active ? '#ffffff' : theme.textSecondary },
                                ]}
                              >
                                {t}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>

                      <View style={styles.dfReqSwitch}>
                        <Text style={[styles.dfReqLabel, { color: theme.textSecondary }]}>
                          Req
                        </Text>
                        <Switch
                          value={df.required}
                          onValueChange={(val) => updateDataField(idx, 'required', val)}
                          trackColor={{ false: theme.border, true: Brand.orange }}
                        />
                      </View>
                    </View>
                  </View>
                ))}

                <TouchableOpacity
                  style={styles.addFieldBtn}
                  onPress={addDataField}
                  activeOpacity={0.8}
                >
                  <Feather name="plus-circle" size={15} color="#059669" />
                  <Text style={styles.addFieldText}>Add Input Field</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* STEP 5: POLICIES & SCORING RULES */}
            {activeStep === 'settings' ? (
              <View style={styles.stepSection}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  HOLIDAY POLICY
                </Text>
                <View style={styles.chipsWrap}>
                  {policyChoices.map((pol) => {
                    const active = holidayPolicy === pol;
                    return (
                      <TouchableOpacity
                        key={`hp-${pol}`}
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setHolidayPolicy(pol);
                        }}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {formatPolicyLabel(pol)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  WEEKEND POLICY
                </Text>
                <View style={styles.chipsWrap}>
                  {policyChoices.map((pol) => {
                    const active = weekendPolicy === pol;
                    return (
                      <TouchableOpacity
                        key={`wp-${pol}`}
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setWeekendPolicy(pol);
                        }}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {formatPolicyLabel(pol)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.threeCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      BUFFER (MIN)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={bufferMinutes}
                      onChangeText={setBufferMinutes}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      WEIGHTAGE
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={weightage}
                      onChangeText={setWeightage}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      LATE SCORE %
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      keyboardType="number-pad"
                      value={lateScorePct}
                      onChangeText={setLateScorePct}
                    />
                  </View>
                </View>

                {/* Switches */}
                <View
                  style={[
                    styles.switchCard,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.switchTitle, { color: theme.text }]}>
                        Require Photo Proof
                      </Text>
                      <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                        Staff must attach photo proof on completion
                      </Text>
                    </View>
                    <Switch
                      value={requiresProof}
                      onValueChange={setRequiresProof}
                      trackColor={{ false: theme.border, true: Brand.orange }}
                    />
                  </View>

                  <View style={[styles.divider, { backgroundColor: theme.border }]} />

                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.switchTitle, { color: theme.text }]}>
                        Require Manager Approval
                      </Text>
                      <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                        Moves completed runs to Pending Review queue
                      </Text>
                    </View>
                    <Switch
                      value={requiresApproval}
                      onValueChange={setRequiresApproval}
                      trackColor={{ false: theme.border, true: Brand.orange }}
                    />
                  </View>

                  <View style={[styles.divider, { backgroundColor: theme.border }]} />

                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.switchTitle, { color: theme.text }]}>
                        Allow Late Submission
                      </Text>
                      <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                        Staff can still finish after buffer window passes
                      </Text>
                    </View>
                    <Switch
                      value={allowLate}
                      onValueChange={setAllowLate}
                      trackColor={{ false: theme.border, true: '#10b981' }}
                    />
                  </View>
                </View>
              </View>
            ) : null}
          </ScrollView>

          {/* Footer Step Navigation */}
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            {stepIndex > 0 ? (
              <TouchableOpacity
                style={[styles.backBtn, { backgroundColor: theme.cardAlt }]}
                onPress={handleBack}
                disabled={saving}
              >
                <Feather name="arrow-left" size={14} color={theme.text} />
                <Text style={[styles.backText, { color: theme.text }]}>Back</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.backBtn, { backgroundColor: theme.cardAlt }]}
                onPress={onClose}
                disabled={saving}
              >
                <Text style={[styles.backText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            )}

            {activeStep === 'settings' ? (
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={validateAndSubmit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="save" size={14} color="#ffffff" />
                    <Text style={styles.submitText}>
                      {initialData ? 'Update Task' : 'Create Task'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
                <Text style={styles.nextText}>Next</Text>
                <Feather name="arrow-right" size={14} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>

      {/* Nested Calendar Picker Modal with Holiday Blocking */}
      <Modal
        visible={Boolean(datePickerTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDatePickerTarget(null)}
      >
        <View style={styles.calBackdrop}>
          <View style={[styles.calBox, { backgroundColor: theme.card }]}>
            <Calendar
              title={
                datePickerTarget === 'validFrom'
                  ? 'Select Start Date'
                  : 'Select End Date'
              }
              selectedDate={
                datePickerTarget === 'validFrom'
                  ? validFrom
                  : validTo || validFrom
              }
              minDate={
                datePickerTarget === 'validTo'
                  ? validFrom
                  : initialData
                    ? undefined
                    : toYmdDate(new Date())
              }
              disabledDates={holidayDatesYmd}
              onSelectDate={(ds) => {
                if (datePickerTarget === 'validFrom') {
                  setValidFrom(ds);
                } else {
                  setValidTo(ds);
                }
                setDatePickerTarget(null);
              }}
              onClose={() => setDatePickerTarget(null)}
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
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
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    height: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  stepperWrap: {
    flexGrow: 0,
    borderBottomWidth: 1,
  },
  stepperContent: {
    paddingHorizontal: 12,
  },
  stepTab: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  stepTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  scrollBody: {
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#ef4444',
  },
  stepSection: {
    gap: 0,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
    marginTop: 10,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 96,
    fontSize: 14,
    fontWeight: '500',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  choiceChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  threeCol: {
    flexDirection: 'row',
    gap: 8,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 11,
  },
  dateBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  hintText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 8,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  empListBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
    marginBottom: 8,
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 9,
  },
  empName: {
    fontSize: 13,
    fontWeight: '700',
  },
  empDesig: {
    fontSize: 10,
    fontWeight: '500',
  },
  dataFieldCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
    gap: 8,
  },
  dfTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dfInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 13,
    fontWeight: '600',
  },
  dfDelete: {
    padding: 8,
  },
  dfBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dfTypePill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  dfTypeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  dfReqSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dfReqLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  addFieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  addFieldText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  switchCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginTop: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0f172a',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  nextText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10b981',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  submitText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  calBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 18,
  },
  calBox: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 8,
  },
});

