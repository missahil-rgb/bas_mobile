import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  fmsService,
  FmsInstanceDetail,
  parseJsonSafely,
} from '../../../services/fmsService';

interface FmsViewModalProps {
  isOpen: boolean;
  taskId: string | null;
  instanceId?: string | null;
  apiUrl: string;
  token: string | null;
  onClose: () => void;
}

type TimelineStatus =
  | 'COMPLETED'
  | 'INPROGRESS'
  | 'PENDING'
  | 'SKIPPED'
  | 'REJECTED'
  | 'UPCOMING';

interface TimelineItem {
  id: string;
  type: 'TASK' | 'UPCOMING';
  step: any;
  task?: any;
  round: number;
  status: TimelineStatus;
  assigneeDisplay: string;
  assigneeId: string | null;
  decisionDisplay: string | null;
  actualDate?: string | null;
  plannedDate?: string | null;
}

interface FlowNode {
  id: string;
  stepName: string;
  status: string;
  round: number;
}

interface DynamicField {
  key: string;
  type?: string;
  label?: string;
  required?: boolean;
}

export const FmsViewModal: React.FC<FmsViewModalProps> = ({
  isOpen,
  taskId,
  instanceId,
  apiUrl,
  token,
  onClose,
}) => {
  const { theme, isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [instanceData, setInstanceData] = useState<FmsInstanceDetail | null>(null);

  const [flowGraph, setFlowGraph] = useState<FlowNode[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  // Document Viewer state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewTitle, setPreviewTitle] = useState('Document Preview');

  useEffect(() => {
    if (isOpen && (taskId || instanceId) && token && apiUrl) {
      loadFullTimeline(taskId, instanceId || undefined);
    } else {
      setTimeline([]);
      setFlowGraph([]);
      setInstanceData(null);
      setError(null);
      setExpandedItem(null);
      setPreviewOpen(false);
      setPreviewHtml('');
    }
  }, [isOpen, taskId, instanceId]);

  const getStepFields = (step: any): DynamicField[] => {
    const parsed = parseJsonSafely(step?.fields, []);
    return Array.isArray(parsed) ? parsed : [];
  };

  const getTaskFieldValue = (task: any, key: string) => {
    if (!task) return null;
    const output = parseJsonSafely(task.outputData, {});
    const draft = parseJsonSafely(task.draftData, {});

    if (
      output &&
      output[key] !== undefined &&
      output[key] !== null &&
      output[key] !== ''
    ) {
      return output[key];
    }
    if (
      draft &&
      draft[key] !== undefined &&
      draft[key] !== null &&
      draft[key] !== ''
    ) {
      return draft[key];
    }
    return null;
  };

  const formatFieldValue = (value: any, type?: string) => {
    if (value === null || value === undefined || value === '') return 'Not provided';
    const normalizedType = String(type || '').toUpperCase();

    if (normalizedType === 'DATE') {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString([], {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      }
    }

    if (normalizedType === 'DATETIME' || normalizedType === 'TIMESTAMP') {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString([], {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }

    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value, null, 2);

    return String(value);
  };

  const getGeneratedHtmlFromTask = (task?: any) => {
    if (!task) return null;
    const output = parseJsonSafely(task.outputData, {});
    return (
      output?.generatedHtml ||
      output?.html ||
      output?.documentHtml ||
      output?._generatedDocument?.html ||
      output?._generatedDocument?.content ||
      null
    );
  };

  const loadFullTimeline = async (tid: string | null, instId?: string | null) => {
    if (!token || !apiUrl) return;
    setLoading(true);
    setError(null);

    try {
      let targetInstanceId = instId;

      if (!targetInstanceId && tid) {
        const taskData = await fmsService.getTaskDetails(apiUrl, token, tid);
        const currentTask =
          (taskData as any)?.task || (taskData as any)?.data || taskData;
        targetInstanceId = currentTask?.instanceId || currentTask?.instance?.id;
      }

      if (!targetInstanceId) {
        throw new Error('Invalid Data: Missing Workflow Instance ID');
      }

      const instanceRes = await fmsService.getInstanceDetails(apiUrl, token, targetInstanceId);
      const instance = (instanceRes as any)?.data || instanceRes;
      setInstanceData(instance);

      const steps = instance.template?.steps || (instance as any).steps || [];
      const tasks = instance.tasks || [];

      if (steps.length === 0) {
        setError('Workflow steps definition is missing.');
        setTimeline([]);
        setFlowGraph([]);
        return;
      }

      let parsedHeaderData = instance.headerData;
      if (typeof parsedHeaderData === 'string') {
        try {
          parsedHeaderData = JSON.parse(parsedHeaderData);
        } catch {
          parsedHeaderData = {};
        }
      }

      // 1. Sort tasks chronologically by creation timestamp
      const sortedTasksForFlow = [...tasks].sort(
        (a: any, b: any) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

      // 2. Build Top Horizontal Execution Flow Graph
      const tempRoundTracker: Record<string, number> = {};
      const flowNodes: FlowNode[] = sortedTasksForFlow.map((task: any) => {
        const stepDef = steps.find(
          (s: any) => String(s.tempId) === String(task.stepTempId)
        );
        const sName = stepDef?.name || stepDef?.what || 'Step';
        tempRoundTracker[task.stepTempId] =
          (tempRoundTracker[task.stepTempId] || 0) + 1;

        let stat = 'PENDING';
        const rawStat = String(task.status || '').toUpperCase();
        if (task.actualDate) {
          if (rawStat.includes('REJECT') || rawStat.includes('CANCEL')) {
            stat = 'REJECTED';
          } else {
            stat = 'COMPLETED';
          }
        } else if (rawStat === 'IN_PROGRESS' || rawStat === 'INPROGRESS') {
          stat = 'INPROGRESS';
        } else if (rawStat === 'PENDING') {
          stat = 'PENDING';
        } else {
          stat = 'SKIPPED';
        }

        return {
          id: task.id,
          stepName: sName,
          status: stat,
          round: tempRoundTracker[task.stepTempId],
        };
      });
      setFlowGraph(flowNodes);

      // 3. Build Vertical Chronological Timeline
      const mergedTimeline: TimelineItem[] = [];
      const roundTracker: Record<string, number> = {};

      sortedTasksForFlow.forEach((task: any) => {
        const step = steps.find(
          (s: any) => String(s.tempId) === String(task.stepTempId)
        );
        if (!step) return;

        roundTracker[step.tempId] = (roundTracker[step.tempId] || 0) + 1;

        let status: TimelineStatus = 'PENDING';
        const rawStatus = String(task.status || '').toUpperCase();
        let decisionDisplay: string | null = null;

        if (task.actualDate) {
          if (rawStatus.includes('REJECT') || rawStatus.includes('CANCEL')) {
            status = 'REJECTED';
          } else {
            status = 'COMPLETED';
          }
        } else if (rawStatus === 'IN_PROGRESS' || rawStatus === 'INPROGRESS') {
          status = 'INPROGRESS';
        } else if (rawStatus === 'PENDING') {
          status = 'PENDING';
        } else if (
          rawStatus.includes('SKIP') ||
          rawStatus.includes('NOT') ||
          rawStatus === 'N/A'
        ) {
          status = 'SKIPPED';
        } else {
          status = 'COMPLETED';
        }

        if (
          rawStatus !== 'PENDING' &&
          rawStatus !== 'IN_PROGRESS' &&
          rawStatus !== 'INPROGRESS' &&
          rawStatus !== 'COMPLETED'
        ) {
          decisionDisplay = task.status;
        }

        let assigneeDisplay = 'Pending Assignment';
        let assigneeId: string | null = null;

        if (task.assigneeName && task.assigneeName !== 'Unknown') {
          assigneeDisplay = task.assigneeName;
        } else if (task.assignedTo) {
          assigneeId = task.assignedTo;
          const mapped =
            fmsService.getEmployeeMap()[task.assignedTo] ||
            fmsService.getEmployeeMap()[task.assignedTo.toLowerCase()];
          assigneeDisplay = mapped || task.assignedTo;
        } else if (
          step.assigneeHeaderKey &&
          parsedHeaderData?.[step.assigneeHeaderKey]
        ) {
          const rawAss = String(parsedHeaderData[step.assigneeHeaderKey]);
          const mapped =
            fmsService.getEmployeeMap()[rawAss] ||
            fmsService.getEmployeeMap()[rawAss.toLowerCase()];
          assigneeDisplay = mapped || rawAss;
        }

        mergedTimeline.push({
          id: task.id,
          type: 'TASK',
          step,
          task,
          round: roundTracker[step.tempId],
          status,
          assigneeDisplay,
          assigneeId,
          decisionDisplay,
          actualDate: task.actualDate,
          plannedDate: task.plannedDate,
        });
      });

      // 4. Map Upcoming (Unexecuted) Steps to append at bottom
      const upcomingSteps = steps.filter(
        (s: any) => !tasks.some((t: any) => String(t.stepTempId) === String(s.tempId))
      );
      upcomingSteps.sort(
        (a: any, b: any) => Number(a.order || 0) - Number(b.order || 0)
      );

      upcomingSteps.forEach((step: any) => {
        let assigneeDisplay = 'Pending Assignment';
        if (
          step.assigneeHeaderKey &&
          parsedHeaderData?.[step.assigneeHeaderKey]
        ) {
          const rawAss = String(parsedHeaderData[step.assigneeHeaderKey]);
          const mapped =
            fmsService.getEmployeeMap()[rawAss] ||
            fmsService.getEmployeeMap()[rawAss.toLowerCase()];
          assigneeDisplay = mapped || rawAss;
        }

        mergedTimeline.push({
          id: `upcoming-${step.tempId}`,
          type: 'UPCOMING',
          step,
          round: 1,
          status: 'UPCOMING',
          assigneeDisplay,
          assigneeId: null,
          decisionDisplay: null,
          actualDate: null,
          plannedDate: null,
        });
      });

      setTimeline(mergedTimeline);

      // Auto-expand active or latest executed step
      const activeItem = mergedTimeline.find(
        (t) => t.status === 'INPROGRESS' || t.status === 'PENDING'
      );
      if (activeItem) {
        setExpandedItem(activeItem.id);
      } else {
        const lastExecuted = [...mergedTimeline]
          .reverse()
          .find((t) => t.type === 'TASK');
        if (lastExecuted) setExpandedItem(lastExecuted.id);
      }
    } catch (err: any) {
      console.error('Timeline Load Error:', err);
      setError(err?.message || 'Unable to load workflow timeline.');
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = useMemo(() => {
    if (!instanceData || !instanceData.template?.steps) return 0;
    const steps = instanceData.template.steps;
    let completedCount = 0;

    steps.forEach((s: any) => {
      const tasksForStep =
        instanceData.tasks?.filter(
          (t: any) => String(t.stepTempId) === String(s.tempId)
        ) || [];
      if (tasksForStep.length > 0) {
        tasksForStep.sort(
          (a: any, b: any) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        const latest = tasksForStep[tasksForStep.length - 1];
        const stat = String(latest.status || '').toUpperCase();
        if (
          latest.actualDate ||
          stat.includes('SKIP') ||
          stat.includes('NOT') ||
          stat === 'N/A'
        ) {
          if (!stat.includes('REJECT') && !stat.includes('CANCEL')) {
            completedCount++;
          }
        }
      }
    });

    return Math.round((completedCount / steps.length) * 100);
  }, [instanceData]);

  const contextInfo = useMemo(() => {
    if (!instanceData) return null;
    let headerData: any = instanceData.headerData || {};
    if (typeof headerData === 'string') {
      try {
        headerData = JSON.parse(headerData);
      } catch {
        headerData = {};
      }
    }

    const key =
      Object.keys(headerData).find((k) =>
        ['client', 'clientname', 'company', 'department', 'dept', 'entity', 'person', 'project'].includes(
          k.toLowerCase()
        )
      ) || Object.keys(headerData)[0];

    if (!key) return null;
    const rawVal = String(headerData[key]);

    const isContact =
      key.toLowerCase().includes('contact') ||
      key.toLowerCase().includes('phone') ||
      key.toLowerCase().includes('mobile');
    if (isContact) {
      const isRawPhone = /^\+?[\d\s\-()]{7,20}$/.test(rawVal) && !/^[a-zA-Z]/.test(rawVal);
      if (isRawPhone) {
        return { label: key, value: rawVal };
      }
      const mappedContact =
        fmsService.getClientContactMap()[rawVal] ||
        fmsService.getClientContactMap()[rawVal.toLowerCase()] ||
        (headerData.clientId ? fmsService.getClientContactMap()[String(headerData.clientId)] : null) ||
        headerData['clientContact'] ||
        headerData['client_contact'] ||
        headerData['contact'] ||
        headerData['contactNumber'] ||
        headerData['phoneNumber'] ||
        null;
      if (mappedContact && String(mappedContact).trim() !== rawVal) {
        return { label: key, value: String(mappedContact) };
      }
    }

    const mappedClient =
      fmsService.getClientMap()[rawVal] ||
      fmsService.getClientMap()[rawVal.toLowerCase()] ||
      headerData['clientName'] ||
      headerData['client_name'] ||
      headerData['companyName'] ||
      headerData['company_name'];
    const mappedDept =
      fmsService.getDepartmentMap()[rawVal] ||
      fmsService.getDepartmentMap()[rawVal.toLowerCase()] ||
      headerData['departmentName'] ||
      headerData['department_name'] ||
      headerData['deptName'] ||
      headerData['dept_name'];
    const mappedEmp =
      fmsService.getEmployeeMap()[rawVal] ||
      fmsService.getEmployeeMap()[rawVal.toLowerCase()];

    let finalVal = mappedClient || mappedDept || mappedEmp || rawVal;
    if (finalVal.length > 14 && (/^cl[a-z0-9]+/i.test(finalVal) || /^cm[a-z0-9]+/i.test(finalVal))) {
      finalVal = 'Not provided';
    }

    return { label: key, value: finalVal };
  }, [instanceData]);

  const toggleItem = (id: string) => {
    setExpandedItem((prev) => (prev === id ? null : id));
  };

  if (!isOpen) return null;

  const workflowName = instanceData?.template?.name || 'Workflow Process Timeline';
  const progress = calculateProgress;

  const activeOrPendingItem =
    timeline.find((t) => t.status === 'INPROGRESS') ||
    timeline.find((t) => t.status === 'PENDING') ||
    null;

  const allCompleted =
    timeline.length > 0 &&
    timeline.every((t) => t.status === 'COMPLETED' || t.status === 'SKIPPED');

  const pendingWithDisplay = activeOrPendingItem
    ? activeOrPendingItem.assigneeDisplay
    : null;

  const headerContext = pendingWithDisplay
    ? { label: 'Pending With', value: pendingWithDisplay }
    : allCompleted
      ? { label: 'Status', value: 'Completed' }
      : contextInfo
        ? contextInfo
        : null;

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
        edges={['top', 'bottom']}
      >
        {/* 1. Header Banner matching bas_frontend */}
        <View style={styles.headerBanner}>
          <View style={styles.headerTopNav}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.headerBackBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="arrow-left" size={18} color="#ffffff" />
              <Text style={styles.headerBackBtnText}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeRoundBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <View style={styles.headerTopRow}>
            <View style={styles.headerLeftTitle}>
              <View style={styles.timelineBadge}>
                <MaterialCommunityIcons
                  name="history"
                  size={12}
                  color="#ffffff"
                />
                <Text style={styles.timelineBadgeText}>
                  CHRONOLOGICAL TIMELINE
                </Text>
              </View>

              <Text style={styles.bannerTitle} numberOfLines={1}>
                {workflowName}
              </Text>

              {headerContext && (
                <View style={styles.headerContextRow}>
                  <Text style={styles.headerContextLabel}>
                    {headerContext.label.toUpperCase()}:
                  </Text>
                  <Text style={styles.headerContextVal} numberOfLines={1}>
                    {headerContext.value}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Progress Bar Track */}
          <View style={styles.progressContainer}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressLabelText}>WORKFLOW PROGRESS</Text>
              <Text style={styles.progressPercentageText}>{progress}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressBarFill, { width: `${progress}%` }]}
              />
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>
              Loading workflow steps and execution graph...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Feather name="alert-triangle" size={32} color="#ef4444" />
            <Text style={[styles.errorText, { color: theme.text }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: Brand.orange }]}
              onPress={() => loadFullTimeline(taskId, instanceId || undefined)}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={[styles.scrollBody, { backgroundColor: isDark ? '#0b0b0b' : '#f8fafc' }]}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* 2. Visual Horizontal Execution Flow Graph */}
            {flowGraph.length > 0 && (
              <View
                style={[
                  styles.flowGraphSection,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.flowGraphHeader}>
                  <Feather name="activity" size={13} color={Brand.orange} />
                  <Text style={[styles.flowGraphTitle, { color: theme.textSecondary }]}>
                    EXECUTION FLOW GRAPH
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.flowNodesRow}
                >
                  {flowGraph.map((node, i) => {
                    const isCompleted = node.status === 'COMPLETED';
                    const isRejected = node.status === 'REJECTED';
                    const isActive =
                      node.status === 'INPROGRESS' || node.status === 'PENDING';

                    return (
                      <React.Fragment key={node.id}>
                        <View style={styles.nodeColumn}>
                          <View
                            style={[
                              styles.flowCircle,
                              isCompleted
                                ? styles.circleCompleted
                                : isRejected
                                  ? styles.circleRejected
                                  : isActive
                                    ? styles.circleActive
                                    : styles.circlePending,
                            ]}
                          >
                            {isActive ? (
                              <ActivityIndicator size="small" color="#ffffff" />
                            ) : node.round > 1 ? (
                              <Text style={styles.nodeRoundText}>{node.round}</Text>
                            ) : isCompleted ? (
                              <Feather name="check" size={14} color="#ffffff" />
                            ) : isRejected ? (
                              <Feather name="x" size={14} color="#ffffff" />
                            ) : (
                              <Feather name="circle" size={12} color="#94a3b8" />
                            )}
                          </View>

                          <View style={styles.nodeLabelBox}>
                            <Text
                              style={[styles.nodeStepName, { color: theme.text }]}
                              numberOfLines={1}
                            >
                              {node.stepName}
                            </Text>
                            {node.round > 1 && (
                              <View style={styles.nodeRoundPill}>
                                <Text style={styles.nodeRoundPillText}>
                                  Round {node.round}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>

                        {/* Arrow Connector to next node */}
                        {i < flowGraph.length - 1 && (
                          <View style={styles.arrowConnector}>
                            <View
                              style={[
                                styles.arrowLine,
                                {
                                  backgroundColor: isDark
                                    ? '#333333'
                                    : '#cbd5e1',
                                },
                              ]}
                            />
                            <Feather
                              name="arrow-right"
                              size={12}
                              color={isDark ? '#666666' : '#94a3b8'}
                            />
                          </View>
                        )}
                      </React.Fragment>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* 3. Chronological Vertical Timeline Section */}
            <View style={styles.timelineSection}>
              {/* Continuous vertical track line */}
              <View
                style={[
                  styles.verticalTrackLine,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              <View style={styles.timelineCardsList}>
                {timeline.map((item, index) => {
                  const isCompleted = item.status === 'COMPLETED';
                  const isRejected = item.status === 'REJECTED';
                  const isActive =
                    item.status === 'INPROGRESS' || item.status === 'PENDING';
                  const isUpcoming = item.status === 'UPCOMING';
                  const isExpanded = expandedItem === item.id;

                  const stepLabel =
                    item.step?.name?.trim() ||
                    `Step ${item.step?.order || index + 1}`;
                  const stepTitle =
                    item.step?.what?.trim() || item.task?.name || stepLabel;

                  const extraFields = getStepFields(item.step)
                    .map((field) => ({
                      ...field,
                      value: getTaskFieldValue(item.task, field.key),
                    }))
                    .filter(
                      (field) =>
                        ![
                          'generatedhtml',
                          'html',
                          'documenthtml',
                          '_generateddocument',
                        ].includes(String(field.key).toLowerCase()) &&
                        field.value !== null
                    );

                  const generatedHtml = getGeneratedHtmlFromTask(item.task);

                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.timelineRow,
                        isUpcoming && styles.upcomingRow,
                      ]}
                    >
                      {/* Left Track Node */}
                      <View style={styles.leftTrackCol}>
                        <View
                          style={[
                            styles.trackNodeCircle,
                            isCompleted
                              ? styles.circleCompleted
                              : isRejected
                                ? styles.circleRejected
                                : isActive
                                  ? styles.circleActive
                                  : styles.circlePending,
                          ]}
                        >
                          {isCompleted ? (
                            <Feather name="check" size={13} color="#ffffff" />
                          ) : isRejected ? (
                            <Feather name="x" size={13} color="#ffffff" />
                          ) : isActive ? (
                            <Feather name="play" size={11} color="#ffffff" />
                          ) : (
                            <Feather name="circle" size={10} color="#94a3b8" />
                          )}
                        </View>
                      </View>

                      {/* Step Card Content */}
                      <View
                        style={[
                          styles.timelineCard,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isActive
                              ? Brand.orange
                              : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.cardHeaderPressable}
                          onPress={() => toggleItem(item.id)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.cardHeaderLeft}>
                            <View style={styles.stepHeaderPills}>
                              <Text
                                style={[
                                  styles.stepOrderTag,
                                  {
                                    color: isActive
                                      ? Brand.orange
                                      : theme.textSecondary,
                                  },
                                ]}
                              >
                                {stepLabel}
                              </Text>

                              {item.round > 1 && (
                                <View style={styles.roundBadgeTag}>
                                  <MaterialCommunityIcons
                                    name="history"
                                    size={10}
                                    color="#6366f1"
                                  />
                                  <Text style={styles.roundBadgeTagText}>
                                    Round {item.round}
                                  </Text>
                                </View>
                              )}
                            </View>

                            <Text
                              style={[
                                styles.stepCardTitle,
                                { color: theme.text },
                              ]}
                            >
                              {stepTitle}
                            </Text>
                          </View>

                          <View style={styles.cardHeaderRight}>
                            <View
                              style={[
                                styles.statusBadgeTag,
                                isCompleted
                                  ? styles.badgeCompleted
                                  : isRejected
                                    ? styles.badgeRejected
                                    : isActive
                                      ? styles.badgeActive
                                      : styles.badgeUpcoming,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusBadgeText,
                                  isCompleted
                                    ? styles.textCompleted
                                    : isRejected
                                      ? styles.textRejected
                                      : isActive
                                        ? styles.textActive
                                        : styles.textUpcoming,
                                ]}
                              >
                                {isCompleted
                                  ? 'Completed'
                                  : isRejected
                                    ? item.decisionDisplay || 'Rejected'
                                    : isActive
                                      ? 'Active'
                                      : 'Upcoming'}
                              </Text>
                            </View>

                            <Feather
                              name={isExpanded ? 'chevron-up' : 'chevron-down'}
                              size={16}
                              color={theme.textMuted}
                            />
                          </View>
                        </TouchableOpacity>

                        {/* Expanded Step Details */}
                        {isExpanded && (
                          <View
                            style={[
                              styles.cardExpandedArea,
                              {
                                backgroundColor: isDark
                                  ? '#191919'
                                  : '#f8fafc',
                                borderTopColor: isDark ? '#262626' : '#f1f5f9',
                              },
                            ]}
                          >
                            {isUpcoming ? (
                              <Text
                                style={[
                                  styles.upcomingNotice,
                                  { color: theme.textMuted },
                                ]}
                              >
                                This step has not been reached yet in workflow execution.
                              </Text>
                            ) : (
                              <View style={styles.detailsContent}>
                                {/* Assignee & Date Grid */}
                                <View
                                  style={[
                                    styles.metaGridCard,
                                    {
                                      backgroundColor: isDark
                                        ? '#141414'
                                        : '#ffffff',
                                      borderColor: isDark
                                        ? '#262626'
                                        : '#e2e8f0',
                                    },
                                  ]}
                                >
                                  <View style={styles.metaGridCol}>
                                    <View style={styles.metaLabelRow}>
                                      <Feather
                                        name="user"
                                        size={11}
                                        color={theme.textMuted}
                                      />
                                      <Text
                                        style={[
                                          styles.metaGridLabel,
                                          { color: theme.textMuted },
                                        ]}
                                      >
                                        ASSIGNED TO
                                      </Text>
                                    </View>
                                    <Text
                                      style={[
                                        styles.metaGridVal,
                                        { color: theme.text },
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {item.assigneeDisplay}
                                    </Text>
                                  </View>

                                  <View style={styles.metaGridCol}>
                                    <View style={styles.metaLabelRow}>
                                      <Feather
                                        name="calendar"
                                        size={11}
                                        color={theme.textMuted}
                                      />
                                      <Text
                                        style={[
                                          styles.metaGridLabel,
                                          { color: theme.textMuted },
                                        ]}
                                      >
                                        {item.actualDate
                                          ? 'COMPLETED ON'
                                          : 'DUE / PLANNED'}
                                      </Text>
                                    </View>
                                    <Text
                                      style={[
                                        styles.metaGridVal,
                                        { color: theme.text },
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {item.actualDate
                                        ? new Date(
                                          item.actualDate
                                        ).toLocaleDateString([], {
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })
                                        : item.plannedDate
                                          ? new Date(
                                            item.plannedDate
                                          ).toLocaleDateString([], {
                                            month: 'short',
                                            day: 'numeric',
                                          })
                                          : 'Not set'}
                                    </Text>
                                  </View>
                                </View>

                                {/* Decision outcome choice */}
                                {item.decisionDisplay && (
                                  <View style={styles.decisionBanner}>
                                    <Feather
                                      name="git-commit"
                                      size={12}
                                      color="#6366f1"
                                    />
                                    <Text style={styles.decisionBannerText}>
                                      Outcome: {item.decisionDisplay.replace(/_/g, ' ')}
                                    </Text>
                                  </View>
                                )}

                                {/* Submitted Fields */}
                                {extraFields.length > 0 && (
                                  <View
                                    style={[
                                      styles.fieldsCard,
                                      {
                                        backgroundColor: isDark
                                          ? '#141414'
                                          : '#ffffff',
                                        borderColor: isDark
                                          ? '#262626'
                                          : '#e2e8f0',
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.fieldsSectionHeading,
                                        { color: theme.textMuted },
                                      ]}
                                    >
                                      SUBMITTED DATA
                                    </Text>
                                    {extraFields.map((field, fIdx) => (
                                      <View
                                        key={field.key || fIdx}
                                        style={[
                                          styles.fieldRow,
                                          fIdx > 0 && {
                                            borderTopWidth: 1,
                                            borderTopColor: isDark
                                              ? '#262626'
                                              : '#f1f5f9',
                                          },
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.fieldLabel,
                                            { color: theme.textSecondary },
                                          ]}
                                        >
                                          {field.label || field.key}:
                                        </Text>
                                        <Text
                                          style={[
                                            styles.fieldValue,
                                            { color: theme.text },
                                          ]}
                                        >
                                          {formatFieldValue(
                                            field.value,
                                            field.type
                                          )}
                                        </Text>
                                      </View>
                                    ))}
                                  </View>
                                )}

                                {/* Generated Document Preview Button */}
                                {generatedHtml && (
                                  <TouchableOpacity
                                    style={styles.previewDocBtn}
                                    onPress={() => {
                                      setPreviewHtml(generatedHtml);
                                      setPreviewTitle(stepTitle);
                                      setPreviewOpen(true);
                                    }}
                                  >
                                    <Feather
                                      name="file-text"
                                      size={13}
                                      color="#ffffff"
                                    />
                                    <Text style={styles.previewDocBtnText}>
                                      Preview Generated Document
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            )}
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Bottom Back Button - Commented out */}

              <View style={styles.bottomBackWrapper}>
                <TouchableOpacity
                  style={[
                    styles.bottomBackBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Feather name="arrow-left" size={16} color={Brand.orange} />
                  <Text
                    style={[
                      styles.bottomBackBtnText,
                      { color: isDark ? '#f1f5f9' : '#0f172a' },
                    ]}
                  >
                    Back to Tasks
                  </Text>
                </TouchableOpacity>
              </View>

            </View>
          </ScrollView>
        )}

        {/* 4. Full Document Preview Modal */}
        <Modal
          visible={previewOpen}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setPreviewOpen(false)}
        >
          <SafeAreaView
            style={[
              styles.safeArea,
              { backgroundColor: isDark ? '#000000' : '#ffffff' },
            ]}
          >
            <View
              style={[
                styles.previewModalHeader,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderBottomColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <Text
                style={[styles.previewModalTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                {previewTitle}
              </Text>
              <TouchableOpacity
                onPress={() => setPreviewOpen(false)}
                style={styles.previewCloseBtn}
              >
                <Feather name="x" size={20} color={theme.text} />
              </TouchableOpacity>
            </View>

            <WebView
              originWhitelist={['*']}
              source={{ html: previewHtml }}
              style={styles.webView}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerBanner: {
    backgroundColor: Brand.darkOrange,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
  },
  headerTopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 14,
  },
  headerBackBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeftTitle: {
    flex: 1,
    paddingRight: 10,
  },
  timelineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  timelineBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bannerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  headerContextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  headerContextLabel: {
    color: '#fed7aa',
    fontSize: 10,
    fontWeight: '800',
  },
  headerContextVal: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
  },
  closeRoundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    marginTop: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressLabelText: {
    color: '#fed7aa',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  progressPercentageText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  progressTrack: {
    height: 5,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 3,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  errorText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  flowGraphSection: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  flowGraphHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  flowGraphTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  flowNodesRow: {
    alignItems: 'flex-start',
    gap: 4,
    paddingBottom: 4,
  },
  nodeColumn: {
    alignItems: 'center',
    width: 68,
  },
  flowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  circleCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#a7f3d0',
  },
  circleRejected: {
    backgroundColor: '#ef4444',
    borderColor: '#fecaca',
  },
  circleActive: {
    backgroundColor: Brand.orange,
    borderColor: '#fed7aa',
  },
  circlePending: {
    backgroundColor: '#f1f5f9',
    borderColor: '#cbd5e1',
  },
  nodeRoundText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
  nodeLabelBox: {
    alignItems: 'center',
    width: '100%',
  },
  nodeStepName: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  nodeRoundPill: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2,
  },
  nodeRoundPillText: {
    color: '#4f46e5',
    fontSize: 8,
    fontWeight: '800',
  },
  arrowConnector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    width: 24,
    justifyContent: 'center',
  },
  arrowLine: {
    width: 10,
    height: 1.5,
  },
  timelineSection: {
    position: 'relative',
  },
  verticalTrackLine: {
    position: 'absolute',
    left: 17,
    top: 14,
    bottom: 14,
    width: 2,
    zIndex: 0,
  },
  timelineCardsList: {
    gap: 12,
    zIndex: 1,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  upcomingRow: {
    opacity: 0.6,
  },
  leftTrackCol: {
    width: 34,
    alignItems: 'center',
    paddingTop: 8,
  },
  trackNodeCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  timelineCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 5,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  cardHeaderPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    gap: 8,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  stepHeaderPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  stepOrderTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  roundBadgeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  roundBadgeTagText: {
    color: '#4f46e5',
    fontSize: 9,
    fontWeight: '800',
  },
  stepCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadgeTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  badgeCompleted: {
    backgroundColor: '#dcfce7',
  },
  textCompleted: {
    color: '#15803d',
  },
  badgeRejected: {
    backgroundColor: '#fee2e2',
  },
  textRejected: {
    color: '#b91c1c',
  },
  badgeActive: {
    backgroundColor: Brand.orangeBg,
  },
  textActive: {
    color: Brand.deepOrange,
  },
  badgeUpcoming: {
    backgroundColor: '#f1f5f9',
  },
  textUpcoming: {
    color: '#64748b',
  },
  cardExpandedArea: {
    padding: 12,
    borderTopWidth: 1,
  },
  upcomingNotice: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 8,
  },
  detailsContent: {
    gap: 10,
  },
  metaGridCard: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  metaGridCol: {
    flex: 1,
  },
  metaLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  metaGridLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaGridVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  decisionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(99,102,241,0.1)',
    padding: 8,
    borderRadius: 8,
  },
  decisionBannerText: {
    color: '#4f46e5',
    fontSize: 11,
    fontWeight: '700',
  },
  fieldsCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  fieldsSectionHeading: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  fieldValue: {
    fontSize: 11,
    fontWeight: '800',
    flex: 1.2,
    textAlign: 'right',
  },
  previewDocBtn: {
    backgroundColor: Brand.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  previewDocBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  previewModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  previewModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  previewCloseBtn: {
    padding: 6,
  },
  webView: {
    flex: 1,
  },
  bottomBackWrapper: {
    marginTop: 20,
    marginBottom: 36,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  bottomBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    width: '100%',
    maxWidth: 280,
  },
  bottomBackBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
