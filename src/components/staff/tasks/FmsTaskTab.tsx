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
  FmsTaskItem,
  taskTabService,
  parseHeaderData,
} from './taskTabService';

interface FmsTaskTabProps {
  search: string;
  apiUrl: string;
  token: string | null;
  onCountsChange?: (counts: { total: number; pending: number; inProgress: number; completed: number }) => void;
}

type FmsStatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS';

export const FmsTaskTab: React.FC<FmsTaskTabProps> = ({
  search,
  apiUrl,
  token,
  onCountsChange,
}) => {
  const { theme, isDark } = useTheme();

  // Strict empty array - NO dummy data
  const [tasks, setTasks] = useState<FmsTaskItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<FmsStatusFilter>('ALL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sheet state
  const [selectedTask, setSelectedTask] = useState<FmsTaskItem | null>(null);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Professional Orange Accent Tokens
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';

  const fetchFmsTasks = useCallback(async (isRefresh = false) => {
    if (!token || !apiUrl) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const data = await taskTabService.getFmsTasks(apiUrl, token);
      setTasks(data);
    } catch (e: any) {
      console.warn('Error fetching FMS tasks:', e);
      setErrorMessage(e?.message || 'Could not load FMS tasks');
      setTasks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchFmsTasks();
  }, [fetchFmsTasks]);

  // Active tasks only: exclude COMPLETED and CANCELLED
  const activeTasks = useMemo(() => {
    return tasks.filter((t) => {
      const s = (t.status || '').toUpperCase();
      return s !== 'COMPLETED' && s !== 'CANCELLED';
    });
  }, [tasks]);

  // Notify parent of active count stats
  useEffect(() => {
    if (onCountsChange) {
      const total = activeTasks.length;
      const pending = activeTasks.filter((t) => t.status === 'PENDING').length;
      const inProgress = activeTasks.filter((t) => t.status === 'IN_PROGRESS').length;
      onCountsChange({ total, pending, inProgress, completed: 0 });
    }
  }, [activeTasks, onCountsChange]);

  const onRefresh = useCallback(() => {
    fetchFmsTasks(true);
  }, [fetchFmsTasks]);

  const handleSubmitTask = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      if (token && apiUrl) {
        await taskTabService.submitFmsTask(apiUrl, token, selectedTask.id, 'COMPLETE', {
          remarks,
        });
      }

      // Optimistic update
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id
            ? {
                ...t,
                status: 'COMPLETED',
                completedAt: new Date().toISOString(),
                actualDate: new Date().toISOString(),
              }
            : t
        )
      );

      setSelectedTask(null);
      setRemarks('');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit FMS step');
    } finally {
      setSubmitting(false);
    }
  };

  // Safe Helpers
  const getShortInstanceId = (item: FmsTaskItem): string => {
    const rawId = item.instanceId || item.instance?.id || item.id || '';
    if (!rawId) return 'Task';
    return `Inst #${rawId.substring(0, Math.min(6, rawId.length))}`;
  };

  const getClientInfo = (item: FmsTaskItem): string | null => {
    const header = parseHeaderData(item.instance?.headerData);
    return header.client || header.clientName || header.customer || header.Client || null;
  };

  // Filter & Search: Only show active tasks (exclude COMPLETED & CANCELLED)
  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeTasks.filter((t) => {
      const stepName = t.name?.toLowerCase() || '';
      const templateName = t.instance?.template?.name?.toLowerCase() || '';
      const desc = t.instance?.template?.description?.toLowerCase() || '';
      const client = (getClientInfo(t) || '').toLowerCase();

      const matchSearch =
        !q ||
        stepName.includes(q) ||
        templateName.includes(q) ||
        desc.includes(q) ||
        client.includes(q);

      if (!matchSearch) return false;

      if (statusFilter === 'ALL') return true;
      return t.status === statusFilter;
    });
  }, [activeTasks, search, statusFilter]);

  // Counts for active filter pills
  const statusCounts = useMemo(() => {
    return {
      ALL: activeTasks.length,
      PENDING: activeTasks.filter((t) => t.status === 'PENDING').length,
      IN_PROGRESS: activeTasks.filter((t) => t.status === 'IN_PROGRESS').length,
    };
  }, [activeTasks]);

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const renderStatusBadge = (status: string) => {
    let bg = isDark ? '#262626' : '#f1f5f9';
    let color = theme.textSecondary;
    let label = status || 'PENDING';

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
    }

    return (
      <View style={[styles.statusBadge, { backgroundColor: bg }]}>
        <Text style={[styles.statusBadgeText, { color }]}>{label}</Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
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

      {/* FMS Tasks List */}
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
              Loading FMS process steps...
            </Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Feather name="alert-circle" size={28} color={Brand.orange} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Unable to load FMS</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {errorMessage}
            </Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: Brand.orange }]}
              onPress={() => fetchFmsTasks(false)}
              activeOpacity={0.8}
            >
              <Feather name="refresh-cw" size={14} color="#ffffff" />
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBox, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
              <Feather name="git-pull-request" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No FMS tasks found</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {search
                ? `No process steps match "${search}"`
                : 'No FMS steps currently allocated under this filter.'}
            </Text>
          </View>
        ) : (
          <View style={[styles.cardGroup, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
            {filteredTasks.map((task, index) => {
              const isDone = task.status === 'COMPLETED';
              const isLast = index === filteredTasks.length - 1;
              const templateName = task.instance?.template?.name || 'Standard Workflow';
              const clientInfo = getClientInfo(task);
              const shortInstId = getShortInstanceId(task);

              return (
                <TouchableOpacity
                  key={task.id || `fms-item-${index}`}
                  style={[
                    styles.itemRow,
                    !isLast && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                  activeOpacity={0.65}
                  onPress={() => {
                    setSelectedTask(task);
                    setRemarks('');
                  }}
                >
                  {/* Left Process Icon */}
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isDone
                          ? isDark
                            ? 'rgba(34, 197, 94, 0.15)'
                            : '#dcfce7'
                          : isDark
                          ? 'rgba(249, 115, 22, 0.12)'
                          : '#fff7ed',
                      },
                    ]}
                  >
                    <Feather
                      name={isDone ? 'check' : 'activity'}
                      size={16}
                      color={isDone ? '#22c55e' : orangeIconColor}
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
                        numberOfLines={2}
                      >
                        {task.name}
                      </Text>
                    </View>

                    {/* Workflow Template Name */}
                    <Text
                      style={[styles.taskDesc, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {templateName}
                    </Text>

                    {/* Metadata chips */}
                    <View style={styles.metaRow}>
                      {clientInfo ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="briefcase" size={11} color={orangeIconColor} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]} numberOfLines={1}>
                            {clientInfo}
                          </Text>
                        </View>
                      ) : null}

                      {task.plannedDate ? (
                        <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                          <Feather name="clock" size={11} color={theme.textMuted} />
                          <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                            {`Planned: ${formatDate(task.plannedDate)}`}
                          </Text>
                        </View>
                      ) : null}

                      <View style={[styles.metaChip, { backgroundColor: isDark ? '#141414' : '#f8fafc' }]}>
                        <Feather name="layers" size={11} color={theme.textMuted} />
                        <Text style={[styles.metaChipText, { color: theme.textSecondary }]}>
                          {shortInstId}
                        </Text>
                      </View>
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

      {/* Action / Detail Modal Sheet */}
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
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderTitleBox}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>FMS Step Details</Text>
                <Text style={[styles.sheetSubtitle, { color: theme.textSecondary }]}>
                  Workflow execution & submission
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
                <Text style={[styles.modalTaskName, { color: theme.text }]}>
                  {selectedTask.name}
                </Text>

                <Text style={[styles.modalTaskDesc, { color: theme.textSecondary }]}>
                  {selectedTask.instance?.template?.description ||
                    selectedTask.instance?.template?.name ||
                    'Standard Operating Procedure Step'}
                </Text>

                {/* Key-Value Details */}
                <View style={[styles.infoList, { borderColor: theme.border }]}>
                  <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Status</Text>
                    {renderStatusBadge(selectedTask.status)}
                  </View>

                  <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Workflow</Text>
                    <Text style={[styles.infoValue, { color: theme.text }]}>
                      {selectedTask.instance?.template?.name || 'Workflow'}
                    </Text>
                  </View>

                  {selectedTask.plannedDate ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Planned Date</Text>
                      <Text style={[styles.infoValue, { color: theme.text }]}>
                        {formatDate(selectedTask.plannedDate)}
                      </Text>
                    </View>
                  ) : null}

                  {selectedTask.actualDate ? (
                    <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Completed On</Text>
                      <Text style={[styles.infoValue, { color: '#22c55e' }]}>
                        {formatDate(selectedTask.actualDate)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Safely Render Header Attributes */}
                  {(() => {
                    const headerMap = parseHeaderData(selectedTask.instance?.headerData);
                    const entries = Object.entries(headerMap);
                    if (entries.length === 0) return null;
                    return entries.map(([key, val]) => {
                      const displayVal =
                        typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
                      return (
                        <View key={key} style={[styles.infoRow, { borderBottomColor: theme.border }]}>
                          <Text style={[styles.infoLabel, { color: theme.textSecondary, textTransform: 'capitalize' }]}>
                            {key}
                          </Text>
                          <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={2}>
                            {displayVal}
                          </Text>
                        </View>
                      );
                    });
                  })()}
                </View>

                {/* Optional Submission Remarks */}
                {selectedTask.status !== 'COMPLETED' && (
                  <View style={styles.inputSection}>
                    <Text style={[styles.inputLabel, { color: theme.text }]}>Execution Remarks</Text>
                    <TextInput
                      style={[
                        styles.remarksInput,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                      placeholder="Add completion notes or verification comments..."
                      placeholderTextColor={theme.textMuted}
                      multiline
                      numberOfLines={3}
                      value={remarks}
                      onChangeText={setRemarks}
                    />
                  </View>
                )}

                {/* Actions */}
                <View style={styles.sheetActions}>
                  {selectedTask.status === 'COMPLETED' ? (
                    <View style={[styles.completedBanner, { backgroundColor: isDark ? 'rgba(34, 197, 94, 0.12)' : '#dcfce7' }]}>
                      <Feather name="check-circle" size={18} color="#22c55e" />
                      <Text style={[styles.completedBannerText, { color: isDark ? '#4ade80' : '#15803d' }]}>
                        This FMS step has already been completed and verified.
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.primaryBtn, { backgroundColor: Brand.orange }]}
                      onPress={handleSubmitTask}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Feather name="check" size={16} color="#ffffff" />
                          <Text style={[styles.actionBtnText, { color: '#ffffff' }]}>
                            Complete Step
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
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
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
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  completedBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
