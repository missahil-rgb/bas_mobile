import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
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
  ChecklistTask,
  taskTabService,
  FALLBACK_CHECKLIST_TASKS,
} from './taskTabService';

interface ChecklistTabProps {
  search: string;
  apiUrl: string;
  token: string | null;
  onCountsChange?: (counts: {
    total: number;
    pending: number;
    review: number;
    inProgress: number;
    completed: number;
  }) => void;
}

type ChecklistFilter = 'ALL' | 'PENDING' | 'PENDING_REVIEW' | 'MISSED' | 'COMPLETED';

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  search,
  apiUrl,
  token,
  onCountsChange,
}) => {
  const { theme, isDark } = useTheme();

  const [tasks, setTasks] = useState<ChecklistTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ChecklistFilter>('ALL');

  // Modal Sheet for viewing & completing checklist task
  const [selectedTask, setSelectedTask] = useState<ChecklistTask | null>(null);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  // Professional Orange Accent Tokens (Settings & Profile style)
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';
  const pillBorder = isDark ? 'rgba(249, 115, 22, 0.22)' : '#ffedd5';
  const pillText = isDark ? '#fb923c' : '#c2410c';

  const fetchTasks = useCallback(async (isRefresh = false) => {
    if (!token || !apiUrl) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const data = await taskTabService.getChecklistTasks(apiUrl, token, 'ALL');
      setTasks(data);
    } catch (e) {
      console.warn('Error fetching checklist tasks:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Active tasks only: exclude COMPLETED and CANCELLED
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'CANCELLED';
    });
  }, [tasks]);

  // Update parent summary counts
  useEffect(() => {
    if (onCountsChange) {
      const total = activeTasks.length;
      const pending = activeTasks.filter((t) => t.status === 'PENDING').length;
      const review = activeTasks.filter((t) => t.status === 'PENDING_REVIEW').length;
      const completed = tasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length;
      onCountsChange({ total, pending, review, inProgress: 0, completed });
    }
  }, [activeTasks, tasks, onCountsChange]);

  const onRefresh = useCallback(() => {
    fetchTasks(true);
  }, [fetchTasks]);

  // Direct complete from row button
  const handleDirectComplete = async (task: ChecklistTask) => {
    if (task.status === 'COMPLETED' || task.status === 'PENDING_REVIEW' || completingTaskId === task.id) return;

    setCompletingTaskId(task.id);
    try {
      let updatedStatus: ChecklistTask['status'] = task.master?.requiresApproval ? 'PENDING_REVIEW' : 'COMPLETED';
      if (token && apiUrl) {
        const res = await taskTabService.completeChecklistTask(
          apiUrl,
          token,
          task.id,
          'Completed via BAS Mobile'
        );
        if (res?.data?.status) {
          updatedStatus = res.data.status;
        }
      }
      // Optimistic / returned status update
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: updatedStatus,
                completedAt: new Date().toISOString(),
                remarks: t.remarks || 'Completed via BAS Mobile',
              }
            : t
        )
      );
      if (updatedStatus === 'PENDING_REVIEW') {
        Alert.alert('Submitted for Review', 'This task requires approval and has been submitted to your manager.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task');
    } finally {
      setCompletingTaskId(null);
    }
  };

  const handleConfirmComplete = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      let updatedStatus: ChecklistTask['status'] = selectedTask.master?.requiresApproval ? 'PENDING_REVIEW' : 'COMPLETED';
      if (token && apiUrl) {
        const res = await taskTabService.completeChecklistTask(apiUrl, token, selectedTask.id, remarks);
        if (res?.data?.status) {
          updatedStatus = res.data.status;
        }
      }
      // Update task list
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id
            ? {
                ...t,
                status: updatedStatus,
                completedAt: new Date().toISOString(),
                remarks: remarks || t.remarks,
              }
            : t
        )
      );
      setSelectedTask(null);
      if (updatedStatus === 'PENDING_REVIEW') {
        Alert.alert('Submitted for Review', 'This task requires approval and has been submitted to your manager.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter & Search: Only show active tasks (exclude COMPLETED & CANCELLED) unless COMPLETED filter is selected
  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceTasks = activeFilter === 'COMPLETED' ? tasks : activeTasks;
    return sourceTasks.filter((t) => {
      const taskName = t.master?.taskName?.toLowerCase() || '';
      const desc = t.master?.description?.toLowerCase() || '';
      const groupName = t.master?.group?.name?.toLowerCase() || '';
      const matchesSearch = !q || taskName.includes(q) || desc.includes(q) || groupName.includes(q);

      if (!matchesSearch) return false;
      if (activeFilter === 'ALL') return true;
      return (t.status || '').toUpperCase() === activeFilter;
    });
  }, [tasks, activeTasks, search, activeFilter]);

  // Count per active filter chip
  const filterCounts = useMemo(() => {
    return {
      ALL: activeTasks.length,
      PENDING: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'PENDING').length,
      PENDING_REVIEW: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'PENDING_REVIEW').length,
      MISSED: activeTasks.filter((t) => (t.status || '').toUpperCase() === 'MISSED').length,
      COMPLETED: tasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length,
    };
  }, [activeTasks, tasks]);

  const renderStatusBadge = (status: ChecklistTask['status']) => {
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;
    let label: string = status;

    if (status === 'COMPLETED') {
      bg = isDark ? 'rgba(34, 197, 94, 0.15)' : '#dcfce7';
      color = isDark ? '#4ade80' : '#15803d';
      label = 'Completed';
    } else if (status === 'PENDING_REVIEW') {
      bg = isDark ? 'rgba(168, 85, 247, 0.15)' : '#f3e8ff';
      color = isDark ? '#c084fc' : '#7e22ce';
      label = 'Review';
    } else if (status === 'PENDING') {
      bg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
      color = isDark ? '#fb923c' : '#c2410c';
      label = 'Pending';
    } else if (status === 'MISSED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Missed';
    } else if (status === 'IN_PROGRESS') {
      bg = isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe';
      color = isDark ? '#60a5fa' : '#1d4ed8';
      label = 'In Progress';
    }

    return (
      <View style={[styles.statusBadge, { backgroundColor: bg }]}>
        <Text style={[styles.statusBadgeText, { color }]}>{label}</Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Filter Chips Bar (Clean like Settings category pills) */}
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
              { id: 'PENDING_REVIEW', label: 'Review' },
              { id: 'MISSED', label: 'Missed' },
              { id: 'COMPLETED', label: 'Completed' },
            ] as const
          ).map((tab) => {
            const isActive = activeFilter === tab.id;
            const count = filterCounts[tab.id];
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveFilter(tab.id)}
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

      {/* Checklist Items List (Flat list with hairline dividers like Settings) */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={Brand.orange} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Loading checklist tasks...
            </Text>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Feather name="check-square" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No tasks found</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {search
                ? `No checklist tasks match "${search}"`
                : 'No checklist tasks available for this filter.'}
            </Text>
          </View>
        ) : (
          <View style={[styles.cardGroup, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
            {filteredTasks.map((task, index) => {
              const isDone = task.status === 'COMPLETED';
              const isReview = task.status === 'PENDING_REVIEW';
              const isLast = index === filteredTasks.length - 1;

              return (
                <TouchableOpacity
                  key={task.id}
                  style={[
                    styles.itemRow,
                    !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                  activeOpacity={0.65}
                  onPress={() => {
                    setSelectedTask(task);
                    setRemarks(task.remarks || '');
                  }}
                >
                  {/* Middle Details */}
                  <View style={styles.itemContent}>
                    <View style={styles.itemHeaderRow}>
                      <Text
                        style={[
                          styles.taskTitle,
                          { color: isDone ? (isDark ? '#9ca3af' : '#64748b') : theme.text },
                        ]}
                        numberOfLines={3}
                      >
                        {task.master?.taskName || 'Unnamed Task'}
                      </Text>
                    </View>

                    {task.master?.description ? (
                      <Text
                        style={[styles.taskDesc, { color: theme.textSecondary }]}
                        numberOfLines={2}
                      >
                        {task.master.description}
                      </Text>
                    ) : null}

                    {/* Metadata chips */}
                    <View style={styles.metaRow}>
                      {task.master?.group?.name ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="folder" size={11} color={orangeIconColor} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]} numberOfLines={1}>
                            {task.master.group.name}
                          </Text>
                        </View>
                      ) : null}

                      {task.master?.plannedTime ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="clock" size={11} color={theme.textMuted} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                            {task.master.plannedTime}
                          </Text>
                        </View>
                      ) : null}

                      {task.master?.frequency ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Text style={[styles.metaChipText, { color: theme.textSecondary, textTransform: 'uppercase' }]}>
                            {task.master.frequency}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* Right: Status Badge & Complete Button */}
                  <View style={styles.itemRight}>
                    {isDone || isReview ? (
                      <View style={styles.doneRow}>
                        {renderStatusBadge(task.status)}
                        <Feather name="chevron-right" size={15} color={theme.textMuted} />
                      </View>
                    ) : (
                      <>
                        {renderStatusBadge(task.status)}
                        <TouchableOpacity
                          style={[styles.completeBtn, { backgroundColor: Brand.orange }]}
                          activeOpacity={0.75}
                          disabled={completingTaskId === task.id}
                          onPress={() => handleDirectComplete(task)}
                        >
                          {completingTaskId === task.id ? (
                            <ActivityIndicator size="small" color="#ffffff" style={{ transform: [{ scale: 0.7 }] }} />
                          ) : (
                            <>
                              <Feather name="check" size={12} color="#ffffff" />
                              <Text style={styles.completeBtnText}>Complete</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Clean Bottom Action / Detail Modal Sheet */}
      <Modal
        visible={!!selectedTask}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedTask(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={() => setSelectedTask(null)}
          />
          <View style={[styles.modalSheet, { backgroundColor: isDark ? '#121212' : '#ffffff', borderColor: theme.border }]}>
            {/* Sheet Handle */}
            <View style={styles.sheetHandle} />

            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderTitleBox}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>Checklist Details</Text>
                <Text style={[styles.sheetSubtitle, { color: theme.textSecondary }]}>
                  Review task info & submit completion
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedTask(null)}
                style={[styles.closeIconBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' }]}
              >
                <Feather name="x" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>

            {selectedTask && (
              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
                {/* Task Name */}
                <Text style={[styles.modalTaskName, { color: theme.text }]}>
                  {selectedTask.master?.taskName}
                </Text>

                {selectedTask.master?.description ? (
                  <Text style={[styles.modalTaskDesc, { color: theme.textSecondary }]}>
                    {selectedTask.master.description}
                  </Text>
                ) : null}

                {/* Key-Value Info List (Clean hairline style) */}
                <View style={[styles.infoList, { borderColor: theme.border }]}>
                  <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Status</Text>
                    {renderStatusBadge(selectedTask.status)}
                  </View>

                  {selectedTask.master?.group?.name ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Group</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.group.name}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.master?.plannedTime ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Planned Time</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.plannedTime}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.master?.frequency ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Frequency</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {selectedTask.master.frequency}
                      </Text>
                    </View>
                  ) : null}

                  <View style={[styles.infoRow, selectedTask.completedAt ? { borderBottomColor: theme.border } : null]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Proof Needed</Text>
                    <Text style={[styles.infoValue, { color: selectedTask.master?.requiresProof ? Brand.orange : theme.text }]}>
                      {selectedTask.master?.requiresProof ? 'Required (Attachment)' : 'Not Required'}
                    </Text>
                  </View>

                  {selectedTask.master?.requiresApproval ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Approval</Text>
                      <Text style={[styles.infoValue, { color: isDark ? '#c084fc' : '#7e22ce' }]}>
                        Requires Review
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.completedAt ? (
                    <View style={[styles.infoRow, selectedTask.remarks ? { borderBottomColor: theme.border } : null]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Completed On</Text>
                      <Text style={[styles.infoValue, { color: '#22c55e' }]}>
                        {new Date(selectedTask.completedAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.remarks ? (
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Remarks</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={2}>
                        {selectedTask.remarks}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Remarks Input for completion */}
                {selectedTask.status !== 'COMPLETED' && selectedTask.status !== 'PENDING_REVIEW' && (
                  <View style={styles.inputSection}>
                    <Text style={[styles.inputLabel, { color: theme.text }]}>Completion Remarks</Text>
                    <TextInput
                      style={[
                        styles.remarksInput,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="Add any verification note or remark (optional)..."
                      placeholderTextColor={theme.textMuted}
                      multiline
                      numberOfLines={3}
                      value={remarks}
                      onChangeText={setRemarks}
                    />
                  </View>
                )}

                {/* Action Buttons */}
                <View style={styles.sheetActions}>
                  {selectedTask.status === 'COMPLETED' ? (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : '#dcfce7' }]}>
                      <Feather name="check-circle" size={20} color="#22c55e" />
                      <View style={styles.completedBannerTextBox}>
                        <Text style={[styles.completedBannerTitle, { color: isDark ? '#4ade80' : '#15803d' }]}>
                          Task Completed
                        </Text>
                        <Text style={[styles.completedBannerSubtitle, { color: isDark ? '#86efac' : '#166534' }]}>
                          This checklist task is verified and closed.
                        </Text>
                      </View>
                    </View>
                  ) : selectedTask.status === 'PENDING_REVIEW' ? (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(168, 85, 247, 0.12)' : '#f3e8ff' }]}>
                      <Feather name="clock" size={20} color={isDark ? '#c084fc' : '#7e22ce'} />
                      <View style={styles.completedBannerTextBox}>
                        <Text style={[styles.completedBannerTitle, { color: isDark ? '#c084fc' : '#7e22ce' }]}>
                          Under Review
                        </Text>
                        <Text style={[styles.completedBannerSubtitle, { color: isDark ? '#d8b4fe' : '#6b21a8' }]}>
                          This task has been submitted and is awaiting manager verification.
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.primaryBtn, { backgroundColor: Brand.orange }]}
                      onPress={handleConfirmComplete}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="check" size={16} color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>
                            {selectedTask.master?.requiresApproval ? 'Submit for Review' : 'Complete Task'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 12,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    justifyContent: 'center',
    minWidth: 80,
  },
  completeBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  chevron: {
    marginLeft: 2,
  },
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
    maxHeight: '85%',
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
  sheetHeaderTitleBox: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 12,
    marginTop: 2,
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
  modalTaskName: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
    lineHeight: 22,
  },
  modalTaskDesc: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  infoList: {
    marginTop: 16,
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
    minHeight: 70,
  },
  sheetActions: {
    marginTop: 20,
    marginBottom: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtn: {},
  undoBtn: {
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
  },
  completedBannerTextBox: {
    flex: 1,
    gap: 2,
  },
  completedBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedBannerSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
});
