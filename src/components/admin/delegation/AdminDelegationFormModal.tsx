// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationFormModal.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  FlatList,
  Switch,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Brand } from '../../../constants/theme';
import { Calendar } from '../../common/Calendar';
import {
  CreateDelegationDTO,
  CustomReminderRule,
  DelegationConfig,
  DelegationEmployeeRef,
  DelegationHolidayRef,
  DelegationRecord,
  DelegationSheet,
  DelegationSubtask,
  NotificationTemplateRef,
  getEffectiveDueDate,
  getEmployeeDisplayName,
  getHolidayYmd,
  toYmdDate,
} from './adminDelegationService';
import { AdminCustomRemindersSection } from './AdminCustomRemindersSection';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminDelegationFormModalProps {
  visible: boolean;
  initialData: DelegationRecord | null;
  defaultSheetId?: string;
  currentUserEmployeeId?: string;
  hasMasterEdit: boolean;
  sheets: DelegationSheet[];
  employees: DelegationEmployeeRef[];
  holidays: DelegationHolidayRef[];
  notificationTemplates: NotificationTemplateRef[];
  config: DelegationConfig;
  onClose: () => void;
  onSubmit: (payload: CreateDelegationDTO & { id?: string }) => Promise<void>;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const formatHmFromIso = (iso?: string | null, fallback = '09:00'): string => {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return fallback;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export const AdminDelegationFormModal: React.FC<AdminDelegationFormModalProps> = ({
  visible,
  initialData,
  defaultSheetId,
  currentUserEmployeeId,
  hasMasterEdit,
  sheets,
  employees,
  holidays,
  notificationTemplates,
  config,
  onClose,
  onSubmit,
}) => {
  const { theme, isDark } = useTheme();
  const isEditing = Boolean(initialData?.id);

  const {
    translateY,
    panResponder,
    closeWithAnimation,
    handleBackdropPress,
    handleScroll,
    handleScrollEndDrag,
  } = useBottomSheetDismiss({ visible, onClose });

  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dateTarget, setDateTarget] = useState<'start' | 'due' | null>(null);
  const [empSearch, setEmpSearch] = useState('');
  const [empPickerKind, setEmpPickerKind] = useState<
    'assignee' | 'verifier' | null
  >(null);

  // Form states matching bas_frontend DelegationModal 1:1
  const [selectedSheetId, setSelectedSheetId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [startYmd, setStartYmd] = useState(toYmdDate(new Date()));
  const [startHm, setStartHm] = useState('09:00');
  const [dueYmd, setDueYmd] = useState(toYmdDate(new Date()));
  const [dueHm, setDueHm] = useState(config.shiftEndTime || '19:00');
  const [fieldOverrides, setFieldOverrides] = useState<
    Record<string, { required: boolean }>
  >({});
  const [subtasks, setSubtasks] = useState<DelegationSubtask[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');
  const [requiresAttachment, setRequiresAttachment] = useState(false);
  const [manualRemark, setManualRemark] = useState('');

  // Step 2: Assignment & Verification
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [requiresVerification, setRequiresVerification] = useState(true);
  const [selectedVerifierIds, setSelectedVerifierIds] = useState<string[]>([]);
  const [enableCustomReminders, setEnableCustomReminders] = useState(false);
  const [customReminders, setCustomReminders] = useState<CustomReminderRule[]>([]);

  const holidayDatesYmd = useMemo(
    () => holidays.map((h) => getHolidayYmd(h.date)).filter(Boolean),
    [holidays]
  );

  const isDateBlocked = (ymd: string): boolean => {
    if (hasMasterEdit) return false;
    return holidayDatesYmd.includes(ymd);
  };

  useEffect(() => {
    if (!visible) return;
    setStep(1);
    setEmpPickerKind(null);
    setErrorMsg(null);
    setDateTarget(null);
    setEmpSearch('');

    const shiftHm = config.shiftEndTime || '19:00';

    if (initialData) {
      const effDue = getEffectiveDueDate(initialData) || initialData.dueDate;
      setSelectedSheetId(initialData.sheetId || '');
      setTitle(initialData.title || '');
      setDescription(initialData.description || '');
      setPriority(initialData.priority || 'MEDIUM');
      setStartYmd(toYmdDate(initialData.startDate) || toYmdDate(new Date()));
      setStartHm(formatHmFromIso(initialData.startDate, '09:00'));
      setDueYmd(toYmdDate(effDue) || toYmdDate(new Date()));
      setDueHm(formatHmFromIso(effDue, shiftHm));
      setFieldOverrides((initialData as any).fieldOverrides || {});
      setSubtasks(
        Array.isArray(initialData.subtasks) ? initialData.subtasks : []
      );
      setNewSubtaskInput('');
      setRequiresAttachment(Boolean(initialData.requiresAttachment));
      setManualRemark('');
      setSelectedAssigneeIds(
        initialData.assigneeId ? [String(initialData.assigneeId)] : []
      );
      setRequiresVerification(initialData.requiresVerification ?? true);
      setSelectedVerifierIds(
        Array.isArray(initialData.verifierIds)
          ? initialData.verifierIds.map(String)
          : []
      );
      const savedRules = Array.isArray(initialData.customNotificationRules)
        ? initialData.customNotificationRules
        : [];
      setEnableCustomReminders(savedRules.length > 0);
      setCustomReminders(savedRules);
    } else {
      const now = new Date();
      setSelectedSheetId(
        defaultSheetId && defaultSheetId !== 'all' ? defaultSheetId : ''
      );
      setTitle('');
      setDescription('');
      setPriority(config.priorities?.[1] || 'MEDIUM');
      setStartYmd(toYmdDate(now));
      setStartHm(`${pad2(now.getHours())}:${pad2(now.getMinutes())}`);
      setDueYmd(toYmdDate(now));
      setDueHm(shiftHm);
      setFieldOverrides({});
      setSubtasks([]);
      setNewSubtaskInput('');
      setRequiresAttachment(false);
      setManualRemark('');
      setSelectedAssigneeIds([]);
      setRequiresVerification(true);
      setSelectedVerifierIds(
        currentUserEmployeeId ? [currentUserEmployeeId] : []
      );
      setEnableCustomReminders(false);
      setCustomReminders([]);
    }
  }, [visible, initialData, defaultSheetId, currentUserEmployeeId, config]);

  const selectedSheet = useMemo(
    () => sheets.find((s) => String(s.id) === String(selectedSheetId)),
    [sheets, selectedSheetId]
  );

  // Filter employees when template restricts allowedEmployees
  const eligibleAssignees = useMemo(() => {
    let list = employees;
    if (
      selectedSheet &&
      Array.isArray(selectedSheet.allowedEmployees) &&
      selectedSheet.allowedEmployees.length > 0
    ) {
      const allowedSet = new Set(
        selectedSheet.allowedEmployees.map((a) => String(a.id))
      );
      list = list.filter(
        (e) =>
          allowedSet.has(String(e.id)) ||
          selectedAssigneeIds.includes(String(e.id))
      );
    }

    const q = empSearch.trim().toLowerCase();
    return list.filter((emp) => {
      const ok =
        (emp.isActive !== false &&
          String(emp.status || 'ACTIVE').toUpperCase() !== 'INACTIVE') ||
        selectedAssigneeIds.includes(String(emp.id));
      if (!ok) return false;
      if (!q) return true;
      return getEmployeeDisplayName(emp).toLowerCase().includes(q);
    });
  }, [employees, selectedSheet, selectedAssigneeIds, empSearch]);

  const verifierEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((emp) => {
      const ok =
        (emp.isActive !== false &&
          String(emp.status || 'ACTIVE').toUpperCase() !== 'INACTIVE') ||
        selectedVerifierIds.includes(String(emp.id));
      if (!ok) return false;
      if (!q) return true;
      return getEmployeeDisplayName(emp).toLowerCase().includes(q);
    });
  }, [employees, selectedVerifierIds, empSearch]);

  // Working-days duration display & steppers matching DelegationModal.tsx lines 882-945
  const workingDaysCount = useMemo(() => {
    if (!startYmd || !dueYmd) return 0;
    const start = new Date(`${startYmd}T00:00:00`);
    const end = new Date(`${dueYmd}T00:00:00`);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return 0;
    let days = 0;
    const curr = new Date(start);
    while (curr < end) {
      curr.setDate(curr.getDate() + 1);
      if (!isDateBlocked(toYmdDate(curr))) days += 1;
    }
    return days;
  }, [startYmd, dueYmd, holidayDatesYmd, hasMasterEdit]);

  const handleStepDueDays = (delta: number) => {
    hapticFeedback.selection();
    const base = new Date(`${dueYmd || startYmd}T00:00:00`);
    const min = new Date(`${startYmd}T00:00:00`);
    if (delta > 0) {
      do {
        base.setDate(base.getDate() + 1);
      } while (isDateBlocked(toYmdDate(base)));
      setDueYmd(toYmdDate(base));
      setDueHm(config.shiftEndTime || '19:00');
    } else if (base > min) {
      do {
        base.setDate(base.getDate() - 1);
      } while (isDateBlocked(toYmdDate(base)) && base > min);
      setDueYmd(toYmdDate(base > min ? base : min));
      setDueHm(config.shiftEndTime || '19:00');
    }
  };

  const addSubtask = () => {
    if (!newSubtaskInput.trim()) return;
    hapticFeedback.selection();
    setSubtasks((prev) => [
      ...prev,
      {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: newSubtaskInput.trim(),
        status: 'PENDING',
        remark: null,
        completedAt: null,
        completedById: null,
        order: prev.length,
      },
    ]);
    setNewSubtaskInput('');
  };

  const toggleAssignee = (empId: string) => {
    hapticFeedback.selection();
    if (isEditing) {
      setSelectedAssigneeIds([empId]);
      return;
    }
    setSelectedAssigneeIds((prev) =>
      prev.includes(empId) ? prev.filter((x) => x !== empId) : [...prev, empId]
    );
  };

  const toggleVerifier = (empId: string) => {
    hapticFeedback.selection();
    setSelectedVerifierIds((prev) =>
      prev.includes(empId) ? prev.filter((x) => x !== empId) : [...prev, empId]
    );
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Task Title is required.');
      return;
    }
    if (!priority) {
      setErrorMsg('Priority is required.');
      return;
    }
    hapticFeedback.selection();
    setStep(2);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setStep(1);
    setEmpPickerKind(null);
      setErrorMsg('Task Title is required.');
      return;
    }
    if (selectedAssigneeIds.length === 0) {
      setErrorMsg('Select at least one employee to assign.');
      return;
    }

    const startIso = new Date(
      `${startYmd}T${/^\d{2}:\d{2}$/.test(startHm) ? startHm : '09:00'}:00`
    ).toISOString();
    const dueIso = new Date(
      `${dueYmd}T${/^\d{2}:\d{2}$/.test(dueHm) ? dueHm : config.shiftEndTime || '19:00'}:00`
    ).toISOString();

    let finalFieldOverrides: Record<string, { required: boolean }> | undefined;
    if (selectedSheetId && selectedSheet) {
      finalFieldOverrides = {};
      selectedSheet.fields.forEach((f) => {
        finalFieldOverrides![f.key] = {
          required: fieldOverrides[f.key]?.required ?? Boolean(f.required),
        };
      });
    }

    const primaryAssigneeId = selectedAssigneeIds[0];
    const payload: CreateDelegationDTO & { id?: string } = {
      ...(initialData?.id ? { id: initialData.id } : {}),
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      assigneeId: primaryAssigneeId,
      assigneeEmployeeId: primaryAssigneeId,
      assigneeEmployeeIds: selectedAssigneeIds,
      assigneeIds: selectedAssigneeIds,
      startDate: startIso,
      specificDueDate: dueIso,
      sheetId: selectedSheetId || undefined,
      fieldOverrides: finalFieldOverrides,
      requiresVerification,
      verifierIds: requiresVerification ? selectedVerifierIds : [],
      subtasks: subtasks.map((s, idx) => ({ ...s, order: idx })),
      requiresAttachment,
      customNotificationRules:
        enableCustomReminders && customReminders.length > 0
          ? customReminders
          : undefined,
      ...(initialData?.id && manualRemark.trim()
        ? { manualRemark: manualRemark.trim() }
        : {}),
    };

    setSaving(true);
    try {
      await onSubmit(payload);
      closeWithAnimation();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save delegation.');
    } finally {
      setSaving(false);
    }
  };

  const priorityChoices = config.priorities?.length
    ? config.priorities
    : ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={() => {
        if (empPickerKind) {
          setEmpPickerKind(null);
        } else {
          closeWithAnimation();
        }
      }}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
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
                {isEditing ? 'Edit Delegation Task' : 'Delegate New Task'}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Step {step} of 2 •{' '}
                {step === 1 ? 'Details, Schedule & Sub-tasks' : 'Assign Staff & Verification'}
              </Text>
            </View>
            <TouchableOpacity onPress={closeWithAnimation} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* 2-Step Tabs */}
          <View style={[styles.stepTabs, { borderBottomColor: theme.border }]}>
            <TouchableOpacity
              style={[
                styles.stepTab,
                step === 1 && { borderBottomColor: Brand.orange },
              ]}
              onPress={() => setStep(1)}
            >
              <Text
                style={[
                  styles.stepTabText,
                  { color: step === 1 ? Brand.orange : theme.textSecondary },
                ]}
              >
                1. Task Details
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.stepTab,
                step === 2 && { borderBottomColor: Brand.orange },
              ]}
              onPress={handleNextStep}
            >
              <Text
                style={[
                  styles.stepTabText,
                  { color: step === 2 ? Brand.orange : theme.textSecondary },
                ]}
              >
                2. Assign ({selectedAssigneeIds.length})
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 18, paddingBottom: 28 }}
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
                <Feather name="alert-circle" size={14} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {step === 1 ? (
              <View>
                {/* Template Selector */}
                {!isEditing && sheets.length > 0 ? (
                  <>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      USE TEMPLATE SHEET (OPTIONAL)
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipsRow}
                    >
                      <TouchableOpacity
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor:
                              !selectedSheetId ? '#0f172a' : theme.cardAlt,
                            borderColor: !selectedSheetId ? '#0f172a' : theme.border,
                          },
                        ]}
                        onPress={() => {
                          setSelectedSheetId('');
                          setSelectedAssigneeIds([]);
                        }}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            { color: !selectedSheetId ? '#ffffff' : theme.text },
                          ]}
                        >
                          Standard Task
                        </Text>
                      </TouchableOpacity>
                      {sheets.map((s) => {
                        const active = selectedSheetId === s.id;
                        return (
                          <TouchableOpacity
                            key={s.id}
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
                              setSelectedSheetId(s.id);
                              setSelectedAssigneeIds([]);
                            }}
                          >
                            <Text
                              style={[
                                styles.choiceChipText,
                                { color: active ? '#ffffff' : theme.text },
                              ]}
                            >
                              {s.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </>
                ) : null}

                {/* Sheet Field Required Overrides */}
                {selectedSheet && selectedSheet.fields.length > 0 ? (
                  <View
                    style={[
                      styles.subCard,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.subCardTitle, { color: theme.text }]}>
                      Template Fields ({selectedSheet.fields.length})
                    </Text>
                    {selectedSheet.fields.map((f) => {
                      const reqVal =
                        fieldOverrides[f.key]?.required ?? Boolean(f.required);
                      return (
                        <View key={f.key} style={styles.overrideRow}>
                          <Text style={[styles.overrideName, { color: theme.text }]}>
                            {f.name} ({f.type})
                          </Text>
                          <Switch
                            value={reqVal}
                            onValueChange={(val) =>
                              setFieldOverrides((prev) => ({
                                ...prev,
                                [f.key]: { required: val },
                              }))
                            }
                            trackColor={{ false: theme.border, true: Brand.orange }}
                          />
                        </View>
                      );
                    })}
                  </View>
                ) : null}

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  TASK TITLE *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="What needs to be delegated?"
                  placeholderTextColor={theme.textMuted}
                  value={title}
                  onChangeText={setTitle}
                />

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  PRIORITY *
                </Text>
                <View style={styles.prioRow}>
                  {priorityChoices.map((p) => {
                    const active = priority === p;
                    return (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.prioBtn,
                          {
                            backgroundColor: active ? Brand.orange : theme.cardAlt,
                            borderColor: active ? Brand.orange : theme.border,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setPriority(p);
                        }}
                      >
                        <Text
                          style={[
                            styles.prioBtnText,
                            { color: active ? '#ffffff' : theme.text },
                          ]}
                        >
                          {p}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  START DATE & TIME
                </Text>
                <View style={styles.twoCol}>
                  <TouchableOpacity
                    style={[
                      styles.dateBtn,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                    onPress={() => setDateTarget('start')}
                  >
                    <Feather name="calendar" size={14} color={Brand.orange} />
                    <Text style={[styles.dateText, { color: theme.text }]}>
                      {startYmd}
                    </Text>
                  </TouchableOpacity>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        flex: 0.7,
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                        marginBottom: 0,
                      },
                    ]}
                    value={startHm}
                    onChangeText={setStartHm}
                    placeholder="09:00"
                    placeholderTextColor={theme.textMuted}
                  />
                </View>

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  DUE DATE & WORKING-DAY STEPPER
                </Text>
                <View style={styles.dueRow}>
                  <View
                    style={[
                      styles.stepperBox,
                      { backgroundColor: theme.cardAlt, borderColor: theme.border },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.stepOpBtn}
                      onPress={() => handleStepDueDays(-1)}
                    >
                      <Text style={[styles.stepOpText, { color: theme.text }]}>-</Text>
                    </TouchableOpacity>
                    <Text style={[styles.stepDaysText, { color: Brand.orange }]}>
                      +{workingDaysCount}d
                    </Text>
                    <TouchableOpacity
                      style={styles.stepOpBtn}
                      onPress={() => handleStepDueDays(1)}
                    >
                      <Text style={[styles.stepOpText, { color: theme.text }]}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.dateBtn,
                      {
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        flex: 1,
                      },
                    ]}
                    onPress={() => setDateTarget('due')}
                  >
                    <Feather name="calendar" size={14} color={Brand.orange} />
                    <Text style={[styles.dateText, { color: theme.text }]}>
                      {dueYmd}
                    </Text>
                  </TouchableOpacity>

                  <TextInput
                    style={[
                      styles.input,
                      {
                        width: 72,
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                        marginBottom: 0,
                        textAlign: 'center',
                      },
                    ]}
                    value={dueHm}
                    onChangeText={setDueHm}
                    placeholder="19:00"
                    placeholderTextColor={theme.textMuted}
                  />
                </View>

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
                  textAlignVertical="top"
                  placeholder="Context, deliverables & acceptance expectations..."
                  placeholderTextColor={theme.textMuted}
                  value={description}
                  onChangeText={setDescription}
                />

                {/* Sub-tasks Builder */}
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  SUB-TASKS ({subtasks.length})
                </Text>
                <View style={styles.subInputRow}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: theme.cardAlt,
                        borderColor: theme.border,
                        color: theme.text,
                        marginBottom: 0,
                      },
                    ]}
                    placeholder="Add sub-task step..."
                    placeholderTextColor={theme.textMuted}
                    value={newSubtaskInput}
                    onChangeText={setNewSubtaskInput}
                    onSubmitEditing={addSubtask}
                  />
                  <TouchableOpacity style={styles.addSubBtn} onPress={addSubtask}>
                    <Feather name="plus" size={16} color="#ffffff" />
                  </TouchableOpacity>
                </View>

                {subtasks.map((st, idx) => (
                  <View
                    key={st.id}
                    style={[styles.subtaskChip, { backgroundColor: theme.cardAlt }]}
                  >
                    <Text style={[styles.subtaskTitle, { color: theme.text }]}>
                      {idx + 1}. {st.title}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Feather name="trash-2" size={14} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}

                {/* Attachment Requirement Switch */}
                <View
                  style={[
                    styles.switchBox,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.switchTitle, { color: theme.text }]}>
                      Require Proof Attachment
                    </Text>
                    <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                      Assignee must upload a completion file before submitting
                    </Text>
                  </View>
                  <Switch
                    value={requiresAttachment}
                    onValueChange={setRequiresAttachment}
                    trackColor={{ false: theme.border, true: Brand.orange }}
                  />
                </View>

                {isEditing ? (
                  <>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      AUDIT EDIT REMARK (OPTIONAL)
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="Reason for updating task..."
                      placeholderTextColor={theme.textMuted}
                      value={manualRemark}
                      onChangeText={setManualRemark}
                    />
                  </>
                ) : null}
              </View>
            ) : (
              <View>
                {selectedSheet?.allowedEmployees?.length ? (
                  <View
                    style={[
                      styles.infoBanner,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59,130,246,0.14)'
                          : '#eff6ff',
                      },
                    ]}
                  >
                    <Feather name="shield" size={14} color="#2563eb" />
                    <Text style={styles.infoBannerText}>
                      Restricted Template: Showing authorized employees for{' '}
                      {selectedSheet.name}.
                    </Text>
                  </View>
                ) : null}

                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {isEditing
                    ? 'ASSIGNEE *'
                    : `ASSIGN TO * (${selectedAssigneeIds.length} SELECTED)`}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.pickerTrigger,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor:
                        selectedAssigneeIds.length > 0
                          ? Brand.orange
                          : theme.border,
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setEmpSearch('');
                    setEmpPickerKind('assignee');
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.pickerTriggerLeft}>
                    <Feather
                      name="user"
                      size={15}
                      color={
                        selectedAssigneeIds.length > 0
                          ? Brand.orange
                          : theme.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.pickerTriggerText,
                        {
                          color:
                            selectedAssigneeIds.length > 0
                              ? theme.text
                              : theme.textMuted,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedAssigneeIds.length === 0
                        ? 'Select employee(s)...'
                        : selectedAssigneeIds.length === 1
                        ? getEmployeeDisplayName(
                            employees.find(
                              (e) => String(e.id) === selectedAssigneeIds[0]
                            ) || null
                          )
                        : `${selectedAssigneeIds.length} Employees Selected`}
                    </Text>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>

                <View
                  style={[
                    styles.switchBox,
                    { backgroundColor: theme.cardAlt, borderColor: theme.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.switchTitle, { color: theme.text }]}>
                      Requires Verification
                    </Text>
                    <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                      Task moves to Review queue instead of auto-closing
                    </Text>
                  </View>
                  <Switch
                    value={requiresVerification}
                    onValueChange={setRequiresVerification}
                    trackColor={{ false: theme.border, true: Brand.orange }}
                  />
                </View>

                {requiresVerification ? (
                  <>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      AUTHORIZED VERIFIERS ({selectedVerifierIds.length})
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.pickerTrigger,
                        {
                          backgroundColor: theme.cardAlt,
                          borderColor:
                            selectedVerifierIds.length > 0
                              ? '#7c3aed'
                              : theme.border,
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setEmpSearch('');
                        setEmpPickerKind('verifier');
                      }}
                      activeOpacity={0.75}
                    >
                      <View style={styles.pickerTriggerLeft}>
                        <Feather
                          name="shield"
                          size={15}
                          color={
                            selectedVerifierIds.length > 0
                              ? '#7c3aed'
                              : theme.textSecondary
                          }
                        />
                        <Text
                          style={[
                            styles.pickerTriggerText,
                            {
                              color:
                                selectedVerifierIds.length > 0
                                  ? theme.text
                                  : theme.textMuted,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {selectedVerifierIds.length === 0
                            ? 'Select authorized verifiers...'
                            : selectedVerifierIds.length === 1
                            ? getEmployeeDisplayName(
                                employees.find(
                                  (e) => String(e.id) === selectedVerifierIds[0]
                                ) || null
                              )
                            : `${selectedVerifierIds.length} Verifiers Selected`}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-right"
                        size={16}
                        color={theme.textSecondary}
                      />
                    </TouchableOpacity>
                  </>
                ) : null}

                <AdminCustomRemindersSection
                  enabled={enableCustomReminders}
                  onToggleEnabled={setEnableCustomReminders}
                  reminders={customReminders}
                  onChangeReminders={setCustomReminders}
                  employees={employees}
                  templates={notificationTemplates}
                />
              </View>
            )}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            {step === 2 ? (
              <TouchableOpacity
                style={[styles.backBtn, { backgroundColor: theme.cardAlt }]}
                onPress={() => setStep(1)}
                disabled={saving}
              >
                <Feather name="arrow-left" size={14} color={theme.text} />
                <Text style={[styles.backText, { color: theme.text }]}>Back</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.backBtn, { backgroundColor: theme.cardAlt }]}
                onPress={closeWithAnimation}
                disabled={saving}
              >
                <Text style={[styles.backText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            )}

            {step === 1 ? (
              <TouchableOpacity style={styles.nextBtn} onPress={handleNextStep}>
                <Text style={styles.nextText}>Next: Assign</Text>
                <Feather name="arrow-right" size={14} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Feather name="check" size={14} color="#ffffff" />
                    <Text style={styles.nextText}>
                      {isEditing ? 'Save Changes' : 'Delegate Task'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* In-modal Searchable Employee List Overlay (Assign To / Verifiers) */}
          {empPickerKind ? (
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
                  onPress={() => setEmpPickerKind(null)}
                  style={[
                    styles.pickerBackBtn,
                    { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                  ]}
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
                >
                  {empPickerKind === 'assignee'
                    ? isEditing
                      ? 'Select Assignee'
                      : 'Select Assignees'
                    : 'Select Authorized Verifiers'}
                </Text>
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
                    value={empSearch}
                    onChangeText={setEmpSearch}
                    placeholder="Search employee..."
                    placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                    style={[
                      styles.pickerSearchInput,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  />
                  {empSearch ? (
                    <TouchableOpacity onPress={() => setEmpSearch('')}>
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
                data={
                  empPickerKind === 'assignee'
                    ? eligibleAssignees
                    : verifierEmployees
                }
                keyExtractor={(item) => `${empPickerKind}-${item.id}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item: emp }) => {
                  const id = String(emp.id);
                  const selected =
                    empPickerKind === 'assignee'
                      ? selectedAssigneeIds.includes(id)
                      : selectedVerifierIds.includes(id);
                  const accent =
                    empPickerKind === 'assignee' ? Brand.orange : '#7c3aed';
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        if (empPickerKind === 'assignee') {
                          toggleAssignee(id);
                          if (isEditing) setEmpPickerKind(null);
                        } else {
                          toggleVerifier(id);
                        }
                      }}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: selected
                                ? accent
                                : isDark
                                ? '#f5f5f5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {getEmployeeDisplayName(emp)}
                        </Text>
                        {emp.designation ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {emp.designation}
                          </Text>
                        ) : null}
                      </View>
                      {selected && (
                        <Feather name="check" size={16} color={accent} />
                      )}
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
                      No employees found.
                    </Text>
                  </View>
                }
              />

              <View
                style={[
                  styles.pickerFooter,
                  {
                    backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                    borderTopColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.pickerDoneBtn}
                  onPress={() => setEmpPickerKind(null)}
                >
                  <Text style={styles.pickerDoneBtnText}>
                    Done (
                    {empPickerKind === 'assignee'
                      ? selectedAssigneeIds.length
                      : selectedVerifierIds.length}{' '}
                    Selected)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </Animated.View>
      </View>

      {/* Nested Calendar Picker */}
      <Modal
        visible={Boolean(dateTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDateTarget(null)}
      >
        <View style={styles.calBackdrop}>
          <View style={[styles.calBox, { backgroundColor: theme.card }]}>
            <Calendar
              title={dateTarget === 'start' ? 'Select Start Date' : 'Select Due Date'}
              selectedDate={dateTarget === 'start' ? startYmd : dueYmd}
              minDate={dateTarget === 'due' ? startYmd : undefined}
              disabledDates={hasMasterEdit ? undefined : holidayDatesYmd}
              onSelectDate={(ds) => {
                if (dateTarget === 'start') {
                  setStartYmd(ds);
                  if (dueYmd < ds) setDueYmd(ds);
                } else {
                  setDueYmd(ds);
                }
                setDateTarget(null);
              }}
              onClose={() => setDateTarget(null)}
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
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    height: '90%',
    overflow: 'hidden',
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
  stepTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  stepTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  stepTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 11,
    marginBottom: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#ef4444',
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 6,
    marginTop: 12,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  subCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginTop: 10,
  },
  subCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
  },
  overrideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  overrideName: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 84,
    fontSize: 14,
    fontWeight: '500',
  },
  prioRow: {
    flexDirection: 'row',
    gap: 7,
  },
  prioBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  prioBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  dueRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 4,
  },
  stepOpBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  stepOpText: {
    fontSize: 16,
    fontWeight: '900',
  },
  stepDaysText: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 4,
  },
  dateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 11,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
  },
  subInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  addSubBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 6,
  },
  subtaskTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    paddingRight: 8,
  },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
    gap: 10,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 11,
    marginBottom: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },
  empBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  nextText: {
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
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  pickerTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pickerTriggerText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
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
    fontSize: 16,
    fontWeight: '800',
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  pickerOptionCol: {
    flex: 1,
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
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
  pickerFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  pickerDoneBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerDoneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
});

