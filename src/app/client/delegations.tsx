import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect } from 'expo-router';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  clientPortalService,
  ClientDelegation,
  ClientDelegationStatus,
} from '../../client';
import { ClientBottomSheet } from '../../components/client/ClientBottomSheet';
import {
  ClientDelegationHeaderCard,
  ClientDelegationFilterBar,
  ClientDelegationCard,
} from '../../components/client/delegation';

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return '#10B981';
    case 'SUBMITTED':
      return '#8B5CF6';
    case 'IN_PROGRESS':
      return '#3B82F6';
    case 'RETURNED':
      return '#EF4444';
    case 'CANCELLED':
      return '#6B7280';
    default:
      return '#F59E0B';
  }
};

export default function ClientDelegationsScreen() {
  const { theme, isDark } = useTheme();
  const { apiUrl, token } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tasks, setTasks] = useState<ClientDelegation[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const [selectedTask, setSelectedTask] = useState<ClientDelegation | null>(null);
  const [customValues, setCustomValues] = useState<Record<string, any>>({});
  const [pickedFile, setPickedFile] = useState<{
    uri: string;
    name: string;
    mimeType?: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchDelegations = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const data = await clientPortalService.getDelegations(apiUrl);
      setTasks(data);
    } catch (e) {
      console.warn('Fetch client delegations error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useFocusEffect(
    useCallback(() => {
      fetchDelegations();
    }, [fetchDelegations])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => fetchDelegations();
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, fetchDelegations]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchDelegations();
    } finally {
      setRefreshing(false);
    }
  }, [fetchDelegations]);

  const stats = useMemo(
    () => ({
      total: tasks.length,
      pending: tasks.filter((t) =>
        ['PENDING', 'IN_PROGRESS', 'RETURNED'].includes(t.status)
      ).length,
      completed: tasks.filter((t) => t.status === 'COMPLETED').length,
    }),
    [tasks]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: tasks.length };
    for (const t of tasks) {
      const st = (t.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    let list = tasks;
    if (statusFilter !== 'ALL') {
      list = list.filter((t) => t.status === statusFilter);
    }
    if (priorityFilter !== 'ALL') {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((t) => {
        const assignorName = t.assignor?.employee
          ? `${t.assignor.employee.firstName} ${t.assignor.employee.lastName}`
          : t.assignor?.username || '';
        return (
          (t.title || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.status || '').toLowerCase().includes(q) ||
          (t.priority || '').toLowerCase().includes(q) ||
          assignorName.toLowerCase().includes(q)
        );
      });
    }
    return list;
  }, [tasks, statusFilter, priorityFilter, search]);

  const isFiltered = Boolean(
    search.trim() || statusFilter !== 'ALL' || priorityFilter !== 'ALL'
  );

  const handleReset = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
  };

  const openTaskModal = (task: ClientDelegation) => {
    setSelectedTask(task);
    setCustomValues(task.customData ? { ...task.customData } : {});
    setPickedFile(null);
  };

  const closeTaskModal = () => {
    if (submitting) return;
    setSelectedTask(null);
    setPickedFile(null);
  };

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setPickedFile({
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType,
        });
      }
    } catch {
      Alert.alert('File Error', 'Could not select document.');
    }
  };

  const handleStatusChange = async (newStatus: ClientDelegationStatus) => {
    if (!selectedTask || !apiUrl) return;
    setSubmitting(true);
    try {
      const updated = await clientPortalService.updateDelegationStatus(
        apiUrl,
        selectedTask.id,
        newStatus
      );
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTask(updated);
      hapticFeedback.success();
      Alert.alert('Updated', `Task marked as ${newStatus.replace(/_/g, ' ')}.`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTask = async () => {
    if (!selectedTask || !apiUrl) return;
    setSubmitting(true);
    try {
      const updated = await clientPortalService.submitDelegationTask(
        apiUrl,
        selectedTask.id,
        customValues,
        pickedFile || undefined
      );
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTask(null);
      setPickedFile(null);
      hapticFeedback.success();
      Alert.alert('Submitted', 'Your delegation response has been submitted.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to submit task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <FlatList
        data={loading ? [] : filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientDelegationCard task={item} onPress={() => openTaskModal(item)} />
        )}
        contentContainerStyle={styles.listContent}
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
        ListHeaderComponent={
          <View>
            <ClientDelegationHeaderCard
              total={stats.total}
              pending={stats.pending}
              completed={stats.completed}
            />
            <ClientDelegationFilterBar
              searchTerm={search}
              onSearchChange={setSearch}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              selectedPriority={priorityFilter}
              onSelectPriority={setPriorityFilter}
              statusCounts={statusCounts}
              onReset={handleReset}
              isFiltered={isFiltered}
            />
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              ASSIGNED TASKS
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="layers"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No tasks found
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                Try adjusting your search or filters.
              </Text>
              {isFiltered ? (
                <TouchableOpacity
                  style={[
                    styles.clearBtn,
                    {
                      backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                      borderColor: Brand.orange,
                    },
                  ]}
                  onPress={handleReset}
                >
                  <Text style={[styles.clearBtnText, { color: Brand.orange }]}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )
        }
      />

      {/* Detail & Submit Modal */}
      <ClientBottomSheet
        visible={!!selectedTask}
        onClose={closeTaskModal}
        maxHeight="85%"
        header={
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]} numberOfLines={1}>
              {selectedTask?.title}
            </Text>
            <TouchableOpacity onPress={closeTaskModal}>
              <Feather name="x" size={22} color={theme.text} />
            </TouchableOpacity>
          </View>
        }
      >
        {selectedTask ? (
          <>
            <View style={styles.cardTop}>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: `${getStatusColor(selectedTask.status)}20` },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: getStatusColor(selectedTask.status) },
                  ]}
                >
                  {selectedTask.status.replace(/_/g, ' ')}
                </Text>
              </View>
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                Due: {formatDate(selectedTask.dueDate)}
              </Text>
            </View>

            {selectedTask.description ? (
              <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
                {selectedTask.description}
              </Text>
            ) : null}

            {selectedTask.sheet?.fields?.map((field) => (
              <View key={field.key} style={{ gap: 6 }}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  {field.name} {field.required ? '*' : ''}
                </Text>
                <TextInput
                  style={[
                    styles.fieldInput,
                    {
                      color: theme.text,
                      borderColor: theme.border,
                      backgroundColor: theme.background,
                    },
                  ]}
                  value={String(customValues[field.key] ?? '')}
                  onChangeText={(val) =>
                    setCustomValues((prev) => ({ ...prev, [field.key]: val }))
                  }
                  placeholder={`Enter ${field.name.toLowerCase()}`}
                  placeholderTextColor={theme.textSecondary}
                  keyboardType={field.type === 'NUMBER' ? 'numeric' : 'default'}
                />
              </View>
            ))}

            {!['COMPLETED', 'CANCELLED'].includes(selectedTask.status) ? (
              <View style={{ gap: 8 }}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Attachment (Optional)
                </Text>
                <TouchableOpacity
                  style={[
                    styles.uploadBtn,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.background,
                    },
                  ]}
                  onPress={handlePickFile}
                >
                  <Feather name="upload" size={16} color={Brand.orange} />
                  <Text style={[styles.uploadBtnText, { color: theme.text }]} numberOfLines={1}>
                    {pickedFile ? pickedFile.name : 'Choose a document'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {!['COMPLETED', 'CANCELLED'].includes(selectedTask.status) ? (
              <View style={styles.actionRow}>
                {selectedTask.status === 'PENDING' ? (
                  <TouchableOpacity
                    style={[
                      styles.secondaryBtn,
                      { borderColor: theme.border, backgroundColor: theme.background },
                    ]}
                    onPress={() => handleStatusChange('IN_PROGRESS')}
                    disabled={submitting}
                  >
                    <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                      Start Task
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: Brand.orange }]}
                  onPress={handleSubmitTask}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Submit Response</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        ) : null}
      </ClientBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 110 },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', flex: 1, marginRight: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  metaText: { fontSize: 12, fontWeight: '500' },
  modalDesc: { fontSize: 14, lineHeight: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '700' },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 14,
  },
  uploadBtnText: { fontSize: 13, fontWeight: '600', flex: 1 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  primaryBtn: {
    flex: 1.4,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
