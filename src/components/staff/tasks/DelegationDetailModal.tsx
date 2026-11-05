import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  DelegationTask,
  DelegationSubtask,
  DelegationSheet,
  DelegationField,
  taskTabService,
  getEffectiveDueDate,
  parseHeaderData,
} from './taskTabService';

interface DelegationDetailModalProps {
  visible: boolean;
  onClose: () => void;
  task: DelegationTask | null;
  scope: 'received' | 'assigned' | 'all';
  currentUserId?: string;
  currentEmployeeId?: string;
  apiUrl: string;
  token: string | null;
  onTaskUpdated: (updatedTask: DelegationTask) => void;
}

export const DelegationDetailModal: React.FC<DelegationDetailModalProps> = ({
  visible,
  onClose,
  task,
  scope,
  currentUserId,
  currentEmployeeId,
  apiUrl,
  token,
  onTaskUpdated,
}) => {
  const { theme, isDark } = useTheme();

  const [loadingAction, setLoadingAction] = useState(false);
  const [remarks, setRemarks] = useState('');

  // Resolved Sheet Template & Form Data state
  const [resolvedSheet, setResolvedSheet] = useState<DelegationSheet | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Return mode state (when verifier/assignor returns task for revision)
  const [isReturnMode, setIsReturnMode] = useState(false);
  const [returnFeedback, setReturnFeedback] = useState('');
  const [returnNewDueDate, setReturnNewDueDate] = useState('');

  // Subtasks local state
  const [subtasks, setSubtasks] = useState<DelegationSubtask[]>([]);

  useEffect(() => {
    if (task) {
      setRemarks('');
      setIsReturnMode(false);
      setReturnFeedback('');
      setReturnNewDueDate('');
      setSubtasks(task.subtasks || []);

      const initialCustom = { ...(task.customData || {}) };
      delete initialCustom._subtasks;
      delete initialCustom.remarks;
      setFormData(initialCustom);

      // Check if task already has full sheet with fields
      if (task.sheet?.fields && task.sheet.fields.length > 0) {
        setResolvedSheet(task.sheet);
      } else {
        const targetSheetId = task.sheetId || task.sheet?.id;
        if (targetSheetId && token && apiUrl) {
          setLoadingSheet(true);
          taskTabService
            .getDelegationSheets(apiUrl, token)
            .then((sheets) => {
              if (Array.isArray(sheets)) {
                const found = sheets.find((s) => s.id === targetSheetId);
                if (found) setResolvedSheet(found);
              }
            })
            .catch((err) => {
              console.warn('Failed to resolve sheet:', err);
            })
            .finally(() => setLoadingSheet(false));
        } else {
          setResolvedSheet(null);
        }
      }

      // Fetch fresh details from backend
      if (task.id && token && apiUrl) {
        taskTabService
          .getDelegationById(apiUrl, token, task.id)
          .then((fresh) => {
            if (fresh) {
              if (fresh.customData) {
                const freshCustom = { ...fresh.customData };
                delete freshCustom._subtasks;
                delete freshCustom.remarks;
                setFormData((prev) => ({ ...freshCustom, ...prev }));
              }
              if (fresh.sheet?.fields && fresh.sheet.fields.length > 0) {
                setResolvedSheet(fresh.sheet);
              }
            }
          })
          .catch(() => {});
      }
    }
  }, [task?.id, apiUrl, token]);

  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const effectiveDueDateStr = task ? getEffectiveDueDate(task) : undefined;

  // Determine user relation to task
  const isAssignee = Boolean(
    task &&
      ((currentEmployeeId && (task.assigneeId === currentEmployeeId || task.assignee?.id === currentEmployeeId)) ||
        (currentUserId && (task.assignee?.userId === currentUserId || task.assigneeEmployeeId === currentUserId)))
  );

  const isAssignor = Boolean(
    task &&
      ((currentEmployeeId && (task.assignorId === currentEmployeeId || task.assignor?.id === currentEmployeeId)) ||
        (currentUserId &&
          (task.createdById === currentUserId ||
            task.assignor?.userId === currentUserId ||
            task.assignerEmployeeId === currentUserId)))
  );

  const isVerifier = Boolean(
    task &&
      (task.verifierIds?.includes(currentEmployeeId || '') ||
        task.verifiers?.some((v) => v.id === currentEmployeeId) ||
        isAssignor)
  );

  // Check if current user can accept this task
  const canAccept = Boolean(
    scope === 'received' ||
    isAssignee ||
    (!isAssignor && scope !== 'assigned')
  );

  // Resolved template sheet (with fields)
  const displaySheet: DelegationSheet | null =
    task?.sheet?.fields && task.sheet.fields.length > 0
      ? task.sheet
      : resolvedSheet || (task?.sheet as DelegationSheet) || null;

  // Editable when active inbox task in progress or returned
  const isFormEditable = Boolean(
    isAssignee && (task?.status === 'IN_PROGRESS' || task?.status === 'RETURNED')
  );

  // Return history parsing
  const latestReturn = useMemo(() => {
    if (!task || !task.returnHistory || !Array.isArray(task.returnHistory) || task.returnHistory.length === 0) {
      return null;
    }
    const sorted = [...task.returnHistory].sort(
      (a, b) => new Date(b.returnedAt).getTime() - new Date(a.returnedAt).getTime()
    );
    const item = sorted[0];
    const feedbackText =
      typeof item.feedback === 'object' && item.feedback !== null
        ? item.feedback.feedback || 'Please update task'
        : String(item.feedback || 'Please update task');
    const newDueDate =
      typeof item.feedback === 'object' && item.feedback !== null ? item.feedback.newDueDate : undefined;
    return {
      returnedAt: item.returnedAt,
      feedback: feedbackText,
      newDueDate,
    };
  }, [task]);

  // Due date formatting & overdue calculation
  const dueDateInfo = useMemo(() => {
    if (!task || !effectiveDueDateStr) return null;
    try {
      const due = new Date(effectiveDueDateStr);
      if (isNaN(due.getTime())) return { text: effectiveDueDateStr, isOverdue: false, isToday: false };

      const now = new Date();
      const isOverdue = due.getTime() < now.getTime() && task.status !== 'COMPLETED';
      const isToday =
        due.getFullYear() === now.getFullYear() &&
        due.getMonth() === now.getMonth() &&
        due.getDate() === now.getDate();

      const text = due.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      return { text, isOverdue, isToday };
    } catch {
      return { text: effectiveDueDateStr, isOverdue: false, isToday: false };
    }
  }, [effectiveDueDateStr, task?.status]);

  // Subtask progress
  const subtaskStats = useMemo(() => {
    if (!subtasks || subtasks.length === 0) return null;
    const total = subtasks.length;
    const completed = subtasks.filter((s) => s.status === 'COMPLETED').length;
    const pending = subtasks.filter((s) => s.status === 'PENDING').length;
    return { total, completed, pending };
  }, [subtasks]);

  // Handle toggling subtask status
  const handleToggleSubtask = async (subtaskId: string) => {
    if (!task) return;
    if (task.status === 'PENDING') {
      Alert.alert('Task Not Accepted', 'Please accept the task first before working on subtasks.');
      return;
    }
    if (task.status === 'COMPLETED' || task.status === 'SUBMITTED') {
      return;
    }
    const nextSubtasks = subtasks.map((s) => {
      if (s.id === subtaskId) {
        let nextStatus: DelegationSubtask['status'] = 'COMPLETED';
        if (s.status === 'COMPLETED') nextStatus = 'NOT_COMPLETED';
        else if (s.status === 'NOT_COMPLETED') nextStatus = 'PENDING';
        else nextStatus = 'COMPLETED';
        return { ...s, status: nextStatus };
      }
      return s;
    });

    setSubtasks(nextSubtasks);

    // Persist to backend if token & apiUrl are available
    if (token && apiUrl) {
      try {
        await taskTabService.updateDelegationSubtasks(apiUrl, token, task.id, nextSubtasks);
        onTaskUpdated({ ...task, subtasks: nextSubtasks });
      } catch (e) {
        console.warn('Failed to update subtask in backend:', e);
      }
    }
  };

  // Status transitions
  const handleAcceptTask = async () => {
    if (!task || !token || !apiUrl) return;
    setLoadingAction(true);
    try {
      await taskTabService.updateDelegationStatus(apiUrl, token, task.id, 'IN_PROGRESS');
      const updated: DelegationTask = { ...task, status: 'IN_PROGRESS' };
      onTaskUpdated(updated);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept task');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSubmitTask = async () => {
    if (!task || !token || !apiUrl) return;

    // Check if subtasks are all completed or not-completed
    if (subtasks && subtasks.length > 0) {
      const blankCount = subtasks.filter((s) => s.status === 'PENDING').length;
      if (blankCount > 0) {
        Alert.alert(
          'Incomplete Sub-tasks',
          `Cannot submit: ${blankCount} sub-task(s) are still pending. Please mark each sub-task as Complete or Not Complete before submission.`
        );
        return;
      }
    }

    // Validate required template fields
    if (displaySheet && Array.isArray(displaySheet.fields) && displaySheet.fields.length > 0) {
      for (const field of displaySheet.fields) {
        const isFieldMandatory = field.required ?? false;
        if (isFieldMandatory) {
          const val = formData[field.key];
          if (
            val === undefined ||
            val === null ||
            (typeof val === 'string' && val.trim() === '') ||
            (typeof val === 'number' && isNaN(val))
          ) {
            Alert.alert('Required Template Field', `Please fill out the required field: ${field.name}`);
            return;
          }
        }
      }
    }

    setLoadingAction(true);
    try {
      const nextStatus = task.requiresVerification ? 'SUBMITTED' : 'COMPLETED';
      const cleanFormData = { ...formData };
      delete cleanFormData._subtasks;
      delete cleanFormData.remarks;

      const customDataPayload = {
        ...(task.customData || {}),
        ...cleanFormData,
        remarks: remarks.trim() || undefined,
        _subtasks: subtasks,
      };

      await taskTabService.updateDelegationStatus(
        apiUrl,
        token,
        task.id,
        nextStatus,
        customDataPayload
      );

      const updated: DelegationTask = {
        ...task,
        status: nextStatus,
        completedAt: nextStatus === 'COMPLETED' ? new Date().toISOString() : null,
        submittedAt: new Date().toISOString(),
        customData: customDataPayload,
        subtasks,
      };

      onTaskUpdated(updated);
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit delegation');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleApprove = async () => {
    if (!task || !token || !apiUrl) return;
    setLoadingAction(true);
    try {
      await taskTabService.verifyDelegation(apiUrl, token, task.id, true, remarks);
      const updated: DelegationTask = {
        ...task,
        status: 'COMPLETED',
        completedAt: new Date().toISOString(),
      };
      onTaskUpdated(updated);
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to approve delegation');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReturn = async () => {
    if (!task) return;
    if (!returnFeedback.trim()) {
      Alert.alert('Feedback Required', 'Please provide revision feedback explaining what needs to be corrected.');
      return;
    }
    if (!token || !apiUrl) return;
    setLoadingAction(true);
    try {
      // Default new due date to tomorrow if not specified
      const due = returnNewDueDate || new Date(Date.now() + 86400000).toISOString();
      await taskTabService.verifyDelegation(apiUrl, token, task.id, false, returnFeedback, due);

      const updated: DelegationTask = {
        ...task,
        status: 'RETURNED',
        dueDate: due,
        returnHistory: [
          ...(task.returnHistory || []),
          {
            returnedAt: new Date().toISOString(),
            feedback: { feedback: returnFeedback, newDueDate: due },
          },
        ],
      };
      onTaskUpdated(updated);
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to return delegation');
    } finally {
      setLoadingAction(false);
    }
  };

  // Render Status Badge
  const renderStatusBadge = (status: string) => {
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;
    let label = status;

    if (status === 'COMPLETED') {
      bg = isDark ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7';
      color = isDark ? '#4ade80' : '#15803d';
      label = 'Completed';
    } else if (status === 'IN_PROGRESS') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      color = isDark ? '#60a5fa' : '#1d4ed8';
      label = 'In Progress';
    } else if (status === 'SUBMITTED') {
      bg = isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff';
      color = isDark ? '#c084fc' : '#7e22ce';
      label = 'Submitted (Review)';
    } else if (status === 'RETURNED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Returned';
    } else if (status === 'PENDING') {
      bg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
      color = isDark ? '#fb923c' : '#c2410c';
      label = 'Pending';
    }

    return (
      <View style={[styles.statusBadge, { backgroundColor: bg }]}>
        <Text style={[styles.statusBadgeText, { color }]}>{label}</Text>
      </View>
    );
  };

  const renderPriorityBadge = (priority: string) => {
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;

    if (priority === 'URGENT') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
    } else if (priority === 'HIGH') {
      bg = isDark ? 'rgba(249, 115, 22, 0.15)' : '#ffedd5';
      color = isDark ? '#fb923c' : '#c2410c';
    } else if (priority === 'MEDIUM') {
      bg = isDark ? 'rgba(234, 179, 8, 0.15)' : '#fef9c3';
      color = isDark ? '#facc15' : '#854d0e';
    } else if (priority === 'LOW') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      color = isDark ? '#60a5fa' : '#1d4ed8';
    }

    return (
      <View style={[styles.priorityBadge, { backgroundColor: bg }]}>
        <Text style={[styles.priorityBadgeText, { color }]}>{priority}</Text>
      </View>
    );
  };

  if (!visible || !task) return null;

  const assignerName = task.assignor
    ? `${task.assignor.firstName || ''} ${task.assignor.lastName || ''}`.trim() || task.assignor.username
    : task.assigner
    ? `${task.assigner.firstName || ''} ${task.assigner.lastName || ''}`.trim() || task.assigner.username
    : 'Manager';

  const assigneeName = task.assignee
    ? `${task.assignee.firstName || ''} ${task.assignee.lastName || ''}`.trim() || task.assignee.username
    : 'Assigned User';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.modalDismissArea} activeOpacity={1} onPress={onClose} />
        <View style={[styles.modalSheet, { backgroundColor: isDark ? '#121212' : '#ffffff', borderColor: theme.border }]}>
          <View style={styles.sheetHandle} />

          {/* Modal Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderBadges}>
              {renderPriorityBadge(task.priority)}
              {renderStatusBadge(task.status)}
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeIconBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
            {/* Title & Description */}
            <Text style={[styles.modalTitle, { color: theme.text }]}>{task.title}</Text>
            {task.description ? (
              <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>{task.description}</Text>
            ) : null}

            {/* RETURNED ALERT BANNER */}
            {task.status === 'RETURNED' && latestReturn && (
              <View style={[styles.alertBanner, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2' }]}>
                <Feather name="alert-triangle" size={18} color="#ef4444" style={styles.alertIcon} />
                <View style={styles.alertTextBox}>
                  <Text style={[styles.alertTitle, { color: isDark ? '#f87171' : '#b91c1c' }]}>
                    Returned for Revision
                  </Text>
                  <Text style={[styles.alertDesc, { color: isDark ? '#fca5a5' : '#991b1b' }]}>
                    {latestReturn.feedback}
                  </Text>
                  {latestReturn.newDueDate && (
                    <Text style={[styles.alertDate, { color: isDark ? '#f87171' : '#b91c1c' }]}>
                      {`New Due Date: ${new Date(latestReturn.newDueDate).toLocaleDateString()}`}
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* General Info Card */}
            <View style={[styles.infoList, { borderColor: theme.border }]}>
              {dueDateInfo && (
                <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Due Date</Text>
                  <View style={styles.dueDateBadgeWrapper}>
                    <Text
                      style={[
                        styles.infoValue,
                        { color: dueDateInfo.isOverdue ? '#ef4444' : theme.text },
                      ]}
                    >
                      {dueDateInfo.text}
                    </Text>
                    {dueDateInfo.isOverdue && (
                      <View style={styles.overdueTag}>
                        <Text style={styles.overdueTagText}>OVERDUE</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Delegated By</Text>
                <Text style={[styles.infoValue, { color: theme.text }]}>{assignerName}</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Assigned To</Text>
                <Text style={[styles.infoValue, { color: theme.text }]}>{assigneeName}</Text>
              </View>

              {task.sheet?.name ? (
                <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Sheet</Text>
                  <Text style={[styles.infoValue, { color: Brand.orange }]}>{task.sheet.name}</Text>
                </View>
              ) : null}

              <View style={[styles.infoRow, task.completedAt ? { borderBottomColor: theme.border } : null]}>
                <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Verification</Text>
                <Text style={[styles.infoValue, { color: task.requiresVerification ? Brand.orange : theme.textSecondary }]}>
                  {task.requiresVerification ? 'Verifier Sign-off Required' : 'Direct Completion'}
                </Text>
              </View>

              {task.completedAt ? (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Completed On</Text>
                  <Text style={[styles.infoValue, { color: '#22c55e' }]}>
                    {new Date(task.completedAt).toLocaleString()}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* SUBTASKS CHECKLIST SECTION */}
            {subtasks && subtasks.length > 0 && (
              <View style={styles.sectionWrapper}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Subtasks Checklist</Text>
                  {subtaskStats && (
                    <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
                      {`${subtaskStats.completed}/${subtaskStats.total} Completed`}
                    </Text>
                  )}
                </View>

                <View style={[styles.subtasksList, { borderColor: theme.border }]}>
                  {subtasks.map((sub, sIdx) => {
                    const isSubDone = sub.status === 'COMPLETED';
                    const isSubNotDone = sub.status === 'NOT_COMPLETED';
                    const isLast = sIdx === subtasks.length - 1;

                    return (
                      <TouchableOpacity
                        key={sub.id || `sub-${sIdx}`}
                        style={[
                          styles.subtaskRow,
                          !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                        ]}
                        activeOpacity={0.7}
                        onPress={() => handleToggleSubtask(sub.id)}
                      >
                        <View
                          style={[
                            styles.subCheck,
                            isSubDone
                              ? { backgroundColor: '#22c55e', borderColor: '#22c55e' }
                              : isSubNotDone
                              ? { backgroundColor: '#ef4444', borderColor: '#ef4444' }
                              : { borderColor: isDark ? '#444' : '#cbd5e1' },
                          ]}
                        >
                          {isSubDone && <Feather name="check" size={12} color="#ffffff" />}
                          {isSubNotDone && <Feather name="x" size={12} color="#ffffff" />}
                        </View>

                        <Text
                          style={[
                            styles.subtaskText,
                            { color: theme.text },
                            isSubDone && { textDecorationLine: 'line-through', color: theme.textMuted },
                          ]}
                        >
                          {sub.title}
                        </Text>

                        <View style={styles.subtaskStatusPill}>
                          <Text
                            style={[
                              styles.subtaskStatusText,
                              {
                                color: isSubDone
                                  ? '#22c55e'
                                  : isSubNotDone
                                  ? '#ef4444'
                                  : isDark
                                  ? '#fb923c'
                                  : '#c2410c',
                              },
                            ]}
                          >
                            {sub.status === 'COMPLETED'
                              ? 'Done'
                              : sub.status === 'NOT_COMPLETED'
                              ? 'Skipped'
                              : 'Pending'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TEMPLATE TASK FORM FIELDS */}
            {displaySheet && Array.isArray(displaySheet.fields) && displaySheet.fields.length > 0 ? (
              <View style={styles.sectionWrapper}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.templateTitleRow}>
                    <Feather name="layout" size={15} color={Brand.orange} />
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      {displaySheet.name || 'Task Form'}
                    </Text>
                  </View>
                  {isFormEditable ? (
                    <View style={[styles.statusPillBadge, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe' }]}>
                      <Text style={[styles.statusPillText, { color: isDark ? '#60a5fa' : '#1d4ed8' }]}>
                        Editable
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.statusPillBadge, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}>
                      <Text style={[styles.statusPillText, { color: theme.textSecondary }]}>
                        Read-only
                      </Text>
                    </View>
                  )}
                </View>

                {displaySheet.description ? (
                  <Text style={[styles.sheetDesc, { color: theme.textSecondary }]}>
                    {displaySheet.description}
                  </Text>
                ) : null}

                <View style={[styles.formCard, { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border }]}>
                  {displaySheet.fields.map((field, fIdx) => {
                    const isRequired = field.required ?? false;
                    const currentValue = formData[field.key] ?? '';
                    const isLast = fIdx === displaySheet.fields.length - 1;

                    // If NOT editable: Read-only presentation
                    if (!isFormEditable) {
                      return (
                        <View
                          key={field.key || `field-${fIdx}`}
                          style={[
                            styles.readOnlyFieldRow,
                            !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                          ]}
                        >
                          <View style={styles.fieldLabelRow}>
                            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                              {field.name}
                            </Text>
                            {isRequired && <Text style={styles.requiredAsterisk}>*</Text>}
                          </View>
                          <Text style={[styles.readOnlyFieldValue, { color: currentValue !== '' ? theme.text : theme.textMuted }]}>
                            {currentValue !== ''
                              ? typeof currentValue === 'object'
                                ? JSON.stringify(currentValue)
                                : String(currentValue)
                              : 'Not provided'}
                          </Text>
                        </View>
                      );
                    }

                    // If EDITABLE: Render interactive field controls
                    return (
                      <View
                        key={field.key || `field-${fIdx}`}
                        style={[
                          styles.editableFieldBlock,
                          !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                        ]}
                      >
                        <View style={styles.fieldLabelRow}>
                          <Text style={[styles.editableFieldLabel, { color: theme.text }]}>
                            {field.name}
                          </Text>
                          {isRequired && <Text style={styles.requiredAsterisk}>*</Text>}
                          <Text style={[styles.fieldTypeTag, { color: theme.textMuted }]}>
                            {field.type}
                          </Text>
                        </View>

                        {/* TEXT / TEXTAREA / DEFAULT */}
                        {(field.type === 'TEXT' || field.type === 'TEXTAREA' || !field.type) && (
                          <TextInput
                            style={[
                              styles.fieldInput,
                              {
                                backgroundColor: isDark ? '#202020' : '#ffffff',
                                borderColor: theme.border,
                                color: theme.text,
                              },
                              field.type === 'TEXTAREA' && styles.fieldTextArea,
                            ]}
                            placeholder={`Enter ${field.name}...`}
                            placeholderTextColor={theme.textMuted}
                            value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
                            onChangeText={(text) =>
                              setFormData((prev) => ({ ...prev, [field.key]: text }))
                            }
                            multiline={field.type === 'TEXTAREA'}
                            numberOfLines={field.type === 'TEXTAREA' ? 3 : 1}
                          />
                        )}

                        {/* NUMBER */}
                        {field.type === 'NUMBER' && (
                          <TextInput
                            style={[
                              styles.fieldInput,
                              {
                                backgroundColor: isDark ? '#202020' : '#ffffff',
                                borderColor: theme.border,
                                color: theme.text,
                              },
                            ]}
                            placeholder={`Enter ${field.name} number...`}
                            placeholderTextColor={theme.textMuted}
                            keyboardType="numeric"
                            value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
                            onChangeText={(text) => {
                              const numVal = text === '' ? '' : isNaN(Number(text)) ? text : Number(text);
                              setFormData((prev) => ({ ...prev, [field.key]: numVal }));
                            }}
                          />
                        )}

                        {/* DATE */}
                        {field.type === 'DATE' && (
                          <View style={styles.dateInputRow}>
                            <TextInput
                              style={[
                                styles.fieldInput,
                                {
                                  flex: 1,
                                  backgroundColor: isDark ? '#202020' : '#ffffff',
                                  borderColor: theme.border,
                                  color: theme.text,
                                },
                              ]}
                              placeholder="YYYY-MM-DD"
                              placeholderTextColor={theme.textMuted}
                              value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
                              onChangeText={(text) =>
                                setFormData((prev) => ({ ...prev, [field.key]: text }))
                              }
                            />
                            <TouchableOpacity
                              style={[styles.quickDateBtn, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]}
                              onPress={() => {
                                const todayStr = new Date().toISOString().split('T')[0];
                                setFormData((prev) => ({ ...prev, [field.key]: todayStr }));
                              }}
                            >
                              <Text style={[styles.quickDateText, { color: theme.text }]}>Today</Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {/* YES_NO / BOOLEAN */}
                        {(field.type === 'YES_NO' || field.type === 'BOOLEAN') && (
                          <View style={styles.segmentedRow}>
                            {(['YES', 'NO'] as const).map((opt) => {
                              const isSelected =
                                String(currentValue).toUpperCase() === opt ||
                                (opt === 'YES' && currentValue === true) ||
                                (opt === 'NO' && currentValue === false);
                              return (
                                <TouchableOpacity
                                  key={opt}
                                  style={[
                                    styles.segmentedBtn,
                                    {
                                      backgroundColor: isSelected
                                        ? Brand.orange
                                        : isDark
                                        ? '#202020'
                                        : '#ffffff',
                                      borderColor: isSelected ? Brand.orange : theme.border,
                                    },
                                  ]}
                                  onPress={() =>
                                    setFormData((prev) => ({ ...prev, [field.key]: opt }))
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.segmentedBtnText,
                                      { color: isSelected ? '#ffffff' : theme.text },
                                    ]}
                                  >
                                    {opt === 'YES' ? 'Yes' : 'No'}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}

                        {/* DROPDOWN */}
                        {field.type === 'DROPDOWN' && (
                          <View style={styles.optionsWrap}>
                            {Array.isArray(field.options) && field.options.length > 0 ? (
                              field.options.map((opt) => {
                                const isSelected = currentValue === opt;
                                return (
                                  <TouchableOpacity
                                    key={opt}
                                    style={[
                                      styles.optionChip,
                                      {
                                        backgroundColor: isSelected
                                          ? Brand.orange
                                          : isDark
                                          ? '#202020'
                                          : '#ffffff',
                                        borderColor: isSelected ? Brand.orange : theme.border,
                                      },
                                    ]}
                                    onPress={() =>
                                      setFormData((prev) => ({ ...prev, [field.key]: opt }))
                                    }
                                  >
                                    <Text
                                      style={[
                                        styles.optionChipText,
                                        { color: isSelected ? '#ffffff' : theme.text },
                                      ]}
                                    >
                                      {opt}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })
                            ) : (
                              <TextInput
                                style={[
                                  styles.fieldInput,
                                  {
                                    backgroundColor: isDark ? '#202020' : '#ffffff',
                                    borderColor: theme.border,
                                    color: theme.text,
                                  },
                                ]}
                                placeholder="Enter value..."
                                placeholderTextColor={theme.textMuted}
                                value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
                                onChangeText={(text) =>
                                  setFormData((prev) => ({ ...prev, [field.key]: text }))
                                }
                              />
                            )}
                          </View>
                        )}

                        {/* FILE */}
                        {field.type === 'FILE' && (
                          <View style={styles.fileInputBox}>
                            <TextInput
                              style={[
                                styles.fieldInput,
                                {
                                  flex: 1,
                                  backgroundColor: isDark ? '#202020' : '#ffffff',
                                  borderColor: theme.border,
                                  color: theme.text,
                                },
                              ]}
                              placeholder="Attachment note / URL / file ref..."
                              placeholderTextColor={theme.textMuted}
                              value={currentValue !== undefined && currentValue !== null ? String(currentValue) : ''}
                              onChangeText={(text) =>
                                setFormData((prev) => ({ ...prev, [field.key]: text }))
                              }
                            />
                            <View style={[styles.filePill, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]}>
                              <Feather name="paperclip" size={14} color={Brand.orange} />
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              /* LEGACY SHEET / CUSTOM DATA FIELDS FALLBACK */
              (() => {
                const customMap = parseHeaderData(task.customData);
                const entries = Object.entries(customMap).filter(([k]) => k !== '_subtasks' && k !== 'remarks');
                if (entries.length === 0) return null;

                return (
                  <View style={styles.sectionWrapper}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Sheet Data</Text>
                    <View style={[styles.infoList, { borderColor: theme.border }]}>
                      {entries.map(([k, val], i) => (
                        <View
                          key={k}
                          style={[
                            styles.infoRow,
                            i < entries.length - 1 ? { borderBottomColor: theme.border } : null,
                          ]}
                        >
                          <Text style={[styles.infoLabel, { color: theme.textSecondary, textTransform: 'capitalize' }]}>
                            {k}
                          </Text>
                          <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={2}>
                            {typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '')}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })()
            )}

            {/* REMARKS INPUT FOR SUBMISSION / VERIFICATION (Only shown once task is accepted/active) */}
            {task.status !== 'COMPLETED' && task.status !== 'PENDING' && !isReturnMode && (
              <View style={styles.inputSection}>
                <Text style={[styles.inputLabel, { color: theme.text }]}>
                  {task.status === 'SUBMITTED' ? 'Verification Notes' : 'Notes / Remarks'}
                </Text>
                <TextInput
                  style={[
                    styles.remarksInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder={
                    task.status === 'SUBMITTED'
                      ? 'Add approval notes (optional)...'
                      : 'Add completion notes or handoff remarks...'
                  }
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={3}
                  value={remarks}
                  onChangeText={setRemarks}
                />
              </View>
            )}

            {/* RETURN MODE FORM */}
            {isReturnMode && (
              <View style={[styles.returnBox, { borderColor: isDark ? '#451a1a' : '#fecaca' }]}>
                <Text style={[styles.returnTitle, { color: isDark ? '#f87171' : '#b91c1c' }]}>
                  Return for Corrections
                </Text>
                <Text style={[styles.returnSubtitle, { color: theme.textSecondary }]}>
                  Explain what needs to be fixed and set an updated deadline.
                </Text>

                <TextInput
                  style={[
                    styles.remarksInput,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: theme.border,
                      color: theme.text,
                      marginTop: 8,
                    },
                  ]}
                  placeholder="Specify feedback or revision instructions (required)..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={3}
                  value={returnFeedback}
                  onChangeText={setReturnFeedback}
                />

                <View style={styles.returnActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.secondaryBtn, { borderColor: theme.border }]}
                    onPress={() => setIsReturnMode(false)}
                    disabled={loadingAction}
                  >
                    <Text style={[styles.actionBtnText, { color: theme.text }]}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#ef4444' }]}
                    onPress={handleReturn}
                    disabled={loadingAction}
                  >
                    {loadingAction ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="rotate-ccw" size={15} color="#ffffff" />
                        <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Confirm Return</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* DYNAMIC ACTION BUTTONS */}
            {!isReturnMode && (
              <View style={styles.sheetActions}>
                {/* INBOX: PENDING -> Show ONLY Accept Task */}
                {task.status === 'PENDING' && (
                  canAccept ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.primaryBtn, { backgroundColor: Brand.orange }]}
                      onPress={handleAcceptTask}
                      disabled={loadingAction}
                      activeOpacity={0.8}
                    >
                      {loadingAction ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="check-circle" size={16} color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff', fontWeight: '700' }]}>
                            Accept Task
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed' }]}>
                      <Feather name="clock" size={18} color={Brand.orange} />
                      <View style={styles.alertTextBox}>
                        <Text style={[styles.alertTitle, { color: isDark ? '#fb923c' : '#c2410c' }]}>
                          Awaiting Acceptance
                        </Text>
                        <Text style={[styles.alertDesc, { color: isDark ? '#fed7aa' : '#9a3412' }]}>
                          Assigned to {assigneeName}. Waiting for them to accept the task.
                        </Text>
                      </View>
                    </View>
                  )
                )}

                {/* INBOX: IN_PROGRESS or RETURNED -> Submit for Review */}
                {(task.status === 'IN_PROGRESS' || task.status === 'RETURNED') && (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.primaryBtn, { backgroundColor: Brand.orange }]}
                    onPress={handleSubmitTask}
                    disabled={loadingAction}
                    activeOpacity={0.8}
                  >
                    {loadingAction ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="send" size={15} color="#ffffff" />
                        <Text style={[styles.actionBtnText, { color: '#ffffff', fontWeight: '700' }]}>
                          {task.requiresVerification ? 'Submit for Review' : 'Mark as Completed'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {/* SUBMITTED: VERIFIER / ASSIGNOR APPROVE OR RETURN */}
                {task.status === 'SUBMITTED' && (
                  <View style={styles.submittedContainer}>
                    {isVerifier ? (
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#ef4444' }]}
                          onPress={() => setIsReturnMode(true)}
                          disabled={loadingAction}
                        >
                          <Feather name="rotate-ccw" size={15} color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Return</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#22c55e' }]}
                          onPress={handleApprove}
                          disabled={loadingAction}
                        >
                          {loadingAction ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                          ) : (
                            <>
                              <Feather name="check-circle" size={15} color="#ffffff" />
                              <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>Approve</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#f3e8ff' }]}>
                        <Feather name="clock" size={18} color="#a855f7" />
                        <View style={styles.alertTextBox}>
                          <Text style={[styles.alertTitle, { color: isDark ? '#c084fc' : '#7e22ce' }]}>
                            Under Review
                          </Text>
                          <Text style={[styles.alertDesc, { color: isDark ? '#d8b4fe' : '#6b21a8' }]}>
                            This delegation has been submitted and is currently awaiting verifier review.
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {/* COMPLETED BANNER */}
                {task.status === 'COMPLETED' && (
                  <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : '#dcfce7' }]}>
                    <Feather name="check-circle" size={20} color="#22c55e" />
                    <View style={styles.alertTextBox}>
                      <Text style={[styles.alertTitle, { color: isDark ? '#4ade80' : '#15803d' }]}>
                        Delegation Completed
                      </Text>
                      <Text style={[styles.alertDesc, { color: isDark ? '#86efac' : '#166534' }]}>
                        This task has been fully executed, verified, and archived.
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#888888',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sheetHeaderBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 23,
    marginTop: 4,
  },
  modalDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  alertBanner: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    gap: 10,
    alignItems: 'flex-start',
  },
  alertIcon: {
    marginTop: 2,
  },
  alertTextBox: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  alertDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  alertDate: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  infoList: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  dueDateBadgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  overdueTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  overdueTagText: {
    color: '#ef4444',
    fontSize: 9,
    fontWeight: '800',
  },
  sectionWrapper: {
    marginTop: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  subtasksList: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  subCheck: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
  },
  subtaskStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  subtaskStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  inputSection: {
    marginTop: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  remarksInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
    minHeight: 65,
  },
  returnBox: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  returnTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  returnSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  returnActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  sheetActions: {
    marginTop: 20,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtn: {},
  secondaryBtn: {
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  submittedContainer: {},
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  templateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusPillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sheetDesc: {
    fontSize: 12,
    marginTop: -4,
    marginBottom: 8,
    lineHeight: 16,
  },
  formCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  readOnlyFieldRow: {
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  requiredAsterisk: {
    color: '#ef4444',
    fontWeight: 'bold',
    fontSize: 13,
  },
  readOnlyFieldValue: {
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '60%',
    textAlign: 'right',
  },
  editableFieldBlock: {
    paddingVertical: 10,
  },
  editableFieldLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  fieldTypeTag: {
    fontSize: 10,
    textTransform: 'uppercase',
    marginLeft: 'auto',
    fontWeight: '600',
  },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  fieldTextArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickDateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
  },
  quickDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentedBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  segmentedBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  optionChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fileInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filePill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

