// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationDetailAndFilterModals.tsx

import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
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
  priorities: string[];
  priorityFilter: string;
  onPriorityChange: (p: string) => void;
  employees: DelegationEmployeeRef[];
  assigneeFilter: string;
  onAssigneeChange: (id: string) => void;
  onReset: () => void;
}

export const AdminDelegationFiltersModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  priorities,
  priorityFilter,
  onPriorityChange,
  employees,
  assigneeFilter,
  onAssigneeChange,
  onReset,
}) => {
  const { theme } = useTheme();
  const prioChoices = [
    'ALL',
    ...(priorities.length > 0 ? priorities : ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  ];
  const activeEmps = employees.filter(
    (e) => e.isActive !== false && String(e.status || 'ACTIVE').toUpperCase() !== 'INACTIVE'
  );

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
            <View>
              <Text style={[styles.title, { color: theme.text }]}>
                Filter Delegations
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Filter by priority or assigned employee
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }}>
            <Text style={[styles.cardHeader, { color: theme.textSecondary }]}>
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
                { color: theme.textSecondary, marginTop: 10 },
              ]}
            >
              ASSIGNEE
            </Text>
            <View
              style={[
                styles.empScroll,
                { backgroundColor: theme.cardAlt, borderColor: theme.border },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.empItem,
                  assigneeFilter === 'ALL' && {
                    backgroundColor: 'rgba(249,115,22,0.16)',
                  },
                ]}
                onPress={() => onAssigneeChange('ALL')}
              >
                <Text style={[styles.empName, { color: theme.text }]}>
                  All Employees
                </Text>
                {assigneeFilter === 'ALL' ? (
                  <Feather name="check" size={14} color={Brand.orange} />
                ) : null}
              </TouchableOpacity>
              {activeEmps.map((emp) => {
                const active = assigneeFilter === emp.id;
                return (
                  <TouchableOpacity
                    key={`fa-${emp.id}`}
                    style={[
                      styles.empItem,
                      active && { backgroundColor: 'rgba(249,115,22,0.16)' },
                    ]}
                    onPress={() => onAssigneeChange(emp.id)}
                  >
                    <Text style={[styles.empName, { color: theme.text }]}>
                      {getEmployeeDisplayName(emp)}
                    </Text>
                    {active ? (
                      <Feather name="check" size={14} color={Brand.orange} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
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
        </View>
      </View>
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
});

