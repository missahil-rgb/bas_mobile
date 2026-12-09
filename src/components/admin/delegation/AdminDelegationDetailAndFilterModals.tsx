// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationDetailAndFilterModals.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';
import {
  DelegationEmployeeRef,
  DelegationRecord,
  DelegationSubtask,
  adminDelegationService,
  formatDateTimeShort,
  getEffectiveDueDate,
  getEmployeeDisplayName,
  isTaskOverdue,
} from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

/* -------------------------------------------------------------------------- */
/* 1. DELEGATION DETAIL + WORKFLOW ACTIONS MODAL                              */
/* -------------------------------------------------------------------------- */

interface DetailModalProps {
  visible: boolean;
  task: DelegationRecord | null;
  apiUrl: string;
  token: string;
  canEdit: boolean;
  canCancel: boolean;
  canReview: boolean;
  canSubmit: boolean;
  isAssigneeOrMaster: boolean;
  onClose: () => void;
  onEdit: () => void;
  onCancelTask: () => void;
  onVerify: (approved: boolean, feedback?: { comment?: string; newDueDate?: string }) => Promise<void>;
  onUpdateStatus: (status: string) => Promise<void>;
  onUpdateSubtasks: (subtasks: DelegationSubtask[]) => Promise<void>;
  onOpenChat: () => void;
}

