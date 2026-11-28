// Breadcrumb: bas_mobile/src/app/admin/parcels.tsx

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
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { AdminEmployee } from '../../services/adminEmployeeService';
import {
  Parcel,
  ParcelFlowFilter,
  ParcelSortKey,
  ParcelStats,
  adminParcelService,
  calculateParcelStats,
  getReceiverDisplayName,
  getSenderDisplayName,
  AdminParcelHeaderCard,
  AdminParcelFilterBar,
  AdminParcelCard,
  AdminParcelFormModal,
  AdminParcelDetailModal,
  AdminParcelFiltersModal,
} from '../../components/admin/parcel';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: ParcelSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'date', dir: 'desc', label: 'Newest' },
  { key: 'date', dir: 'asc', label: 'Oldest' },
  { key: 'cost', dir: 'desc', label: 'Cost' },
  { key: 'cost', dir: 'asc', label: 'Cost' },
  { key: 'flow', dir: 'asc', label: 'Flow' },
  { key: 'typeOfPost', dir: 'asc', label: 'Type' },
  { key: 'senderName', dir: 'asc', label: 'Sender' },
];

export default function AdminParcelsScreen() {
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

  const canCreate = hasCap('create_parcel');
  const canEdit = hasCap('edit_parcel');
  const canDelete = hasCap('delete_parcel');

  // Data state (matching bas_frontend ParcelPage + 20-row progressive loading)
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter & Sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [flowFilter, setFlowFilter] = useState<ParcelFlowFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortKey, setSortKey] = useState<ParcelSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Modal state
  const [selectedParcel, setSelectedParcel] = useState<Parcel | null>(null);
  const [editingParcel, setEditingParcel] = useState<Parcel | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Newest';

  const handleCycleSort = () => {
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
        const [parcelList, empList] = await Promise.all([
          adminParcelService.getAll(apiUrl, token),
          adminParcelService.getEmployees(apiUrl, token).catch(() => []),
        ]);
        setParcels(parcelList);
        if (empList.length > 0) setEmployees(empList);
      } catch (err: any) {
        if (!opts?.silent) {
          Alert.alert('Error', err?.message || 'Unable to load parcel records.');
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

  // Reset 20-row page window when filters/sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, flowFilter, typeFilter, startDate, endDate, sortKey, sortDir]);

  // Base search/type/date filtering (so Flow chip counts reflect matching set)
  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fromTime = startDate.trim()
      ? new Date(`${startDate.trim()}T00:00:00`).getTime()
      : null;
    const toTime = endDate.trim()
      ? new Date(`${endDate.trim()}T23:59:59.999`).getTime()
      : null;

    return parcels.filter((p) => {
      const sender = getSenderDisplayName(p).toLowerCase();
      const receiver = getReceiverDisplayName(p).toLowerCase();

      const matchesSearch =
        !q ||
        (p.trackingNumber || '').toLowerCase().includes(q) ||
        sender.includes(q) ||
        receiver.includes(q) ||
        (p.typeOfPost || '').toLowerCase().includes(q) ||
        (p.purpose || '').toLowerCase().includes(q) ||
        (p.dispatchAddress || '').toLowerCase().includes(q) ||
        (p.deliveryAddress || '').toLowerCase().includes(q);

      const matchesType =
        typeFilter === 'ALL' ||
        (p.typeOfPost || '').toUpperCase() === typeFilter.toUpperCase();

      let matchesDate = true;
      const pTime = new Date(p.date || p.createdAt).getTime();
      if (!isNaN(pTime)) {
        if (fromTime && !isNaN(fromTime) && pTime < fromTime) {
          matchesDate = false;
        }
        if (toTime && !isNaN(toTime) && pTime > toTime) {
          matchesDate = false;
        }
      }

      return matchesSearch && matchesType && matchesDate;
    });
  }, [parcels, searchTerm, typeFilter, startDate, endDate]);

  // Flow counts + filtered & sorted list matching ParcelPage.tsx + ParcelTable.tsx
  const { flowCounts, processedParcels } = useMemo(() => {
    let inwardCount = 0;
    let outwardCount = 0;
    for (const p of baseFiltered) {
      const f = (p.flow || '').toUpperCase();
      if (f === 'INWARD') inwardCount += 1;
      else if (f === 'OUTWARD') outwardCount += 1;
    }

    const flowFiltered = baseFiltered.filter((p) => {
      if (flowFilter === 'ALL') return true;
      return (p.flow || '').toUpperCase() === flowFilter;
    });

    const sorted = [...flowFiltered].sort((a, b) => {
      let aVal: any;
      let bVal: any;
      if (sortKey === 'date') {
        aVal = new Date(a.date || a.createdAt).getTime();
        bVal = new Date(b.date || b.createdAt).getTime();
      } else if (sortKey === 'cost') {
        aVal = Number(a.cost || 0);
        bVal = Number(b.cost || 0);
      } else if (sortKey === 'senderName') {
        aVal = getSenderDisplayName(a).toLowerCase();
        bVal = getSenderDisplayName(b).toLowerCase();
      } else {
        aVal = String((a as any)[sortKey] || '').toLowerCase();
        bVal = String((b as any)[sortKey] || '').toLowerCase();
      }

      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return {
      flowCounts: {
        ALL: baseFiltered.length,
        INWARD: inwardCount,
        OUTWARD: outwardCount,
      } as Record<ParcelFlowFilter, number>,
      processedParcels: sorted,
    };
  }, [baseFiltered, flowFilter, sortKey, sortDir]);

  // Stats over matching filtered list (matches ParcelPage.tsx lines 111-120)
  const stats: ParcelStats = useMemo(
    () => calculateParcelStats(processedParcels),
    [processedParcels]
  );

  // Strict 20-row progressive slicing
  const visibleParcels = useMemo(
    () => processedParcels.slice(0, visibleCount),
    [processedParcels, visibleCount]
  );

  const handleLoadMore = useCallback(() => {
    if (visibleCount < processedParcels.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, processedParcels.length)
      );
    }
  }, [visibleCount, processedParcels.length]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setFlowFilter('ALL');
    setTypeFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler
  useEffect(() => {
    const onBackPress = () => {
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      if (showDetailModal) {
        setShowDetailModal(false);
        return true;
      }
      if (showFormModal) {
        setShowFormModal(false);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [showFiltersModal, showDetailModal, showFormModal, handleBack]);

  const handleDeleteInline = (item: Parcel) => {
    if (!apiUrl || !token) return;
    const label = item.trackingNumber
      ? `#${item.trackingNumber}`
      : `${item.typeOfPost} entry`;

    const performDelete = async () => {
      try {
        await adminParcelService.remove(apiUrl, token, item.id);
        hapticFeedback.success();
        setParcels((prev) => prev.filter((p) => p.id !== item.id));
        if (selectedParcel?.id === item.id) {
          setShowDetailModal(false);
          setSelectedParcel(null);
        }
      } catch (err: any) {
        hapticFeedback.error();
        Alert.alert('Delete Failed', err?.message || 'Unable to delete parcel.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete parcel record for ${label}?`)) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Parcel Log',
        `Are you sure you want to delete the record for ${label}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleExportCsv = async () => {
    if (processedParcels.length === 0) {
      Alert.alert('No Records', 'There are no matching parcels to export.');
      return;
    }

    const headers = [
      'S.No',
      'Flow',
      'Date',
      'Type of Post',
      'Tracking Number',
      'Reason / Purpose',
      'Sender',
      'Receiver',
      'Cost (INR)',
      'Dispatch Address',
      'Delivery Address',
    ];
    const rows = processedParcels.map((p, idx) => [
      idx + 1,
      `"${p.flow || ''}"`,
      `"${p.date ? new Date(p.date).toLocaleDateString('en-IN') : '-'}"`,
      `"${(p.typeOfPost || '').replace(/"/g, '""')}"`,
      `"${p.trackingNumber ? `#${p.trackingNumber}` : 'No ID'}"`,
      `"${(p.purpose || '-').replace(/"/g, '""')}"`,
      `"${getSenderDisplayName(p).replace(/"/g, '""')}"`,
      `"${getReceiverDisplayName(p).replace(/"/g, '""')}"`,
      Number(p.cost || 0),
      `"${(p.dispatchAddress || '-').replace(/"/g, '""')}"`,
      `"${(p.deliveryAddress || '-').replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    try {
      await Share.share({
        title: `Parcel & Dispatch Report (${processedParcels.length})`,
        message: csv,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to export parcels.');
    }
  };

  const activeAdvancedCount =
    (typeFilter !== 'ALL' ? 1 : 0) +
    (startDate.trim() ? 1 : 0) +
    (endDate.trim() ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    flowFilter !== 'ALL' ||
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
                ? 'rgba(249, 115, 22, 0.12)'
                : '#fff7ed',
            },
          ]}
        >
          <Feather name="package" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Parcels Found' : 'No Parcel Records'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No parcel entries match your current search and filter criteria.'
            : 'Log inward couriers, outward dispatches, tracking numbers, and costs here.'}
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
            onPress={() => {
              setEditingParcel(null);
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
            <Text style={styles.emptyActionBtnText}>New Parcel Entry</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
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

      {/* Screen Header Navbar matching AdminReferralsScreen */}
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
            numberOfLines={1}
          >
            Parcel & Dispatch
          </Text>
        </View>

        <View style={styles.navActionsRow}>
          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={handleExportCsv}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Export CSV"
          >
            <Feather
              name="download"
              size={15}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={() => loadData({ refresh: true })}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Refresh"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : visibleParcels}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <AdminParcelCard
              parcel={item}
              canEdit={canEdit}
              canDelete={canDelete}
              onPress={() => {
                setSelectedParcel(item);
                setShowDetailModal(true);
              }}
              onEdit={() => {
                setEditingParcel(item);
                setShowFormModal(true);
              }}
              onDelete={() => handleDeleteInline(item)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminParcelHeaderCard stats={stats} totalCount={parcels.length} />

              <AdminParcelFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedFlow={flowFilter}
                onSelectFlow={setFlowFilter}
                flowCounts={flowCounts}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                sortLabel={currentSortLabel}
                sortDir={sortDir}
                onCycleSort={handleCycleSort}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            <View style={styles.footerPad}>
              {!loading && visibleParcels.length < processedParcels.length ? (
                <TouchableOpacity
                  style={[
                    styles.loadMoreBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={handleLoadMore}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.loadMoreText,
                      { color: isDark ? '#e5e5e5' : '#334155' },
                    ]}
                  >
                    Load More ({processedParcels.length - visibleParcels.length}{' '}
                    remaining)
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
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

        {canCreate ? (
          <View style={styles.floatingActionContainer} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setEditingParcel(null);
                setShowFormModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>New Parcel Entry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Create / Edit Parcel Entry Form Modal */}
      <AdminParcelFormModal
        visible={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingParcel(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingParcel}
        employees={employees}
        onSaved={() => {
          loadData({ silent: true });
        }}
      />

      {/* Parcel Detail Sheet */}
      <AdminParcelDetailModal
        visible={showDetailModal}
        parcel={selectedParcel}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedParcel(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canDelete={canDelete}
        onEdit={(p) => {
          setEditingParcel(p);
          setShowFormModal(true);
        }}
        onDeleted={(id) => {
          setParcels((prev) => prev.filter((p) => p.id !== id));
          setSelectedParcel(null);
        }}
      />

      {/* Advanced Filters Modal */}
      <AdminParcelFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={() => {
          setTypeFilter('ALL');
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
    marginHorizontal: 6,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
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
  footerPad: {
    paddingBottom: 94,
    paddingHorizontal: 16,
    paddingTop: 4,
    alignItems: 'center',
  },
  loadMoreBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  loadMoreText: {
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

