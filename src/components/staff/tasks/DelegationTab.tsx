import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../context/AuthContext';
import { useTabBarScroll } from '../../../context/TabBarScrollContext';
import { SkeletonLoader, DateRangeCalendar, DateRange } from '../../common';
import {
  DelegationTask,
  taskTabService,
  getEffectiveDueDate,
} from './taskTabService';
import { DelegationDetailModal } from './DelegationDetailModal';
import { CreateDelegationModal } from './CreateDelegationModal';

interface DelegationTabProps {
  search: string;
  apiUrl: string;
  token: string | null;
  onCountsChange?: (counts: { total: number; pending: number; inProgress: number; completed: number }) => void;
}

type ScopeType = 'received' | 'assigned' | 'all';
type StatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'RETURNED' | 'OVERDUE' | 'COMPLETED';

export const DelegationTab: React.FC<DelegationTabProps> = ({
  search,
  apiUrl,
  token,
  onCountsChange,
}) => {
  const { theme, isDark } = useTheme();
  const { user, hasCapability } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const canCreateDelegation = useMemo(
    () => hasCapability('create_delegation'),
    [hasCapability]
  );

  const currentUserId = user?.id || (user as any)?.userId;
  const currentEmployeeId = user?.employeeId || user?.employee?.id;

  const [scope, setScope] = useState<ScopeType>('received');
  // Strict empty array - NO dummy data
  const [tasks, setTasks] = useState<DelegationTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Sheet templates lookup map
  const [sheetsMap, setSheetsMap] = useState<Record<string, string>>({});

  // Date Range Filter
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [showDateRangeModal, setShowDateRangeModal] = useState<boolean>(false);

  // Modals
  const [selectedTask, setSelectedTask] = useState<DelegationTask | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Professional Orange Accent Tokens
  const orangeIconColor = isDark ? Brand.lightOrange : Brand.darkOrange;
  const pillBg = isDark ? primaryAlpha(0.10) : Brand.orangeBg;

  const fetchDelegations = useCallback(async (isRefresh = false) => {
    if (!token || !apiUrl) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const data = await taskTabService.getDelegations(apiUrl, token, scope);
      setTasks(data);
    } catch (e) {
      console.warn('Error fetching delegations:', e);
      setTasks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token, scope]);

  useEffect(() => {
    fetchDelegations();
  }, [fetchDelegations]);

  // Load available sheet templates for name resolution
  useEffect(() => {
    if (token && apiUrl) {
      taskTabService
        .getDelegationSheets(apiUrl, token)
        .then((list) => {
          if (Array.isArray(list)) {
            const map: Record<string, string> = {};
            list.forEach((s) => {
              if (s.id && s.name) map[s.id] = s.name;
            });
            setSheetsMap(map);
          }
        })
        .catch(() => {});
    }
  }, [apiUrl, token]);

  // Active tasks only: exclude COMPLETED and CANCELLED
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'CANCELLED';
    });
  }, [tasks]);

  // Update parent count badges
  useEffect(() => {
    if (onCountsChange) {
      const total = activeTasks.length;
      const pending = activeTasks.filter((t) => t.status === 'PENDING' || t.status === 'RETURNED').length;
      const inProgress = activeTasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'SUBMITTED').length;
      const completed = tasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length;
      onCountsChange({ total, pending, inProgress, completed });
    }
  }, [activeTasks, tasks, onCountsChange]);

  const onRefresh = useCallback(() => {
    fetchDelegations(true);
  }, [fetchDelegations]);

  const handleTaskUpdated = (updatedTask: DelegationTask) => {
    setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)));
    setSelectedTask(updatedTask);
  };

  const handleNewDelegationCreated = (newDelegation: DelegationTask) => {
    setTasks((prev) => [newDelegation, ...prev]);
  };

  // State & handler for quick accept on card
  const [acceptingTaskId, setAcceptingTaskId] = useState<string | null>(null);

  const canAcceptTask = (task: DelegationTask) => {
    if (task.status !== 'PENDING') return false;
    if (scope === 'received') return true;
    if (scope === 'assigned') return false;
    // For 'all' scope: user must be assignee (or unassigned/self)
    const isAssignee = Boolean(
      (currentEmployeeId && (task.assigneeId === currentEmployeeId || task.assignee?.id === currentEmployeeId)) ||
      (currentUserId && (task.assignee?.userId === currentUserId || task.assigneeEmployeeId === currentUserId))
    );
    return isAssignee || !task.assignorId;
  };

  const handleQuickAccept = async (task: DelegationTask) => {
    if (!token || !apiUrl) return;
    setAcceptingTaskId(task.id);
    try {
      await taskTabService.updateDelegationStatus(apiUrl, token, task.id, 'IN_PROGRESS');
      const updated: DelegationTask = { ...task, status: 'IN_PROGRESS' };
      handleTaskUpdated(updated);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept task');
    } finally {
      setAcceptingTaskId(null);
    }
  };

  // Helper: check if a task is overdue
  const checkIsOverdue = (task: DelegationTask): boolean => {
    if (task.status === 'COMPLETED' || task.status === 'CANCELLED') return false;
    const dueStr = getEffectiveDueDate(task);
    if (!dueStr) return false;
    const due = new Date(dueStr);
    return !isNaN(due.getTime()) && due.getTime() < Date.now();
  };

  // Filter & Search: Only show active tasks (exclude COMPLETED & CANCELLED) unless COMPLETED filter is selected
  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceTasks = statusFilter === 'COMPLETED' ? tasks : activeTasks;
    return sourceTasks.filter((t) => {
      // Date Range Filter
      if (dateRange && dateRange.startDate && dateRange.endDate) {
        const effectiveDue = getEffectiveDueDate(t);
        const candidateDates: string[] = [
          effectiveDue,
          t.dueDate,
          t.startDate,
          t.createdAt,
          t.completedAt,
          t.submittedAt,
          t.acceptedAt,
        ]
          .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
          .map((d: string) => (d.includes('T') ? d.split('T')[0] : d));

        if (candidateDates.length > 0) {
          const inRange = candidateDates.some(
            (d) => d >= dateRange.startDate && d <= dateRange.endDate
          );
          if (!inRange) return false;
        }
      }

      const title = t.title?.toLowerCase() || '';
      const desc = t.description?.toLowerCase() || '';
      const assigner = `${t.assignor?.firstName || ''} ${t.assignor?.lastName || ''} ${t.assigner?.firstName || ''} ${t.assigner?.lastName || ''}`.toLowerCase();
      const assignee = `${t.assignee?.firstName || ''} ${t.assignee?.lastName || ''}`.toLowerCase();
      const sheet = t.sheet?.name?.toLowerCase() || '';

      const matchSearch =
        !q ||
        title.includes(q) ||
        desc.includes(q) ||
        assigner.includes(q) ||
        assignee.includes(q) ||
        sheet.includes(q);

      if (!matchSearch) return false;

      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'OVERDUE') return checkIsOverdue(t);
      return (t.status || '').toUpperCase() === statusFilter;
    });
  }, [tasks, activeTasks, search, statusFilter, dateRange]);

  // Counts for active filter pills
  const statusCounts = useMemo(() => {
    const sourceTasks = dateRange && dateRange.startDate && dateRange.endDate
      ? tasks.filter((t) => {
          const effectiveDue = getEffectiveDueDate(t);
          const candidateDates: string[] = [
            effectiveDue,
            t.dueDate,
            t.startDate,
            t.createdAt,
            t.completedAt,
            t.submittedAt,
            t.acceptedAt,
          ]
            .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
            .map((d: string) => (d.includes('T') ? d.split('T')[0] : d));

          return candidateDates.some(
            (d) => d >= dateRange.startDate && d <= dateRange.endDate
          );
        })
      : tasks;

    const baseActive = sourceTasks.filter((t) => {
      const s = (t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'CANCELLED';
    });

    return {
      ALL: baseActive.length,
      PENDING: baseActive.filter((t) => (t.status || '').toUpperCase() === 'PENDING').length,
      IN_PROGRESS: baseActive.filter((t) => (t.status || '').toUpperCase() === 'IN_PROGRESS').length,
      SUBMITTED: baseActive.filter((t) => (t.status || '').toUpperCase() === 'SUBMITTED').length,
      RETURNED: baseActive.filter((t) => (t.status || '').toUpperCase() === 'RETURNED').length,
      OVERDUE: baseActive.filter((t) => checkIsOverdue(t)).length,
      COMPLETED: sourceTasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length,
    };
  }, [tasks, dateRange]);

  const formatDueDateDisplay = (task: DelegationTask) => {
    const dueStr = getEffectiveDueDate(task);
    if (!dueStr) return null;
    try {
      const d = new Date(dueStr);
      if (isNaN(d.getTime())) return dueStr;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dueStr;
    }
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

  const renderStatusBadge = (task: DelegationTask) => {
    const isOverdue = checkIsOverdue(task);
    const status = task.status;
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;
    let label: string = status;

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
      label = 'Review';
    } else if (status === 'RETURNED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Returned';
    } else if (isOverdue) {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Overdue';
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

  const hasDateRange = !!dateRange && !!dateRange.startDate && !!dateRange.endDate;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Scope Selector: Received / Assign + In-line Calendar Icon Filter + New Delegation Action */}
      <View style={[styles.topActionBar, { backgroundColor: isDark ? '#000000' : '#ffffff', borderBottomColor: theme.border }]}>
        <View style={[styles.scopeSegment, { backgroundColor: isDark ? '#141414' : '#f1f5f9' }]}>
          {(
            [
              { id: 'received', label: 'Received' },
              { id: 'assigned', label: 'Assign' },
            ] as const
          ).map((item) => {
            const isSelected = scope === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => setScope(item.id)}
                style={[
                  styles.scopeButton,
                  isSelected && {
                    backgroundColor: isDark ? '#262626' : '#ffffff',
                    shadowColor: '#000',
                    shadowOpacity: isDark ? 0.3 : 0.05,
                    shadowRadius: 2,
                    elevation: 1,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.scopeButtonText,
                    { color: isSelected ? (isDark ? '#ffffff' : Brand.orange) : theme.textSecondary },
                    isSelected && { fontWeight: '700' },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* In-line Calendar Icon Filter Button */}
        <TouchableOpacity
          style={[
            styles.calendarIconBtn,
            hasDateRange && styles.calendarIconBtnActive,
            {
              backgroundColor: hasDateRange
                ? isDark
                  ? primaryAlpha(0.18)
                  : Brand.orangeBg
                : isDark
                  ? '#141414'
                  : '#f1f5f9',
              borderColor: hasDateRange ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => setShowDateRangeModal(true)}
          activeOpacity={0.75}
          accessibilityLabel="Filter by date range"
        >
          <Feather
            name="calendar"
            size={16}
            color={hasDateRange ? Brand.orange : theme.textSecondary}
          />
          {hasDateRange && <View style={styles.activeDot} />}
        </TouchableOpacity>

        {/* New Delegation Button (Only shown if assigned role has capability 'create_delegation') */}
        {canCreateDelegation && (
          <TouchableOpacity
            style={[styles.newDelegationBtn, { backgroundColor: Brand.orange }]}
            onPress={() => setIsCreateModalOpen(true)}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={15} color="#ffffff" />
            <Text style={styles.newDelegationBtnText}>New</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Active Date Range Tag Chip (Shown only when date range filter is active) */}
      {hasDateRange && (
        <View style={styles.activeDateTagRow}>
          <View
            style={[
              styles.activeDateTag,
              {
                backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
          >
            <Feather name="calendar" size={11} color={Brand.orange} />
            <Text style={[styles.activeDateTagText, { color: Brand.orange }]}>
              {`${dateRange?.startDate}  →  ${dateRange?.endDate}`}
            </Text>
            <TouchableOpacity
              onPress={() => setDateRange(null)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={12} color={Brand.orange} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Filter Chips Bar */}
      <View style={[styles.filterBar, { borderBottomColor: theme.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {(
            [
              { id: 'ALL', label: 'All Active' },
              { id: 'PENDING', label: 'Pending' },
              { id: 'IN_PROGRESS', label: 'In Progress' },
              { id: 'SUBMITTED', label: 'Review' },
              { id: 'RETURNED', label: 'Returned' },
              { id: 'OVERDUE', label: 'Overdue' },
              { id: 'COMPLETED', label: 'Completed' },
            ] as const
          ).map((tab) => {
            const isActive = statusFilter === tab.id;
            const count = statusCounts[tab.id];
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setStatusFilter(tab.id)}
                activeOpacity={0.7}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isActive ? pillBg : isDark ? '#141414' : '#ffffff',
                    borderColor: isActive ? Brand.orange : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isActive ? Brand.orange : theme.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: isActive
                        ? Brand.orange
                        : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countPillText,
                      { color: isActive ? '#ffffff' : theme.textMuted },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Delegation Task List */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {loading && !refreshing ? (
          <SkeletonLoader type="list" count={4} />
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Feather name="inbox" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No delegations found</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {search
                ? `No delegation tasks match "${search}"`
                : 'No delegations found under this filter.'}
            </Text>
          </View>
        ) : (
          <View style={[styles.cardGroup, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
            {filteredTasks.map((task, index) => {
              const isDone = task.status === 'COMPLETED';
              const isReturned = task.status === 'RETURNED';
              const isSubmitted = task.status === 'SUBMITTED';
              const isOverdue = checkIsOverdue(task);
              const isLast = index === filteredTasks.length - 1;

              const assignerName = task.assignor
                ? `${task.assignor.firstName || ''} ${task.assignor.lastName || ''}`.trim() || task.assignor.username
                : task.assigner
                ? `${task.assigner.firstName || ''} ${task.assigner.lastName || ''}`.trim() || task.assigner.username
                : 'Manager';

              const assigneeName = task.assignee
                ? `${task.assignee.firstName || ''} ${task.assignee.lastName || ''}`.trim() || task.assignee.username
                : 'Assigned User';

              // Subtasks progress
              const totalSub = task.subtasks?.length || 0;
              const completedSub = task.subtasks?.filter((s) => s.status === 'COMPLETED').length || 0;

              return (
                <View
                  key={task.id || `del-task-${index}`}
                  style={[
                    styles.cardContainer,
                    !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.itemRow}
                    activeOpacity={0.65}
                    onPress={() => {
                      setSelectedTask(task);
                      setIsDetailModalOpen(true);
                    }}
                  >
                    {/* Status Indicator Icon */}
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: isDone
                            ? isDark
                              ? 'rgba(34, 197, 94, 0.15)'
                              : '#dcfce7'
                            : isReturned
                            ? isDark
                              ? 'rgba(239, 68, 68, 0.15)'
                              : '#fee2e2'
                            : isSubmitted
                            ? isDark
                              ? 'rgba(168, 85, 247, 0.15)'
                              : '#f3e8ff'
                            : isDark
                            ? primaryAlpha(0.12)
                            : Brand.orangeBg,
                        },
                      ]}
                    >
                      <Feather
                        name={
                          isDone
                            ? 'check'
                            : isReturned
                            ? 'rotate-ccw'
                            : isSubmitted
                            ? 'clock'
                            : 'clipboard'
                        }
                        size={16}
                        color={
                          isDone
                            ? '#22c55e'
                            : isReturned
                            ? '#ef4444'
                            : isSubmitted
                            ? '#a855f7'
                            : orangeIconColor
                        }
                      />
                    </View>

                    {/* Middle Content */}
                    <View style={styles.itemContent}>
                      <View style={styles.itemHeaderRow}>
                        <Text
                          style={[
                            styles.taskTitle,
                            { color: theme.text },
                            isDone && { color: theme.textMuted },
                          ]}
                          numberOfLines={3}
                        >
                          {task.title}
                        </Text>
                      </View>

                      {task.description ? (
                        <Text
                          style={[styles.taskDesc, { color: theme.textSecondary }]}
                          numberOfLines={2}
                        >
                          {task.description}
                        </Text>
                      ) : null}

                      {/* Metadata chips */}
                      <View style={styles.metaRow}>
                        {renderPriorityBadge(task.priority)}

                        {formatDueDateDisplay(task) ? (
                          <View
                            style={[
                              styles.metaChip,
                              {
                                backgroundColor: isOverdue
                                  ? isDark
                                    ? 'rgba(239, 68, 68, 0.15)'
                                    : '#fee2e2'
                                  : isDark
                                  ? '#141414'
                                  : '#f8fafc',
                              },
                            ]}
                          >
                            <Feather
                              name="calendar"
                              size={11}
                              color={isOverdue ? '#ef4444' : theme.textMuted}
                            />
                            <Text
                              style={[
                                styles.metaChipText,
                                { color: isOverdue ? '#ef4444' : theme.textSecondary },
                                isOverdue && { fontWeight: '700' },
                              ]}
                            >
                              {isOverdue ? `Overdue (${formatDueDateDisplay(task)})` : formatDueDateDisplay(task)}
                            </Text>
                          </View>
                        ) : null}

                        {/* Subtasks progress badge */}
                        {totalSub > 0 && (
                          <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                            <Feather name="check-square" size={11} color={Brand.orange} />
                            <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                              {`${completedSub}/${totalSub}`}
                            </Text>
                          </View>
                        )}

                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="user" size={11} color={theme.textMuted} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]} numberOfLines={1}>
                            {scope === 'assigned' ? `To: ${assigneeName}` : `From: ${assignerName}`}
                          </Text>
                        </View>

                        {(() => {
                          const sheetName = task.sheet?.name || (task.sheetId ? sheetsMap[task.sheetId] : null);
                          if (!sheetName) return null;
                          return (
                            <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                              <Feather name="layers" size={11} color={orangeIconColor} />
                              <Text style={[styles.metaChipText, { color: theme.textSecondary }]} numberOfLines={1}>
                                {sheetName}
                              </Text>
                            </View>
                          );
                        })()}
                      </View>
                    </View>

                    {/* Right Status Badge & Chevron */}
                    <View style={styles.itemRight}>
                      {renderStatusBadge(task)}
                      <Feather name="chevron-right" size={16} color={theme.textMuted} style={styles.chevron} />
                    </View>
                  </TouchableOpacity>

                  {/* Quick Accept button for PENDING received tasks */}
                  {canAcceptTask(task) && (
                    <View style={[styles.cardQuickAction, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
                      <TouchableOpacity
                        style={[styles.quickAcceptBtn, { backgroundColor: Brand.orange }]}
                        onPress={() => handleQuickAccept(task)}
                        disabled={acceptingTaskId === task.id}
                        activeOpacity={0.8}
                      >
                        {acceptingTaskId === task.id ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Feather name="check-circle" size={14} color="#ffffff" />
                            <Text style={styles.quickAcceptBtnText}>Accept Task</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Delegation Detail & Action Sheet */}
      {selectedTask && (
        <DelegationDetailModal
          visible={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
          scope={scope}
          currentUserId={currentUserId}
          currentEmployeeId={currentEmployeeId}
          apiUrl={apiUrl}
          token={token}
          onTaskUpdated={handleTaskUpdated}
        />
      )}

      {/* New Delegation Modal */}
      {canCreateDelegation && (
        <CreateDelegationModal
          visible={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          apiUrl={apiUrl}
          token={token}
          onCreated={handleNewDelegationCreated}
        />
      )}

      {/* Date Range Calendar Modal */}
      <DateRangeCalendar
        visible={showDateRangeModal}
        onClose={() => setShowDateRangeModal(false)}
        startDate={dateRange?.startDate}
        endDate={dateRange?.endDate}
        onApply={(range: DateRange) => {
          if (!range.startDate && !range.endDate) {
            setDateRange(null);
          } else {
            setDateRange(range);
          }
          setShowDateRangeModal(false);
        }}
        title="Filter Delegation by Date"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scopeSegment: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  scopeButton: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  scopeButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  calendarIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  calendarIconBtnActive: {
    borderColor: Brand.orange,
  },
  activeDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
  },
  activeDateTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  activeDateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  activeDateTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  newDelegationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
  },
  newDelegationBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  filterBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  filterScroll: {
    paddingHorizontal: 16,
    paddingRight: 24,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    flexShrink: 0,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    includeFontPadding: false,
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '700',
    includeFontPadding: false,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: Platform.OS === 'ios' ? 140 : 120,
  },
  centerBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  cardGroup: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 4,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  taskTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  taskDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '500',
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
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  chevron: {
    marginLeft: 2,
  },
  cardContainer: {
    paddingVertical: 2,
  },
  cardQuickAction: {
    marginHorizontal: 16,
    marginBottom: 10,
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  quickAcceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  quickAcceptBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