export const AdminDelegationDetailModal: React.FC<DetailModalProps> = ({
  visible,
  task,
  apiUrl,
  token,
  canEdit,
  canCancel,
  canReview,
  canSubmit,
  isAssigneeOrMaster,
  onClose,
  onEdit,
  onCancelTask,
  onVerify,
  onUpdateStatus,
  onUpdateSubtasks,
  onOpenChat,
}) => {
  const { theme, isDark } = useTheme();
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [working, setWorking] = useState(false);
  const [returnMode, setReturnMode] = useState(false);
  const [returnComment, setReturnComment] = useState('');

  useEffect(() => {
    if (!visible || !task?.id || !apiUrl || !token) return;
    setReturnMode(false);
    setReturnComment('');
    setLoadingLogs(true);
    adminDelegationService
      .getLogs(apiUrl, token, task.id)
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoadingLogs(false));
  }, [visible, task?.id, apiUrl, token]);

  if (!task) return null;

  const st = String(task.status || 'PENDING').toUpperCase();
  const overdue = isTaskOverdue(task);
  const effectiveDue = getEffectiveDueDate(task);
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const customEntries =
    task.customData && typeof task.customData === 'object'
      ? Object.entries(task.customData)
      : [];

  const handleToggleSubtask = async (idx: number) => {
    if (!isAssigneeOrMaster) return;
    hapticFeedback.selection();
    const updated = subtasks.map((s, i) =>
      i === idx
        ? {
            ...s,
            status:
              s.status === 'COMPLETED'
                ? ('PENDING' as const)
                : ('COMPLETED' as const),
            completedAt:
              s.status === 'COMPLETED' ? null : new Date().toISOString(),
          }
        : s
    );
    setWorking(true);
    try {
      await onUpdateSubtasks(updated);
    } finally {
      setWorking(false);
    }
  };

  const handleStatusChange = async (nextStatus: string) => {
    setWorking(true);
    try {
      await onUpdateStatus(nextStatus);
    } finally {
      setWorking(false);
    }
  };

  const handleVerifyAction = async (approved: boolean) => {
    if (!approved && !returnComment.trim()) {
      Alert.alert('Feedback Required', 'Enter a reason before returning this task.');
      return;
    }
    setWorking(true);
    try {
      await onVerify(
        approved,
        approved ? undefined : { comment: returnComment.trim() }
      );
      setReturnMode(false);
    } finally {
      setWorking(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                Delegation Details
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {task.priority} Priority • {overdue ? 'OVERDUE' : st}
              </Text>
            </View>
            <TouchableOpacity onPress={onOpenChat} style={styles.chatBtn}>
              <Feather name="message-square" size={16} color={Brand.orange} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
            <Text style={[styles.taskTitle, { color: theme.text }]}>
              {task.title}
            </Text>

            {/* Assignor / Assignee / Due Date */}
            <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
                ASSIGNMENT & TIMELINE
              </Text>
              <Text style={[styles.lineText, { color: theme.text }]}>
                Assignor: {getEmployeeDisplayName(task.assignor, 'System')}
              </Text>
              <Text style={[styles.lineText, { color: theme.text }]}>
                Assignee: {getEmployeeDisplayName(task.assignee)}
              </Text>
              <Text style={[styles.lineText, { color: theme.textSecondary }]}>
                Start: {formatDateTimeShort(task.startDate)}
              </Text>
              <Text
                style={[
                  styles.lineText,
                  { color: overdue ? '#ef4444' : theme.text },
                ]}
              >
                Due: {formatDateTimeShort(effectiveDue)}
              </Text>
              {task.sheet?.name ? (
                <Text style={[styles.lineText, { color: Brand.orange }]}>
                  Template: {task.sheet.name}
                </Text>
              ) : null}
            </View>

            {task.description ? (
              <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
                  DESCRIPTION
                </Text>
                <Text style={[styles.lineText, { color: theme.text }]}>
                  {task.description}
                </Text>
              </View>
            ) : null}

            {/* Sub-Tasks Interactive List */}
            {subtasks.length > 0 ? (
              <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
                  SUB-TASKS ({subtasks.filter((s) => s.status === 'COMPLETED').length}/
                  {subtasks.length})
                </Text>
                {subtasks.map((sub, idx) => {
                  const done = sub.status === 'COMPLETED';
                  return (
                    <TouchableOpacity
                      key={sub.id}
                      style={styles.subtaskRow}
                      onPress={() => handleToggleSubtask(idx)}
                      disabled={!isAssigneeOrMaster || working}
                    >
                      <Feather
                        name={done ? 'check-square' : 'square'}
                        size={16}
                        color={done ? '#10b981' : theme.textSecondary}
                      />
                      <Text
                        style={[
                          styles.subtaskText,
                          {
                            color: done ? theme.textMuted : theme.text,
                            textDecorationLine: done ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {sub.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {/* Template Custom Data */}
            {customEntries.length > 0 ? (
              <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
                  SUBMITTED FORM DATA
                </Text>
                {customEntries.map(([k, v]) => (
                  <Text key={k} style={[styles.lineText, { color: theme.text }]}>
                    {k}: {String(v ?? '—')}
                  </Text>
                ))}
              </View>
            ) : null}

            {/* Return Rework Input */}
            {returnMode ? (
              <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.cardHeader, { color: '#ef4444' }]}>
                  RETURN FEEDBACK REASON *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      color: theme.text,
                      height: 74,
                      paddingTop: 10,
                    },
                  ]}
                  multiline
                  textAlignVertical="top"
                  placeholder="Explain what needs correction..."
                  placeholderTextColor={theme.textMuted}
                  value={returnComment}
                  onChangeText={setReturnComment}
                />
                <View style={styles.twoBtns}>
                  <TouchableOpacity
                    style={[styles.secBtn, { backgroundColor: theme.card }]}
                    onPress={() => setReturnMode(false)}
                  >
                    <Text style={[styles.secBtnText, { color: theme.textSecondary }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primBtn, { backgroundColor: '#ef4444' }]}
                    onPress={() => handleVerifyAction(false)}
                    disabled={working}
                  >
                    <Text style={styles.primBtnText}>Confirm Return</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {/* Audit Logs */}
            <View style={[styles.infoCard, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
                ACTIVITY LOGS
              </Text>
              {loadingLogs ? (
                <ActivityIndicator size="small" color={Brand.orange} />
              ) : logs.length === 0 ? (
                <Text style={[styles.lineText, { color: theme.textMuted }]}>
                  No audit events logged yet.
                </Text>
              ) : (
                logs.slice(0, 6).map((lg: any, idx: number) => (
                  <Text
                    key={lg.id || idx}
                    style={[styles.logLine, { color: theme.textSecondary }]}
                  >
                    • {lg.action || lg.message || 'Updated'} —{' '}
                    {formatDateTimeShort(lg.createdAt)}
                  </Text>
                ))
              )}
            </View>
          </ScrollView>

          {/* Bottom Workflow Action Bar */}
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <View style={styles.leftActions}>
              {canEdit && st !== 'COMPLETED' && st !== 'CANCELLED' ? (
                <TouchableOpacity
                  style={[styles.smallIconBtn, { backgroundColor: theme.cardAlt }]}
                  onPress={() => {
                    onClose();
                    onEdit();
                  }}
                >
                  <Feather name="edit-2" size={15} color={Brand.orange} />
                </TouchableOpacity>
              ) : null}

              {canCancel && st !== 'COMPLETED' && st !== 'CANCELLED' ? (
                <TouchableOpacity
                  style={[
                    styles.smallIconBtn,
                    { backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#fef2f2' },
                  ]}
                  onPress={() => {
                    onClose();
                    onCancelTask();
                  }}
                >
                  <Feather name="slash" size={15} color="#ef4444" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.rightActions}>
              {canReview && st === 'SUBMITTED' && !returnMode ? (
                <>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
                    onPress={() => setReturnMode(true)}
                    disabled={working}
                  >
                    <Text style={styles.primBtnText}>Return</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
                    onPress={() => handleVerifyAction(true)}
                    disabled={working}
                  >
                    <Text style={styles.primBtnText}>Verify & Close</Text>
                  </TouchableOpacity>
                </>
              ) : null}

              {canSubmit &&
              (st === 'PENDING' || st === 'IN_PROGRESS' || st === 'RETURNED') ? (
                <>
                  {st === 'PENDING' ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#2563eb' }]}
                      onPress={() => handleStatusChange('IN_PROGRESS')}
                      disabled={working}
                    >
                      <Text style={styles.primBtnText}>Start</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: Brand.orange }]}
                    onPress={() =>
                      handleStatusChange(
                        task.requiresVerification ? 'SUBMITTED' : 'COMPLETED'
                      )
                    }
                    disabled={working}
                  >
                    <Text style={styles.primBtnText}>
                      {task.requiresVerification ? 'Submit' : 'Complete'}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. ADVANCED FILTERS MODAL                                                  */
/* -------------------------------------------------------------------------- */

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  statusFilter: string;
  onStatusChange: (s: string) => void;
  priorities: string[];
  priorityFilter: string;
  onPriorityChange: (p: string) => void;
  employees: DelegationEmployeeRef[];
  assigneeFilter: string;
  onAssigneeChange: (id: string) => void;
  assignorFilter: string;
  onAssignorChange: (id: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  onReset: () => void;
}

const DELEGATION_STATUS_CHOICES = [
  { key: 'ALL', label: 'All Status' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'SUBMITTED', label: 'Review' },
  { key: 'RETURNED', label: 'Returned' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export const AdminDelegationFiltersModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  statusFilter,
  onStatusChange,
  priorities,
  priorityFilter,
  onPriorityChange,
  employees,
  assigneeFilter,
  onAssigneeChange,
  assignorFilter,
  onAssignorChange,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  onReset,
}) => {
  const { theme, isDark } = useTheme();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'assignor' | 'assignee' | null>(
    null
  );
  const [empSearch, setEmpSearch] = useState('');

  const prioChoices = [
    'ALL',
    ...(priorities.length > 0 ? priorities : ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  ];
  const activeEmps = useMemo(
    () =>
      employees.filter(
        (e) =>
          e.isActive !== false &&
          String(e.status || 'ACTIVE').toUpperCase() !== 'INACTIVE'
      ),
    [employees]
  );

  const filteredEmps = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return activeEmps;
    return activeEmps.filter((e) =>
      getEmployeeDisplayName(e).toLowerCase().includes(q)
    );
  }, [activeEmps, empSearch]);

  const getSelectedName = (id: string) => {
    if (!id || id === 'ALL') return 'All Employees';
    const found = activeEmps.find((e) => String(e.id) === String(id));
    return found ? getEmployeeDisplayName(found) : 'All Employees';
  };

  const applyDatePreset = (daysBack: number | null) => {
    hapticFeedback.selection();
    if (daysBack === null) {
      setStartDate('');
      setEndDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - daysBack);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    setStartDate(fmt(start));
    setEndDate(fmt(end));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (pickerTarget) {
          setPickerTarget(null);
        } else {
          onClose();
        }
      }}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
              height: pickerTarget ? '90%' : undefined,
              overflow: 'hidden',
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Filter Delegations
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Filter by status, priority, staff &amp; date range
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }}>
            <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
              STATUS
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DELEGATION_STATUS_CHOICES.map((st) => {
                const active = statusFilter === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active ? Brand.orange : theme.cardAlt,
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onStatusChange(st.key);
                    }}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: active ? '#ffffff' : theme.text },
                      ]}
                    >
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text
              style={[
                styles.cardHeader,
                { color: theme.textSecondary, marginTop: 8 },
              ]}
            >
              PRIORITY
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {prioChoices.map((p) => {
                const active = priorityFilter === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: active ? Brand.orange : theme.cardAlt,
                        borderColor: active ? Brand.orange : theme.border,
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      onPriorityChange(p);
                    }}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: active ? '#ffffff' : theme.text },
                      ]}
                    >
                      {p === 'ALL' ? 'All Priorities' : p}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text
              style={[
                styles.cardHeader,
                { color: theme.textSecondary, marginTop: 8 },
              ]}
            >
              ASSIGNED BY
            </Text>
            <TouchableOpacity
              style={[
                styles.pickerTrigger,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor:
                    assignorFilter !== 'ALL' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setEmpSearch('');
                setPickerTarget('assignor');
              }}
              activeOpacity={0.75}
            >
              <View style={styles.pickerTriggerLeft}>
                <Feather
                  name="user-check"
                  size={15}
                  color={
                    assignorFilter !== 'ALL' ? Brand.orange : theme.textSecondary
                  }
                />
                <Text
                  style={[styles.pickerTriggerText, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {getSelectedName(assignorFilter)}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={theme.textSecondary} />
            </TouchableOpacity>

            <Text
              style={[
                styles.cardHeader,
                { color: theme.textSecondary, marginTop: 8 },
              ]}
            >
              ASSIGNED TO
            </Text>
            <TouchableOpacity
              style={[
                styles.pickerTrigger,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor:
                    assigneeFilter !== 'ALL' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setEmpSearch('');
                setPickerTarget('assignee');
              }}
              activeOpacity={0.75}
            >
              <View style={styles.pickerTriggerLeft}>
                <Feather
                  name="user"
                  size={15}
                  color={
                    assigneeFilter !== 'ALL' ? Brand.orange : theme.textSecondary
                  }
                />
                <Text
                  style={[styles.pickerTriggerText, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {getSelectedName(assigneeFilter)}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={theme.textSecondary} />
            </TouchableOpacity>

            <Text
              style={[
                styles.cardHeader,
                { color: theme.textSecondary, marginTop: 8 },
              ]}
            >
              DATE RANGE
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[
                { label: 'All Time', days: null },
                { label: 'Today', days: 0 },
                { label: 'Last 7d', days: 7 },
                { label: 'Last 30d', days: 30 },
              ].map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.choiceChip,
                    {
                      backgroundColor: theme.cardAlt,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => applyDatePreset(preset.days)}
                >
                  <Text style={[styles.choiceChipText, { color: theme.text }]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[
                styles.pickerTrigger,
                {
                  backgroundColor: theme.cardAlt,
                  borderColor:
                    startDate || endDate ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setCalendarOpen(true);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.pickerTriggerLeft}>
                <Feather name="calendar" size={15} color={Brand.orange} />
                <Text
                  style={[
                    styles.pickerTriggerText,
                    {
                      color:
                        startDate || endDate ? theme.text : theme.textMuted,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {startDate && endDate
                    ? `${startDate}  ➔  ${endDate}`
                    : startDate
                    ? `From: ${startDate}`
                    : endDate
                    ? `Until: ${endDate}`
                    : 'Select Date Range (All Time)'}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.secBtn, { backgroundColor: theme.cardAlt }]}
              onPress={onReset}
            >
              <Text style={[styles.secBtnText, { color: theme.textSecondary }]}>
                Reset
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Brand.orange }]}
              onPress={onClose}
            >
              <Text style={styles.primBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>

          {/* In-modal Searchable Employee List Overlay (Assigned By / Assigned To) */}
          {pickerTarget ? (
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
                  onPress={() => setPickerTarget(null)}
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
                  {pickerTarget === 'assignor'
                    ? 'Select Assigned By'
                    : 'Select Assigned To'}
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
                data={[
                  { id: 'ALL', name: 'All Employees', sub: undefined as string | undefined },
                  ...filteredEmps.map((e) => ({
                    id: String(e.id),
                    name: getEmployeeDisplayName(e),
                    sub: e.designation || undefined,
                  })),
                ]}
                keyExtractor={(it, idx) => `dlg-flt-${pickerTarget}-${it.id}-${idx}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const activeVal =
                    pickerTarget === 'assignor' ? assignorFilter : assigneeFilter;
                  const active = String(activeVal) === String(item.id);
                  return (
                    <TouchableOpacity
                      style={[
                        styles.pickerOptionRow,
                        { borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9' },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        if (pickerTarget === 'assignor') {
                          onAssignorChange(item.id);
                        } else {
                          onAssigneeChange(item.id);
                        }
                        setPickerTarget(null);
                      }}
                    >
                      <View style={styles.pickerOptionCol}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            {
                              color: active
                                ? Brand.orange
                                : isDark
                                ? '#f5f5f5'
                                : '#0f172a',
                            },
                          ]}
                        >
                          {item.name}
                        </Text>
                        {item.sub ? (
                          <Text
                            style={[
                              styles.pickerOptionSub,
                              { color: isDark ? '#a3a3a3' : '#64748b' },
                            ]}
                          >
                            {item.sub}
                          </Text>
                        ) : null}
                      </View>
                      {active && (
                        <Feather name="check" size={16} color={Brand.orange} />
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
            </View>
          ) : null}
        </View>
      </View>

      <DateRangeCalendar
        visible={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
          setCalendarOpen(false);
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '88%',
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
  chatBtn: {
    padding: 8,
    marginRight: 4,
  },
  closeBtn: {
    padding: 6,
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  infoCard: {
    borderRadius: 14,
    padding: 12,
    gap: 5,
  },
  cardHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  lineText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  subtaskText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  twoBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  secBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  secBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  primBtn: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  primBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  logLine: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  leftActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rightActions: {
    flexDirection: 'row',
    gap: 8,
  },
  smallIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 11,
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
  empScroll: {
    maxHeight: 220,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  empItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 9,
    borderRadius: 8,
  },
  empName: {
    fontSize: 13,
    fontWeight: '700',
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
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
});

