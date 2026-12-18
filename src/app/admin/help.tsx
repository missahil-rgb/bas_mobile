// Breadcrumb: bas_mobile/src/app/admin/help.tsx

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
  ScrollView,
  TextInput,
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
  AdminHelpRequest,
  AdminHelpTemplate,
  HelpEmployeeOption,
  UserFilterOption,
  adminHelpService,
  calculateHelpStats,
  formatCategoryLabel,
  formatUserName,
  getStatusTheme,
  AdminHelpHeaderCard,
  HelpStatFilterKey,
  AdminHelpCard,
  AdminHelpDetailModal,
  AdminHelpTemplateModal,
  AdminHelpCreateModal,
  AdminHelpFiltersModal,
  AdminHelpExportModal,
  HelpSortField,
} from '../../components/admin/help';

const PAGE_SIZE = 20;

const HorizontalChipStrip: React.FC<{
  children: React.ReactNode;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
  contentContainerStyle?: any;
}> = ({
  children,
  onInteractionStart,
  onInteractionEnd,
  contentContainerStyle,
}) => (
  <View
    onStartShouldSetResponder={() => true}
    onMoveShouldSetResponder={() => true}
    onResponderTerminationRequest={() => false}
    onTouchStart={onInteractionStart}
    onTouchEnd={onInteractionEnd}
    onTouchCancel={onInteractionEnd}
  >
    <ScrollView
      horizontal
      nestedScrollEnabled={true}
      directionalLockEnabled={true}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={onInteractionStart}
      onScrollEndDrag={onInteractionEnd}
      onMomentumScrollEnd={onInteractionEnd}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </ScrollView>
  </View>
);

