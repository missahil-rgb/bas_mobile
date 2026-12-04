// Breadcrumb: bas_mobile/src/app/admin/checklists.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  ChecklistConfig,
  ChecklistEmployeeRef,
  ChecklistGroup,
  ChecklistHolidayRef,
  ChecklistMaster,
  ChecklistScreenMode,
  ChecklistTaskInstance,
  CreateChecklistMasterDTO,
  adminChecklistService,
  getEmployeeFullName,
  AdminChecklistHeaderCard,
  AdminChecklistFilterBar,
  AdminChecklistMasterCard,
  AdminChecklistTaskRowCard,
  AdminChecklistGroupModal,
  AdminChecklistMasterModal,
  AdminChecklistDetailModal,
  AdminChecklistSchedulerModal,
  AdminChecklistBulkModal,
  AdminChecklistFiltersModal,
} from '../../components/admin/checklist';

const PAGE_SIZE = 20;

const DEFAULT_CONFIG: ChecklistConfig = {
  frequencies: ['DAILY', 'WEEKLY', 'MONTHLY'],
  policies: ['SKIP', 'NEXT_WORKING_DAY'],
  fieldTypes: ['TEXT', 'NUMBER', 'YES_NO', 'PHOTO'],
};

export default function AdminChecklistsScreen() {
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

  const canCreateGroup = canCap('create_checklist_group');
  const canEditGroup =
    canCap('edit_checklist_group') || canCap('create_checklist_group');
  const canDeleteGroup = canCap('delete_checklist_group');
  const canCreateMaster = canCap('create_checklist_master');
  const canEditMaster = canCap('edit_checklist_master');
  const canDeleteMaster = canCap('delete_checklist_master');
  const canManageScheduler = canCap('manage_checklist_scheduler');
  const canViewTasks = canCap('view_all_tasks');
  const canApproveTask = canCap('complete_task');
  const canCancelTask = canCap('cancel_checklist_task');
  const canDeleteTask = canCap('delete_checklist_task');

  // Screen mode & loading
  const [mode, setMode] = useState<ChecklistScreenMode>('MASTERS');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Core data
  const [groups, setGroups] = useState<ChecklistGroup[]>([]);
  const [masters, setMasters] = useState<ChecklistMaster[]>([]);
  const [tasks, setTasks] = useState<ChecklistTaskInstance[]>([]);
  const [employees, setEmployees] = useState<ChecklistEmployeeRef[]>([]);
  const [holidays, setHolidays] = useState<ChecklistHolidayRef[]>([]);
  const [config, setConfig] = useState<ChecklistConfig>(DEFAULT_CONFIG);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('ALL');
  const [frequencyFilter, setFrequencyFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Bulk Mode
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>([]);
  const [bulkUpdateType, setBulkUpdateType] = useState<
    'ASSIGNEE' | 'SCHEDULE' | null
  >(null);

  // Modals
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ChecklistGroup | null>(null);
  const [masterModalOpen, setMasterModalOpen] = useState(false);
  const [editingMaster, setEditingMaster] = useState<ChecklistMaster | null>(
    null
  );
  const [detailMaster, setDetailMaster] = useState<ChecklistMaster | null>(
    null
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [schedulerRunning, setSchedulerRunning] = useState(false);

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
        const [groupsRes, mastersRes, empsRes, holsRes, cfgRes, tasksRes] =
          await Promise.allSettled([
            adminChecklistService.getGroups(apiUrl, token),
            adminChecklistService.getMasters(apiUrl, token),
            adminChecklistService.getEmployees(apiUrl, token),
            adminChecklistService.getHolidays(apiUrl, token),
            adminChecklistService.getConfig(apiUrl, token),
            canViewTasks
              ? adminChecklistService.getAllTasks(apiUrl, token, {
                  page: 1,
                  limit: 60,
                })
              : Promise.resolve({ tasks: [], totalCount: 0 }),
          ]);

        if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value);
        if (mastersRes.status === 'fulfilled') setMasters(mastersRes.value);
        if (empsRes.status === 'fulfilled') setEmployees(empsRes.value);
        if (holsRes.status === 'fulfilled') setHolidays(holsRes.value);
        if (cfgRes.status === 'fulfilled') setConfig(cfgRes.value);
        if (tasksRes.status === 'fulfilled') setTasks(tasksRes.value.tasks);
      } catch (err: any) {
        console.warn('Checklist load failed:', err?.message || err);
        if (!opts?.silent) {
          Alert.alert(
            'Load Failed',
            err?.message || 'Unable to load checklist data.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canViewTasks]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setSelectedMasterIds([]);
  }, [
    mode,
    selectedGroupId,
    searchTerm,
    frequencyFilter,
    assigneeFilter,
    historyStatusFilter,
  ]);

  const groupNameMap = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach((g) => map.set(g.id, g.name));
    return map;
  }, [groups]);

  const masterCountsByGroup = useMemo(() => {
    const counts: Record<string, number> = {};
    masters.forEach((m) => {
      counts[m.groupId] = (counts[m.groupId] || 0) + 1;
    });
    return counts;
  }, [masters]);

  const filteredMasters = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return masters.filter((m) => {
      if (selectedGroupId !== 'ALL' && m.groupId !== selectedGroupId) {
        return false;
      }
      if (frequencyFilter !== 'ALL' && m.frequency !== frequencyFilter) {
        return false;
      }
      if (assigneeFilter !== 'ALL' && m.primaryEmpId !== assigneeFilter) {
        return false;
      }
      if (q) {
        const gName = (groupNameMap.get(m.groupId) || '').toLowerCase();
        const empName = getEmployeeFullName(m.primaryEmp).toLowerCase();
        return (
          m.taskName.toLowerCase().includes(q) ||
          gName.includes(q) ||
          empName.includes(q)
        );
      }
      return true;
    });
  }, [
    masters,
    selectedGroupId,
    frequencyFilter,
    assigneeFilter,
    searchTerm,
    groupNameMap,
  ]);

  const filteredTasks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tasks.filter((t) => {
      if (
        selectedGroupId !== 'ALL' &&
        t.master?.groupId !== selectedGroupId
      ) {
        return false;
      }
      if (
        frequencyFilter !== 'ALL' &&
        t.master?.frequency !== frequencyFilter
      ) {
        return false;
      }
      if (
        assigneeFilter !== 'ALL' &&
        String(t.assignedToId || t.assignedTo?.id || '') !== assigneeFilter
      ) {
        return false;
      }
      if (
        historyStatusFilter !== 'ALL' &&
        String(t.status || '').toUpperCase() !== historyStatusFilter
      ) {
        return false;
      }
      if (q) {
        const emp = getEmployeeFullName(t.assignedTo).toLowerCase();
        const tName = (t.master?.taskName || '').toLowerCase();
        return tName.includes(q) || emp.includes(q);
      }
      return true;
    });
  }, [
    tasks,
    selectedGroupId,
    frequencyFilter,
    assigneeFilter,
    historyStatusFilter,
    searchTerm,
  ]);

  const totalMatching =
    mode === 'MASTERS' ? filteredMasters.length : filteredTasks.length;

  const displayedItems = useMemo(() => {
    return mode === 'MASTERS'
      ? filteredMasters.slice(0, visibleCount)
      : filteredTasks.slice(0, visibleCount);
  }, [mode, filteredMasters, filteredTasks, visibleCount]);

  const activeAdvancedCount =
    (frequencyFilter !== 'ALL' ? 1 : 0) + (assigneeFilter !== 'ALL' ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    selectedGroupId !== 'ALL' ||
    activeAdvancedCount > 0 ||
    (mode === 'HISTORY' && historyStatusFilter !== 'ALL');

  const dailyCount = useMemo(
    () => masters.filter((m) => m.frequency === 'DAILY').length,
    [masters]
  );
  const weeklyMonthlyCount = useMemo(
    () =>
      masters.filter((m) => m.frequency === 'WEEKLY' || m.frequency === 'MONTHLY')
        .length,
    [masters]
  );

  const historyStats = useMemo(() => {
    let pending = 0;
    let review = 0;
    let completed = 0;
    let missed = 0;
    tasks.forEach((t) => {
      const st = String(t.status || '').toUpperCase();
      if (st === 'PENDING') pending += 1;
      else if (st === 'PENDING_REVIEW') review += 1;
      else if (st === 'COMPLETED') completed += 1;
      else if (st === 'MISSED') missed += 1;
    });
    return { total: tasks.length, pending, review, completed, missed };
  }, [tasks]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedGroupId('ALL');
    setFrequencyFilter('ALL');
    setAssigneeFilter('ALL');
    setHistoryStatusFilter('ALL');
  };

  const handleLoadMore = () => {
    if (visibleCount < totalMatching) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  };

  // CRUD Handlers
  const handleSaveGroup = async (data: {
    name: string;
    allowedEmployeeIds: string[];
  }) => {
    if (editingGroup) {
      await adminChecklistService.updateGroup(
        apiUrl,
        token!,
        editingGroup.id,
        data
      );
      hapticFeedback.success();
    } else {
      await adminChecklistService.createGroup(apiUrl, token!, data);
      hapticFeedback.success();
    }
    setEditingGroup(null);
    await loadData({ silent: true });
  };

  const confirmDeleteGroup = (group: ChecklistGroup) => {
    Alert.alert(
      'Delete Group',
      `Are you sure you want to delete checklist group "${group.name}"? Associated rules may become hidden.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminChecklistService.deleteGroup(
                apiUrl,
                token!,
                group.id
              );
              if (selectedGroupId === group.id) setSelectedGroupId('ALL');
              setGroupModalOpen(false);
              hapticFeedback.success();
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete group.'
              );
            }
          },
        },
      ]
    );
  };

  const handleSaveMaster = async (data: CreateChecklistMasterDTO) => {
    if (editingMaster) {
      await adminChecklistService.updateMaster(
        apiUrl,
        token!,
        editingMaster.id,
        data
      );
      hapticFeedback.success();
    } else {
      await adminChecklistService.createMaster(apiUrl, token!, data);
      hapticFeedback.success();
    }
    setEditingMaster(null);
    await loadData({ silent: true });
  };

  const confirmDeleteMaster = (master: ChecklistMaster) => {
    Alert.alert('Delete Checklist Rule', `Delete "${master.taskName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminChecklistService.deleteMaster(
              apiUrl,
              token!,
              master.id
            );
            hapticFeedback.success();
            await loadData({ silent: true });
          } catch (err: any) {
            Alert.alert(
              'Delete Failed',
              err?.message || 'Unable to delete task.'
            );
          }
        },
      },
    ]);
  };

  const handleBulkDelete = () => {
    if (selectedMasterIds.length === 0) return;
    Alert.alert(
      'Bulk Delete Rules',
      `Delete ${selectedMasterIds.length} selected checklist rule(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              await Promise.all(
                selectedMasterIds.map((id) =>
                  adminChecklistService.deleteMaster(apiUrl, token!, id)
                )
              );
              setSelectedMasterIds([]);
              setBulkMode(false);
              hapticFeedback.success();
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert(
                'Bulk Delete Failed',
                err?.message || 'Unable to delete rules.'
              );
            }
          },
        },
      ]
    );
  };

  const handleBulkUpdateSubmit = async (payload: Record<string, any>) => {
    await Promise.all(
      selectedMasterIds.map((id) =>
        adminChecklistService.updateMaster(apiUrl, token!, id, payload)
      )
    );
    setSelectedMasterIds([]);
    setBulkMode(false);
    hapticFeedback.success();
    await loadData({ silent: true });
  };

  const handleRunScheduler = async (filters: {
    employeeId: string;
    groupId: string;
  }) => {
    setSchedulerRunning(true);
    try {
      await adminChecklistService.generateTasks(apiUrl, token!, filters);
      hapticFeedback.success();
      setSchedulerOpen(false);
      await loadData({ silent: true });
      Alert.alert(
        'Scheduler Complete',
        "Today's checklist tasks have been generated."
      );
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Scheduler Failed',
        err?.message || 'Unable to run scheduler.'
      );
    } finally {
      setSchedulerRunning(false);
    }
  };

  const handleApproveRun = async (inst: ChecklistTaskInstance) => {
    try {
      await adminChecklistService.approveTask(apiUrl, token!, inst.id);
      hapticFeedback.success();
      await loadData({ silent: true });
    } catch (err: any) {
      Alert.alert('Approve Failed', err?.message || 'Unable to approve run.');
    }
  };

  const handleCancelRun = async (inst: ChecklistTaskInstance) => {
    Alert.alert(
      'Cancel Checklist Run',
      `Cancel "${inst.master?.taskName || 'task'}" scheduled entry?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Entry',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminChecklistService.cancelTask(apiUrl, token!, inst.id);
              hapticFeedback.success();
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Unable to cancel run.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteRun = async (inst: ChecklistTaskInstance) => {
    Alert.alert(
      'Delete Execution Record',
      'Permanently remove this execution record?',
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminChecklistService.deleteTaskInstance(
                apiUrl,
                token!,
                inst.id
              );
              hapticFeedback.success();
              await loadData({ silent: true });
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Unable to delete run.');
            }
          },
        },
      ]
    );
  };

  const openNewMasterModal = () => {
    hapticFeedback.selection();
    if (groups.length === 0) {
      Alert.alert(
        'Create Group First',
        'Please create a Checklist Group before adding tasks.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'New Group',
            onPress: () => {
              setEditingGroup(null);
              setGroupModalOpen(true);
            },
          },
        ]
      );
      return;
    }
    setEditingMaster(null);
    setMasterModalOpen(true);
  };

  const renderEmpty = () => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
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
                ? 'rgba(249, 115, 22, 0.12)'
                : '#fff7ed',
            },
          ]}
        >
          <Feather name="check-square" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered
            ? 'No Checklists Match Filters'
            : mode === 'MASTERS'
              ? 'No Checklist Rules'
              : 'No Execution Runs'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No checklist items match your current search or filters.'
            : mode === 'MASTERS'
              ? 'Create checklist groups, schedules, custom input fields, and rules here.'
              : 'Use Run Scheduler or adjust filters to inspect task execution.'}
        </Text>

        {isFiltered ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              hapticFeedback.selection();
              handleResetFilters();
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color={Brand.orange}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
    if (displayedItems.length < totalMatching && !loading) {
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
            onPress={() => {
              hapticFeedback.selection();
              handleLoadMore();
            }}
            activeOpacity={0.78}
          >
            <Text
              style={[
                styles.loadMoreBtnText,
                { color: isDark ? '#e5e5e5' : '#0f172a' },
              ]}
            >
              Load More ({displayedItems.length} of {totalMatching})
            </Text>
            <Feather name="chevron-down" size={14} color={Brand.orange} />
          </TouchableOpacity>
          <View style={{ height: 90 }} />
        </View>
      );
    }

    return <View style={{ height: 90 }} />;
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar matching AdminGstScreen / AdminClientsScreen */}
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
            Checklists
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            loadData({ refresh: true });
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Main Body */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : (displayedItems as any[])}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          ListHeaderComponent={
            <>
              <AdminChecklistHeaderCard
                mode={mode}
                onModeChange={setMode}
                totalGroups={groups.length}
                totalMasters={masters.length}
                dailyCount={dailyCount}
                weeklyMonthlyCount={weeklyMonthlyCount}
                historyStats={historyStats}
                bulkMode={bulkMode}
                onToggleBulkMode={() => {
                  setBulkMode((prev) => !prev);
                  setSelectedMasterIds([]);
                }}
                onCreateGroup={() => {
                  setEditingGroup(null);
                  setGroupModalOpen(true);
                }}
                onOpenScheduler={() => setSchedulerOpen(true)}
                canCreateGroup={canCreateGroup}
                canManageScheduler={canManageScheduler}
                canEditMaster={canEditMaster}
              />

              <AdminChecklistFilterBar
                mode={mode}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                groups={groups}
                selectedGroupId={selectedGroupId}
                onSelectGroup={setSelectedGroupId}
                onEditGroup={(grp) => {
                  setEditingGroup(grp);
                  setGroupModalOpen(true);
                }}
                canEditGroup={canEditGroup}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setFiltersOpen(true)}
                historyStatusFilter={historyStatusFilter}
                onHistoryStatusChange={setHistoryStatusFilter}
                masterCountsByGroup={masterCountsByGroup}
                bulkMode={bulkMode}
                selectedCount={selectedMasterIds.length}
                totalFilteredCount={filteredMasters.length}
                onSelectAll={() => {
                  if (
                    selectedMasterIds.length === filteredMasters.length &&
                    filteredMasters.length > 0
                  ) {
                    setSelectedMasterIds([]);
                  } else {
                    setSelectedMasterIds(filteredMasters.map((m) => m.id));
                  }
                }}
                onBulkAssign={() => setBulkUpdateType('ASSIGNEE')}
                onBulkSchedule={() => setBulkUpdateType('SCHEDULE')}
                onBulkDelete={handleBulkDelete}
                canDeleteMaster={canDeleteMaster}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          renderItem={({ item }) =>
            mode === 'MASTERS' ? (
              <AdminChecklistMasterCard
                master={item}
                groupName={groupNameMap.get(item.groupId) || 'Checklist'}
                bulkMode={bulkMode}
                isSelected={selectedMasterIds.includes(item.id)}
                onToggleSelect={(id) =>
                  setSelectedMasterIds((prev) =>
                    prev.includes(id)
                      ? prev.filter((x) => x !== id)
                      : [...prev, id]
                  )
                }
                onPress={() => setDetailMaster(item)}
                onEdit={() => {
                  setEditingMaster(item);
                  setMasterModalOpen(true);
                }}
                onDelete={() => confirmDeleteMaster(item)}
                canEdit={canEditMaster}
                canDelete={canDeleteMaster}
              />
            ) : (
              <AdminChecklistTaskRowCard
                instance={item}
                onApprove={() => handleApproveRun(item)}
                onCancel={() => handleCancelRun(item)}
                onDelete={() => handleDeleteRun(item)}
                canApprove={canApproveTask}
                canCancel={canCancelTask}
                canDelete={canDeleteTask}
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

        {/* Floating Action Pill matching AdminGstScreen / AdminClientsScreen */}
        {canCreateMaster && mode === 'MASTERS' ? (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={openNewMasterModal}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>New Task</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Modals */}
      <AdminChecklistGroupModal
        visible={groupModalOpen}
        initialData={editingGroup}
        employees={employees}
        onClose={() => {
          setGroupModalOpen(false);
          setEditingGroup(null);
        }}
        onSubmit={handleSaveGroup}
        onDelete={confirmDeleteGroup}
        canDelete={canDeleteGroup}
      />

      <AdminChecklistMasterModal
        visible={masterModalOpen}
        initialData={editingMaster}
        defaultGroupId={selectedGroupId !== 'ALL' ? selectedGroupId : undefined}
        groups={groups}
        employees={employees}
        holidays={holidays}
        config={config}
        onClose={() => {
          setMasterModalOpen(false);
          setEditingMaster(null);
        }}
        onSubmit={handleSaveMaster}
      />

      <AdminChecklistDetailModal
        visible={Boolean(detailMaster)}
        master={detailMaster}
        groupName={
          detailMaster
            ? groupNameMap.get(detailMaster.groupId) || 'Checklist'
            : ''
        }
        onClose={() => setDetailMaster(null)}
        onEdit={() => {
          if (detailMaster) {
            setEditingMaster(detailMaster);
            setMasterModalOpen(true);
          }
        }}
        onDelete={() => {
          if (detailMaster) confirmDeleteMaster(detailMaster);
        }}
        canEdit={canEditMaster}
        canDelete={canDeleteMaster}
      />

      <AdminChecklistFiltersModal
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        frequencies={config.frequencies}
        frequencyFilter={frequencyFilter}
        onFrequencyChange={setFrequencyFilter}
        employees={employees}
        assigneeFilter={assigneeFilter}
        onAssigneeChange={setAssigneeFilter}
        onReset={() => {
          setFrequencyFilter('ALL');
          setAssigneeFilter('ALL');
        }}
      />

      <AdminChecklistSchedulerModal
        visible={schedulerOpen}
        employees={employees}
        groups={groups}
        running={schedulerRunning}
        onClose={() => setSchedulerOpen(false)}
        onConfirm={handleRunScheduler}
      />

      <AdminChecklistBulkModal
        visible={Boolean(bulkUpdateType)}
        updateType={bulkUpdateType}
        selectedIds={selectedMasterIds}
        employees={employees}
        onClose={() => setBulkUpdateType(null)}
        onSubmit={handleBulkUpdateSubmit}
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minWidth: 64,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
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
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyActionBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
  },
  emptyActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  footerMoreWrap: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  loadMoreBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  floatingActionContainer: {
    position: 'absolute',
    right: 16,
    bottom: 24,
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 99,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});
