// Breadcrumb: bas_mobile/src/app/admin/clients.tsx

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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  ClientListMeta,
  ClientRecord,
  ClientSortKey,
  ClientStatusFilter,
  ClientStatusType,
  adminClientService,
  getClientDisplayTitle,
  getClientFullName,
  AdminClientHeaderCard,
  AdminClientFilterBar,
  AdminClientCard,
  AdminClientFormModal,
  AdminClientDetailModal,
  AdminClientFiltersModal,
} from '../../components/admin/clients';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: ClientSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'createdAt', dir: 'desc', label: 'Newest' },
  { key: 'createdAt', dir: 'asc', label: 'Oldest' },
  { key: 'companyName', dir: 'asc', label: 'Company' },
  { key: 'firstName', dir: 'asc', label: 'Name' },
  { key: 'clientStatus', dir: 'asc', label: 'Status' },
];

const DEFAULT_META: ClientListMeta = {
  total: 0,
  globalTotal: 0,
  activeCount: 0,
  inactiveCount: 0,
  page: 1,
  limit: PAGE_SIZE,
  totalPages: 1,
};

const csvEscape = (val: unknown): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export default function AdminClientsScreen() {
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

  const canCreate = hasCap('create_client');
  const canEdit = hasCap('edit_client');
  const canDelete = hasCap('delete_client');

  // Data & 20-row server pagination state
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [meta, setMeta] = useState<ClientListMeta>(DEFAULT_META);
  const [page, setPage] = useState(1);

  // Filters & sort (matching ClientPage.tsx default status = 'ACTIVE')
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<ClientStatusFilter>('ACTIVE');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Modals
  const [selectedClient, setSelectedClient] = useState<ClientRecord | null>(
    null
  );
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const fetchSeqRef = useRef(0);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchClients = useCallback(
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
        const res = await adminClientService.listClients(apiUrl, token, {
          page: targetPage,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          status: statusFilter,
          type:
            selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
          level:
            selectedLevels.length > 0 ? selectedLevels.join(',') : undefined,
          startDate: startDate.trim() || undefined,
          endDate: endDate.trim() || undefined,
        });

        if (seq !== fetchSeqRef.current) return;

        setMeta(res.meta);
        setPage(targetPage);
        setClients((prev) => {
          if (!append) return res.data;
          const existingIds = new Set(prev.map((c) => c.id));
          const merged = [...prev];
          for (const item of res.data) {
            if (!existingIds.has(item.id)) {
              merged.push(item);
            }
          }
          return merged;
        });
      } catch (err: any) {
        if (seq !== fetchSeqRef.current) return;
        console.warn('Failed to fetch clients:', err?.message || err);
        if (!options?.silent && !append) {
          Alert.alert('Load Failed', err?.message || 'Unable to load clients.');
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
      statusFilter,
      selectedTypes,
      selectedLevels,
      startDate,
      endDate,
    ]
  );

  // Reload page 1 whenever filters change
  useEffect(() => {
    fetchClients({ pageNum: 1, append: false });
  }, [fetchClients]);

  // Real-time socket refresh when relevant admin events arrive
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const refreshQuietly = () => {
      fetchClients({ pageNum: 1, append: false, silent: true });
    };
    socket.on('new_notification', refreshQuietly);
    return () => {
      socket.off('new_notification', refreshQuietly);
    };
  }, [token, apiUrl, fetchClients]);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings');
    }
  }, [router]);

  // Hardware back button closes active modal first
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      if (showFormModal) {
        setShowFormModal(false);
        setEditingClient(null);
        return true;
      }
      if (showDetailModal) {
        setShowDetailModal(false);
        setSelectedClient(null);
        return true;
      }
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [showFiltersModal, showFormModal, showDetailModal, handleBack]);

  const currentSort = SORT_CYCLE[sortIndex] || SORT_CYCLE[0];

  const sortedClients = useMemo(() => {
    const copy = [...clients];
    const { key, dir } = currentSort;
    copy.sort((a, b) => {
      let cmp = 0;
      if (key === 'createdAt') {
        const ta = new Date(a.createdAt || 0).getTime();
        const tb = new Date(b.createdAt || 0).getTime();
        cmp = ta - tb;
      } else if (key === 'companyName') {
        const va = getClientDisplayTitle(a).toLowerCase();
        const vb = getClientDisplayTitle(b).toLowerCase();
        cmp = va.localeCompare(vb);
      } else if (key === 'firstName') {
        const va = getClientFullName(a).toLowerCase();
        const vb = getClientFullName(b).toLowerCase();
        cmp = va.localeCompare(vb);
      } else if (key === 'clientStatus') {
        cmp = String(a.clientStatus || '').localeCompare(
          String(b.clientStatus || '')
        );
      }
      return dir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [clients, currentSort]);

  const hasMore = page < meta.totalPages && clients.length < meta.total;
  const remainingCount = Math.max(0, meta.total - clients.length);

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    fetchClients({ pageNum: page + 1, append: true });
  };

  const handleCycleSort = () => {
    hapticFeedback.selection();
    setSortIndex((prev) => (prev + 1) % SORT_CYCLE.length);
  };

  const toggleTypeFilter = (t: string) => {
    setSelectedTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  };

  const toggleLevelFilter = (lvl: string) => {
    setSelectedLevels((prev) =>
      prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl]
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedTypes([]);
    setSelectedLevels([]);
    setStartDate('');
    setEndDate('');
    setStatusFilter('ACTIVE');
  };

  const activeAdvancedCount = useMemo(() => {
    let count = selectedTypes.length + selectedLevels.length;
    if (startDate.trim() || endDate.trim()) count += 1;
    return count;
  }, [selectedTypes, selectedLevels, startDate, endDate]);

  const performStatusToggle = async (
    client: ClientRecord,
    nextStatus: ClientStatusType
  ) => {
    if (!apiUrl || !token) return;
    try {
      await adminClientService.updateClient(apiUrl, token, client.id, {
        clientStatus: nextStatus,
      });
      hapticFeedback.success();
      fetchClients({ pageNum: 1, append: false, silent: true });
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert(
        'Status Update Failed',
        err?.message || 'Unable to change client status.'
      );
    }
  };

  const confirmToggleStatus = (client: ClientRecord) => {
    if (!canEdit) return;
    hapticFeedback.selection();
    const isCurrentlyActive =
      (client.clientStatus || '').toUpperCase() === 'ACTIVE';
    const nextStatus: ClientStatusType = isCurrentlyActive
      ? 'INACTIVE'
      : 'ACTIVE';
    const actionWord = isCurrentlyActive ? 'Deactivate' : 'Activate';
    const title = getClientDisplayTitle(client);

    Alert.alert(
      `${actionWord} Client`,
      `Are you sure you want to mark "${title}" (${client.displayId}) as ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionWord,
          style: isCurrentlyActive ? 'destructive' : 'default',
          onPress: () => performStatusToggle(client, nextStatus),
        },
      ]
    );
  };

  const confirmDeleteClient = (client: ClientRecord) => {
    if (!canDelete || !apiUrl || !token) return;
    const title = getClientDisplayTitle(client);
    Alert.alert(
      'Delete Client',
      `Permanently delete "${title}" (${client.displayId})? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminClientService.deleteClient(apiUrl, token, client.id);
              hapticFeedback.success();
              setShowDetailModal(false);
              setSelectedClient(null);
              fetchClients({ pageNum: 1, append: false, silent: true });
            } catch (err: any) {
              hapticFeedback.error();
              const msg = err?.message || 'Unable to delete client.';
              const hasRelations =
                msg.toLowerCase().includes('relational') ||
                msg.toLowerCase().includes('inactive');

              if (
                hasRelations &&
                canEdit &&
                (client.clientStatus || '').toUpperCase() === 'ACTIVE'
              ) {
                Alert.alert('Cannot Delete Client', msg, [
                  { text: 'Close', style: 'cancel' },
                  {
                    text: 'Mark Inactive Instead',
                    onPress: () => performStatusToggle(client, 'INACTIVE'),
                  },
                ]);
              } else {
                Alert.alert('Delete Failed', msg);
              }
            }
          },
        },
      ]
    );
  };

  const handleExportCsv = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    try {
      const exportRes = await adminClientService.listClients(apiUrl, token, {
        page: 1,
        limit: 10000,
        search: debouncedSearch || undefined,
        status: statusFilter,
        type:
          selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
        level:
          selectedLevels.length > 0 ? selectedLevels.join(',') : undefined,
        startDate: startDate.trim() || undefined,
        endDate: endDate.trim() || undefined,
      });

      const rows = exportRes.data || [];
      if (rows.length === 0) {
        Alert.alert('Export CSV', 'No clients match the current filters.');
        return;
      }

      const header = [
        'Client ID',
        'Company / Firm',
        'Contact Person',
        'Type',
        'Tier Level',
        'Status',
        'File No',
        'Phone',
        'Email',
        'City',
        'State',
        'Country',
        'GSTINs',
      ].join(',');

      const lines = rows.map((c) => {
        const gstins = (c.gstProfiles || []).map((g) => g.gstin).join(' | ');
        return [
          csvEscape(c.displayId),
          csvEscape(c.companyName || ''),
          csvEscape(getClientFullName(c)),
          csvEscape(c.clientType),
          csvEscape(c.clientlevel || 'SILVER'),
          csvEscape(c.clientStatus),
          csvEscape(c.fileNo || ''),
          csvEscape(c.phoneNumber),
          csvEscape(c.emailId || ''),
          csvEscape(c.city),
          csvEscape(c.state),
          csvEscape(c.country),
          csvEscape(gstins),
        ].join(',');
      });

      const csvContent = [header, ...lines].join('\n');
      await Share.share({
        title: `Client Portfolio (${rows.length})`,
        message: csvContent,
      });
    } catch (err: any) {
      Alert.alert(
        'Export Failed',
        err?.message || 'Unable to generate client CSV.'
      );
    }
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.skeletonWrap}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    const hasFilters =
      Boolean(searchTerm.trim()) ||
      activeAdvancedCount > 0 ||
      statusFilter !== 'ACTIVE';

    return (
      <View style={styles.emptyWrap}>
        <View
          style={[
            styles.emptyIconCircle,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
        >
          <Feather
            name="briefcase"
            size={30}
            color={isDark ? '#737373' : '#94a3b8'}
          />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No Clients Found
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#a3a3a3' : '#64748b' },
          ]}
        >
          {hasFilters
            ? 'No clients match your active search or filter criteria.'
            : 'Tap "+ Add Client" below to register your first client.'}
        </Text>
        {hasFilters ? (
          <TouchableOpacity
            style={[
              styles.clearEmptyBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#fff7ed' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              handleResetFilters();
            }}
          >
            <Text style={styles.clearEmptyText}>Reset Filters</Text>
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
      edges={['top']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navigation Bar matching Referral / Parcel style */}
      <View
        style={[
          styles.navBar,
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
            Client Portfolio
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
            onPress={() => fetchClients({ pageNum: 1, refresh: true })}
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
          data={loading ? [] : sortedClients}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <AdminClientCard
              client={item}
              canEdit={canEdit}
              onPress={() => {
                setSelectedClient(item);
                setShowDetailModal(true);
              }}
              onEdit={() => {
                setEditingClient(item);
                setShowFormModal(true);
              }}
              onToggleStatus={() => confirmToggleStatus(item)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminClientHeaderCard
                meta={meta}
                loadedCount={sortedClients.length}
              />

              <AdminClientFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                meta={meta}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                sortLabel={currentSort.label}
                sortDir={currentSort.dir}
                onCycleSort={handleCycleSort}
                onChipsTouchStart={() => setIsChipsScrolling(true)}
                onChipsTouchEnd={() => setIsChipsScrolling(false)}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            <View style={styles.footerPad}>
              {loadingMore ? (
                <View style={styles.loadingMoreBox}>
                  <ActivityIndicator size="small" color={Brand.orange} />
                  <Text
                    style={[
                      styles.loadingMoreText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Loading next 20 clients...
                  </Text>
                </View>
              ) : !loading && hasMore ? (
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
                    Load More ({remainingCount} remaining)
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchClients({ pageNum: 1, refresh: true })}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {canCreate ? (
          <View
            style={styles.floatingActionContainer}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setEditingClient(null);
                setShowFormModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Add Client</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Create / Edit Client + GST Modal */}
      <AdminClientFormModal
        visible={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingClient(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingClient}
        onSaved={() => {
          fetchClients({ pageNum: 1, append: false, silent: true });
        }}
      />

      {/* Client Dossier Sheet */}
      <AdminClientDetailModal
        visible={showDetailModal}
        client={selectedClient}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        canDelete={canDelete}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedClient(null);
        }}
        onEdit={(c) => {
          setEditingClient(c);
          setShowFormModal(true);
        }}
        onToggleStatus={(c) => confirmToggleStatus(c)}
        onDelete={(c) => confirmDeleteClient(c)}
      />

      {/* Advanced Filters Sheet */}
      <AdminClientFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        selectedTypes={selectedTypes}
        onToggleType={toggleTypeFilter}
        selectedLevels={selectedLevels}
        onToggleLevel={toggleLevelFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={handleResetFilters}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minWidth: 68,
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
  },
  navActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 68,
    justifyContent: 'flex-end',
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
  },
  skeletonWrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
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
  },
  clearEmptyBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  clearEmptyText: {
    color: Brand.orange,
    fontSize: 13,
    fontWeight: '700',
  },
  footerPad: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 92,
  },
  loadingMoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  loadingMoreText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  loadMoreBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  floatingActionContainer: {
    position: 'absolute',
    right: 16,
    bottom: 20,
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Brand.orange,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

