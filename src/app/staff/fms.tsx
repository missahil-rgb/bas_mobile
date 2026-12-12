import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  FlatList,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import {
  fmsService,
  FmsTaskItem,
  AllocatedInstanceRow,
  parseJsonSafely,
} from '../../services/fmsService';
import { connectSocket } from '../../utils/socketClient';
import {
  FmsTaskCard,
  FmsExecutionModal,
  FmsViewModal,
  FmsStartWorkflowModal,
  FmsFilterModal,
} from '../../components/staff/fms';
import { DateRangeCalendar, DateRange } from '../../components/common/DateRangeCalendar';

type TabType = 'my-tasks' | 'tracked';
type TableRow = FmsTaskItem | AllocatedInstanceRow;

const PAGE_SIZE = 20;

export default function StaffFmsScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { token, apiUrl, hasCapability } = useAuth();

  const canMakeEntry = hasCapability('make_entry_in_fms');

  // Tab & Data State
  const [activeTab, setActiveTab] = useState<TabType>('my-tasks');
  const [tasks, setTasks] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pagination for virtualization
  const [displayLimit, setDisplayLimit] = useState(PAGE_SIZE);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [selectedWorkflow, setSelectedWorkflow] = useState('ALL');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [showDateRangeModal, setShowDateRangeModal] = useState<boolean>(false);

  // Debounce search query to keep JS thread responsive
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset pagination on filter, date range, or tab change
  useEffect(() => {
    setDisplayLimit(PAGE_SIZE);
  }, [activeTab, debouncedSearchQuery, filterStatus, selectedWorkflow, dateRange]);

  // Modals State
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);

  // Lookups state
  const [employeeMap, setEmployeeMap] = useState<Record<string, string>>({});
  const [clientMap, setClientMap] = useState<Record<string, string>>({});
  const [clientContactMap, setClientContactMap] = useState<Record<string, string>>({});
  const [departmentMap, setDepartmentMap] = useState<Record<string, string>>({});
  const [templateMap, setTemplateMap] = useState<Record<string, any>>({});

  const fetchTasks = useCallback(
    async (isBackground = false) => {
      if (!token || !apiUrl) {
        setLoading(false);
        return;
      }

      if (isBackground) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [lookups, listResult] = await Promise.all([
          fmsService.loadLookups(apiUrl, token).catch(() => null),
          activeTab === 'my-tasks'
            ? fmsService.getMyTasks(apiUrl, token)
            : fmsService.getMyAllocatedTasks(apiUrl, token),
        ]);

        if (lookups) {
          setEmployeeMap(lookups.employeeMap);
          setClientMap(lookups.clientMap);
          setClientContactMap(lookups.clientContactMap);
          setDepartmentMap(lookups.departmentMap);
          setTemplateMap({
            ...lookups.templateMap,
            ...fmsService.getTemplateMap(),
          });
        } else {
          setClientContactMap(fmsService.getClientContactMap());
          setDepartmentMap(fmsService.getDepartmentMap());
          setTemplateMap(fmsService.getTemplateMap());
        }

        let list: TableRow[] = listResult || [];

        // Sort latest first
        list.sort((a: any, b: any) => {
          const aDate = activeTab === 'my-tasks' ? a.createdAt : a.lastActivityAt || a.createdAt;
          const bDate = activeTab === 'my-tasks' ? b.createdAt : b.lastActivityAt || b.createdAt;
          return new Date(bDate).getTime() - new Date(aDate).getTime();
        });

        // Enrich items with precomputed search index & status for 60fps filtering
        const enrichedList = list.map((item: any) => {
          const isMy = activeTab === 'my-tasks';
          const stepName = isMy
            ? item.name || ''
            : item.myPendingTask?.name || item.myLastCompletedTask?.name || '';
          const wfName = isMy
            ? item.instance?.template?.name || ''
            : item.workflowName || '';
          const rawHeader = isMy ? item.instance?.headerData : item.headerData;
          const headerData = parseJsonSafely(rawHeader, {});
          const headerValues = Object.values(headerData).join(' ');
          const searchIndex = `${stepName} ${wfName} ${headerValues}`.toLowerCase();
          const statusUpper = String((isMy ? item.status : item.myStatus) || '').toUpperCase();

          return {
            ...item,
            _searchIndex: searchIndex,
            _statusUpper: statusUpper,
            _wfName: wfName,
          };
        });

        setTasks(enrichedList);
        setDisplayLimit(PAGE_SIZE);
      } catch (err: any) {
        console.warn('Failed to load FMS tasks:', err);
        setError('Unable to load workflow tasks.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab, token, apiUrl]
  );

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Real-time WebSocket listener: automatically refresh FMS tasks on completion or update
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const handleFmsSocketUpdate = (payload: any) => {
      console.log('⚡ [Mobile FMS Screen] Real-time socket event received:', payload?.event || payload?.action || 'fms_update');
      fetchTasks(true);
    };

    socket.on('fms_task_completed', handleFmsSocketUpdate);
    socket.on('fms_task_updated', handleFmsSocketUpdate);
    socket.on('fms_event', handleFmsSocketUpdate);

    return () => {
      socket.off('fms_task_completed', handleFmsSocketUpdate);
      socket.off('fms_task_updated', handleFmsSocketUpdate);
      socket.off('fms_event', handleFmsSocketUpdate);
    };
  }, [token, apiUrl, fetchTasks]);

  // Available unique workflows for filtering
  const availableWorkflows = useMemo(() => {
    const names = (tasks as any[]).map((t: any) => {
      return t._wfName || (activeTab === 'my-tasks' ? t.instance?.template?.name : t.workflowName);
    }).filter(Boolean);

    return Array.from(new Set(names)).sort() as string[];
  }, [tasks, activeTab]);

  // Filtered Tasks with pre-indexed search
  const filteredTasks = useMemo(() => {
    if (!tasks || !Array.isArray(tasks)) return [];
    const q = debouncedSearchQuery.trim().toLowerCase();

    return (tasks as any[]).filter((item: any) => {
      if (!item) return false;

      // Filter by Status
      const itemStatus = item._statusUpper || String((activeTab === 'my-tasks' ? item.status : item.myStatus) || '').toUpperCase();
      if (filterStatus !== 'ALL' && itemStatus !== filterStatus) return false;

      // Filter by Workflow
      const wfName = item._wfName || (activeTab === 'my-tasks' ? item.instance?.template?.name || '' : item.workflowName || '');
      if (selectedWorkflow !== 'ALL' && wfName !== selectedWorkflow) return false;

      // Filter by Date Range
      if (dateRange && dateRange.startDate && dateRange.endDate) {
        const candidateDates: string[] = [
          item.plannedDate,
          item.actualDate,
          item.completedAt,
          item.createdAt,
          item.updatedAt,
          item.myPendingTask?.plannedDate,
          item.myPendingTask?.createdAt,
          item.myLastCompletedTask?.actualDate,
          item.myLastCompletedTask?.completedAt,
          item.instance?.createdAt,
        ]
          .filter(Boolean)
          .map((d: string) => (d.includes('T') ? d.split('T')[0] : d));

        if (candidateDates.length > 0) {
          const inRange = candidateDates.some(
            (d) => d >= dateRange.startDate && d <= dateRange.endDate
          );
          if (!inRange) return false;
        }
      }

      // Search Query
      if (q) {
        if (item._searchIndex) {
          return item._searchIndex.includes(q);
        }
        const stepName = (activeTab === 'my-tasks'
          ? item.name || ''
          : item.myPendingTask?.name || item.myLastCompletedTask?.name || ''
        ).toLowerCase();
        return stepName.includes(q) || wfName.toLowerCase().includes(q);
      }

      return true;
    });
  }, [tasks, activeTab, filterStatus, selectedWorkflow, debouncedSearchQuery, dateRange]);

  // Sliced tasks for virtualized display
  const displayedTasks = useMemo(() => {
    return filteredTasks.slice(0, displayLimit);
  }, [filteredTasks, displayLimit]);

  const handleEndReached = useCallback(() => {
    if (displayLimit < filteredTasks.length) {
      setDisplayLimit((prev) => prev + PAGE_SIZE);
    }
  }, [displayLimit, filteredTasks.length]);

  // KPI Calculations
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const total = tasks.length;
    let overdue = 0;
    let dueToday = 0;
    let inProgress = 0;

    tasks.forEach((t: any) => {
      if (!t) return;
      const pDateStr =
        activeTab === 'my-tasks'
          ? t.plannedDate
          : t.myPendingTask?.plannedDate || t.lastActivityAt;
      const rawStatus = activeTab === 'my-tasks' ? t.status : t.myStatus;
      const status = String(rawStatus || '').toUpperCase();

      if (status === 'IN_PROGRESS' || status === 'PENDING_WITH_ME') {
        inProgress++;
      }

      if (pDateStr && status !== 'COMPLETED') {
        const pDate = new Date(pDateStr);
        if (pDate < today) {
          overdue++;
        } else if (pDate.toDateString() === today.toDateString()) {
          dueToday++;
        }
      }
    });

    return { total, dueToday, overdue, inProgress };
  }, [tasks, activeTab]);

  const hasDateRange = !!dateRange && !!dateRange.startDate && !!dateRange.endDate;

  const activeFiltersCount =
    (searchQuery ? 1 : 0) +
    (filterStatus !== 'ALL' ? 1 : 0) +
    (selectedWorkflow !== 'ALL' ? 1 : 0) +
    (hasDateRange ? 1 : 0);

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterStatus('ALL');
    setSelectedWorkflow('ALL');
    setDateRange(null);
  };

  const handleExecute = useCallback((task: any) => {
    if (task?.id) {
      setSelectedTaskId(task.id);
      setIsExecutionModalOpen(true);
    }
  }, []);

  const handleView = useCallback((taskId: string, instanceId?: string) => {
    setSelectedTaskId(taskId);
    setSelectedInstanceId(instanceId || null);
    setIsViewModalOpen(true);
  }, []);

  const renderTaskItem = useCallback(
    ({ item }: { item: TableRow }) => (
      <FmsTaskCard
        item={item}
        activeTab={activeTab}
        onExecute={handleExecute}
        onView={handleView}
        employeeMap={employeeMap}
        clientMap={clientMap}
        clientContactMap={clientContactMap}
        departmentMap={departmentMap}
        templateMap={templateMap}
      />
    ),
    [activeTab, handleExecute, handleView, employeeMap, clientMap, clientContactMap, departmentMap, templateMap]
  );

  const keyExtractor = useCallback((item: TableRow, index: number) => {
    const rawId = (item as any)?.id || (item as any)?.instanceId;
    return rawId ? String(rawId) : `fms_${index}`;
  }, []);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}
      edges={['top']}
    >
      {/* Header Bar */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: isDark ? '#121212' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={20} color={theme.text} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.screenTitle, { color: theme.text }]}>Flow Center (FMS)</Text>
            <Text style={[styles.screenSub, { color: theme.textMuted }]}>
              Workflow operations & step SOPs
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {canMakeEntry && (
            <TouchableOpacity
              style={[styles.makeEntryBtn, { backgroundColor: Brand.orange }]}
              onPress={() => setIsStartModalOpen(true)}
              activeOpacity={0.8}
            >
              <Feather name="plus" size={14} color="#ffffff" />
              <Text style={styles.makeEntryText}>Entry</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.refreshIconBtn, { borderColor: theme.border }]}
            onPress={() => fetchTasks(true)}
            activeOpacity={0.7}
          >
            <Feather name="refresh-cw" size={15} color={Brand.orange} />
          </TouchableOpacity>
        </View>
      </View>

      {/* KPI Stats Cards */}
      <View style={styles.kpiContainer}>
        <View style={[styles.kpiCard, { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border }]}>
          <Text style={[styles.kpiNumber, { color: theme.text }]}>{stats.total}</Text>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Total</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border }]}>
          <Text style={[styles.kpiNumber, { color: '#f59e0b' }]}>{stats.dueToday}</Text>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Due Today</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border }]}>
          <Text style={[styles.kpiNumber, { color: '#ef4444' }]}>{stats.overdue}</Text>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Overdue</Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border }]}>
          <Text style={[styles.kpiNumber, { color: '#3b82f6' }]}>{stats.inProgress}</Text>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>In Progress</Text>
        </View>
      </View>

      {/* Segmented Switcher ("My Actions" vs "Allocated Tasks") */}
      <View style={styles.segmentedContainer}>
        <View
          style={[
            styles.segmentedTrack,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segmentedTab,
              activeTab === 'my-tasks' && {
                backgroundColor: isDark ? '#262626' : '#ffffff',
                shadowColor: '#000',
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            onPress={() => setActiveTab('my-tasks')}
            activeOpacity={0.8}
          >
            <Feather
              name="inbox"
              size={14}
              color={activeTab === 'my-tasks' ? Brand.orange : theme.textMuted}
            />
            <Text
              style={[
                styles.segmentedText,
                {
                  color: activeTab === 'my-tasks' ? Brand.orange : theme.textSecondary,
                  fontWeight: activeTab === 'my-tasks' ? '700' : '500',
                },
              ]}
            >
              My Actions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentedTab,
              activeTab === 'tracked' && {
                backgroundColor: isDark ? '#262626' : '#ffffff',
                shadowColor: '#000',
                shadowOpacity: 0.08,
                shadowRadius: 4,
                elevation: 2,
              },
            ]}
            onPress={() => setActiveTab('tracked')}
            activeOpacity={0.8}
          >
            <Feather
              name="clock"
              size={14}
              color={activeTab === 'tracked' ? Brand.orange : theme.textMuted}
            />
            <Text
              style={[
                styles.segmentedText,
                {
                  color: activeTab === 'tracked' ? Brand.orange : theme.textSecondary,
                  fontWeight: activeTab === 'tracked' ? '700' : '500',
                },
              ]}
            >
              Allocated Tasks
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search & Filter Bar */}
      <View style={styles.filterRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#f8fafc',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather name="search" size={15} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks, clients..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={14} color={theme.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Date Range Button */}
        <TouchableOpacity
          style={[
            styles.filterBtn,
            hasDateRange && {
              backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
              borderColor: Brand.orange,
            },
            {
              backgroundColor: hasDateRange
                ? isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg
                : isDark
                ? '#141414'
                : '#ffffff',
              borderColor: hasDateRange
                ? Brand.orange
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
          onPress={() => setShowDateRangeModal(true)}
          activeOpacity={0.8}
        >
          <Feather
            name="calendar"
            size={16}
            color={hasDateRange ? Brand.orange : theme.text}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterBtn,
            {
              backgroundColor: activeFiltersCount > 0 ? Brand.orange : isDark ? '#141414' : '#ffffff',
              borderColor: activeFiltersCount > 0 ? Brand.orange : isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => setIsFilterModalOpen(true)}
          activeOpacity={0.8}
        >
          <Feather
            name="filter"
            size={16}
            color={activeFiltersCount > 0 ? '#ffffff' : theme.text}
          />
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {activeFiltersCount > 0 && (
          <TouchableOpacity
            style={[styles.resetChip, { borderColor: '#ef444440' }]}
            onPress={handleClearFilters}
          >
            <Feather name="x-circle" size={14} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>

      {/* Active Date Range Tag */}
      {hasDateRange && (
        <View style={styles.activeDateTagRow}>
          <View
            style={[
              styles.activeDateTag,
              {
                backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
          >
            <Feather name="calendar" size={12} color={Brand.orange} />
            <Text style={[styles.activeDateTagText, { color: Brand.orange }]}>
              {dateRange.startDate}  →  {dateRange.endDate}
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

      {/* Task List Body */}
      {loading && !refreshing ? (
        <SkeletonLoader type="list" count={4} />
      ) : error ? (
        <View style={styles.centerContainer}>
          <Feather name="alert-triangle" size={32} color="#ef4444" />
          <Text style={[styles.errorText, { color: theme.text }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: Brand.orange }]}
            onPress={() => fetchTasks(false)}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedTasks}
          renderItem={renderTaskItem}
          keyExtractor={keyExtractor}
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          windowSize={7}
          removeClippedSubviews={Platform.OS !== 'web'}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchTasks(true)}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="inbox" size={40} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No Tasks Found</Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                {activeFiltersCount > 0
                  ? 'No tasks match your active filters.'
                  : 'You are all caught up with your workflow SOPs.'}
              </Text>
              {activeFiltersCount > 0 && (
                <TouchableOpacity
                  style={[styles.clearBtn, { borderColor: Brand.orange }]}
                  onPress={handleClearFilters}
                >
                  <Text style={[styles.clearBtnText, { color: Brand.orange }]}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          }
          ListFooterComponent={
            displayLimit < filteredTasks.length ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={[styles.footerText, { color: theme.textMuted }]}>
                  Loading more tasks ({displayedTasks.length} of {filteredTasks.length})...
                </Text>
              </View>
            ) : undefined
          }
        />
      )}

      {/* Modals */}
      <FmsExecutionModal
        isOpen={isExecutionModalOpen}
        taskId={selectedTaskId}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setIsExecutionModalOpen(false)}
        onSuccess={() => fetchTasks(true)}
      />

      <FmsViewModal
        isOpen={isViewModalOpen}
        taskId={selectedTaskId}
        instanceId={selectedInstanceId}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setIsViewModalOpen(false)}
      />

      <FmsStartWorkflowModal
        isOpen={isStartModalOpen}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setIsStartModalOpen(false)}
        onSuccess={() => fetchTasks(true)}
      />

      <FmsFilterModal
        isOpen={isFilterModalOpen}
        activeTab={activeTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        selectedWorkflow={selectedWorkflow}
        setSelectedWorkflow={setSelectedWorkflow}
        availableWorkflows={availableWorkflows}
        onReset={handleClearFilters}
        onClose={() => setIsFilterModalOpen(false)}
      />

      {/* Date Range Modal */}
      <DateRangeCalendar
        visible={showDateRangeModal}
        onClose={() => setShowDateRangeModal(false)}
        startDate={dateRange?.startDate}
        endDate={dateRange?.endDate}
        onApply={(range: DateRange) => {
          setDateRange(range);
          setShowDateRangeModal(false);
        }}
        title="Filter FMS Tasks by Date"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  screenTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  screenSub: {
    fontSize: 10,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  makeEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  makeEntryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  refreshIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiNumber: {
    fontSize: 15,
    fontWeight: '800',
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  segmentedContainer: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  segmentedTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentedText: {
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDateTagRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  activeDateTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  activeDateTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  resetChip: {
    height: 40,
    width: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 6,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 25,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 260,
  },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 8,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