export default function AdminHelpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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

  const rawUid = user?.id || (user as any)?.userId;
  const currentUserId = rawUid ? String(rawUid) : undefined;
  const canManageTemplates = hasCap('manage_help_form_template');
  const canCreateRequest = hasCap('create_help_request');

  // Full dataset (matching bas_frontend HelpPage) + 20-row progressive render
  const [allRequests, setAllRequests] = useState<AdminHelpRequest[]>([]);
  const [employees, setEmployees] = useState<HelpEmployeeOption[]>([]);
  const [templates, setTemplates] = useState<AdminHelpTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Sorting (matching bas_frontend HelpPage.tsx)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [requesterFilter, setRequesterFilter] = useState<string[]>([]);
  const [resolverFilter, setResolverFilter] = useState<string[]>([]);
  const [activeCardFilter, setActiveCardFilter] =
    useState<HelpStatFilterKey | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortField, setSortField] = useState<HelpSortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Render strictly 20 rows initially, load +20 on scroll/tap
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Modals
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [templatesVisible, setTemplatesVisible] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [exportVisible, setExportVisible] = useState(false);

  const [isChipScrolling, setIsChipScrolling] = useState(false);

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
      if (selectedTicketId) {
        setSelectedTicketId(null);
        return true;
      }
      if (createVisible) {
        setCreateVisible(false);
        return true;
      }
      if (templatesVisible) {
        setTemplatesVisible(false);
        return true;
      }
      if (exportVisible) {
        setExportVisible(false);
        return true;
      }
      if (filtersVisible) {
        setFiltersVisible(false);
        return true;
      }
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [
    handleBack,
    selectedTicketId,
    createVisible,
    templatesVisible,
    filtersVisible,
    exportVisible,
  ])
  );

  const loadData = useCallback(
    async (options: { isRefresh?: boolean; silent?: boolean } = {}) => {
      if (!apiUrl || !token) return;
      const { isRefresh = false, silent = false } = options;

      if (isRefresh) setRefreshing(true);
      else if (!silent) setLoading(true);

      try {
        const [reqData, empData, tmplData] = await Promise.all([
          adminHelpService.getAllRequests(apiUrl, token),
          adminHelpService.getEmployees(apiUrl, token).catch(() => []),
          adminHelpService.getTemplates(apiUrl, token).catch(() => []),
        ]);
        setAllRequests(reqData || []);
        if (empData.length > 0) setEmployees(empData);
        setTemplates(tmplData || []);
      } catch (err: any) {
        console.warn('Failed to load admin help slips:', err?.message || err);
        if (!silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load Help Slip requests.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  const refreshRequestsOnly = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const reqData = await adminHelpService.getAllRequests(apiUrl, token);
      setAllRequests(reqData || []);
    } catch (err) {
      console.warn('Silent help refresh failed:', err);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time socket updates matching bas_frontend HelpPage.tsx
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const onRealtime = () => {
      refreshRequestsOnly();
    };

    socket.on('new_notification', onRealtime);
    socket.on('help_request_updated', onRealtime);
    socket.on('help_request_created', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('help_request_updated', onRealtime);
      socket.off('help_request_created', onRealtime);
    };
  }, [token, apiUrl, refreshRequestsOnly]);

  // Reset 20-row window whenever any filter/sort changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    search,
    statusFilter,
    requesterFilter,
    resolverFilter,
    dateFrom,
    dateTo,
    sortField,
    sortDirection,
  ]);

  const selectedTicket = useMemo(
    () => allRequests.find((r) => r.id === selectedTicketId) || null,
    [allRequests, selectedTicketId]
  );

  const stats = useMemo(() => calculateHelpStats(allRequests), [allRequests]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of allRequests) {
      const s = (r.status || '').toUpperCase();
      counts[s] = (counts[s] || 0) + 1;
    }
    return counts;
  }, [allRequests]);

  const { requesterOptions, resolverOptions } = useMemo(() => {
    const reqMap = new Map<string, UserFilterOption>();
    const resMap = new Map<string, UserFilterOption>();

    for (const req of allRequests) {
      const rId = req.requesterId || req.requester?.id;
      if (rId) {
        const existing = reqMap.get(rId);
        if (existing) existing.count += 1;
        else {
          reqMap.set(rId, {
            id: rId,
            name: formatUserName(req.requester),
            username: req.requester?.username || '',
            count: 1,
          });
        }
      }

      const resId = req.resolverId || req.resolver?.id;
      if (resId) {
        const existing = resMap.get(resId);
        if (existing) existing.count += 1;
        else {
          resMap.set(resId, {
            id: resId,
            name: formatUserName(req.resolver),
            username: req.resolver?.username || '',
            count: 1,
          });
        }
      }
    }

    for (const emp of employees) {
      if (!reqMap.has(emp.userId)) {
        reqMap.set(emp.userId, {
          id: emp.userId,
          name: emp.name,
          username: emp.username,
          count: 0,
        });
      }
      if (!resMap.has(emp.userId)) {
        resMap.set(emp.userId, {
          id: emp.userId,
          name: emp.name,
          username: emp.username,
          count: 0,
        });
      }
    }

    const sortFn = (a: UserFilterOption, b: UserFilterOption) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    };

    return {
      requesterOptions: Array.from(reqMap.values()).sort(sortFn),
      resolverOptions: Array.from(resMap.values()).sort(sortFn),
    };
  }, [allRequests, employees]);

  const handleCardClick = (cardKey: HelpStatFilterKey) => {
    if (cardKey === 'TOTAL' || activeCardFilter === cardKey) {
      setStatusFilter([]);
      setActiveCardFilter(null);
      return;
    }

    setActiveCardFilter(cardKey);
    switch (cardKey) {
      case 'PENDING':
        setStatusFilter(['PENDING']);
        break;
      case 'ACTIVE':
        setStatusFilter(['IN_PROGRESS', 'ACCEPTED']);
        break;
      case 'VERIFICATION':
        setStatusFilter(['COMPLETED_PENDING_VERIFICATION']);
        break;
      case 'DONE':
        setStatusFilter(['COMPLETED']);
        break;
      case 'REJECTED':
        setStatusFilter(['REJECTED', 'CANCELLED']);
        break;
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter([]);
    setRequesterFilter([]);
    setResolverFilter([]);
    setActiveCardFilter(null);
    setDateFrom('');
    setDateTo('');
    setSortField('createdAt');
    setSortDirection('desc');
  };

  const SORT_CYCLE: {
    field: HelpSortField;
    dir: 'asc' | 'desc';
    label: string;
  }[] = [
    { field: 'createdAt', dir: 'desc', label: 'Newest' },
    { field: 'createdAt', dir: 'asc', label: 'Oldest' },
    { field: 'ticketNumber', dir: 'desc', label: 'Ticket #' },
    { field: 'status', dir: 'asc', label: 'Status' },
  ];

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex(
      (s) => s.field === sortField && s.dir === sortDirection
    )
  );
  const currentSortLabel =
    SORT_CYCLE.find((s) => s.field === sortField && s.dir === sortDirection)
      ?.label ||
    (sortField === 'ticketNumber'
      ? 'Ticket #'
      : sortField === 'status'
        ? 'Status'
        : sortDirection === 'asc'
          ? 'Oldest'
          : 'Newest');

  const handleCycleSort = () => {
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortField(next.field);
    setSortDirection(next.dir);
  };

  // Client-side filter + sort matching bas_frontend HelpPage.tsx lines 265-364
  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromTime = dateFrom.trim()
      ? new Date(`${dateFrom.trim()}T00:00:00`).getTime()
      : null;
    const toTime = dateTo.trim()
      ? new Date(`${dateTo.trim()}T23:59:59.999`).getTime()
      : null;

    const filtered = allRequests.filter((item) => {
      const reqName = formatUserName(item.requester).toLowerCase();
      const resName = formatUserName(item.resolver).toLowerCase();
      const reqUser = (item.requester?.username || '').toLowerCase();
      const resUser = (item.resolver?.username || '').toLowerCase();
      const statusNorm = (item.status || '').toLowerCase().replace(/_/g, ' ');
      const statusLabel = getStatusTheme(item.status, isDark).label.toLowerCase();
      const catNorm = (item.category || '').toLowerCase().replace(/_/g, ' ');
      const catLabel = formatCategoryLabel(item.category).toLowerCase();

      const matchesSearch =
        !q ||
        (item.ticketNumber || '').toLowerCase().includes(q) ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        catNorm.includes(q) ||
        catLabel.includes(q) ||
        (item.priority || '').toLowerCase().includes(q) ||
        statusNorm.includes(q) ||
        statusLabel.includes(q) ||
        reqName.includes(q) ||
        resName.includes(q) ||
        reqUser.includes(q) ||
        resUser.includes(q);

      const matchesStatus =
        statusFilter.length === 0 ||
        statusFilter.includes((item.status || '').toUpperCase());

      const rId = item.requesterId || item.requester?.id || '';
      const matchesRequester =
        requesterFilter.length === 0 || requesterFilter.includes(rId);

      const resId = item.resolverId || item.resolver?.id || '';
      const matchesResolver =
        resolverFilter.length === 0 || resolverFilter.includes(resId);

      let matchesDate = true;
      const itemTime = new Date(item.createdAt).getTime();
      if (!isNaN(itemTime)) {
        if (fromTime && !isNaN(fromTime) && itemTime < fromTime) {
          matchesDate = false;
        }
        if (toTime && !isNaN(toTime) && itemTime > toTime) {
          matchesDate = false;
        }
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesRequester &&
        matchesResolver &&
        matchesDate
      );
    });

    filtered.sort((a, b) => {
      let aVal: any = (a as any)[sortField];
      let bVal: any = (b as any)[sortField];

      if (sortField === 'createdAt') {
        aVal = new Date(a.createdAt).getTime();
        bVal = new Date(b.createdAt).getTime();
      } else {
        aVal = (aVal || '').toString().toLowerCase();
        bVal = (bVal || '').toString().toLowerCase();
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [
    allRequests,
    search,
    statusFilter,
    requesterFilter,
    resolverFilter,
    dateFrom,
    dateTo,
    sortField,
    sortDirection,
  ]);

  const displayedRequests = useMemo(
    () => filteredList.slice(0, visibleCount),
    [filteredList, visibleCount]
  );
  const hasMore = visibleCount < filteredList.length;

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  };

  const activeFilterCount =
    statusFilter.length +
    requesterFilter.length +
    resolverFilter.length +
    (dateFrom.trim() ? 1 : 0) +
    (dateTo.trim() ? 1 : 0);

  const isAnyFilterApplied = Boolean(
    search.trim() ||
      activeFilterCount > 0 ||
      activeCardFilter !== null ||
      sortField !== 'createdAt' ||
      sortDirection !== 'desc'
  );

  const quickStatusTabs: {
    key: HelpStatFilterKey;
    label: string;
    count: number;
  }[] = [
    { key: 'TOTAL', label: 'All', count: stats.total },
    { key: 'PENDING', label: 'Pending', count: stats.pending },
    { key: 'ACTIVE', label: 'Active', count: stats.inProgress },
    { key: 'VERIFICATION', label: 'In Review', count: stats.verification },
    { key: 'DONE', label: 'Completed', count: stats.completed },
    { key: 'REJECTED', label: 'Rejected', count: stats.rejected },
  ];

  const renderEmpty = () => {
    if (loading) {
      return <SkeletonLoader type="list" count={4} />;
    }

    const isFiltered = activeFilterCount > 0 || !!search.trim();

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
          <Feather name="life-buoy" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Help Slips Found' : 'No Help Slips Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No tickets match your current search and filter criteria.'
            : 'Track, assign, and resolve support tickets across your team.'}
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
        ) : canCreateRequest ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setCreateVisible(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Raise Help Slip</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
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
              Load More ({displayedRequests.length} of {filteredList.length})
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

      {/* Top Navbar matching AdminReferralsScreen */}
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
            Help Slip
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        <FlatList
          data={loading ? [] : displayedRequests}
          keyExtractor={(item, idx) => item.id || `help-${idx}`}
          scrollEnabled={!isChipScrolling}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <AdminHelpCard
              ticket={item}
              onPress={(t) => setSelectedTicketId(t.id)}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminHelpHeaderCard
                stats={stats}
                activeCardFilter={activeCardFilter}
                onCardClick={handleCardClick}
                canManageTemplates={canManageTemplates}
                onOpenTemplates={() => setTemplatesVisible(true)}
                onExportCsv={() => setExportVisible(true)}
              />

              {/* Filter & Search Bar matching ReferralFilterBar */}
              <View style={styles.filterContainer}>
                <View style={styles.searchRow}>
                  <View
                    style={[
                      styles.searchBar,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={14}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.searchIcon}
                    />
                    <TextInput
                      style={[
                        styles.searchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search ticket #, subject, requester..."
                      placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                      value={search}
                      onChangeText={setSearch}
                      clearButtonMode="while-editing"
                    />
                    {Boolean(search) && (
                      <TouchableOpacity
                        onPress={() => setSearch('')}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather
                          name="x-circle"
                          size={14}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.filterTriggerBtn,
                      {
                        backgroundColor:
                          activeFilterCount > 0
                            ? isDark
                              ? primaryAlpha(0.16)
                              : Brand.orangeBg
                            : isDark
                              ? '#141414'
                              : '#ffffff',
                        borderColor:
                          activeFilterCount > 0
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setFiltersVisible(true);
                    }}
                    activeOpacity={0.78}
                  >
                    <Feather
                      name="sliders"
                      size={15}
                      color={
                        activeFilterCount > 0
                          ? Brand.orange
                          : isDark
                            ? '#d4d4d4'
                            : '#475569'
                      }
                    />
                    {activeFilterCount > 0 && (
                      <View style={styles.filterBadgeDot}>
                        <Text style={styles.filterBadgeDotText}>
                          {activeFilterCount}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  {isAnyFilterApplied ? (
                    <TouchableOpacity
                      style={[
                        styles.resetFilterBtn,
                        {
                          backgroundColor: isDark
                            ? primaryAlpha(0.16)
                            : Brand.orangeBg,
                          borderColor: Brand.orange,
                        },
                      ]}
                      onPress={() => {
                        hapticFeedback.medium();
                        handleResetFilters();
                      }}
                      activeOpacity={0.78}
                      accessibilityLabel="Reset filters"
                    >
                      <Feather
                        name="rotate-ccw"
                        size={15}
                        color={Brand.orange}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <HorizontalChipStrip
                  onInteractionStart={() => setIsChipScrolling(true)}
                  onInteractionEnd={() => setIsChipScrolling(false)}
                  contentContainerStyle={styles.chipsScroll}
                >
                  {quickStatusTabs.map((chip) => {
                    const isAll =
                      chip.key === 'TOTAL' &&
                      !activeCardFilter &&
                      statusFilter.length === 0;
                    const matchesFilterBucket =
                      (chip.key === 'PENDING' &&
                        statusFilter.length === 1 &&
                        statusFilter[0] === 'PENDING') ||
                      (chip.key === 'ACTIVE' &&
                        statusFilter.length === 2 &&
                        statusFilter.includes('IN_PROGRESS') &&
                        statusFilter.includes('ACCEPTED')) ||
                      (chip.key === 'VERIFICATION' &&
                        statusFilter.length === 1 &&
                        statusFilter[0] === 'COMPLETED_PENDING_VERIFICATION') ||
                      (chip.key === 'DONE' &&
                        statusFilter.length === 1 &&
                        statusFilter[0] === 'COMPLETED') ||
                      (chip.key === 'REJECTED' &&
                        statusFilter.length === 2 &&
                        statusFilter.includes('REJECTED') &&
                        statusFilter.includes('CANCELLED'));
                    const isSelected =
                      isAll ||
                      activeCardFilter === chip.key ||
                      matchesFilterBucket;

                    return (
                      <TouchableOpacity
                        key={chip.key}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected
                              ? Brand.orange
                              : isDark
                                ? '#1a1a1a'
                                : '#ffffff',
                            borderColor: isSelected
                              ? Brand.orange
                              : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          handleCardClick(chip.key);
                        }}
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            {
                              color: isSelected
                                ? '#ffffff'
                                : isDark
                                  ? '#a3a3a3'
                                  : '#64748b',
                              fontWeight: isSelected ? '700' : '600',
                            },
                          ]}
                        >
                          {chip.label}
                        </Text>
                        {chip.count > 0 && (
                          <View
                            style={[
                              styles.countBadge,
                              {
                                backgroundColor: isSelected
                                  ? 'rgba(255, 255, 255, 0.25)'
                                  : isDark
                                    ? '#262626'
                                    : '#f1f5f9',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.countText,
                                {
                                  color: isSelected
                                    ? '#ffffff'
                                    : isDark
                                      ? '#737373'
                                      : '#94a3b8',
                                },
                              ]}
                            >
                              {chip.count}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      handleCycleSort();
                    }}
                    activeOpacity={0.75}
                  >
                    <Feather
                      name={sortDirection === 'desc' ? 'arrow-down' : 'arrow-up'}
                      size={11}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                    <Text
                      style={[
                        styles.chipLabel,
                        {
                          color: isDark ? '#a3a3a3' : '#64748b',
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {currentSortLabel}
                    </Text>
                  </TouchableOpacity>
                </HorizontalChipStrip>
              </View>
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData({ isRefresh: true })}
              colors={[Brand.orange]}
              tintColor={Brand.orange}
            />
          }
        />

        {/* Floating Action Button matching AdminReferralsScreen */}
        {canCreateRequest && (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setCreateVisible(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Raise Help Slip</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Detail + Chat Modal */}
      <AdminHelpDetailModal
        visible={!!selectedTicket}
        ticket={selectedTicket}
        onClose={() => setSelectedTicketId(null)}
        apiUrl={apiUrl}
        token={token || ''}
        currentUserId={currentUserId}
        onRefresh={refreshRequestsOnly}
      />

      {/* Raise Help Slip Modal */}
      <AdminHelpCreateModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        apiUrl={apiUrl}
        token={token || ''}
        currentUserId={currentUserId}
        employees={employees}
        templates={templates}
        onCreated={() => loadData({ isRefresh: true })}
      />

      {/* Form Templates Manager Modal */}
      <AdminHelpTemplateModal
        visible={templatesVisible}
        onClose={() => setTemplatesVisible(false)}
        apiUrl={apiUrl}
        token={token || ''}
        onTemplatesChanged={async () => {
          try {
            const tmpls = await adminHelpService.getTemplates(
              apiUrl,
              token || ''
            );
            setTemplates(tmpls);
          } catch {}
        }}
      />

      {/* Advanced Filters Modal */}
      <AdminHelpFiltersModal
        visible={filtersVisible}
        onClose={() => setFiltersVisible(false)}
        statusFilter={statusFilter}
        setStatusFilter={(val) => {
          setStatusFilter(val);
          setActiveCardFilter(null);
        }}
        requesterFilter={requesterFilter}
        setRequesterFilter={setRequesterFilter}
        resolverFilter={resolverFilter}
        setResolverFilter={setResolverFilter}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        sortField={sortField}
        setSortField={setSortField}
        sortDirection={sortDirection}
        setSortDirection={setSortDirection}
        requesterOptions={requesterOptions}
        resolverOptions={resolverOptions}
        statusCounts={statusCounts}
        onResetAll={handleResetFilters}
      />

      {/* Export CSV Modal */}
      <AdminHelpExportModal
        visible={exportVisible}
        onClose={() => setExportVisible(false)}
        allRequests={allRequests}
        filteredRequests={filteredList}
        activeStatusLabel={
          activeCardFilter
            ? quickStatusTabs.find((t) => t.key === activeCardFilter)?.label || 'All'
            : statusFilter.length > 0
              ? statusFilter.join(', ')
              : 'All'
        }
        initialStartDate={dateFrom}
        initialEndDate={dateTo}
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
  filterContainer: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  filterTriggerBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  resetFilterBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeDotText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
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
