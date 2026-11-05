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
  onCountsChange?: (counts: { total: number; pending: number; inProgress: number; completed: number }) => void;
}

type ChecklistFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';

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

  // Update parent summary counts
  useEffect(() => {
    if (onCountsChange) {
      const total = tasks.length;
      const pending = tasks.filter((t) => t.status === 'PENDING').length;
      const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
      const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
      onCountsChange({ total, pending, inProgress, completed });
    }
  }, [tasks, onCountsChange]);

  const onRefresh = useCallback(() => {
    fetchTasks(true);
  }, [fetchTasks]);

  // Quick complete / open detail
  const handleToggleComplete = (task: ChecklistTask) => {
    if (task.status === 'COMPLETED') {
      // Completed tasks cannot be reverted
      setSelectedTask(task);
      return;
    }

    // Open detail modal to complete
    setSelectedTask(task);
    setRemarks('');
  };

  const handleConfirmComplete = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      if (token && apiUrl) {
        await taskTabService.completeChecklistTask(apiUrl, token, selectedTask.id, remarks);
      }
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id
            ? {
              ...t,
              status: 'COMPLETED',
              completedAt: new Date().toISOString(),
              remarks: remarks || t.remarks,
            }
            : t
        )
      );
      setSelectedTask(null);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to complete task');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter & Search
  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const taskName = t.master?.taskName?.toLowerCase() || '';
      const desc = t.master?.description?.toLowerCase() || '';
      const groupName = t.master?.group?.name?.toLowerCase() || '';
      const matchesSearch = !q || taskName.includes(q) || desc.includes(q) || groupName.includes(q);

      if (!matchesSearch) return false;
      if (activeFilter === 'ALL') return true;
      return t.status === activeFilter;
    });
  }, [tasks, search, activeFilter]);

  // Count per filter chip
  const filterCounts = useMemo(() => {
    return {
      ALL: tasks.length,
      PENDING: tasks.filter((t) => t.status === 'PENDING').length,
      IN_PROGRESS: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
      COMPLETED: tasks.filter((t) => t.status === 'COMPLETED').length,
      MISSED: tasks.filter((t) => t.status === 'MISSED').length,
    };
  }, [tasks]);

  const renderStatusBadge = (status: ChecklistTask['status']) => {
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
    } else if (status === 'PENDING') {
      bg = isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed';
      color = isDark ? '#fb923c' : '#c2410c';
      label = 'Pending';
    } else if (status === 'MISSED') {
      bg = isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
      color = isDark ? '#f87171' : '#b91c1c';
      label = 'Missed';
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
              { id: 'ALL', label: 'All Tasks' },
              { id: 'PENDING', label: 'Pending' },
              { id: 'IN_PROGRESS', label: 'In Progress' },
              { id: 'COMPLETED', label: 'Completed' },
              { id: 'MISSED', label: 'Missed' },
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
                  {/* Left Checkbox */}
                  <TouchableOpacity
                    style={[
                      styles.checkBtn,
                      isDone
                        ? { backgroundColor: Brand.orange, borderColor: Brand.orange }
                        : { borderColor: isDark ? '#404040' : '#cbd5e1' },
                    ]}
                    activeOpacity={isDone ? 0.9 : 0.7}
                    onPress={() => {
                      if (isDone) {
                        setSelectedTask(task);
                      } else {
                        handleToggleComplete(task);
                      }
                    }}
                  >
                    {isDone && <Feather name="check" size={14} color="#ffffff" />}
                  </TouchableOpacity>

                  {/* Middle Details */}
                  <View style={styles.itemContent}>
                    <View style={styles.itemHeaderRow}>
                      <Text
                        style={[
                          styles.taskTitle,
                          { color: theme.text },
                          isDone && {
                            textDecorationLine: 'line-through',
                            color: theme.textMuted,
                          },
                        ]}
                        numberOfLines={2}
                      >
                        {task.master?.taskName || 'Unnamed Task'}
                      </Text>
                    </View>

                    {task.master?.description ? (
                      <Text
                        style={[styles.taskDesc, { color: theme.textSecondary }]}
                        numberOfLines={1}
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

                  {/* Right Status Badge & Arrow */}
                  <View style={styles.itemRight}>
                    {renderStatusBadge(task.status)}
                    <Feather name="chevron-right" size={16} color={theme.textMuted} style={styles.chevron} />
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
                {selectedTask.status !== 'COMPLETED' && (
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
                            Complete Task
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
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 40,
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
  checkBtn: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 4,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  taskDesc: {
    fontSize: 12,
    lineHeight: 16,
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
