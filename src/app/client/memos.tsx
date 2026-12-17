import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import { clientPortalService, ClientMemo } from '../../client';
import {
  ClientMemoHeaderCard,
  ClientMemoFilterBar,
  ClientMemoCard,
  ClientMemoDetailModal,
  ClientMemoStats,
} from '../../components/client/memo';

const PAGE_SIZE = 20;

export default function ClientMemosScreen() {
  const router = useRouter();
  const { apiUrl } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [memos, setMemos] = useState<ClientMemo[]>([]);
  const [allMemosForStats, setAllMemosForStats] = useState<ClientMemo[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedMemo, setSelectedMemo] = useState<ClientMemo | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchTerm]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedMemo) {
        setSelectedMemo(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedMemo]);

  const fetchMemos = useCallback(
    async (targetPage = 1, append = false) => {
      if (!apiUrl) return;
      try {
        const res = await clientPortalService.getMemos(
          apiUrl,
          {
            status: statusFilter,
            search: debouncedSearch || undefined,
            startDate,
            endDate,
          },
          targetPage,
          PAGE_SIZE
        );
        setMemos((prev) => (append ? [...prev, ...res.data] : res.data));
        setPage(res.pagination.page);
        setTotalPages(res.pagination.totalPages || 1);

        // Keep unfiltered snapshot when viewing ALL with no search/date filters for accurate KPI header
        if (statusFilter === 'ALL' && !debouncedSearch && !startDate && !endDate && !append) {
          setAllMemosForStats(res.data);
        }
      } catch (e) {
        console.warn('Client memos fetch error:', e);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apiUrl, statusFilter, debouncedSearch, startDate, endDate]
  );

  useEffect(() => {
    setLoading(true);
    fetchMemos(1, false);
  }, [fetchMemos]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchMemos(1, false);
    } finally {
      setRefreshing(false);
    }
  }, [fetchMemos]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    fetchMemos(page + 1, true);
  }, [loading, loadingMore, page, totalPages, fetchMemos]);

  const stats: ClientMemoStats = useMemo(() => {
    const source = allMemosForStats.length > 0 ? allMemosForStats : memos;
    const now = Date.now();
    let active = 0;
    let done = 0;
    let overdue = 0;
    let fees = 0;

    for (const m of source) {
      const st = (m.status || '').toUpperCase();
      const isDone = st === 'COMPLETED' || st === 'CLOSED';
      const isOverdue =
        st === 'OVERDUE' ||
        (!isDone && st !== 'CANCELLED' && !!m.dueDate && new Date(m.dueDate).getTime() < now);

      if (isDone) done += 1;
      else if (st !== 'CANCELLED') active += 1;
      if (isOverdue) overdue += 1;
      if (st !== 'CANCELLED') fees += Number(m.tentativeFees || 0);
    }

    return {
      active,
      done,
      overdue,
      fees,
      total: source.length,
    };
  }, [allMemosForStats, memos]);

  const statusCounts = useMemo(() => {
    const source = allMemosForStats.length > 0 ? allMemosForStats : memos;
    const now = Date.now();
    const counts: Record<string, number> = {
      ALL: source.length,
      PENDING: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      OVERDUE: 0,
    };
    for (const m of source) {
      const st = (m.status || '').toUpperCase();
      const isDone = st === 'COMPLETED' || st === 'CLOSED';
      const isOverdue =
        st === 'OVERDUE' ||
        (!isDone && st !== 'CANCELLED' && !!m.dueDate && new Date(m.dueDate).getTime() < now);
      if (st === 'PENDING') counts.PENDING += 1;
      else if (st === 'IN_PROGRESS') counts.IN_PROGRESS += 1;
      else if (isDone) counts.COMPLETED += 1;
      if (isOverdue) counts.OVERDUE += 1;
    }
    return counts;
  }, [allMemosForStats, memos]);

  const isFiltered = Boolean(
    searchTerm.trim() || statusFilter !== 'ALL' || startDate || endDate
  );

  const handleReset = useCallback(() => {
    setSearchTerm('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setStartDate(null);
    setEndDate(null);
  }, []);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top']}
    >
      {/* Top Back Bar matching Admin portal subpages */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            if (router.canGoBack()) router.back();
            else router.replace('/client' as any);
          }}
          activeOpacity={0.78}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Work Memos</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : memos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientMemoCard memo={item} onPress={() => setSelectedMemo(item)} />
        )}
        contentContainerStyle={styles.listContent}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        ListHeaderComponent={
          <View>
            <ClientMemoHeaderCard
              stats={stats}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
            />
            <ClientMemoFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              startDate={startDate}
              endDate={endDate}
              onChangeDateRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
              onReset={handleReset}
              isFiltered={isFiltered}
              statusCounts={statusCounts}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : (
            <View
              style={[
                styles.emptyCard,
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
                    backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                  },
                ]}
              >
                <Feather
                  name="file-text"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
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
                  styles.emptySub,
                  { color: isDark ? '#94a3b8' : '#64748b' },
                ]}
              >
                We couldn&apos;t find any work memos matching your criteria.
              </Text>
              {isFiltered ? (
                <TouchableOpacity
                  style={[
                    styles.clearBtn,
                    {
                      backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
                      borderColor: Brand.orange,
                    },
                  ]}
                  onPress={handleReset}
                >
                  <Text style={[styles.clearBtnText, { color: Brand.orange }]}>
                    Reset Filters
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={Brand.orange} />
            </View>
          ) : undefined
        }
      />

      <ClientMemoDetailModal
        memo={selectedMemo}
        onClose={() => setSelectedMemo(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 44,
    paddingHorizontal: 24,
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
    fontSize: 17,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  clearBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
