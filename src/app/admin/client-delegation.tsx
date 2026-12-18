// Breadcrumb: bas_mobile/src/app/admin/client-delegation.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  BackHandler,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  ClientItem,
  ConsumerDelegation,
  ConsumerSheet,
  consumerDelegationService,
} from '../../services/consumerDelegationService';
import {
  ClientDelegationTab,
  getAssignorDisplayName,
  getClientDisplayName,
  AdminClientDelegationHeaderCard,
  AdminClientDelegationFilterBar,
  AdminClientDelegationCard,
  AdminClientTemplateCard,
  AdminClientTaskDetailModal,
  AdminClientTaskFormModal,
  AdminClientSheetModal,
  AdminClientTemplateWorkspaceModal,
  AdminClientDelegationFiltersModal,
} from '../../components/admin/clientDelegation';

const PAGE_SIZE = 20;

export default function AdminClientDelegationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const canCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : false;
    },
    [user?.capabilities, hasCapability]
  );

  const userEmpId = user?.employeeId || (user as any)?.employee?.id;
  const canCreateTask = canCap('create_consumer_delegation') && Boolean(userEmpId);
  const canDeleteTask = canCap('create_consumer_delegation');
  const canVerify = canCap('verify_consumer_delegation');
  const canCreateSheet = canCap('create_consumer_delegation_sheets');
  const canDeleteSheet = canCap('delete_consumer_delegation_sheets');

  // Navigation / Tab mode
  const [activeTab, setActiveTab] = useState<ClientDelegationTab>('TASKS');

  // Core data
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);
  const [delegations, setDelegations] = useState<ConsumerDelegation[]>([]);
  const [sheets, setSheets] = useState<ConsumerSheet[]>([]);
  const [clients, setClients] = useState<ClientItem[]>([]);

  // Filters matching portal DelegationTable.tsx 1:1
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSheetId, setSelectedSheetId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assignorFilter, setAssignorFilter] = useState('ALL');
  const [dueDateFrom, setDueDateFrom] = useState('');
  const [dueDateTo, setDueDateTo] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Modals matching portal ConsumerDelegation.tsx 1:1
  const [detailTask, setDetailTask] = useState<ConsumerDelegation | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [preselectedSheet, setPreselectedSheet] =
    useState<ConsumerSheet | null>(null);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [workspaceSheet, setWorkspaceSheet] = useState<ConsumerSheet | null>(
    null
  );
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<
    'LIST' | 'BULK'
  >('BULK');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const hasLoadedRef = useRef(false);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        handleBack();
        return true;
      });
      return () => sub.remove();
    }, [handleBack])
  );

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) {
        setRefreshing(true);
      } else if (!opts?.silent) {
        setLoading(true);
      }

      try {
        const [delRes, sheetRes, clientRes] = await Promise.allSettled([
          consumerDelegationService.getAllDelegations(apiUrl, token),
          consumerDelegationService.getAllSheets(apiUrl, token),
          consumerDelegationService.getAllClients(apiUrl, token),
        ]);

        if (delRes.status === 'fulfilled') {
          setDelegations(delRes.value);
          setDetailTask((prev) =>
            prev ? delRes.value.find((d) => d.id === prev.id) || null : null
          );
        }
        if (sheetRes.status === 'fulfilled') {
          setSheets(sheetRes.value);
          setWorkspaceSheet((prev) =>
            prev ? sheetRes.value.find((s) => s.id === prev.id) || null : null
          );
        }
        if (clientRes.status === 'fulfilled') {
          setClients(clientRes.value);
        }
      } catch (err: any) {
        console.warn('Client delegation load error:', err?.message || err);
        if (!opts?.silent) {
          Alert.alert(
            'Load Error',
            err?.message || 'Unable to fetch client delegation records.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        hasLoadedRef.current = true;
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      if (hasLoadedRef.current) {
        loadData({ silent: true });
      }
    }, [loadData])
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    activeTab,
    searchTerm,
    selectedSheetId,
    selectedStatus,
    priorityFilter,
    assignorFilter,
    dueDateFrom,
    dueDateTo,
  ]);

  const assignorsList = useMemo(() => {
    const map = new Map<string, string>();
    delegations.forEach((d) => {
      if (d.assignorId) {
        const label = getAssignorDisplayName(d.assignor, 'System');
        map.set(d.assignorId, label);
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [delegations]);

  const sheetCounts = useMemo(() => {
    const map: Record<string, number> = { NO_TEMPLATE: 0 };
    delegations.forEach((d) => {
      if (d.sheetId) {
        map[d.sheetId] = (map[d.sheetId] || 0) + 1;
      } else {
        map.NO_TEMPLATE = (map.NO_TEMPLATE || 0) + 1;
      }
    });
    return map;
  }, [delegations]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: delegations.length,
      PENDING: 0,
      IN_PROGRESS: 0,
      SUBMITTED: 0,
      COMPLETED: 0,
      RETURNED: 0,
    };
    delegations.forEach((d) => {
      const s = String(d.status || 'PENDING').toUpperCase();
      if (counts[s] !== undefined) counts[s] += 1;
    });
    return counts;
  }, [delegations]);

  // Strict 1:1 header counts matching portal ConsumerDelegation.tsx
  const pendingCount = useMemo(
    () => delegations.filter((d) => d.status !== 'COMPLETED').length,
    [delegations]
  );
  const completedCount = useMemo(
    () => delegations.filter((d) => d.status === 'COMPLETED').length,
    [delegations]
  );

  const activeAdvancedCount = useMemo(() => {
    let n = 0;
    if (selectedStatus !== 'ALL') n++;
    if (priorityFilter !== 'ALL') n++;
    if (assignorFilter !== 'ALL') n++;
    if (selectedSheetId !== 'all') n++;
    if (dueDateFrom || dueDateTo) n++;
    return n;
  }, [
    selectedStatus,
    priorityFilter,
    assignorFilter,
    selectedSheetId,
    dueDateFrom,
    dueDateTo,
  ]);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    selectedSheetId !== 'all' ||
    selectedStatus !== 'ALL' ||
    activeAdvancedCount > 0;

  const filteredDelegations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const startMs = dueDateFrom
      ? new Date(`${dueDateFrom}T00:00:00`).getTime()
      : null;
    const endMs = dueDateTo
      ? new Date(`${dueDateTo}T23:59:59.999`).getTime()
      : null;

    return delegations.filter((t) => {
      if (selectedSheetId === 'NO_TEMPLATE') {
        if (t.sheetId) return false;
      } else if (selectedSheetId !== 'all' && t.sheetId !== selectedSheetId) {
        return false;
      }

      if (
        selectedStatus !== 'ALL' &&
        String(t.status || '').toUpperCase() !== selectedStatus
      ) {
        return false;
      }

      if (
        priorityFilter !== 'ALL' &&
        String(t.priority || '').toUpperCase() !== priorityFilter
      ) {
        return false;
      }

      if (assignorFilter !== 'ALL' && t.assignorId !== assignorFilter) {
        return false;
      }

      if (startMs !== null || endMs !== null) {
        if (!t.dueDate) return false;
        const dueMs = new Date(t.dueDate).getTime();
        if (isNaN(dueMs)) return false;
        if (startMs !== null && dueMs < startMs) return false;
        if (endMs !== null && dueMs > endMs) return false;
      }

      if (q) {
        const clientName = getClientDisplayName(t.assignee).toLowerCase();
        const clientFull = `${t.assignee?.firstName || ''} ${t.assignee?.lastName || ''}`.toLowerCase();
        const hay = [
          t.title,
          t.priority,
          t.status,
          clientName,
          clientFull,
          t.sheet?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    delegations,
    searchTerm,
    selectedSheetId,
    selectedStatus,
    priorityFilter,
    assignorFilter,
    dueDateFrom,
    dueDateTo,
  ]);

  const displayedDelegations = useMemo(
    () => filteredDelegations.slice(0, visibleCount),
    [filteredDelegations, visibleCount]
  );

  const filteredSheets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sheets;
    return sheets.filter((s) => {
      const clientName = s.allowedConsumers?.[0]
        ? getClientDisplayName(s.allowedConsumers[0]).toLowerCase()
        : '';
      const fieldNames = (s.fields || []).map((f) => f.name).join(' ');
      const fieldCount = String(s.fields?.length || 0);
      const hay = `${s.name} ${s.description || ''} ${clientName} ${fieldNames}`.toLowerCase();
      return hay.includes(q) || fieldCount === q;
    });
  }, [sheets, searchTerm]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSheetId('all');
    setSelectedStatus('ALL');
    setPriorityFilter('ALL');
    setAssignorFilter('ALL');
    setDueDateFrom('');
    setDueDateTo('');
  };

  const handleLoadMore = () => {
    if (activeTab !== 'TASKS') return;
    if (visibleCount < filteredDelegations.length) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!apiUrl || !token) return;
    try {
      await consumerDelegationService.deleteDelegation(apiUrl, token, taskId);
      hapticFeedback.success();
      setDelegations((prev) => prev.filter((d) => d.id !== taskId));
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Action Failed',
        err?.message || 'Unable to delete task.'
      );
    }
  };

  const handleDeleteSheet = async (sheetId: string) => {
    if (!apiUrl || !token) return;
    try {
      await consumerDelegationService.deleteSheet(apiUrl, token, sheetId);
      hapticFeedback.success();
      setSheets((prev) => prev.filter((s) => s.id !== sheetId));
      if (selectedSheetId === sheetId) setSelectedSheetId('all');
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Action Failed',
        err?.message || 'Unable to delete template.'
      );
    }
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    const isTaskFiltered =
      Boolean(searchTerm.trim()) ||
      selectedStatus !== 'ALL' ||
      activeAdvancedCount > 0;

    if (activeTab === 'TASKS') {
      return (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconCircle,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.12)
                  : Brand.orangeBg,
              },
            ]}
          >
            <Feather name="external-link" size={24} color={Brand.orange} />
          </View>
          <Text
            style={[
              styles.emptyTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {isTaskFiltered
              ? 'No tasks found matching your filters.'
              : 'No Client Delegations Yet'}
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            {isTaskFiltered
              ? 'Adjust your filters or search keywords to view tasks.'
              : 'Assign tasks, manage workflows, and oversee client delegations.'}
          </Text>

          {isTaskFiltered ? (
            <TouchableOpacity
              style={[
                styles.emptyActionOutlineBtn,
                { borderColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                handleResetFilters();
              }}
            >
              <Feather name="rotate-ccw" size={13} color={Brand.orange} />
              <Text style={styles.emptyActionOutlineText}>Reset Filters</Text>
            </TouchableOpacity>
          ) : canCreateTask ? (
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={() => {
                setPreselectedSheet(null);
                setTaskModalOpen(true);
              }}
            >
              <Feather name="plus" size={14} color="#ffffff" />
              <Text style={styles.emptyActionBtnText}>New Allocation</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      );
    }

    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.12)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="layers" size={24} color={Brand.orange} />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm.trim()
            ? `No templates found matching "${searchTerm}".`
            : 'No client templates found.'}
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          Click "New Template" to create one.
        </Text>
        {!searchTerm.trim() && canCreateSheet ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setSheetModalOpen(true)}
          >
            <Feather name="plus" size={14} color="#ffffff" />
            <Text style={styles.emptyActionBtnText}>New Template</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
    if (
      activeTab === 'TASKS' &&
      displayedDelegations.length < filteredDelegations.length &&
      !loading
    ) {
      return (
        <View style={styles.footerMoreWrap}>
          <TouchableOpacity
            style={[
              styles.loadMoreBtn,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={handleLoadMore}
          >
            <Text
              style={[
                styles.loadMoreBtnText,
                { color: isDark ? '#e5e5e5' : '#0f172a' },
              ]}
            >
              Load More ({displayedDelegations.length} of{' '}
              {filteredDelegations.length})
            </Text>
            <Feather name="chevron-down" size={14} color={Brand.orange} />
          </TouchableOpacity>
          <View style={{ height: 96 }} />
        </View>
      );
    }
    return <View style={{ height: 96 }} />;
  };

  const listData =
    loading
      ? []
      : activeTab === 'TASKS'
        ? (displayedDelegations as any[])
        : (filteredSheets as any[]);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
            Back
          </Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Client Delegation
          </Text>
        </View>

        <View style={styles.navRightBtn} />
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={listData}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          ListHeaderComponent={
            <>
              <AdminClientDelegationHeaderCard
                activeTab={activeTab}
                onTabChange={setActiveTab}
                pendingCount={pendingCount}
                completedCount={completedCount}
                totalTemplates={sheets.length}
              />

              <AdminClientDelegationFilterBar
                activeTab={activeTab}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                sheets={sheets}
                selectedSheetId={selectedSheetId}
                onSelectSheet={setSelectedSheetId}
                sheetCounts={sheetCounts}
                selectedStatus={selectedStatus}
                onSelectStatus={setSelectedStatus}
                statusCounts={statusCounts}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setFiltersOpen(true)}
                isFiltered={isFiltered}
                onResetFilters={handleResetFilters}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          renderItem={({ item }) =>
            activeTab === 'TASKS' ? (
              <AdminClientDelegationCard
                task={item as ConsumerDelegation}
                onPress={(t) => setDetailTask(t)}
                onVerify={(t) => setDetailTask(t)}
                onDelete={canDeleteTask ? handleDeleteTask : undefined}
                canVerify={canVerify}
              />
            ) : (
              <AdminClientTemplateCard
                sheet={item as ConsumerSheet}
                usageCount={sheetCounts[item.id] || 0}
                onOpenWorkspace={(s, initialTab) => {
                  setWorkspaceInitialTab(initialTab);
                  setWorkspaceSheet(s);
                }}
                onSingleCreate={(s) => {
                  setPreselectedSheet(s);
                  setTaskModalOpen(true);
                }}
                onDeleteSheet={canDeleteSheet ? handleDeleteSheet : undefined}
                canCreateTask={canCreateTask}
              />
            )
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData({ refresh: true })}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Bottom-center FAB matching portal action button per tab */}
        {((activeTab === 'TASKS' && canCreateTask) ||
          (activeTab === 'TEMPLATES' && canCreateSheet)) && (
            <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
              <TouchableOpacity
                style={styles.floatingActionBtn}
                activeOpacity={0.88}
                onPress={() => {
                  hapticFeedback.selection();
                  if (activeTab === 'TASKS') {
                    setPreselectedSheet(null);
                    setTaskModalOpen(true);
                  } else {
                    setSheetModalOpen(true);
                  }
                }}
              >
                <Feather name="plus" size={17} color="#ffffff" />
                <Text style={styles.floatingActionBtnText}>
                  {activeTab === 'TASKS' ? 'New Allocation' : 'New Template'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
      </View>

      {/* Verify / View Task Modal */}
      <AdminClientTaskDetailModal
        visible={Boolean(detailTask)}
        task={detailTask}
        sheets={sheets}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canVerify={canVerify}
        canDelete={canDeleteTask}
        onClose={() => setDetailTask(null)}
        onVerified={() => loadData({ refresh: true })}
        onDelete={handleDeleteTask}
      />

      {/* Allocate New Task Modal */}
      <AdminClientTaskFormModal
        visible={taskModalOpen}
        availableSheets={sheets}
        preselectedSheet={preselectedSheet}
        clients={clients}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onClose={() => {
          setTaskModalOpen(false);
          setPreselectedSheet(null);
        }}
        onSuccess={() => {
          setActiveTab('TASKS');
          loadData({ refresh: true });
        }}
      />

      {/* Create Client Template Modal */}
      <AdminClientSheetModal
        visible={sheetModalOpen}
        clients={clients}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onClose={() => setSheetModalOpen(false)}
        onSuccess={() => {
          setActiveTab('TEMPLATES');
          loadData({ refresh: true });
        }}
      />

      {/* Template Workspace (Bulk Upload + Active Tasks) Modal */}
      <AdminClientTemplateWorkspaceModal
        visible={Boolean(workspaceSheet)}
        sheet={workspaceSheet}
        initialTab={workspaceInitialTab}
        tasks={delegations}
        clients={clients}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canCreateTask={canCreateTask}
        onClose={() => setWorkspaceSheet(null)}
        onOpenTask={(t) => {
          setWorkspaceSheet(null);
          setDetailTask(t);
        }}
        onBulkCreated={() => loadData({ refresh: true })}
      />

      {/* Filter Tasks Modal matching portal DelegationTable filters */}
      <AdminClientDelegationFiltersModal
        visible={filtersOpen}
        statusFilter={selectedStatus}
        priorityFilter={priorityFilter}
        assignorFilter={assignorFilter}
        sheetFilter={selectedSheetId}
        dueDateFrom={dueDateFrom}
        dueDateTo={dueDateTo}
        assignors={assignorsList}
        sheets={sheets}
        onClose={() => setFiltersOpen(false)}
        onApply={({
          status,
          priority,
          assignorId,
          sheetId,
          dueDateFrom: fromD,
          dueDateTo: toD,
        }) => {
          setSelectedStatus(status);
          setPriorityFilter(priority);
          setAssignorFilter(assignorId);
          setSelectedSheetId(sheetId);
          setDueDateFrom(fromD);
          setDueDateTo(toD);
        }}
        onReset={handleResetFilters}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  navTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17.5,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 270,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  emptyActionOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  emptyActionOutlineText: {
    color: Brand.orange,
    fontSize: 12,
    fontWeight: '700',
  },
  footerMoreWrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
    alignItems: 'center',
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  loadMoreBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
