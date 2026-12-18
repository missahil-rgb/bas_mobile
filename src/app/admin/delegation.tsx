// Breadcrumb: bas_mobile/src/app/admin/delegation.tsx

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
  Share,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  CreateDelegationDTO,
  DelegationConfig,
  DelegationEmployeeRef,
  DelegationHolidayRef,
  DelegationRecord,
  DelegationSheet,
  DelegationSubtask,
  DelegationTabScope,
  NotificationTemplateRef,
  adminDelegationService,
  formatDateTimeShort,
  getEffectiveDueDate,
  getEmployeeDisplayName,
  isTaskCreator,
  isTaskOverdue,
  isTaskVerifier,
  AdminDelegationHeaderCard,
  AdminDelegationFilterBar,
  AdminDelegationCard,
  AdminDelegationSheetModal,
  AdminDelegationFormModal,
  AdminDelegationDetailModal,
  AdminDelegationFiltersModal,
} from '../../components/admin/delegation';

const PAGE_SIZE = 20;

const DEFAULT_CONFIG: DelegationConfig = {
  statuses: [
    'UPCOMING',
    'PENDING',
    'IN_PROGRESS',
    'SUBMITTED',
    'RETURNED',
    'COMPLETED',
    'CANCELLED',
  ],
  priorities: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
  fieldTypes: ['TEXT', 'NUMBER', 'DATE', 'DROPDOWN', 'BOOLEAN', 'FILE'],
  shiftEndTime: '19:00',
};

