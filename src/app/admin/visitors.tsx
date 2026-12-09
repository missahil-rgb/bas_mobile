// Breadcrumb: bas_mobile/src/app/admin/visitors.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  DateRangeCalendar,
  DateRange,
} from '../../components/common/DateRangeCalendar';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { AdminEmployee } from '../../services/adminEmployeeService';
import {
  Visit,
  VisitorViewTab,
  VisitorSortKey,
  adminVisitorService,
  calculateVisitorStats,
  extractCreatorName,
  AdminVisitorHeaderCard,
  AdminVisitorTabSwitcher,
  AdminVisitorFilterBar,
  AdminVisitorCard,
  AdminVisitorDetailModal,
  AdminVisitorFormModal,
  AdminVisitorExportModal,
} from '../../components/admin/visitor';

const PAGE_SIZE = 25;

const SORT_CYCLE: {
  key: VisitorSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'checkInTime', dir: 'desc', label: 'Latest' },
  { key: 'checkInTime', dir: 'asc', label: 'Earliest' },
  { key: 'name', dir: 'asc', label: 'Name (A-Z)' },
  { key: 'company', dir: 'asc', label: 'Company (A-Z)' },
  { key: 'host', dir: 'asc', label: 'Host (A-Z)' },
];

export default function AdminVisitorLogScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const hasCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canCreate = hasCap('create_visitor_entry');
  const canEdit = hasCap('edit_visitor_entry');
  const canDelete = hasCap('delete_visitor_entry');
  const canCheckOut = hasCap('checkout_visitor');

  // Tab State: Active (On-Site) vs History (All Visits)
  const [activeTab, setActiveTab] = useState<VisitorViewTab>('active');

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter & Sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortKey, setSortKey] = useState<VisitorSortKey>('checkInTime');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Modal states
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [dateCalendarVisible, setDateCalendarVisible] = useState(false);
  const [exportModalVisible, setExportModalVisible] = useState(false);

  // Back Navigation Handler matching other admin pages
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (dateCalendarVisible) {
        setDateCalendarVisible(false);
        return true;
      }
      if (exportModalVisible) {
        setExportModalVisible(false);
        return true;
      }
      if (detailModalVisible) {
        setDetailModalVisible(false);
        setSelectedVisit(null);
        return true;
      }
      if (formModalVisible) {
        setFormModalVisible(false);
        setEditingVisit(null);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    dateCalendarVisible,
    exportModalVisible,
    detailModalVisible,
    formModalVisible,
    handleBack,
  ])
  );

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Latest';

  const handleCycleSort = () => {
    hapticFeedback.selection();
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortKey(next.key);
    setSortDir(next.dir);
    setVisibleCount(PAGE_SIZE);
  };

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) setRefreshing(true);
      else if (!opts?.silent) setLoading(true);

      try {
        const [visitsList, empsList] = await Promise.all([
          adminVisitorService.getAll(apiUrl, token),
          adminVisitorService.getEmployees(apiUrl, token).catch(() => []),
        ]);

        setVisits(visitsList || []);
        if (empsList && empsList.length > 0) {
          setEmployees(empsList);
        }
      } catch (err: any) {
        if (!opts?.silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load visitor log records.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time refresh on visitor events or notifications
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => {
      loadData({ silent: true });
    };
    socket.on('new_notification', onRealtime);
    socket.on('visitor:logged', onRealtime);
    socket.on('visitor:checked_out', onRealtime);
    socket.on('visitor:updated', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('visitor:logged', onRealtime);
      socket.off('visitor:checked_out', onRealtime);
      socket.off('visitor:updated', onRealtime);
    };
  }, [token, apiUrl, loadData]);

  // Reset pagination window when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, startDate, endDate, sortKey, sortDir, activeTab]);

  // Overall Stats calculation
  const stats = useMemo(() => calculateVisitorStats(visits), [visits]);

  // Filter & Sort
  const processedVisits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    // 1. Tab view mode: Active (On-Site) vs All History (Checked-Out Only)
    const baseList =
      activeTab === 'active'
        ? visits.filter((v) => !v.checkOutTime)
        : visits.filter((v) => Boolean(v.checkOutTime));

    const filtered = baseList.filter((v) => {
      // 2. Check-In Date Range Filter (local calendar day bounds)
      if (startDate || endDate) {
        const visitDate = v.checkInTime ? new Date(v.checkInTime) : null;
        if (!visitDate || isNaN(visitDate.getTime())) return false;
        if (startDate) {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          const from = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
          if (visitDate < from) return false;
        }
        if (endDate) {
          const [ey, em, ed] = endDate.split('-').map(Number);
          const to = new Date(ey, em - 1, ed, 23, 59, 59, 999);
          if (visitDate > to) return false;
        }
      }

      // 3. Search Query Filter
      if (q) {
        const name = (v.visitor?.name || '').toLowerCase();
        const mobile = (v.visitor?.mobile || '').toLowerCase();
        const company = (v.visitor?.company || '').toLowerCase();
        const hostName = `${v.host?.firstName || ''} ${v.host?.lastName || ''}`.toLowerCase();
        const purpose = (v.purpose || '').toLowerCase();
        const creator = extractCreatorName(v).toLowerCase();

        const matches =
          name.includes(q) ||
          mobile.includes(q) ||
          company.includes(q) ||
          hostName.includes(q) ||
          purpose.includes(q) ||
          creator.includes(q);

        if (!matches) return false;
      }

      return true;
    });

    // 4. Sorting
    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'checkInTime') {
        const timeA = new Date(a.checkInTime || 0).getTime();
        const timeB = new Date(b.checkInTime || 0).getTime();
        cmp = timeA - timeB;
      } else if (sortKey === 'name') {
        const nameA = a.visitor?.name || '';
        const nameB = b.visitor?.name || '';
        cmp = nameA.localeCompare(nameB);
      } else if (sortKey === 'company') {
        const compA = a.visitor?.company || '';
        const compB = b.visitor?.company || '';
        cmp = compA.localeCompare(compB);
      } else if (sortKey === 'host') {
        const hostA = `${a.host?.firstName || ''} ${a.host?.lastName || ''}`;
        const hostB = `${b.host?.firstName || ''} ${b.host?.lastName || ''}`;
        cmp = hostA.localeCompare(hostB);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [visits, activeTab, searchTerm, startDate, endDate, sortKey, sortDir]);

  const pagedVisits = useMemo(
    () => processedVisits.slice(0, visibleCount),
    [processedVisits, visibleCount]
  );

  const handleEndReached = () => {
    if (visibleCount < processedVisits.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, processedVisits.length)
      );
    }
  };

  const handleCreateNew = () => {
    hapticFeedback.selection();
    setEditingVisit(null);
    setFormModalVisible(true);
  };

  const handleEditVisit = (visit: Visit) => {
    hapticFeedback.selection();
    setDetailModalVisible(false);
    setEditingVisit(visit);
    setFormModalVisible(true);
  };

  const handleVisitSaved = (saved: Visit, isEdit: boolean) => {
    setVisits((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
    if (selectedVisit && selectedVisit.id === saved.id) {
      setSelectedVisit(saved);
    }
  };

  const handleVisitDeleted = (deletedId: string) => {
    setVisits((prev) => prev.filter((item) => item.id !== deletedId));
    if (selectedVisit && selectedVisit.id === deletedId) {
      setSelectedVisit(null);
      setDetailModalVisible(false);
    }
  };

  const handleCheckOut = (visit: Visit) => {
    if (!apiUrl || !token) return;

    const performCheckout = async () => {
      try {
        const updated = await adminVisitorService.checkOut(
          apiUrl,
          token,
          visit.id
        );
        hapticFeedback.success();
        setVisits((prev) =>
          prev.map((item) => (item.id === visit.id ? updated : item))
        );
        if (selectedVisit && selectedVisit.id === visit.id) {
          setSelectedVisit(updated);
        }
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert(
          'Checkout Failed',
          err?.message || 'Unable to check out visitor.'
        );
      }
    };

    const visitorName = visit.visitor?.name || 'Visitor';
    if (Platform.OS === 'web') {
      if (window.confirm(`Check out ${visitorName} now?`)) {
        performCheckout();
      }
    } else {
      Alert.alert(
        'Check Out Visitor',
        `Record exit time for "${visitorName}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Check Out',
            style: 'default',
            onPress: performCheckout,
          },
        ]
      );
    }
  };

  const handleDeleteVisit = (visit: Visit) => {
    if (!apiUrl || !token) return;

    const performDelete = async () => {
      try {
        await adminVisitorService.delete(apiUrl, token, visit.id);
        hapticFeedback.success();
        handleVisitDeleted(visit.id);
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert(
          'Delete Failed',
          err?.message || 'Unable to delete visitor log.'
        );
      }
    };

    const visitorName = visit.visitor?.name || 'Visitor';
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete visitor log entry for "${visitorName}"?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Visitor Entry',
        `Permanently delete log record for "${visitorName}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleCardPress = (visit: Visit) => {
    setSelectedVisit(visit);
    setDetailModalVisible(true);
  };

  const handleResetFilters = () => {
    hapticFeedback.selection();
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
  };

  const hasFilters =
    searchTerm.trim().length > 0 || Boolean(startDate) || Boolean(endDate);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Header Bar - Clean Navbar with No Top-Right Icons */}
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
            Visitor Log
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <SkeletonLoader count={4} />
        </View>
      ) : (
        <FlatList
          data={pagedVisits}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardItemWrapper}>
              <AdminVisitorCard
                visit={item}
                canCheckOut={canCheckOut}
                onPress={() => handleCardPress(item)}
                onCheckOut={() => handleCheckOut(item)}
              />
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData({ refresh: true })}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeaderContainer}>
              {/* Header Summary Statistics Card */}
              <AdminVisitorHeaderCard
                stats={stats}
                onOpenExportCsv={() => setExportModalVisible(true)}
              />

              {/* View Mode Toggle: Active On-Site vs All History - Text Only */}
              <AdminVisitorTabSwitcher
                activeTab={activeTab}
                onTabChange={(tab) => {
                  hapticFeedback.selection();
                  setActiveTab(tab);
                  setSearchTerm('');
                }}
                activeCount={stats.active}
                totalCount={stats.checkedOut}
              />

              {/* One Bar Line Between Search Bar and Text Tabs */}
              <View
                style={[
                  styles.tabDividerBar,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              {/* Search and Quick Filter Bar */}
              <AdminVisitorFilterBar
                count={processedVisits.length}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                startDate={startDate}
                endDate={endDate}
                onOpenDateFilter={() => setDateCalendarVisible(true)}
                onClearDateFilter={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                sortLabel={currentSortLabel}
                onCycleSort={handleCycleSort}
              />
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: isDark ? '#141414' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name={activeTab === 'active' ? 'user-check' : 'clock'}
                  size={32}
                  color={isDark ? '#525252' : '#94a3b8'}
                />
              </View>

              <Text
                style={[
                  styles.emptyTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {hasFilters
                  ? 'No matching visitor records'
                  : activeTab === 'active'
                  ? 'No visitors currently on-site'
                  : 'No visitor logs recorded'}
              </Text>

              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {hasFilters
                  ? 'Try adjusting your search query or clear filters'
                  : activeTab === 'active'
                  ? 'Guests checked in at reception will appear here while on-premises.'
                  : 'All past and present visitor check-in logs will appear here.'}
              </Text>

              {hasFilters ? (
                <TouchableOpacity
                  style={[
                    styles.resetBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleResetFilters}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="rotate-ccw"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.resetBtnText, { color: Brand.orange }]}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              ) : canCreate ? (
                <TouchableOpacity
                  style={[
                    styles.emptyCreateBtn,
                    { backgroundColor: Brand.orange },
                  ]}
                  onPress={handleCreateNew}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="plus"
                    size={15}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.emptyCreateBtnText}>
                    Log Visitor Entry
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}

      {/* Floating Action Button (FAB) + Log Visitor */}
      {canCreate && !loading && (
        <View style={[styles.fabContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={[styles.fabBtn, { backgroundColor: Brand.orange }]}
            onPress={handleCreateNew}
            activeOpacity={0.85}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.fabBtnText}>Log Visitor</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Visitor Detail Bottom Sheet Modal */}
      <AdminVisitorDetailModal
        visible={detailModalVisible}
        visit={selectedVisit}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedVisit(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canDelete={canDelete}
        onEdit={handleEditVisit}
        onDeleted={handleVisitDeleted}
      />

      {/* Visitor Form (Create / Edit) Modal */}
      <AdminVisitorFormModal
        visible={formModalVisible}
        onClose={() => {
          setFormModalVisible(false);
          setEditingVisit(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingVisit}
        employees={employees}
        onSaved={handleVisitSaved}
      />

      {/* Check-In Date Filter Calendar */}
      <DateRangeCalendar
        visible={dateCalendarVisible}
        onClose={() => setDateCalendarVisible(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
        }}
        title="Filter Visitors by Date"
      />

      {/* Export CSV Modal */}
      <AdminVisitorExportModal
        visible={exportModalVisible}
        onClose={() => setExportModalVisible(false)}
        allVisits={visits}
        filteredVisits={processedVisits}
        activeTab={activeTab}
        initialStartDate={startDate}
        initialEndDate={endDate}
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
    height: 48,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 2,
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  loadingContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  listContent: {
    paddingBottom: 90,
  },
  listHeaderContainer: {
    paddingBottom: 4,
  },
  tabDividerBar: {
    height: 1,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 2,
  },
  cardItemWrapper: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyCreateBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99,
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
