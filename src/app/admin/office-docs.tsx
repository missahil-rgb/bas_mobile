// Breadcrumb: bas_mobile/src/app/admin/office-docs.tsx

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
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  DateRangeCalendar,
  DateRange,
} from '../../components/common/DateRangeCalendar';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { AdminEmployee } from '../../services/adminEmployeeService';
import {
  OfficeDoc,
  OfficeDocFlowFilter,
  OfficeDocSortKey,
  adminOfficeDocService,
  calculateOfficeDocStats,
  AdminOfficeDocHeaderCard,
  AdminOfficeDocFilterBar,
  AdminOfficeDocCard,
  AdminOfficeDocDetailModal,
  AdminOfficeDocFormModal,
} from '../../components/admin/officedoc';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: OfficeDocSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'date', dir: 'desc', label: 'Newest' },
  { key: 'date', dir: 'asc', label: 'Oldest' },
  { key: 'title', dir: 'asc', label: 'Title (A-Z)' },
  { key: 'title', dir: 'desc', label: 'Title (Z-A)' },
  { key: 'otherParty', dir: 'asc', label: 'Party' },
  { key: 'flow', dir: 'asc', label: 'Flow' },
];

export default function AdminOfficeDocsScreen() {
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

  const canCreate = hasCap('create_office_doc');
  const canEdit = hasCap('edit_office_doc');
  const canDelete = hasCap('delete_office_doc');

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [docs, setDocs] = useState<OfficeDoc[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter & Sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [flowFilter, setFlowFilter] = useState<OfficeDocFlowFilter>('ALL');
  const [isConfidentialOnly, setIsConfidentialOnly] = useState(false);
  const [sortKey, setSortKey] = useState<OfficeDocSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [selectedDoc, setSelectedDoc] = useState<OfficeDoc | null>(null);
  const [editingDoc, setEditingDoc] = useState<OfficeDoc | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [dateCalendarVisible, setDateCalendarVisible] = useState(false);

  // Back Navigation Handler matching Users & Department
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler matching Users & Department
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (dateCalendarVisible) {
        setDateCalendarVisible(false);
        return true;
      }
      if (detailModalVisible) {
        setDetailModalVisible(false);
        setSelectedDoc(null);
        return true;
      }
      if (formModalVisible) {
        setFormModalVisible(false);
        setEditingDoc(null);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [dateCalendarVisible, detailModalVisible, formModalVisible, handleBack])
  );

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Newest';

  const handleCycleSort = () => {
    hapticFeedback.selection();
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortKey(next.key);
    setSortDir(next.dir);
    setVisibleCount(PAGE_SIZE);
  };

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl) return;
      if (opts?.refresh) setRefreshing(true);
      else if (!opts?.silent) setLoading(true);

      try {
        const [docsRes, empList] = await Promise.all([
          adminOfficeDocService.getAll(apiUrl, token),
          adminOfficeDocService.getEmployees(apiUrl, token).catch(() => []),
        ]);

        setDocs(docsRes.data || []);
        if (empList && empList.length > 0) {
          setEmployees(empList);
        }
      } catch (err: any) {
        if (!opts?.silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load office document records.'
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

  // Real-time refresh on notification events
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => {
      loadData({ silent: true });
    };
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, loadData]);

  // Reset pagination window when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, flowFilter, isConfidentialOnly, startDate, endDate, sortKey, sortDir]);

  // Overall Stats calculation
  const stats = useMemo(() => calculateOfficeDocStats(docs), [docs]);

  // Flow count map for filter tabs
  const flowCounts: Record<OfficeDocFlowFilter, number> = useMemo(() => {
    let inward = 0;
    let outward = 0;
    for (const d of docs) {
      const f = (d.flow || '').toUpperCase();
      if (f === 'INWARD') inward += 1;
      else if (f === 'OUTWARD') outward += 1;
    }
    return {
      ALL: docs.length,
      INWARD: inward,
      OUTWARD: outward,
    };
  }, [docs]);

  // Filter & Sort
  const processedDocs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const parseLocalBounds = (dateStr: string, endOfDay: boolean) => {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return null;
      const y = Number(parts[0]);
      const m = Number(parts[1]) - 1;
      const d = Number(parts[2]);
      if ([y, m, d].some(Number.isNaN)) return null;
      return endOfDay
        ? new Date(y, m, d, 23, 59, 59, 999).getTime()
        : new Date(y, m, d, 0, 0, 0, 0).getTime();
    };

    const startBound = startDate ? parseLocalBounds(startDate, false) : null;
    const endBound = endDate
      ? parseLocalBounds(endDate, true)
      : startDate
        ? parseLocalBounds(startDate, true)
        : null;

    const filtered = docs.filter((d) => {
      // Date Range Filter
      if (startBound !== null || endBound !== null) {
        if (!d.createdAt) return false;
        const docTime = new Date(d.createdAt).getTime();
        if (Number.isNaN(docTime)) return false;
        if (startBound !== null && docTime < startBound) return false;
        if (endBound !== null && docTime > endBound) return false;
      }

      // Flow Filter
      if (flowFilter !== 'ALL') {
        if ((d.flow || '').toUpperCase() !== flowFilter) return false;
      }

      // Confidential Filter
      if (isConfidentialOnly && !d.isConfidential) return false;

      // Search Query
      if (q) {
        const title = (d.title || '').toLowerCase();
        const other = (d.otherParty || '').toLowerCase();
        const loc = (d.location || '').toLowerCase();
        const staffName = d.staff
          ? `${d.staff.firstName || ''} ${d.staff.lastName || ''}`.toLowerCase()
          : '';

        const matches =
          title.includes(q) ||
          other.includes(q) ||
          loc.includes(q) ||
          staffName.includes(q);

        if (!matches) return false;
      }

      return true;
    });

    // Sorting
    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        cmp = timeA - timeB;
      } else if (sortKey === 'title') {
        cmp = (a.title || '').localeCompare(b.title || '');
      } else if (sortKey === 'otherParty') {
        cmp = (a.otherParty || '').localeCompare(b.otherParty || '');
      } else if (sortKey === 'flow') {
        cmp = (a.flow || '').localeCompare(b.flow || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [docs, searchTerm, flowFilter, isConfidentialOnly, startDate, endDate, sortKey, sortDir]);

  const pagedDocs = useMemo(
    () => processedDocs.slice(0, visibleCount),
    [processedDocs, visibleCount]
  );

  const handleEndReached = () => {
    if (visibleCount < processedDocs.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, processedDocs.length)
      );
    }
  };

  const handleCreateNew = () => {
    hapticFeedback.selection();
    setEditingDoc(null);
    setFormModalVisible(true);
  };

  const handleEditDoc = (doc: OfficeDoc) => {
    hapticFeedback.selection();
    setDetailModalVisible(false);
    setEditingDoc(doc);
    setFormModalVisible(true);
  };

  const handleDocSaved = (savedDoc: OfficeDoc, isEdit: boolean) => {
    setDocs((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === savedDoc.id ? savedDoc : item));
      }
      return [savedDoc, ...prev];
    });
    if (selectedDoc && selectedDoc.id === savedDoc.id) {
      setSelectedDoc(savedDoc);
    }
  };

  const handleDocDeleted = (deletedId: string) => {
    setDocs((prev) => prev.filter((item) => item.id !== deletedId));
    if (selectedDoc && selectedDoc.id === deletedId) {
      setSelectedDoc(null);
      setDetailModalVisible(false);
    }
  };

  const handleDeleteDoc = (doc: OfficeDoc) => {
    if (!apiUrl || !token) return;

    const performDelete = async () => {
      try {
        await adminOfficeDocService.delete(apiUrl, token, doc.id);
        hapticFeedback.success();
        handleDocDeleted(doc.id);
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert(
          'Delete Failed',
          err?.message || 'Unable to delete office document.'
        );
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to delete "${doc.title}"?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Office Document',
        `Are you sure you want to delete "${doc.title}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleCardPress = (doc: OfficeDoc) => {
    setSelectedDoc(doc);
    setDetailModalVisible(true);
  };

  const handleResetFilters = () => {
    hapticFeedback.selection();
    setSearchTerm('');
    setFlowFilter('ALL');
    setIsConfidentialOnly(false);
    setStartDate('');
    setEndDate('');
  };

  const hasFilters =
    searchTerm.trim().length > 0 ||
    flowFilter !== 'ALL' ||
    isConfidentialOnly ||
    Boolean(startDate || endDate);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Header Bar matching Users & Department */}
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
            Office Docs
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
          data={pagedDocs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardItemWrapper}>
              <AdminOfficeDocCard
                doc={item}
                canEdit={canEdit}
                canDelete={canDelete}
                onPress={() => handleCardPress(item)}
                onEdit={() => handleEditDoc(item)}
                onDelete={() => handleDeleteDoc(item)}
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
              {/* Header Summary Statistics Card matching Users & Department */}
              <AdminOfficeDocHeaderCard stats={stats} />

              {/* Filter and Search Bar matching Users & Department */}
              <AdminOfficeDocFilterBar
                docsCount={processedDocs.length}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                flowFilter={flowFilter}
                onFlowChange={setFlowFilter}
                flowCounts={flowCounts}
                isConfidentialOnly={isConfidentialOnly}
                onToggleConfidential={() =>
                  setIsConfidentialOnly((prev) => !prev)
                }
                confidentialCount={stats.confidential}
                sortLabel={currentSortLabel}
                onCycleSort={handleCycleSort}
                startDate={startDate}
                endDate={endDate}
                onOpenDateFilter={() => setDateCalendarVisible(true)}
                onClearDateFilter={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              />
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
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
                <Feather name="folder" size={28} color={Brand.orange} />
              </View>

              <Text
                style={[
                  styles.emptyTitle,
                  { color: isDark ? '#ffffff' : '#111827' },
                ]}
              >
                {hasFilters ? 'No Matching Documents' : 'No Office Documents Found'}
              </Text>

              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#9ca3af' : '#6b7280' },
                ]}
              >
                {hasFilters
                  ? 'Try adjusting your search query or reset filters to see all physical files.'
                  : 'Keep track of all incoming and outgoing physical office files.'}
              </Text>

              {hasFilters ? (
                <TouchableOpacity
                  style={styles.emptyResetBtn}
                  onPress={handleResetFilters}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="rotate-ccw"
                    size={13}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.emptyResetBtnText}>Reset Filters</Text>
                </TouchableOpacity>
              ) : canCreate ? (
                <TouchableOpacity
                  style={styles.emptyResetBtn}
                  onPress={handleCreateNew}
                  activeOpacity={0.8}
                >
                  <Feather
                    name="plus"
                    size={14}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.emptyResetBtnText}>
                    Register First Document
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}

      {/* Floating Action Button (FAB) matching Users, Penalties & Department */}
      {canCreate && (
        <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            onPress={handleCreateNew}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={20} color="#ffffff" />
            <Text style={styles.floatingActionText}>New Document</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Document Detail Sheet */}
      <AdminOfficeDocDetailModal
        visible={detailModalVisible}
        doc={selectedDoc}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedDoc(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canDelete={canDelete}
        onEdit={handleEditDoc}
        onDeleted={handleDocDeleted}
      />

      {/* Document Create / Edit Form Modal */}
      <AdminOfficeDocFormModal
        visible={formModalVisible}
        onClose={() => {
          setFormModalVisible(false);
          setEditingDoc(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingDoc}
        employees={employees}
        onSaved={handleDocSaved}
      />

      {/* Date Range Filter Calendar */}
      <DateRangeCalendar
        visible={dateCalendarVisible}
        onClose={() => setDateCalendarVisible(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
          setDateCalendarVisible(false);
        }}
        title="Filter by Date Range"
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
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  navIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  loadingContainer: {
    flex: 1,
    padding: 16,
  },
  listContent: {
    paddingBottom: 90,
  },
  listHeaderContainer: {
    marginBottom: 4,
  },
  cardItemWrapper: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
    maxWidth: 280,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyResetBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '600',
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
  floatingActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
