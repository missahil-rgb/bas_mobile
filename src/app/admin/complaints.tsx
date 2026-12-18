// Breadcrumb: bas_mobile/src/app/admin/complaints.tsx

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { downloadFileToDevice } from '../../utils/fileDownloadHelper';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminComplaint,
  AdminComplaintOption,
  AdminComplaintSortKey,
  AdminComplaintStats,
  adminComplaintService,
  parseComplaintAttachments,
  AdminComplaintHeaderCard,
  AdminComplaintFilterBar,
  AdminComplaintCard,
  AdminComplaintDetailModal,
  AdminComplaintStatusModal,
  AdminComplaintFiltersModal,
} from '../../components/admin/complaint';
import { CreateComplaintModal } from '../../components/staff/complaint/CreateComplaintModal';

const PAGE_SIZE = 20;

export default function AdminComplaintsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {status: homeStatus} = useLocalSearchParams<{status?:string}>();
  const { apiUrl, token, user, isAdministrator, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const hasCap = useCallback(
    (cap: string) => {
      if (isAdministrator) return true;
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [isAdministrator, user?.capabilities, hasCapability]
  );

  const canCreate = hasCap('create_complaint');
  const canEditStatus = hasCap('edit_complaint');

  // Data & 20-row pagination state
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalFiltered, setTotalFiltered] = useState(0);

  const [stats, setStats] = useState<AdminComplaintStats>({
    total: 0,
    open: 0,
    resolved: 0,
    allTotal: 0,
  });

  // Options for advanced department filter
  const [departments, setDepartments] = useState<AdminComplaintOption[]>([]);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(homeStatus && ['OPEN','PENDING','APPROVED'].includes(homeStatus) ? homeStatus : 'ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortKey, setSortKey] = useState<AdminComplaintSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const SORT_CYCLE: {
    key: AdminComplaintSortKey;
    dir: 'asc' | 'desc';
    label: string;
  }[] = [
    { key: 'date', dir: 'desc', label: 'Date' },
    { key: 'date', dir: 'asc', label: 'Date' },
    { key: 'ticketNo', dir: 'desc', label: 'Ticket #' },
    { key: 'client', dir: 'asc', label: 'Client' },
    { key: 'status', dir: 'asc', label: 'Status' },
  ];

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Date';

  const handleCycleSort = () => {
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortKey(next.key);
    setSortDir(next.dir);
  };

  // Modals
  const [selectedComplaint, setSelectedComplaint] =
    useState<AdminComplaint | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [isChipsScrolling, setIsChipsScrolling] = useState(false);
  const fetchSeqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (!apiUrl || !token) return;
    adminComplaintService
      .getOptions(apiUrl, token)
      .then((opts) => setDepartments(opts.departments || []))
      .catch(() => { });
  }, [apiUrl, token]);

  const loadComplaintsPage = useCallback(
    async (
      pageToLoad = 1,
      options: { isRefresh?: boolean; isLoadMore?: boolean; silent?: boolean } = {}
    ) => {
      if (!apiUrl || !token) return;
      const { isRefresh = false, isLoadMore = false, silent = false } = options;

      const reqSeq = ++fetchSeqRef.current;

      if (isLoadMore) {
        setLoadingMore(true);
      } else if (isRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoading(true);
      }

      try {
        const res = await adminComplaintService.getAllComplaints(
          apiUrl,
          token,
          {
            page: pageToLoad,
            limit: PAGE_SIZE,
            status: statusFilter !== 'ALL' ? statusFilter : undefined,
            targetDeptId: deptFilter !== 'ALL' ? deptFilter : undefined,
            search: debouncedSearch.trim() || undefined,
            startDate: startDate.trim() || undefined,
            endDate: endDate.trim() || undefined,
          }
        );

        if (reqSeq !== fetchSeqRef.current) return;

        setComplaints((prev) =>
          pageToLoad === 1 ? res.items : [...prev, ...res.items]
        );
        setStats(res.stats);
        setPage(res.pagination.page);
        setHasMore(res.pagination.hasMore);
        setTotalFiltered(res.pagination.total);
      } catch (err: any) {
        if (reqSeq !== fetchSeqRef.current) return;
        console.warn('Failed to load client complaints:', err?.message || err);
        if (!silent && !isLoadMore) {
          Alert.alert(
            'Error',
            err?.message || 'Could not load client complaints.'
          );
        }
      } finally {
        if (reqSeq === fetchSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [
      apiUrl,
      token,
      statusFilter,
      deptFilter,
      debouncedSearch,
      startDate,
      endDate,
    ]
  );

  useEffect(() => {
    loadComplaintsPage(1);
  }, [loadComplaintsPage]);

  // Socket real-time sync
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const onRealtime = () => {
      loadComplaintsPage(1, { silent: true });
    };

    socket.on('new_notification', onRealtime);
    socket.on('complaint_created', onRealtime);
    socket.on('complaint_updated', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('complaint_created', onRealtime);
      socket.off('complaint_updated', onRealtime);
    };
  }, [token, apiUrl, loadComplaintsPage]);

  const handleLoadMore = () => {
    if (hasMore && !loading && !loadingMore && !refreshing) {
      loadComplaintsPage(page + 1, { isLoadMore: true });
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setDeptFilter('ALL');
    setStartDate('');
    setEndDate('');
    setSortKey('date');
    setSortDir('desc');
  };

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
    const onBackPress = () => {
      if (showDetailModal) {
        setShowDetailModal(false);
        return true;
      }
      if (showStatusModal) {
        setShowStatusModal(false);
        return true;
      }
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      if (showCreateModal) {
        setShowCreateModal(false);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    handleBack,
    showDetailModal,
    showStatusModal,
    showFiltersModal,
    showCreateModal,
  ])
  );

  const handleDownloadAttachment = async (item: AdminComplaint) => {
    const attachments = parseComplaintAttachments(item.fileUrl);
    if (!attachments.length || !apiUrl || !token) return;
    if (attachments.length > 1) {
      setSelectedComplaint(item);
      setShowDetailModal(true);
      return;
    }
    const firstUrl = attachments[0];
    try {
      const cleanPath = firstUrl.split('?')[0];
      const filename =
        cleanPath.split('/').pop() ||
        `${item.ticketNo || 'Complaint'}_Evidence.pdf`;
      await downloadFileToDevice({
        urlOrPath: firstUrl,
        fileName: filename,
        apiUrl,
        token,
        openAfterDownload: true,
      });
    } catch (err: any) {
      Alert.alert(
        'Download Error',
        err?.message || 'Could not download attachment.'
      );
    }
  };

  const handleStatusUpdated = (updated: AdminComplaint) => {
    setComplaints((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
    );
    if (selectedComplaint && selectedComplaint.id === updated.id) {
      setSelectedComplaint({ ...selectedComplaint, ...updated });
    }
    loadComplaintsPage(1, { silent: true });
  };

  const sortedComplaints = useMemo(() => {
    const list = [...complaints];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') {
        cmp =
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime();
      } else if (sortKey === 'ticketNo') {
        cmp = (a.ticketNo || '').localeCompare(b.ticketNo || '');
      } else if (sortKey === 'client') {
        cmp = (a.clientName || '').localeCompare(b.clientName || '');
      } else if (sortKey === 'status') {
        cmp = (a.status || '').localeCompare(b.status || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [complaints, sortKey, sortDir]);

  const activeAdvancedCount =
    (deptFilter !== 'ALL' ? 1 : 0) +
    (startDate.trim() ? 1 : 0) +
    (endDate.trim() ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    statusFilter !== 'ALL' ||
    activeAdvancedCount > 0;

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
          <Feather name="alert-triangle" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Complaints Found' : 'No Complaints Logged'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No client complaints match your current search and filter criteria.'
            : 'Monitor client service grievances, assign departments, and resolve escalations here.'}
        </Text>

        {isFiltered ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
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
            onPress={() => setShowCreateModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Log Complaint</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoaderBox}>
          <ActivityIndicator size="small" color={Brand.orange} />
          <Text
            style={[
              styles.footerText,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            Loading next 20 complaints...
          </Text>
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
              Load More ({complaints.length} of {totalFiltered})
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

      {/* Screen Header Bar matching AdminReferralsScreen */}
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
            Client Complaints
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Content Body */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : sortedComplaints}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <AdminComplaintCard
              complaint={item}
              canEditStatus={canEditStatus}
              onPress={() => {
                setSelectedComplaint(item);
                setShowDetailModal(true);
              }}
              onUpdateStatus={() => {
                setSelectedComplaint(item);
                setShowStatusModal(true);
              }}
              onDownloadAttachment={() => handleDownloadAttachment(item)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminComplaintHeaderCard
                stats={stats}
                loadedCount={complaints.length}
                activeStatus={statusFilter}
                onSelectStatus={setStatusFilter}
              />

              <AdminComplaintFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                stats={stats}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                isFiltered={isFiltered}
                onResetFilters={handleResetFilters}
                sortLabel={currentSortLabel}
                sortDir={sortDir}
                onCycleSort={handleCycleSort}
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
              onRefresh={() => loadComplaintsPage(1, { isRefresh: true })}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button matching AdminReferralsScreen */}
        {canCreate && (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setShowCreateModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Log Complaint</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Complaint Dossier Modal */}
      <AdminComplaintDetailModal
        visible={showDetailModal}
        complaint={selectedComplaint}
        onClose={() => {
          setShowDetailModal(false);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        canEditStatus={canEditStatus}
        onStatusUpdated={handleStatusUpdated}
      />

      {/* Update Workflow Status Modal */}
      <AdminComplaintStatusModal
        visible={showStatusModal}
        complaint={selectedComplaint}
        onClose={() => setShowStatusModal(false)}
        apiUrl={apiUrl || ''}
        token={token}
        onStatusUpdated={handleStatusUpdated}
      />

      {/* Department & Date Filters Modal */}
      <AdminComplaintFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        departments={departments}
        deptFilter={deptFilter}
        setDeptFilter={setDeptFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={handleResetFilters}
      />

      {/* Create Complaint Modal */}
      <CreateComplaintModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCreated={() => loadComplaintsPage(1, { isRefresh: true })}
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
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 48,
    height: 38,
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
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 260,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  footerLoaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 12,
    paddingBottom: 95,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerMoreWrap: {
    marginHorizontal: 16,
    paddingTop: 6,
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  loadMoreBtnText: {
    fontSize: 12,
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

