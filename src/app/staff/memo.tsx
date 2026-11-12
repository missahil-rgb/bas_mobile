// Breadcrumb: bas_mobile/src/app/staff/memo.tsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
  PanResponder,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  WorkMemo,
  MemoStatus,
  MemoStatsSummary,
  MemoQueryParams,
  memoService,
  MemoHeaderCard,
  MemoFilterBar,
  MemoCard,
  MemoDetailModal,
} from '../../components/staff/memo';
import {
  DateRangeCalendar,
  DateRange,
} from '../../components/common/DateRangeCalendar';

const PAGE_SIZE = 20;

export default function StaffMemoScreen() {
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Memos data & Chunking State
  const [memos, setMemos] = useState<WorkMemo[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Backend Calculated Stats & Counts
  const [stats, setStats] = useState<MemoStatsSummary>({
    total: 0,
    active: 0,
    completed: 0,
    overdue: 0,
  });

  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  });

  // Capabilities
  const canViewOwn = hasCapability('view_own_memos');
  const canListAll = hasCapability('list_memos');
  const canComplete =
    hasCapability('complete_memo') ||
    hasCapability('edit_memo') ||
    hasCapability('create_memo');

  // View Mode: 'my' (own assigned memos) vs 'all' (company-wide directory)
  const [viewMode, setViewMode] = useState<'my' | 'all'>(
    canViewOwn ? 'my' : 'all'
  );

  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  useEffect(() => {
    if (!canViewOwn && canListAll) {
      setViewMode('all');
    }
  }, [canViewOwn, canListAll]);

  // Horizontal Swipe gesture: swipe left -> all staff memos, swipe right -> my memos
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          if (!canListAll || !canViewOwn) return false;
          return (
            Math.abs(gestureState.dx) > 22 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          if (!canListAll || !canViewOwn) return false;
          return (
            Math.abs(gestureState.dx) > 22 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onPanResponderRelease: (_, gestureState) => {
          if (!canListAll || !canViewOwn) return;
          if (viewModeRef.current === 'my') {
            if (gestureState.dx < -45 || gestureState.vx < -0.3) {
              setViewMode('all');
            }
          } else if (viewModeRef.current === 'all') {
            if (gestureState.dx > 45 || gestureState.vx > 0.3) {
              setViewMode('my');
            }
          }
        },
      }),
    [canListAll, canViewOwn]
  );

  // Search & Status filters (default to IN_PROGRESS)
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<MemoStatus>('IN_PROGRESS');

  // Debounce search term to avoid redundant backend queries
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 320);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Date range filter
  const [showCalendar, setShowCalendar] = useState(false);
  const [activeRange, setActiveRange] = useState<DateRange | null>(null);

  // Detail Modal
  const [selectedMemo, setSelectedMemo] = useState<WorkMemo | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Core data loader: fetches chunks of 20 from backend
  const loadMemos = useCallback(
    async (
      pageToLoad: number,
      isRefresh = false,
      isLoadingMore = false
    ) => {
      if (!token) return;

      if (isLoadingMore) {
        setLoadingMore(true);
      } else if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const queryParams: MemoQueryParams = {
          page: pageToLoad,
          limit: PAGE_SIZE,
          search: debouncedSearch.trim() || undefined,
          status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          startDate: activeRange?.startDate,
          endDate: activeRange?.endDate,
        };

        const result =
          viewMode === 'all'
            ? await memoService.fetchAllMemos(apiUrl, token, queryParams)
            : await memoService.fetchMyMemos(apiUrl, token, queryParams);

        if (pageToLoad === 1) {
          setMemos(result.memos);
        } else {
          setMemos((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const freshItems = result.memos.filter((m) => !existingIds.has(m.id));
            return [...prev, ...freshItems];
          });
        }

        setPage(pageToLoad);
        setHasMore(result.hasMore);
        setStats(result.stats);
        setStatusCounts(result.statusCounts);
      } catch (err: any) {
        console.warn('Failed to load memos:', err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [apiUrl, token, viewMode, debouncedSearch, selectedStatus, activeRange]
  );

  // Trigger initial / filtered load whenever filter dependencies change
  useEffect(() => {
    loadMemos(1, false, false);
  }, [loadMemos]);

  // Infinite scroll trigger: load next chunk of 20 entries
  const handleEndReached = () => {
    if (!loading && !loadingMore && !refreshing && hasMore) {
      loadMemos(page + 1, false, true);
    }
  };

  const handleCardPress = (memo: WorkMemo) => {
    setSelectedMemo(memo);
    setShowDetailModal(true);
  };

  const handleCompleteMemo = async (memoId: string, remarks?: string) => {
    if (!token) return;
    await memoService.completeMemo(apiUrl, token, memoId, remarks);
    // Reload first chunk with fresh stats
    await loadMemos(1, true, false);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedStatus('IN_PROGRESS');
    setActiveRange(null);
  };

  // List Header Component (renders hero card and filter bar inside the virtualized list)
  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <MemoHeaderCard
        stats={stats}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        canListAll={canListAll}
        canViewOwn={canViewOwn}
      />
      <MemoFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
        statusCounts={statusCounts}
        onOpenCalendar={() => setShowCalendar(true)}
        activeRange={activeRange}
        onClearRange={() => setActiveRange(null)}
      />
    </View>
  );

  // List Footer Component (renders bottom chunk loading indicator or end-of-list message)
  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={Brand.orange} />
          <Text
            style={[
              styles.footerLoaderText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Loading next 20 entries...
          </Text>
        </View>
      );
    }

    if (!hasMore && memos.length > 0) {
      return (
        <View style={styles.endOfListRow}>
          <View
            style={[
              styles.endOfListLine,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
          <Text
            style={[
              styles.endOfListText,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            Showing all {memos.length} loaded memos
          </Text>
          <View
            style={[
              styles.endOfListLine,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />
        </View>
      );
    }

    return <View style={{ height: 20 }} />;
  };

  // Empty State Component
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.initialLoadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text
            style={[
              styles.loadingText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Loading work memos...
          </Text>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.emptyContainer,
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
          <Feather name="inbox" size={30} color={Brand.orange} />
        </View>
        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          No Memos Found
        </Text>
        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || selectedStatus !== 'IN_PROGRESS' || activeRange
            ? 'No memos match your current filter criteria.'
            : 'You currently have no in-progress work orders or memos.'}
        </Text>

        {(searchTerm || selectedStatus !== 'IN_PROGRESS' || activeRange) && (
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={handleResetFilters}
            activeOpacity={0.7}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.resetBtnText}>Reset All Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // Android hardware back handler
  useEffect(() => {
    const onBackPress = () => {
      router.replace('/staff/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router]);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      {/* Top Minimalist Navigation Bar */}
      <View
        style={[
          styles.topNav,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#f8fafc',
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.05)',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.backBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
          ]}
          onPress={() => router.replace('/staff/settings' as any)}
          activeOpacity={0.7}
        >
          <Feather
            name="chevron-left"
            size={20}
            color={isDark ? '#ffffff' : '#0f172a'}
          />
        </TouchableOpacity>

        <View style={styles.navTitleCenter}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Work Memos
          </Text>
          <Text
            style={[
              styles.navSubtitle,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            {viewMode === 'all'
              ? 'All Staff Directory'
              : 'Assigned Deliverables'}
          </Text>
        </View>

        <View style={styles.navRightActions}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
            ]}
            onPress={() => setShowCalendar(true)}
            activeOpacity={0.7}
          >
            <Feather
              name="calendar"
              size={16}
              color={
                activeRange ? Brand.orange : isDark ? '#ffffff' : '#0f172a'
              }
            />
            {activeRange && <View style={styles.activeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
            ]}
            onPress={() => loadMemos(1, true, false)}
            activeOpacity={0.7}
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={refreshing ? Brand.orange : isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Swipeable & Virtualized Main List */}
      <View style={{ flex: 1 }} {...panResponder.panHandlers}>
        <FlatList
          data={memos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.cardItemWrapper}>
              <MemoCard memo={item} onPress={() => handleCardPress(item)} />
            </View>
          )}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadMemos(1, true, false)}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.flatListContent}
        />
      </View>

      {/* Memo Detail Modal */}
      <MemoDetailModal
        visible={showDetailModal}
        memo={selectedMemo}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedMemo(null);
        }}
        onComplete={handleCompleteMemo}
        canComplete={canComplete}
        apiUrl={apiUrl}
      />

      {/* Date Range Calendar Picker Modal */}
      <DateRangeCalendar
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        startDate={activeRange?.startDate}
        endDate={activeRange?.endDate}
        onApply={(range) => {
          setActiveRange(range);
          setShowCalendar(false);
        }}
        title="Filter Memos by Date"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  navTitleCenter: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  navSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  navRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  activeDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
  },
  flatListContent: {
    paddingBottom: 32,
  },
  headerContainer: {
    paddingBottom: 10,
  },
  cardItemWrapper: {
    paddingHorizontal: 16,
  },
  initialLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  footerLoaderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  endOfListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    gap: 12,
  },
  endOfListLine: {
    flex: 1,
    height: 1,
  },
  endOfListText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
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
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
    marginBottom: 18,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  resetBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
});
