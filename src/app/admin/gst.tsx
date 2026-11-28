// Breadcrumb: bas_mobile/src/app/admin/gst.tsx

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
import {
  GstClientOption,
  GstProfileRecord,
  GstSortKey,
  GstStats,
  GstStatusFilter,
  adminGstService,
  calculateGstStats,
  formatGstDate,
  getGstClientName,
  AdminGstHeaderCard,
  AdminGstFilterBar,
  AdminGstCard,
  AdminGstFormModal,
  AdminGstDetailModal,
  AdminGstFiltersModal,
  AdminGstApiLogsModal,
} from '../../components/admin/gst';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: GstSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'createdAt', dir: 'desc', label: 'Newest' },
  { key: 'createdAt', dir: 'asc', label: 'Oldest' },
  { key: 'clientName', dir: 'asc', label: 'Client' },
  { key: 'gstin', dir: 'asc', label: 'GSTIN' },
  { key: 'state', dir: 'asc', label: 'State' },
];

const csvEscape = (val: unknown): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export default function AdminGstScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Data state (matching bas_frontend GstManagementPage + 20-row progressive loading)
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profiles, setProfiles] = useState<GstProfileRecord[]>([]);
  const [clients, setClients] = useState<GstClientOption[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filters & sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<GstStatusFilter>('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  // Modals
  const [selectedProfile, setSelectedProfile] =
    useState<GstProfileRecord | null>(null);
  const [editingProfile, setEditingProfile] =
    useState<GstProfileRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showApiLogsModal, setShowApiLogsModal] = useState(false);

  const loadData = useCallback(
    async (options?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (options?.refresh) {
        setRefreshing(true);
      } else if (!options?.silent) {
        setLoading(true);
      }

      try {
        const [gstRes, clientsRes] = await Promise.allSettled([
          adminGstService.getAllProfiles(apiUrl, token),
          adminGstService.getClientsList(apiUrl, token),
        ]);

        const clientList =
          clientsRes.status === 'fulfilled' ? clientsRes.value : [];
        if (clientsRes.status === 'fulfilled') {
          setClients(clientList);
        }

        const clientById = new Map(clientList.map((c) => [c.id, c]));

        if (gstRes.status === 'fulfilled') {
          const enriched = gstRes.value.map((p) => {
            const matched = clientById.get(p.clientId);
            if (!matched) return p;
            return {
              ...p,
              client: {
                ...(p.client || {}),
                id: matched.id,
                displayId: matched.displayId,
                companyName: matched.companyName ?? p.client?.companyName,
                firstName: matched.firstName ?? p.client?.firstName,
                lastName: matched.lastName ?? p.client?.lastName,
                phoneNumber: matched.phoneNumber,
                emailId: matched.emailId,
                city: matched.city,
                state: matched.state,
              },
            };
          });
          setProfiles(enriched);
        } else if (!options?.silent) {
          throw gstRes.reason;
        }
      } catch (err: any) {
        console.warn('Failed to load GST profiles:', err?.message || err);
        if (!options?.silent) {
          Alert.alert(
            'Load Failed',
            err?.message || 'Unable to load GST management data.'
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

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const refreshQuietly = () => {
      loadData({ silent: true });
    };
    socket.on('new_notification', refreshQuietly);
    return () => {
      socket.off('new_notification', refreshQuietly);
    };
  }, [token, apiUrl, loadData]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, statusFilter, stateFilter, startDate, endDate, sortIndex]);

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings');
    }
  }, [router]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showApiLogsModal) {
        setShowApiLogsModal(false);
        return true;
      }
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      if (showFormModal) {
        setShowFormModal(false);
        setEditingProfile(null);
        return true;
      }
      if (showDetailModal) {
        setShowDetailModal(false);
        setSelectedProfile(null);
        return true;
      }
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [
    showApiLogsModal,
    showFiltersModal,
    showFormModal,
    showDetailModal,
    handleBack,
  ]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    for (const p of profiles) {
      if (p.state?.trim()) set.add(p.state.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [profiles]);

  const stats: GstStats = useMemo(
    () => calculateGstStats(profiles),
    [profiles]
  );

  const currentSort = SORT_CYCLE[sortIndex] || SORT_CYCLE[0];

  const filteredAndSorted = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fromTime = startDate.trim()
      ? new Date(`${startDate.trim()}T00:00:00`).getTime()
      : null;
    const toTime = endDate.trim()
      ? new Date(`${endDate.trim()}T23:59:59.999`).getTime()
      : null;

    const filtered = profiles.filter((p) => {
      if (statusFilter === 'ACTIVE' && p.isActive === false) return false;
      if (statusFilter === 'INACTIVE' && p.isActive !== false) return false;

      if (
        stateFilter !== 'ALL' &&
        (p.state || '').trim().toLowerCase() !==
          stateFilter.trim().toLowerCase()
      ) {
        return false;
      }

      if (fromTime || toTime) {
        const refDate = p.createdAt || p.registrationDate;
        const t = refDate ? new Date(refDate).getTime() : NaN;
        if (!isNaN(t)) {
          if (fromTime && !isNaN(fromTime) && t < fromTime) return false;
          if (toTime && !isNaN(toTime) && t > toTime) return false;
        }
      }

      if (q) {
        const clientName = `${p.client?.companyName || ''} ${p.client?.firstName || ''} ${p.client?.lastName || ''} ${p.client?.displayId || ''}`.toLowerCase();
        const hit =
          clientName.includes(q) ||
          (p.gstin || '').toLowerCase().includes(q) ||
          (p.state || '').toLowerCase().includes(q) ||
          (p.portalUsername || '').toLowerCase().includes(q) ||
          (p.tradeName || '').toLowerCase().includes(q) ||
          (p.legalName || '').toLowerCase().includes(q) ||
          (p.contactEmail || '').toLowerCase().includes(q) ||
          (p.contactNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });

    const { key, dir } = currentSort;
    filtered.sort((a, b) => {
      let valA: any;
      let valB: any;
      if (key === 'createdAt') {
        valA = new Date(a.createdAt || 0).getTime();
        valB = new Date(b.createdAt || 0).getTime();
      } else if (key === 'clientName') {
        valA = getGstClientName(a).toLowerCase();
        valB = getGstClientName(b).toLowerCase();
      } else if (key === 'gstin') {
        valA = (a.gstin || '').toLowerCase();
        valB = (b.gstin || '').toLowerCase();
      } else {
        valA = (a.state || '').toLowerCase();
        valB = (b.state || '').toLowerCase();
      }

      if (valA < valB) return dir === 'asc' ? -1 : 1;
      if (valA > valB) return dir === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [
    profiles,
    searchTerm,
    statusFilter,
    stateFilter,
    startDate,
    endDate,
    currentSort,
  ]);

  const visibleProfiles = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount]
  );

  const handleLoadMore = useCallback(() => {
    if (visibleCount < filteredAndSorted.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, filteredAndSorted.length)
      );
    }
  }, [visibleCount, filteredAndSorted.length]);

  const activeAdvancedCount =
    (stateFilter !== 'ALL' ? 1 : 0) +
    (startDate.trim() || endDate.trim() ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    statusFilter !== 'ALL' ||
    activeAdvancedCount > 0;

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setStateFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  const handleToggleActive = (profile: GstProfileRecord) => {
    if (!apiUrl || !token) return;
    const nextActive = profile.isActive === false;
    const actionWord = nextActive ? 'Activate' : 'Deactivate';
    Alert.alert(
      `${actionWord} GST Profile`,
      `Mark GSTIN ${profile.gstin} (${getGstClientName(profile)}) as ${
        nextActive ? 'Active' : 'Inactive'
      }?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionWord,
          style: nextActive ? 'default' : 'destructive',
          onPress: async () => {
            try {
              await adminGstService.updateProfile(apiUrl, token, profile.id, {
                isActive: nextActive,
              });
              hapticFeedback.success();
              loadData({ silent: true });
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Update Failed',
                err?.message || 'Unable to update GST profile status.'
              );
            }
          },
        },
      ]
    );
  };

  const handleDelete = (profile: GstProfileRecord) => {
    if (!apiUrl || !token) return;
    Alert.alert(
      'Delete GST Profile',
      `Are you sure you want to delete GSTIN ${profile.gstin} for "${getGstClientName(
        profile
      )}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminGstService.deleteProfile(apiUrl, token, profile.id);
              hapticFeedback.success();
              setShowDetailModal(false);
              setSelectedProfile(null);
              loadData({ silent: true });
            } catch (err: any) {
              hapticFeedback.error();
              Alert.alert(
                'Delete Failed',
                err?.message || 'Unable to delete GST profile.'
              );
            }
          },
        },
      ]
    );
  };

  const handleExportCsv = async () => {
    hapticFeedback.selection();
    if (filteredAndSorted.length === 0) {
      Alert.alert('Export CSV', 'No GST profiles match the current filters.');
      return;
    }

    const header = [
      'Client Name',
      'GSTIN',
      'Legal Name',
      'Trade Name',
      'State',
      'Portal Username',
      'Registration Date',
      'Contact Phone',
      'Contact Email',
      'Status',
      'Created At',
    ].join(',');

    const lines = filteredAndSorted.map((p) =>
      [
        csvEscape(getGstClientName(p)),
        csvEscape(p.gstin),
        csvEscape(p.legalName || ''),
        csvEscape(p.tradeName || ''),
        csvEscape(p.state || ''),
        csvEscape(p.portalUsername || ''),
        csvEscape(formatGstDate(p.registrationDate)),
        csvEscape(p.contactNumber || p.client?.phoneNumber || ''),
        csvEscape(p.contactEmail || p.client?.emailId || ''),
        csvEscape(p.isActive !== false ? 'ACTIVE' : 'INACTIVE'),
        csvEscape(formatGstDate(p.createdAt)),
      ].join(',')
    );

    try {
      await Share.share({
        title: `GST Profiles (${filteredAndSorted.length})`,
        message: [header, ...lines].join('\n'),
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Unable to share CSV.');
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
                ? 'rgba(249, 115, 22, 0.12)'
                : '#fff7ed',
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
          {isFiltered ? 'No GST Profiles Found' : 'No GST Registrations'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No GST registrations match your current search and filter criteria.'
            : 'Manage client GSTIN numbers, state jurisdictions, and portal credentials here.'}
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
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              setEditingProfile(null);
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
            <Text style={styles.emptyActionBtnText}>Add GST Profile</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (visibleProfiles.length < filteredAndSorted.length && !loading) {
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
              Load More ({visibleProfiles.length} of {filteredAndSorted.length})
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
            GST Management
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
          data={loading ? [] : visibleProfiles}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <AdminGstCard
              profile={item}
              onPress={() => {
                setSelectedProfile(item);
                setShowDetailModal(true);
              }}
              onEdit={() => {
                setEditingProfile(item);
                setShowFormModal(true);
              }}
              onDelete={() => handleDelete(item)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminGstHeaderCard
                stats={stats}
                onOpenApiTracker={() => setShowApiLogsModal(true)}
                onExportCsv={handleExportCsv}
              />

              <AdminGstFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedStatus={statusFilter}
                onSelectStatus={setStatusFilter}
                stats={stats}
                activeAdvancedCount={activeAdvancedCount}
                onOpenAdvancedFilters={() => setShowFiltersModal(true)}
                sortLabel={currentSort.label}
                sortDir={currentSort.dir}
                onCycleSort={() => {
                  hapticFeedback.selection();
                  setSortIndex((prev) => (prev + 1) % SORT_CYCLE.length);
                }}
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
              onRefresh={() => loadData({ refresh: true })}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button matching AdminReferralsScreen / AdminPaymentsScreen */}
        <View style={styles.floatingActionContainer} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.floatingActionBtn}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              setEditingProfile(null);
              setShowFormModal(true);
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>Add GST Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Create / Edit GST Profile Modal */}
      <AdminGstFormModal
        visible={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingProfile(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        clients={clients}
        initialData={editingProfile}
        onSaved={() => {
          loadData({ silent: true });
        }}
      />

      {/* GST Profile Detail Sheet */}
      <AdminGstDetailModal
        visible={showDetailModal}
        profile={selectedProfile}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedProfile(null);
        }}
        onEdit={(p) => {
          setEditingProfile(p);
          setShowFormModal(true);
        }}
        onToggleActive={handleToggleActive}
        onDelete={handleDelete}
      />

      {/* Advanced Filters Sheet */}
      <AdminGstFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        availableStates={availableStates}
        stateFilter={stateFilter}
        setStateFilter={setStateFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={handleResetFilters}
      />

      {/* GST API Tracker Sheet */}
      <AdminGstApiLogsModal
        visible={showApiLogsModal}
        onClose={() => setShowApiLogsModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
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
