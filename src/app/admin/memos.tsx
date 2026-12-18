// Breadcrumb: bas_mobile/src/app/admin/memos.tsx

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import {
  downloadOrSaveFile,
  encodeBase64,
} from '../../components/staff/attendance/attendanceExportHelper';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminFmsTemplateOption,
  AdminMemoClientOption,
  AdminMemoDepartmentOption,
  AdminMemoEmployeeOption,
  AdminMemoRecord,
  AdminMemoStats,
  AdminMemoStatusFilter,
  AdminMemoTab,
  AdminWorkTypeOption,
  adminMemoService,
  getMemoClientDisplay,
  getMemoPersonName,
  AdminMemoHeaderCard,
  AdminMemoFilterBar,
  AdminMemoCard,
  AdminMemoFormModal,
  AdminMemoDetailModal,
  AdminMemoFiltersModal,
  AdminWorkTypeModal,
  AdminMemoTransferModal,
  downloadMemoReceiptPdf,
} from '../../components/admin/memo';

const PAGE_SIZE = 20;

const DEFAULT_STATS: AdminMemoStats = {
  total: 0,
  fees: 0,
  active: 0,
  done: 0,
  cancelled: 0,
  cancelledFees: 0,
  notTransferred: 0,
  overdue: 0,
};

const csvEscape = (val: unknown): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export default function AdminMemosScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { queue, departmentId } = useLocalSearchParams<{
    queue?: string;
    departmentId?: string;
  }>();
  const { apiUrl, token, user, hasCapability, workspaceConfig } = useAuth();
  const { theme, isDark } = useTheme();

  const hasCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canCreate = hasCap('create_memo');
  const canEdit = hasCap('edit_memo');
  const canCancel = hasCap('cancel_memo');
  const canComplete = hasCap('mark_memo_complete') || canEdit;
  const canWorkTypes = hasCap('view_work_types');
  const canTransfer = hasCap('start_fms_flow');

  const editorName = useMemo(() => {
    const full = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
    return user?.username || full || 'Admin';
  }, [user]);

  // 20-row server pagination state
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [memos, setMemos] = useState<AdminMemoRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<AdminMemoStats>(DEFAULT_STATS);

  // Dependencies
  const [clients, setClients] = useState<AdminMemoClientOption[]>([]);
  const [employees, setEmployees] = useState<AdminMemoEmployeeOption[]>([]);
  const [departments, setDepartments] = useState<AdminMemoDepartmentOption[]>(
    []
  );
  const [workTypes, setWorkTypes] = useState<AdminWorkTypeOption[]>([]);
  const [workflows, setWorkflows] = useState<AdminFmsTemplateOption[]>([]);

  // Filters
  const [activeTab, setActiveTab] = useState<AdminMemoTab>(queue === 'transfer' ? 'NOT_TRANSFERRED' : 'ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<AdminMemoStatusFilter>(queue === 'overdue' ? 'OVERDUE' : 'ALL');
  const [priorityFilters, setPriorityFilters] = useState<string[]>([]);
  const [workTypeFilters, setWorkTypeFilters] = useState<string[]>([]);
  const [workflowFilters, setWorkflowFilters] = useState<string[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState(departmentId || '');

  useEffect(() => {
    if (departmentId !== undefined) {
      setDepartmentFilter(departmentId || '');
    }
  }, [departmentId]);
  const [primaryInChargeFilter, setPrimaryInChargeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Modals
  const [selectedMemo, setSelectedMemo] = useState<AdminMemoRecord | null>(
    null
  );
  const [editingMemo, setEditingMemo] = useState<AdminMemoRecord | null>(null);
  const [transferMemo, setTransferMemo] = useState<AdminMemoRecord | null>(
    null
  );
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showWorkTypeModal, setShowWorkTypeModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [downloadingMemoId, setDownloadingMemoId] = useState<string | null>(null);

  const fetchSeqRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const loadDependencies = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const deps = await adminMemoService.getDependencies(apiUrl, token);
      setClients(deps.clients);
      setEmployees(deps.employees);
      setDepartments(deps.departments);
      setWorkTypes(deps.workTypes);
      setWorkflows(deps.workflows);
    } catch (err) {
      console.warn('Failed to load memo dependencies:', err);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    loadDependencies();
  }, [loadDependencies]);

  const fetchMemos = useCallback(
    async (options?: {
      pageNum?: number;
      append?: boolean;
      refresh?: boolean;
      silent?: boolean;
    }) => {
      if (!apiUrl || !token) return;
      const targetPage = options?.pageNum ?? 1;
      const append = Boolean(options?.append);
      const seq = ++fetchSeqRef.current;

      if (append) {
        setLoadingMore(true);
      } else if (options?.refresh) {
        setRefreshing(true);
      } else if (!options?.silent) {
        setLoading(true);
      }

      try {
        const res = await adminMemoService.listMemos(apiUrl, token, {
          page: targetPage,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          isNotTransferred: activeTab === 'NOT_TRANSFERRED',
          isOverdue: statusFilter === 'OVERDUE' ? true : undefined,
          status:
            statusFilter !== 'ALL' && statusFilter !== 'OVERDUE'
              ? [statusFilter]
              : undefined,
          priority: priorityFilters.length > 0 ? priorityFilters : undefined,
          workType: workTypeFilters.length > 0 ? workTypeFilters : undefined,
          fmsTemplateIds:
            workflowFilters.length > 0 ? workflowFilters : undefined,
          departmentId: departmentFilter || undefined,
          primaryInChargeId: primaryInChargeFilter || undefined,
          startDate: startDate.trim() || undefined,
          endDate: endDate.trim() || undefined,
        });

        if (seq !== fetchSeqRef.current) return;

        setStats(res.stats);
        setTotalRecords(res.total);
        setPage(targetPage);
        setMemos((prev) => {
          if (!append) return res.data;
          const ids = new Set(prev.map((m) => m.id));
          const merged = [...prev];
          for (const item of res.data) {
            if (!ids.has(item.id)) merged.push(item);
          }
          return merged;
        });
      } catch (err: any) {
        if (seq !== fetchSeqRef.current) return;
        console.warn('Failed to fetch memos:', err?.message || err);
        if (!options?.silent && !append) {
          Alert.alert(
            'Load Failed',
            err?.message || 'Unable to fetch work memos.'
          );
        }
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [
      apiUrl,
      token,
      debouncedSearch,
      activeTab,
      statusFilter,
      priorityFilters,
      workTypeFilters,
      workflowFilters,
      departmentFilter,
      primaryInChargeFilter,
      startDate,
      endDate,
    ]
  );

  useEffect(() => {
    fetchMemos({ pageNum: 1, append: false });
  }, [fetchMemos]);

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const refreshQuietly = () => {
      fetchMemos({ pageNum: 1, append: false, silent: true });
    };
    socket.on('new_notification', refreshQuietly);
    return () => {
      socket.off('new_notification', refreshQuietly);
    };
  }, [token, apiUrl, fetchMemos]);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings');
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showTransferModal) {
        setShowTransferModal(false);
        setTransferMemo(null);
        return true;
      }
      if (showWorkTypeModal) {
        setShowWorkTypeModal(false);
        return true;
      }
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      if (showFormModal) {
        setShowFormModal(false);
        setEditingMemo(null);
        return true;
      }
      if (showDetailModal) {
        setShowDetailModal(false);
        setSelectedMemo(null);
        return true;
      }
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [
    showTransferModal,
    showWorkTypeModal,
    showFiltersModal,
    showFormModal,
    showDetailModal,
    handleBack,
  ])
  );

  const hasMore = memos.length < totalRecords;

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    fetchMemos({ pageNum: page + 1, append: true });
  };

  const togglePriorityFilter = (p: string) => {
    setPriorityFilters((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const toggleWorkTypeFilter = (wt: string) => {
    setWorkTypeFilters((prev) =>
      prev.includes(wt) ? prev.filter((x) => x !== wt) : [...prev, wt]
    );
  };

  const toggleWorkflowFilter = (wfId: string) => {
    setWorkflowFilters((prev) =>
      prev.includes(wfId) ? prev.filter((x) => x !== wfId) : [...prev, wfId]
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveTab('ALL');
    setStatusFilter('ALL');
    setPriorityFilters([]);
    setWorkTypeFilters([]);
    setWorkflowFilters([]);
    setDepartmentFilter('');
    setPrimaryInChargeFilter('');
    setStartDate('');
    setEndDate('');
  };

  const activeAdvancedCount = useMemo(() => {
    let cnt =
      priorityFilters.length + workTypeFilters.length + workflowFilters.length;
    if (departmentFilter) cnt += 1;
    if (primaryInChargeFilter) cnt += 1;
    if (startDate.trim() || endDate.trim()) cnt += 1;
    return cnt;
  }, [
    priorityFilters,
    workTypeFilters,
    workflowFilters,
    departmentFilter,
    primaryInChargeFilter,
    startDate,
    endDate,
  ]);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    activeTab !== 'ALL' ||
    statusFilter !== 'ALL' ||
    activeAdvancedCount > 0;

  const handleExportCsv = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    try {
      const exportRes = await adminMemoService.listMemos(apiUrl, token, {
        page: 1,
        limit: 50000,
        isExport: true,
        search: debouncedSearch || undefined,
        isNotTransferred: activeTab === 'NOT_TRANSFERRED',
        isOverdue: statusFilter === 'OVERDUE' ? true : undefined,
        status:
          statusFilter !== 'ALL' && statusFilter !== 'OVERDUE'
            ? [statusFilter]
            : undefined,
        priority: priorityFilters.length > 0 ? priorityFilters : undefined,
        workType: workTypeFilters.length > 0 ? workTypeFilters : undefined,
        fmsTemplateIds:
          workflowFilters.length > 0 ? workflowFilters : undefined,
        departmentId: departmentFilter || undefined,
        primaryInChargeId: primaryInChargeFilter || undefined,
        startDate: startDate.trim() || undefined,
        endDate: endDate.trim() || undefined,
      });

      const rows = exportRes.data || [];
      if (rows.length === 0) {
        Alert.alert('Export CSV', 'No memos match your active filters.');
        return;
      }

      const header = [
        'Memo No',
        'Status',
        'Priority',
        'Client',
        'File No',
        'Work Type',
        'Due Date',
        'Department',
        'Primary In-Charge',
        'Tentative Fees',
        'Advance',
        'Payment Mode',
      ].join(',');

      const lines = rows.map((m) =>
        [
          csvEscape(m.memoNo),
          csvEscape(m.status),
          csvEscape(m.priority || 'MEDIUM'),
          csvEscape(getMemoClientDisplay(m)),
          csvEscape(m.fileNo || m.client?.fileNo || ''),
          csvEscape(m.workType),
          csvEscape(m.dueDate ? m.dueDate.slice(0, 10) : ''),
          csvEscape(m.department?.name || ''),
          csvEscape(getMemoPersonName(m.primaryInCharge)),
          m.tentativeFees ?? 0,
          m.advance ?? 0,
          csvEscape(m.paymentMode || ''),
        ].join(',')
      );

      const stamp = new Date().toISOString().split('T')[0];
      const fileName = `Work_Memos_${stamp}.csv`;
      const csvContent = `\uFEFF${[header, ...lines].join('\n')}`;

      if (Platform.OS !== 'ios') {
        await downloadOrSaveFile(fileName, csvContent, 'text/csv');
      } else {
        const base64Data = encodeBase64(csvContent);
        const docUri = `${FileSystem.documentDirectory}${fileName}`;
        await FileSystem.writeAsStringAsync(docUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        Alert.alert('Download Complete', `"${fileName}" is ready.`, [
          { text: 'OK', style: 'cancel' },
          {
            text: 'Share / Save to Files',
            onPress: () => {
              Share.share({ title: fileName, url: docUri }).catch(() => {});
            },
          },
        ]);
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Unable to export memos.');
    }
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
                ? primaryAlpha(0.12)
                : Brand.orangeBg,
            },
          ]}
        >
          <Feather name="file-text" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Memos Found' : 'No Work Memos'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No work memos match your current search and filter criteria.'
            : 'Assign client work, staff responsibilities, due dates, and track workflows here.'}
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
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : canCreate ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              setEditingMemo(null);
              setShowFormModal(true);
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Create Work Memo</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerMoreWrap}>
          <View style={styles.loadingMoreRow}>
            <ActivityIndicator size="small" color={Brand.orange} />
            <Text
              style={[
                styles.loadingMoreText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Loading next 20 memos...
            </Text>
          </View>
          <View style={{ height: 90 }} />
        </View>
      );
    }

    if (hasMore && !loading) {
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
              Load More ({memos.length} of {totalRecords})
            </Text>
            <Feather name="chevron-down" size={14} color={Brand.orange} />
          </TouchableOpacity>
          <View style={{ height: 90 }} />
        </View>
      );
    }

    return <View style={{ height: 90 }} />;
  };

  const handleDownloadReceipt = useCallback(
    async (memo: AdminMemoRecord) => {
      if (downloadingMemoId) return;
      setDownloadingMemoId(memo.id);
      try {
        await downloadMemoReceiptPdf(memo, { workspaceConfig });
      } finally {
        setDownloadingMemoId(null);
      }
    },
    [downloadingMemoId, workspaceConfig]
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navbar matching AdminReferralsScreen / AdminPaymentsScreen */}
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
            Work Memos
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : memos}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <AdminMemoCard
              memo={item}
              canEdit={canEdit}
              onPress={() => {
                setSelectedMemo(item);
                setShowDetailModal(true);
              }}
              onEdit={() => {
                setEditingMemo(item);
                setShowFormModal(true);
              }}
              onTransfer={
                canTransfer
                  ? () => {
                      setTransferMemo(item);
                      setShowTransferModal(true);
                    }
                  : undefined
              }
              onDownloadReceipt={() => handleDownloadReceipt(item)}
              downloadingReceipt={downloadingMemoId === item.id}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminMemoHeaderCard
                stats={stats}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onOpenWorkTypes={
                  canWorkTypes ? () => setShowWorkTypeModal(true) : undefined
                }
                onExportCsv={handleExportCsv}
              />

              <AdminMemoFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                stats={stats}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                onResetFilters={handleResetFilters}
                isFiltered={isFiltered}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchMemos({ pageNum: 1, refresh: true })}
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
                setEditingMemo(null);
                setShowFormModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>New Memo</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Create / Edit Work Memo Form */}
      <AdminMemoFormModal
        visible={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingMemo(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        editorName={editorName}
        clients={clients}
        employees={employees}
        departments={departments}
        workTypes={workTypes}
        initialData={editingMemo}
        onSaved={() => {
          fetchMemos({ pageNum: 1, append: false, silent: true });
        }}
      />

      {/* Work Memo Detail Sheet */}
      <AdminMemoDetailModal
        visible={showDetailModal}
        memo={selectedMemo}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canComplete={canComplete}
        canCancel={canCancel}
        canTransfer={canTransfer}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedMemo(null);
        }}
        onEdit={(m) => {
          setEditingMemo(m);
          setShowFormModal(true);
        }}
        onTransfer={(m) => {
          setTransferMemo(m);
          setShowTransferModal(true);
        }}
        onDownloadReceipt={handleDownloadReceipt}
        downloadingReceipt={
          Boolean(selectedMemo && downloadingMemoId === selectedMemo.id)
        }
        onMutated={() => {
          fetchMemos({ pageNum: 1, append: false, silent: true });
        }}
      />

      {/* Advanced Filters Sheet */}
      <AdminMemoFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        selectedPriorities={priorityFilters}
        onTogglePriority={togglePriorityFilter}
        selectedWorkTypes={workTypeFilters}
        onToggleWorkType={toggleWorkTypeFilter}
        selectedWorkflows={workflowFilters}
        onToggleWorkflow={toggleWorkflowFilter}
        departmentFilter={departmentFilter}
        setDepartmentFilter={setDepartmentFilter}
        primaryInChargeFilter={primaryInChargeFilter}
        setPrimaryInChargeFilter={setPrimaryInChargeFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        workTypes={workTypes}
        workflows={workflows}
        departments={departments}
        employees={employees}
        onResetAll={handleResetFilters}
      />

      {/* Work Types Manager Sheet */}
      <AdminWorkTypeModal
        visible={showWorkTypeModal}
        onClose={() => setShowWorkTypeModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialWorkTypes={workTypes}
        onChanged={loadDependencies}
      />

      {/* Transfer Memo to FMS Sheet */}
      <AdminMemoTransferModal
        visible={showTransferModal}
        onClose={() => {
          setShowTransferModal(false);
          setTransferMemo(null);
        }}
        memo={transferMemo}
        workflows={workflows}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onTransferred={() => {
          fetchMemos({ pageNum: 1, append: false, silent: true });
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
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 12,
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
  },
  navRightBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 48,
    height: 34,
  },
  body: {
    flex: 1,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  footerMoreWrap: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  loadingMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  loadingMoreText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  loadMoreBtnText: {
    fontSize: 13,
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
    shadowRadius: 8,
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

