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
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useBottomSheetDismiss } from '../../../hooks/useBottomSheetDismiss';
import { Calendar } from '../../common/Calendar';
import { downloadFileToDevice } from '../../../utils/fileDownloadHelper';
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

  const [loadingAction, setLoadingAction] = useState(false);
  const [remarks, setRemarks] = useState('');

  // Resolved Sheet Template & Form Data state
  const [resolvedSheet, setResolvedSheet] = useState<DelegationSheet | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Calendar Picker state for DATE fields
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [activeDateFieldKey, setActiveDateFieldKey] = useState<string | null>(null);

  // Picked files state for FILE fields
  const [pickedFiles, setPickedFiles] = useState<
    Record<
      string,
      {
        uri: string;
        name: string;
        type?: string;
        size?: number;
      } | null
    >
  >({});

  // Proof of completion files
  const [proofFiles, setProofFiles] = useState<
    Array<{
      uri: string;
      name: string;
      type?: string;
      size?: number;
    }>
  >([]);

  // Return mode state (when verifier/assignor returns task for revision)
  const [isReturnMode, setIsReturnMode] = useState(false);
  const [returnFeedback, setReturnFeedback] = useState('');
  const [returnNewDueDate, setReturnNewDueDate] = useState('');

  // Subtasks local state
  const [subtasks, setSubtasks] = useState<DelegationSubtask[]>([]);
  const [currentCompletionAttachments, setCurrentCompletionAttachments] = useState<string[]>(
    task?.completionAttachments || []
  );

  useEffect(() => {
    if (task) {
      setRemarks('');
      setIsReturnMode(false);
      setReturnFeedback('');
      setReturnNewDueDate('');
      setSubtasks(task.subtasks || []);
      setProofFiles([]);

      if (task.completionAttachments) {
        setCurrentCompletionAttachments(
          Array.isArray(task.completionAttachments)
            ? task.completionAttachments
            : [task.completionAttachments]
        );
      } else {
        setCurrentCompletionAttachments([]);
      }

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
              if (fresh.completionAttachments) {
                setCurrentCompletionAttachments(
                  Array.isArray(fresh.completionAttachments)
                    ? fresh.completionAttachments
                    : [fresh.completionAttachments]
                );
              }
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

  const handlePickFileForField = async (fieldKey: string) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setPickedFiles((prev) => ({
          ...prev,
          [fieldKey]: {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || 'application/octet-stream',
            size: asset.size,
          },
        }));
        setFormData((prev) => ({ ...prev, [fieldKey]: asset.name }));
      }
    } catch {
      Alert.alert('File Picker', 'Unable to pick a document.');
    }
  };

  const handleRemoveFileForField = (fieldKey: string) => {
    setPickedFiles((prev) => {
      const copy = { ...prev };
      delete copy[fieldKey];
      return copy;
    });
    setFormData((prev) => {
      const copy = { ...prev };
      delete copy[fieldKey];
      return copy;
    });
  };

  const handlePickProofFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setProofFiles((prev) => [
          ...prev,
          {
            uri: asset.uri,
            name: asset.name,
            type: asset.mimeType || 'application/octet-stream',
            size: asset.size,
          },
        ]);
      }
    } catch {
      Alert.alert('File Picker', 'Unable to pick proof document.');
    }
  };

  const handleRemoveProofFile = (index: number) => {
    setProofFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const orangeIconColor = isDark ? Brand.lightOrange : Brand.darkOrange;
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

  const canEditSubtasks = Boolean(
    task &&
    task.status !== 'PENDING' &&
    task.status !== 'COMPLETED' &&
    task.status !== 'SUBMITTED'
  );

  // Proof requirement check
  const isProofRequired = Boolean(
    (task as any)?.requiresAttachment ||
    (task as any)?.requiresProof
  );

  // Proof upload available during active in-progress or returned task
  const canUploadProof = Boolean(
    task &&
    (task.status === 'IN_PROGRESS' || task.status === 'RETURNED')
  );

  // Authorized verifiers list
  const displayVerifiers = useMemo(() => {
    if (!task) return [];
    if (Array.isArray(task.verifiers) && task.verifiers.length > 0) {
      return task.verifiers;
    }
    return [];
  }, [task?.verifiers]);

  // Resolved completion attachments (safely parsed from array or JSON string)
  const resolvedCompletionAttachments = useMemo(() => {
    let rawList: any = currentCompletionAttachments;
    if (!rawList || (Array.isArray(rawList) && rawList.length === 0)) {
      rawList = task?.completionAttachments;
    }
    let list: string[] = [];
    if (Array.isArray(rawList)) {
      list = [...rawList];
    } else if (typeof rawList === 'string' && rawList.trim()) {
      try {
        const parsed = JSON.parse(rawList);
        if (Array.isArray(parsed)) list = parsed;
        else list = [rawList];
      } catch {
        list = [rawList];
      }
    }
    if (list.length === 0 && Array.isArray(task?.attachments) && task.attachments.length > 0) {
      list = [...task.attachments];
    }
    return list.filter((item) => typeof item === 'string' && item.trim().length > 0);
  }, [currentCompletionAttachments, task?.completionAttachments, task?.attachments]);

  // Downloading state
  const [downloadingIdx, setDownloadingIdx] = useState<number | 'all' | null>(null);

  const handleDownloadProofFile = async (fileUri: string, fileName?: string, index?: number) => {
    if (!fileUri) return;
    if (index !== undefined) setDownloadingIdx(index);
    try {
      const name =
        fileName ||
        fileUri.split('?')[0].split('/').pop()?.split('\\').pop() ||
        'Proof_Document';
      await downloadFileToDevice({
        urlOrPath: fileUri,
        fileName: name,
        apiUrl,
        token,
      });
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Unable to download document.');
    } finally {
      if (index !== undefined) setDownloadingIdx(null);
    }
  };

  const handleDownloadAllProofFiles = async () => {
    if (resolvedCompletionAttachments.length === 0) return;
    setDownloadingIdx('all');
    try {
      for (let i = 0; i < resolvedCompletionAttachments.length; i++) {
        const uri = resolvedCompletionAttachments[i];
        const name =
          uri.split('?')[0].split('/').pop()?.split('\\').pop() || `Proof_Doc_${i + 1}`;
        await downloadFileToDevice({
          urlOrPath: uri,
          fileName: name,
          apiUrl,
          token,
          showSuccessAlert: i === resolvedCompletionAttachments.length - 1,
        });
      }
    } catch (err: any) {
      Alert.alert('Download Error', err.message || 'Unable to download all files.');
    } finally {
      setDownloadingIdx(null);
    }
  };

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
    const skipped = subtasks.filter((s) => s.status === 'NOT_COMPLETED').length;
    const pending = subtasks.filter((s) => s.status === 'PENDING').length;
    return { total, completed, skipped, pending };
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

  const handleSubtaskRemarkChange = (subtaskId: string, remarkText: string) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subtaskId ? { ...s, remark: remarkText } : s))
    );
  };

  const handleSubtaskRemarkBlur = async (subtaskId: string) => {
    if (token && apiUrl && task) {
      try {
        await taskTabService.updateDelegationSubtasks(apiUrl, token, task.id, subtasks);
        onTaskUpdated({ ...task, subtasks });
      } catch (e) {
        console.warn('Failed to sync subtask remark in backend:', e);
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

      // Validate that all skipped subtasks have a mandatory remark
      const skippedWithoutRemark = subtasks.find(
        (s) => s.status === 'NOT_COMPLETED' && (!s.remark || !s.remark.trim())
      );
      if (skippedWithoutRemark) {
        Alert.alert(
          'Remark Required',
          `Please provide a mandatory remark explaining why "${skippedWithoutRemark.title}" was skipped.`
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

    // Validate proof of completion if required
    const hasExistingProof = resolvedCompletionAttachments.length > 0;
    const hasNewProof = proofFiles.length > 0;

    if (isProofRequired && !hasExistingProof && !hasNewProof) {
      Alert.alert(
        'Proof Required',
        'This task requires you to upload Proof of Completion documents before submitting.'
      );
      return;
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

      const pickedFileEntry = Object.values(pickedFiles).find(
        (f) => f !== null && f !== undefined
      );

      // Sync latest subtasks and remarks to backend
      if (token && apiUrl && subtasks && subtasks.length > 0) {
        try {
          await taskTabService.updateDelegationSubtasks(apiUrl, token, task.id, subtasks);
        } catch (e) {
          console.warn('Failed to update subtasks in backend before submission:', e);
        }
      }

      const updateRes = await taskTabService.updateDelegationStatus(
        apiUrl,
        token,
        task.id,
        nextStatus,
        customDataPayload,
        pickedFileEntry || null,
        proofFiles.length > 0 ? proofFiles : null
      );

      const serverTask = updateRes?.data || updateRes;
      const returnedAttachments = Array.isArray(serverTask?.completionAttachments)
        ? serverTask.completionAttachments
        : (task.completionAttachments || []);

      if (returnedAttachments && returnedAttachments.length > 0) {
        setCurrentCompletionAttachments(returnedAttachments);
      }

      const updated: DelegationTask = {
        ...task,
        ...(serverTask && typeof serverTask === 'object' && serverTask.id ? serverTask : {}),
        status: nextStatus,
        completedAt: nextStatus === 'COMPLETED' ? new Date().toISOString() : null,
        submittedAt: new Date().toISOString(),
        customData: customDataPayload,
        subtasks,
        completionAttachments: returnedAttachments,
      };

      onTaskUpdated(updated);
      closeWithAnimation();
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
      closeWithAnimation();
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
      closeWithAnimation();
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
      bg = isDark ? primaryAlpha(0.12) : Brand.orangeBg;
      color = isDark ? Brand.lightOrange : Brand.deepOrange;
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
      bg = isDark ? primaryAlpha(0.15) : Brand.orangeBorder;
      color = isDark ? Brand.lightOrange : Brand.deepOrange;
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
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={closeWithAnimation}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.backdropOverlay}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <Animated.View
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDark ? '#121212' : '#ffffff',
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.sheetHandle} />

          {/* Modal Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderBadges}>
              {renderPriorityBadge(task.priority)}
              {renderStatusBadge(task.status)}
            </View>
            <TouchableOpacity
              onPress={closeWithAnimation}
              style={[styles.closeIconBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
            >
              <Feather name="x" size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.modalBody}
            onScroll={handleScroll}
            onScrollEndDrag={handleScrollEndDrag}
            scrollEventThrottle={16}
          >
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
                      {subtaskStats.skipped > 0
                        ? `${subtaskStats.completed}/${subtaskStats.total} Done (${subtaskStats.skipped} Skipped)`
                        : `${subtaskStats.completed}/${subtaskStats.total} Completed`}
                    </Text>
                  )}
                </View>

                <View style={[styles.subtasksList, { borderColor: theme.border }]}>
                  {subtasks.map((sub, sIdx) => {
                    const isSubDone = sub.status === 'COMPLETED';
                    const isSubNotDone = sub.status === 'NOT_COMPLETED';
                    const isLast = sIdx === subtasks.length - 1;

                    return (
                      <View
                        key={sub.id || `sub-${sIdx}`}
                        style={[
                          styles.subtaskItemContainer,
                          !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.subtaskRow}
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
                                    ? Brand.lightOrange
                                    : Brand.deepOrange,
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

                        {/* SKIPPED SUBTASK MANDATORY REMARK */}
                        {isSubNotDone && (
                          <View
                            style={[
                              styles.subtaskRemarkWrapper,
                              {
                                backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
                                borderTopColor: isDark ? '#2e2e2e' : '#fee2e2',
                              },
                            ]}
                          >
                            <View style={styles.subtaskRemarkHeader}>
                              <Feather name="alert-circle" size={12} color="#ef4444" />
                              <Text style={[styles.subtaskRemarkLabel, { color: isDark ? '#f87171' : '#dc2626' }]}>
                                Reason for skipping <Text style={styles.requiredAsterisk}>*</Text>
                              </Text>
                            </View>

                            {canEditSubtasks ? (
                              <>
                                <TextInput
                                  style={[
                                    styles.subtaskRemarkInput,
                                    {
                                      backgroundColor: isDark ? '#222222' : '#ffffff',
                                      borderColor: !sub.remark || !sub.remark.trim() ? '#ef4444' : theme.border,
                                      color: theme.text,
                                    },
                                  ]}
                                  placeholder="Enter mandatory reason for skipping..."
                                  placeholderTextColor={theme.textMuted}
                                  value={sub.remark || ''}
                                  onChangeText={(text) => handleSubtaskRemarkChange(sub.id, text)}
                                  onBlur={() => handleSubtaskRemarkBlur(sub.id)}
                                  multiline
                                />
                                {(!sub.remark || !sub.remark.trim()) && (
                                  <Text style={styles.subtaskRemarkErrorText}>
                                    * Remark is mandatory when skipping this subtask
                                  </Text>
                                )}
                              </>
                            ) : (
                              <Text style={[styles.subtaskRemarkReadonlyText, { color: theme.text }]}>
                                {sub.remark || 'No remark provided'}
                              </Text>
                            )}
                          </View>
                        )}
                      </View>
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
                                setActiveDateFieldKey(field.key);
                                setShowCalendarModal(true);
                              }}
                              activeOpacity={0.7}
                            >
                              <Feather name="calendar" size={16} color={Brand.orange} />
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
                          <View style={styles.fileFieldContainer}>
                            {pickedFiles[field.key] || formData[field.key] ? (
                              <View
                                style={[
                                  styles.pickedFileBox,
                                  {
                                    backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                                    borderColor: isDark ? '#333333' : '#e2e8f0',
                                  },
                                ]}
                              >
                                <View style={styles.pickedFileInfo}>
                                  <View
                                    style={[
                                      styles.fileIconBadge,
                                      { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
                                    ]}
                                  >
                                    <Feather name="file-text" size={16} color={Brand.orange} />
                                  </View>
                                  <View style={styles.pickedFileTextWrap}>
                                    <Text
                                      style={[styles.pickedFileName, { color: theme.text }]}
                                      numberOfLines={1}
                                      ellipsizeMode="middle"
                                    >
                                      {pickedFiles[field.key]?.name || (formData[field.key] !== undefined && formData[field.key] !== null ? String(formData[field.key]) : '')}
                                    </Text>
                                    {typeof pickedFiles[field.key]?.size === 'number' && !isNaN(pickedFiles[field.key]!.size!) ? (
                                      <Text style={[styles.pickedFileSize, { color: theme.textSecondary }]}>
                                        {(pickedFiles[field.key]!.size! / 1024).toFixed(1)} KB
                                      </Text>
                                    ) : null}
                                  </View>
                                </View>
                                <TouchableOpacity
                                  style={styles.fileRemoveBtn}
                                  onPress={() => handleRemoveFileForField(field.key)}
                                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                  <Feather name="x-circle" size={18} color={isDark ? '#9ca3af' : '#64748b'} />
                                </TouchableOpacity>
                              </View>
                            ) : (
                              <TouchableOpacity
                                style={[
                                  styles.fileUploadBtn,
                                  {
                                    backgroundColor: isDark ? '#202020' : '#f8fafc',
                                    borderColor: isDark ? '#333333' : '#cbd5e1',
                                  },
                                ]}
                                onPress={() => handlePickFileForField(field.key)}
                                activeOpacity={0.7}
                              >
                                <View
                                  style={[
                                    styles.uploadIconCircle,
                                    { backgroundColor: isDark ? '#2a2a2a' : '#f1f5f9' },
                                  ]}
                                >
                                  <Feather name="upload-cloud" size={18} color={Brand.orange} />
                                </View>
                                <View style={styles.uploadTextContainer}>
                                  <Text style={[styles.fileUploadBtnText, { color: theme.text }]}>
                                    Tap to upload document
                                  </Text>
                                  <Text style={[styles.fileUploadSubText, { color: theme.textMuted }]}>
                                    PDF, image, doc or any file
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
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

            {/* AUTHORIZED VERIFIERS SECTION */}
            {task.requiresVerification && (
              <View
                style={[
                  styles.verifiersCard,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.verifiersHeader}>
                  <Text style={[styles.verifiersTitle, { color: theme.textSecondary }]}>
                    AUTHORIZED VERIFIERS
                  </Text>
                  <Text style={[styles.verifiersSub, { color: theme.textMuted }]}>
                    Can approve or return
                  </Text>
                </View>

                <View style={styles.verifiersBadgesWrap}>
                  {displayVerifiers.length > 0 ? (
                    displayVerifiers.map((v, i) => (
                      <View
                        key={v.id || `verifier-${i}`}
                        style={[
                          styles.verifierBadge,
                          {
                            backgroundColor: isDark ? '#262626' : '#ffffff',
                            borderColor: isDark ? '#3a3a3a' : '#e2e8f0',
                          },
                        ]}
                      >
                        <View style={[styles.verifierDot, { backgroundColor: '#a855f7' }]} />
                        <Text style={[styles.verifierBadgeText, { color: theme.text }]}>
                          {`${v.firstName || ''} ${v.lastName || ''}`.trim() || 'Verifier'}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <View
                      style={[
                        styles.verifierBadge,
                        {
                          backgroundColor: isDark ? '#262626' : '#ffffff',
                          borderColor: isDark ? '#3a3a3a' : '#e2e8f0',
                        },
                      ]}
                    >
                      <View style={[styles.verifierDot, { backgroundColor: '#3b82f6' }]} />
                      <Text style={[styles.verifierBadgeText, { color: theme.text }]}>
                        Assignor ({assignerName})
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* EXISTING PROOF OF COMPLETION DOCUMENTS */}
            {resolvedCompletionAttachments.length > 0 && (
              <View style={styles.sectionWrapper}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Proof of Completion Documents
                  </Text>
                  <View style={styles.proofHeaderActions}>
                    <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
                      {resolvedCompletionAttachments.length} document(s)
                    </Text>
                    {resolvedCompletionAttachments.length > 1 && (
                      <TouchableOpacity
                        style={[
                          styles.proofDownloadAllBtn,
                          {
                            borderColor: isDark ? '#3e3e3e' : '#e2e8f0',
                            backgroundColor: isDark ? '#222222' : '#f1f5f9',
                          },
                        ]}
                        onPress={handleDownloadAllProofFiles}
                        disabled={downloadingIdx !== null}
                        activeOpacity={0.7}
                      >
                        {downloadingIdx === 'all' ? (
                          <ActivityIndicator size="small" color={isDark ? '#ffffff' : '#000000'} />
                        ) : (
                          <>
                            <Feather name="download" size={13} color={isDark ? '#ffffff' : '#000000'} />
                            <Text style={[styles.proofDownloadAllText, { color: isDark ? '#ffffff' : '#000000' }]}>
                              Download All
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <View style={[styles.proofListCard, { borderColor: theme.border }]}>
                  {resolvedCompletionAttachments.map((fileUri, idx) => {
                    const fileName =
                      fileUri.split('?')[0].split('/').pop()?.split('\\').pop() ||
                      `Proof_Doc_${idx + 1}`;
                    const isDownloadingThis = downloadingIdx === idx;
                    return (
                      <View
                        key={`${fileUri}_${idx}`}
                        style={[
                          styles.proofFileRow,
                          idx < resolvedCompletionAttachments.length - 1 && {
                            borderBottomColor: theme.border,
                            borderBottomWidth: StyleSheet.hairlineWidth,
                          },
                        ]}
                      >
                        <View style={styles.proofFileInfo}>
                          <View
                            style={[
                              styles.proofDocIconBox,
                              { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : '#ecfdf5' },
                            ]}
                          >
                            <Feather name="file-text" size={15} color="#10b981" />
                          </View>
                          <Text
                            style={[styles.proofFileName, { color: theme.text }]}
                            numberOfLines={1}
                            ellipsizeMode="middle"
                          >
                            {fileName}
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={styles.proofDownloadBtn}
                          onPress={() => handleDownloadProofFile(fileUri, fileName, idx)}
                          disabled={downloadingIdx !== null}
                          activeOpacity={0.6}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityLabel="Download Document"
                        >
                          {isDownloadingThis ? (
                            <ActivityIndicator size="small" color={isDark ? '#ffffff' : '#000000'} />
                          ) : (
                            <Feather
                              name="download"
                              size={16}
                              color={isDark ? '#ffffff' : '#000000'}
                            />
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* UPLOAD PROOF OF COMPLETION (Available during active task completion) */}
            {canUploadProof && (
              <View
                style={[
                  styles.proofUploadSection,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.proofUploadHeader}>
                  <Text style={[styles.proofUploadTitle, { color: theme.text }]}>
                    Upload Proof of Completion{' '}
                    {isProofRequired ? (
                      <Text style={{ color: '#ef4444', fontWeight: 'bold' }}>* (Required)</Text>
                    ) : (
                      <Text style={{ color: theme.textMuted, fontWeight: 'normal', fontSize: 12 }}>
                        (Optional)
                      </Text>
                    )}
                  </Text>
                </View>

                {/* Choose Files Button */}
                <TouchableOpacity
                  style={[
                    styles.chooseFilesBtn,
                    {
                      backgroundColor: isDark ? '#2d2438' : '#f3e8ff',
                      borderColor: isDark ? '#581c87' : '#d8b4fe',
                    },
                  ]}
                  onPress={handlePickProofFile}
                  activeOpacity={0.7}
                >
                  <Feather name="upload-cloud" size={16} color={isDark ? '#c084fc' : '#7e22ce'} />
                  <Text style={[styles.chooseFilesBtnText, { color: isDark ? '#e9d5ff' : '#6b21a8' }]}>
                    Choose Files
                  </Text>
                </TouchableOpacity>

                {/* List of Picked Proof Files */}
                {proofFiles.length > 0 ? (
                  <View style={styles.proofFilesList}>
                    {proofFiles.map((file, idx) => (
                      <View
                        key={file.uri || idx}
                        style={[
                          styles.pickedProofCard,
                          {
                            backgroundColor: isDark ? '#222222' : '#ffffff',
                            borderColor: isDark ? '#333333' : '#e2e8f0',
                          },
                        ]}
                      >
                        <View style={styles.pickedProofLeft}>
                          <View
                            style={[
                              styles.proofDocIconBox,
                              { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff' },
                            ]}
                          >
                            <Feather name="file" size={14} color={isDark ? '#c084fc' : '#7e22ce'} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[styles.pickedProofName, { color: theme.text }]}
                              numberOfLines={1}
                              ellipsizeMode="middle"
                            >
                              {file.name || 'document'}
                            </Text>
                            {typeof file.size === 'number' && !isNaN(file.size) ? (
                              <Text style={[styles.pickedProofSize, { color: theme.textSecondary }]}>
                                {(file.size / 1024).toFixed(1)} KB
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.proofRemoveBtn}
                          onPress={() => handleRemoveProofFile(idx)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Feather name="x-circle" size={18} color={isDark ? '#9ca3af' : '#64748b'} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={[styles.noFileChosenText, { color: theme.textMuted }]}>
                    No file chosen
                  </Text>
                )}
              </View>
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
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg }]}>
                      <Feather name="clock" size={18} color={Brand.orange} />
                      <View style={styles.alertTextBox}>
                        <Text style={[styles.alertTitle, { color: isDark ? Brand.lightOrange : Brand.deepOrange }]}>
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
        </Animated.View>
      </View>

      {/* Calendar Picker Overlay (rendered as overlay inside parent modal, NOT nested <Modal> to prevent Android WindowManager crash) */}
      {showCalendarModal && (
        <View style={[StyleSheet.absoluteFill, styles.calendarModalOverlay]}>
          <TouchableOpacity
            style={styles.calendarModalBackdrop}
            activeOpacity={1}
            onPress={() => {
              setShowCalendarModal(false);
              setActiveDateFieldKey(null);
            }}
          />
          <View
            style={[
              styles.calendarModalCard,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff', borderColor: theme.border },
            ]}
          >
            <Calendar
              selectedDate={
                activeDateFieldKey && formData[activeDateFieldKey]
                  ? String(formData[activeDateFieldKey])
                  : new Date().toISOString().split('T')[0]
              }
              onSelectDate={(dateStr: string) => {
                if (activeDateFieldKey) {
                  setFormData((prev) => ({ ...prev, [activeDateFieldKey]: dateStr }));
                }
                setShowCalendarModal(false);
                setActiveDateFieldKey(null);
              }}
              onClose={() => {
                setShowCalendarModal(false);
                setActiveDateFieldKey(null);
              }}
              title="Select Date"
            />
          </View>
        </View>
      )}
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
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  subtaskItemContainer: {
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
  subtaskRemarkWrapper: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  subtaskRemarkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  subtaskRemarkLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  subtaskRemarkInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12.5,
    minHeight: 50,
    textAlignVertical: 'top',
  },
  subtaskRemarkErrorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: -2,
  },
  subtaskRemarkReadonlyText: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingLeft: 4,
    lineHeight: 16,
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
  calendarModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarModalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  calendarModalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fileFieldContainer: {
    marginTop: 2,
  },
  fileUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 12,
  },
  uploadIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTextContainer: {
    flex: 1,
  },
  fileUploadBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  fileUploadSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  pickedFileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  pickedFileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
    gap: 10,
  },
  fileIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickedFileTextWrap: {
    flex: 1,
  },
  pickedFileName: {
    fontSize: 13,
    fontWeight: '600',
  },
  pickedFileSize: {
    fontSize: 11,
    marginTop: 2,
  },
  fileRemoveBtn: {
    padding: 4,
  },
  verifiersCard: {
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  verifiersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  verifiersTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  verifiersSub: {
    fontSize: 11,
  },
  verifiersBadgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  verifierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  verifierDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  verifierBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  proofUploadSection: {
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  proofUploadHeader: {
    marginBottom: 10,
  },
  proofUploadTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  chooseFilesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  chooseFilesBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  noFileChosenText: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
  proofFilesList: {
    marginTop: 10,
    gap: 8,
  },
  pickedProofCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  pickedProofLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  pickedProofName: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  pickedProofSize: {
    fontSize: 10.5,
    marginTop: 1,
  },
  proofRemoveBtn: {
    padding: 4,
  },
  proofListCard: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 6,
  },
  proofFileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  proofFileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  proofDocIconBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proofFileName: {
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  proofDownloadBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proofHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  proofDownloadAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  proofDownloadAllText: {
    fontSize: 11,
    fontWeight: '600',
  },
});