const csvEscape = (val: unknown): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export default function AdminDelegationScreen() {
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
  const userId = user?.id || (user as any)?.userId;

  const canViewAll = canCap('view_all_delegations');
  const canCreate = canCap('create_delegation') && Boolean(userEmpId);
  const canCreateSheet = canCap('create_delegation_sheets');
  const canEditSheet = canCap('edit_delegation') || canCreateSheet;
  const canDeleteSheet = canCap('delete_delegation_sheets');
  const hasMasterEdit = canCap('master_delegation_edit');
  const hasMasterCancel = canCap('master_delegation_cancel');
  const hasMasterSubmit = canCap('master_delegation_submit');
  const hasMasterVerify =
    canCap('master_delegation_verify') || hasMasterSubmit;
  const hasNormalVerify = canCap('verify_delegation');

  const canReviewTask = useCallback(
    (task: DelegationRecord): boolean => {
      if (String(task.status || '').toUpperCase() !== 'SUBMITTED') return false;
      if (hasMasterVerify) return true;
      return (
        hasNormalVerify &&
        (isTaskCreator(task, user) || isTaskVerifier(task, userEmpId, userId))
      );
    },
    [hasMasterVerify, hasNormalVerify, user, userEmpId, userId]
  );

  // Scope & Data States
  const [scope, setScope] = useState<DelegationTabScope>(
    canViewAll ? 'all' : 'inbox'
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  const [tasks, setTasks] = useState<DelegationRecord[]>([]);
  const [sheets, setSheets] = useState<DelegationSheet[]>([]);
  const [employees, setEmployees] = useState<DelegationEmployeeRef[]>([]);
  const [holidays, setHolidays] = useState<DelegationHolidayRef[]>([]);
  const [notificationTemplates, setNotificationTemplates] = useState<
    NotificationTemplateRef[]
  >([]);
  const [config, setConfig] = useState<DelegationConfig>(DEFAULT_CONFIG);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSheetId, setSelectedSheetId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [assignorFilter, setAssignorFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Modals
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [editingSheet, setEditingSheet] = useState<DelegationSheet | null>(
    null
  );
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DelegationRecord | null>(null);
  const [detailTask, setDetailTask] = useState<DelegationRecord | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const loadMeta = useCallback(async () => {
    if (!apiUrl || !token) return;
    const [sheetsRes, cfgRes, empsRes, holsRes, tplRes] = await Promise.allSettled([
      adminDelegationService.getAllSheets(apiUrl, token),
      adminDelegationService.getConfig(apiUrl, token),
      adminDelegationService.getEmployees(apiUrl, token),
      adminDelegationService.getHolidays(apiUrl, token),
      adminDelegationService.getNotificationTemplates(apiUrl, token),
    ]);

    if (sheetsRes.status === 'fulfilled') setSheets(sheetsRes.value);
    if (cfgRes.status === 'fulfilled') setConfig(cfgRes.value);
    if (empsRes.status === 'fulfilled') setEmployees(empsRes.value);
    if (holsRes.status === 'fulfilled') setHolidays(holsRes.value);
    if (tplRes.status === 'fulfilled') setNotificationTemplates(tplRes.value);
  }, [apiUrl, token]);

  const loadTasks = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) {
        setRefreshing(true);
      } else if (!opts?.silent) {
        setLoading(true);
      }
      try {
        const list = await adminDelegationService.listDelegations(
          apiUrl,
          token,
          scope
        );
        setTasks(list);
      } catch (err: any) {
        console.warn('Delegation load failed:', err?.message || err);
        if (!opts?.silent) {
          Alert.alert(
            'Load Error',
            err?.message || 'Unable to load delegation tasks.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, scope]
  );

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Real-time WebSocket updates
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    if (!socket) return;

    const refresh = () => loadTasks({ silent: true });
    socket.on('delegation_created', refresh);
    socket.on('delegation_updated', refresh);
    socket.on('delegation_verified', refresh);
    socket.on('delegation_status_updated', refresh);

    return () => {
      socket.off('delegation_created', refresh);
      socket.off('delegation_updated', refresh);
      socket.off('delegation_verified', refresh);
      socket.off('delegation_status_updated', refresh);
    };
  }, [token, apiUrl, loadTasks]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    scope,
    selectedSheetId,
    selectedStatus,
    priorityFilter,
    assigneeFilter,
    assignorFilter,
    startDate,
    endDate,
    searchTerm,
  ]);

  // Computed counts & ranking matching bas_frontend DelegationPage.tsx
  const sheetCounts = useMemo(() => {
    const map: Record<string, number> = {};
    tasks.forEach((t) => {
      if (t.sheetId) map[t.sheetId] = (map[t.sheetId] || 0) + 1;
    });
    return map;
  }, [tasks]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: tasks.length,
      SUBMITTED: 0,
      PENDING: 0,
      IN_PROGRESS: 0,
      RETURNED: 0,
      COMPLETED: 0,
      OVERDUE: 0,
      CANCELLED: 0,
    };
    tasks.forEach((t) => {
      const st = String(t.status || 'PENDING').toUpperCase();
      if (counts[st] !== undefined) counts[st] += 1;
      if (isTaskOverdue(t)) counts.OVERDUE += 1;
    });
    return counts;
  }, [tasks]);

  const headerStats = useMemo(() => {
    const open =
      (statusCounts.PENDING || 0) +
      (statusCounts.IN_PROGRESS || 0) +
      (statusCounts.RETURNED || 0);
    return {
      open,
      review: statusCounts.SUBMITTED || 0,
      overdue: statusCounts.OVERDUE || 0,
      completed: statusCounts.COMPLETED || 0,
    };
  }, [statusCounts]);

  const processedTasks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      if (selectedSheetId !== 'all' && t.sheetId !== selectedSheetId) {
        return false;
      }
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter !== 'ALL' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (assignorFilter !== 'ALL') {
        const tAssignorId = t.assignorId || t.assignor?.id || '';
        if (String(tAssignorId) !== String(assignorFilter)) return false;
      }
      if (startDate || endDate) {
        const raw = getEffectiveDueDate(t) || t.startDate || t.createdAt;
        const dt = raw ? new Date(raw) : null;
        if (!dt || isNaN(dt.getTime())) return false;
        const itemDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        if (startDate && itemDate < startDate) return false;
        if (endDate && itemDate > endDate) return false;
      }
      if (selectedStatus === 'OVERDUE') {
        if (!isTaskOverdue(t)) return false;
      } else if (
        selectedStatus !== 'ALL' &&
        String(t.status || '').toUpperCase() !== selectedStatus
      ) {
        return false;
      }
      if (q) {
        const assignee = getEmployeeDisplayName(t.assignee).toLowerCase();
        const assignor = getEmployeeDisplayName(t.assignor).toLowerCase();
        const sheetName = (t.sheet?.name || '').toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          assignee.includes(q) ||
          assignor.includes(q) ||
          sheetName.includes(q)
        );
      }
      return true;
    });

    const getStatusRank = (t: DelegationRecord): number => {
      if (canReviewTask(t)) return 0;
      switch (String(t.status || '').toUpperCase()) {
        case 'SUBMITTED':
          return 1;
        case 'RETURNED':
          return 2;
        case 'PENDING':
          return 3;
        case 'IN_PROGRESS':
          return 4;
        case 'UPCOMING':
          return 5;
        case 'COMPLETED':
          return 6;
        case 'CANCELLED':
          return 7;
        default:
          return 99;
      }
    };

    return [...filtered].sort((a, b) => {
      const rA = getStatusRank(a);
      const rB = getStatusRank(b);
      if (rA !== rB) return rA - rB;
      const dA = new Date(getEffectiveDueDate(a) || 0).getTime() || Infinity;
      const dB = new Date(getEffectiveDueDate(b) || 0).getTime() || Infinity;
      return dA - dB;
    });
  }, [
    tasks,
    selectedSheetId,
    priorityFilter,
    assignorFilter,
    assigneeFilter,
    startDate,
    endDate,
    selectedStatus,
    searchTerm,
    canReviewTask,
  ]);

  const displayedTasks = useMemo(
    () => processedTasks.slice(0, visibleCount),
    [processedTasks, visibleCount]
  );

  const activeAdvancedCount =
    (selectedStatus !== 'ALL' ? 1 : 0) +
    (priorityFilter !== 'ALL' ? 1 : 0) +
    (assigneeFilter !== 'ALL' ? 1 : 0) +
    (assignorFilter !== 'ALL' ? 1 : 0) +
    (startDate || endDate ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    selectedSheetId !== 'all' ||
    selectedStatus !== 'ALL' ||
    activeAdvancedCount > 0;

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSheetId('all');
    setSelectedStatus('ALL');
    setPriorityFilter('ALL');
    setAssigneeFilter('ALL');
    setAssignorFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleLoadMore = () => {
    if (visibleCount < processedTasks.length) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  };

  // Action Handlers
  const handleSaveSheet = async (data: any) => {
    if (editingSheet) {
      await adminDelegationService.updateSheet(
        apiUrl,
        token!,
        editingSheet.id,
        data
      );
    } else {
      await adminDelegationService.createSheet(apiUrl, token!, data);
    }
    hapticFeedback.success();
    setEditingSheet(null);
    await Promise.all([loadMeta(), loadTasks({ silent: true })]);
  };

  const handleDeleteSheet = (sheet: DelegationSheet) => {
    Alert.alert(
      'Delete Template',
      `Delete template "${sheet.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminDelegationService.deleteSheet(
                apiUrl,
                token!,
                sheet.id
              );
              if (selectedSheetId === sheet.id) setSelectedSheetId('all');
              setSheetModalOpen(false);
              hapticFeedback.success();
              await Promise.all([loadMeta(), loadTasks({ silent: true })]);
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete template.'
              );
            }
          },
        },
      ]
    );
  };

  const handleSaveTask = async (
    payload: CreateDelegationDTO & { id?: string }
  ) => {
    if (payload.id) {
      await adminDelegationService.updateDelegation(
        apiUrl,
        token!,
        payload.id,
        payload,
        hasMasterEdit
      );
    } else {
      await adminDelegationService.createDelegation(apiUrl, token!, payload);
    }
    hapticFeedback.success();
    setEditingTask(null);
    await loadTasks({ silent: true });
  };

  const confirmCancelTask = (task: DelegationRecord) => {
    Alert.alert('Cancel Task', `Cancel delegation "${task.title}"?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Task',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminDelegationService.cancelDelegation(
              apiUrl,
              token!,
              task.id,
              hasMasterCancel
            );
            hapticFeedback.success();
            await loadTasks({ silent: true });
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Unable to cancel task.');
          }
        },
      },
    ]);
  };

  const handleRunScheduler = async () => {
    try {
      await adminDelegationService.runScheduler(apiUrl, token!);
      hapticFeedback.success();
      await loadTasks({ silent: true });
      Alert.alert(
        'Scheduler Complete',
        'Delegation upcoming & reminder scheduler ran successfully.'
      );
    } catch (err: any) {
      Alert.alert(
        'Scheduler Failed',
        err?.message || 'Unable to trigger delegation scheduler.'
      );
    }
  };

  const handleExportCsv = async () => {
    hapticFeedback.selection();
    if (processedTasks.length === 0) {
      Alert.alert('Export CSV', 'No delegation tasks match the current view.');
      return;
    }

    const header = [
      'Title',
      'Priority',
      'Status',
      'Assignor',
      'Assignee',
      'Template',
      'Start Date',
      'Due Date',
    ].join(',');

    const lines = processedTasks.map((t) =>
      [
        csvEscape(t.title),
        csvEscape(t.priority),
        csvEscape(isTaskOverdue(t) ? 'OVERDUE' : t.status),
        csvEscape(getEmployeeDisplayName(t.assignor, 'System')),
        csvEscape(getEmployeeDisplayName(t.assignee)),
        csvEscape(t.sheet?.name || 'Standard'),
        csvEscape(formatDateTimeShort(t.startDate)),
        csvEscape(formatDateTimeShort(getEffectiveDueDate(t))),
      ].join(',')
    );

    try {
      await Share.share({
        title: `Delegation Tasks (${processedTasks.length})`,
        message: [header, ...lines].join('\n'),
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Unable to share CSV.');
    }
  };

  const syncSelectedTask = async (taskId: string) => {
    await loadTasks({ silent: true });
    const fresh = await adminDelegationService.getById(apiUrl, token!, taskId);
    if (fresh) setDetailTask(fresh);
  };

  const renderEmpty = () => {
    if (loading) return <SkeletonLoader type="list" count={4} />;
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
          <Feather name="share-2" size={26} color={Brand.orange} />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Delegations Found' : 'No Delegations Yet'}
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No tasks match your current search or filter criteria.'
            : 'Assign tasks with templates, sub-tasks, verifiers & deadlines here.'}
        </Text>
        {isFiltered ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              hapticFeedback.selection();
              handleResetFilters();
            }}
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
    if (displayedTasks.length < processedTasks.length && !loading) {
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
              Load More ({displayedTasks.length} of {processedTasks.length})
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

      {/* Top Navbar matching AdminGstScreen / AdminChecklistsScreen */}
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
            Task Delegation
          </Text>
        </View>

        <View style={styles.navRightBtn} />
      </View>

      <View style={styles.body}>
        <FlatList
          data={loading ? [] : displayedTasks}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          ListHeaderComponent={
            <>
              <AdminDelegationHeaderCard
                scope={scope}
                onScopeChange={setScope}
                totalTasks={tasks.length}
                openCount={headerStats.open}
                reviewCount={headerStats.review}
                overdueCount={headerStats.overdue}
                completedCount={headerStats.completed}
                onCreateSheet={() => {
                  setEditingSheet(null);
                  setSheetModalOpen(true);
                }}
                onRunScheduler={handleRunScheduler}
                onExportCsv={handleExportCsv}
                canCreateSheet={canCreateSheet}
                canViewAll={canViewAll}
              />

              <AdminDelegationFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                sheets={sheets}
                selectedSheetId={selectedSheetId}
                onSelectSheet={setSelectedSheetId}
                onEditSheet={(sheet) => {
                  setEditingSheet(sheet);
                  setSheetModalOpen(true);
                }}
                canEditSheet={canEditSheet}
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
          renderItem={({ item }) => {
            const st = String(item.status || '').toUpperCase();
            const canEditItem =
              hasMasterEdit || (canCap('edit_delegation') && isTaskCreator(item, user));
            const canCancelItem =
              hasMasterCancel || (canCap('delete_delegation') && isTaskCreator(item, user));
            return (
              <AdminDelegationCard
                task={item}
                needsMyReview={canReviewTask(item)}
                onPress={() => setDetailTask(item)}
                onEdit={
                  canEditItem && st !== 'COMPLETED' && st !== 'CANCELLED'
                    ? () => {
                        setEditingTask(item);
                        setFormModalOpen(true);
                      }
                    : undefined
                }
                onCancel={
                  canCancelItem && st !== 'COMPLETED' && st !== 'CANCELLED'
                    ? () => confirmCancelTask(item)
                    : undefined
                }
              />
            );
          }}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                loadMeta();
                loadTasks({ refresh: true });
              }}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {canCreate ? (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setEditingTask(null);
                setFormModalOpen(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Delegate Task</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Modals */}
      <AdminDelegationSheetModal
        visible={sheetModalOpen}
        initialData={editingSheet}
        employees={employees}
        fieldTypes={config.fieldTypes}
        onClose={() => {
          setSheetModalOpen(false);
          setEditingSheet(null);
        }}
        onSubmit={handleSaveSheet}
        onDelete={handleDeleteSheet}
        canDelete={canDeleteSheet}
      />

      <AdminDelegationFormModal
        visible={formModalOpen}
        initialData={editingTask}
        defaultSheetId={selectedSheetId}
        currentUserEmployeeId={userEmpId}
        hasMasterEdit={hasMasterEdit}
        sheets={sheets}
        employees={employees}
        holidays={holidays}
        notificationTemplates={notificationTemplates}
        config={config}
        onClose={() => {
          setFormModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
      />

      <AdminDelegationDetailModal
        visible={Boolean(detailTask)}
        task={detailTask}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={
          Boolean(detailTask) &&
          (hasMasterEdit ||
            (canCap('edit_delegation') && isTaskCreator(detailTask, user)))
        }
        canCancel={
          Boolean(detailTask) &&
          (hasMasterCancel ||
            (canCap('delete_delegation') && isTaskCreator(detailTask, user)))
        }
        canReview={detailTask ? canReviewTask(detailTask) : false}
        canSubmit={
          Boolean(detailTask) &&
          (hasMasterSubmit ||
            String(detailTask?.assigneeId) === String(userEmpId))
        }
        isAssigneeOrMaster={
          Boolean(detailTask) &&
          (hasMasterEdit ||
            hasMasterSubmit ||
            String(detailTask?.assigneeId) === String(userEmpId))
        }
        onClose={() => setDetailTask(null)}
        onEdit={() => {
          if (detailTask) {
            setEditingTask(detailTask);
            setFormModalOpen(true);
          }
        }}
        onCancelTask={() => {
          if (detailTask) confirmCancelTask(detailTask);
        }}
        onVerify={async (approved, feedback) => {
          if (!detailTask) return;
          await adminDelegationService.verifyDelegation(
            apiUrl,
            token!,
            detailTask.id,
            approved,
            feedback
          );
          hapticFeedback.success();
          await syncSelectedTask(detailTask.id);
        }}
        onUpdateStatus={async (nextStatus) => {
          if (!detailTask) return;
          await adminDelegationService.updateStatus(
            apiUrl,
            token!,
            detailTask.id,
            nextStatus,
            { useMasterSubmit: hasMasterSubmit }
          );
          hapticFeedback.success();
          await syncSelectedTask(detailTask.id);
        }}
        onUpdateSubtasks={async (subtasks: DelegationSubtask[]) => {
          if (!detailTask) return;
          await adminDelegationService.updateSubtasks(
            apiUrl,
            token!,
            detailTask.id,
            subtasks
          );
          await syncSelectedTask(detailTask.id);
        }}
        onOpenChat={() => {
          if (!detailTask) return;
          const targetUserId =
            String(detailTask.assigneeId) === String(userEmpId)
              ? detailTask.assignor?.user?.id || detailTask.assignor?.userId
              : detailTask.assignee?.user?.id || detailTask.assignee?.userId;
          setDetailTask(null);
          if (targetUserId) {
            router.push(`/admin/chat?userId=${targetUserId}` as any);
          } else {
            router.push('/admin/chat' as any);
          }
        }}
      />

      <AdminDelegationFiltersModal
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        statusFilter={selectedStatus}
        onStatusChange={setSelectedStatus}
        priorities={config.priorities}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        employees={employees}
        assigneeFilter={assigneeFilter}
        onAssigneeChange={setAssigneeFilter}
        assignorFilter={assignorFilter}
        onAssignorChange={setAssignorFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onReset={() => {
          setSelectedStatus('ALL');
          setPriorityFilter('ALL');
          setAssigneeFilter('ALL');
          setAssignorFilter('ALL');
          setStartDate('');
          setEndDate('');
        }}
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
    backgroundColor: primaryAlpha(0.12),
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
    left: 0,
    right: 0,
    bottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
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

