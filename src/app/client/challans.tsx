import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { downloadOrSaveFile } from '../../components/staff/attendance/attendanceExportHelper';
import {
  clientPortalService,
  ClientChallan,
  ClientChallanStats,
} from '../../client';
import {
  ClientChallanHeaderCard,
  ClientChallanFilterBar,
  ClientChallanCard,
  ClientChallanDetailModal,
} from '../../components/client/challan';

export default function ClientChallansScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [challans, setChallans] = useState<ClientChallan[]>([]);
  const [allChallansForCounts, setAllChallansForCounts] = useState<ClientChallan[]>([]);
  const [stats, setStats] = useState<ClientChallanStats>({
    totalReceived: 0,
    totalPaid: 0,
    totalBalance: 0,
    count: 0,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedChallan, setSelectedChallan] = useState<ClientChallan | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownloadChallan = useCallback(
    async (ch: ClientChallan) => {
      if (downloadingId) return;
      setDownloadingId(ch.id);
      try {
        const csvLines = [
          'Firm Name,File No,Type,Tax Period,Challan Ref No,Payment Mode,Received,Paid,Balance',
          `"${(ch.firmName || '').replace(/"/g, '""')}","${ch.fileNo || ''}","${ch.challanType || ''}","${ch.taxMonth} ${ch.taxYear}","${ch.challanRefNo || 'Pending'}","${ch.paymentMode || ''}",${ch.amountReceived || 0},${ch.challanAmount || 0},${ch.balance || 0}`,
        ].join('\n');
        const safeRef = (ch.challanRefNo || ch.fileNo || ch.id).replace(/[^a-zA-Z0-9_-]/g, '_');
        await downloadOrSaveFile(csvLines, `Challan-${safeRef}.csv`, 'text/csv');
      } catch (err: any) {
        Alert.alert('Download Error', err?.message || 'Unable to download challan.');
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId]
  );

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
      if (selectedChallan) {
        setSelectedChallan(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedChallan]);

  const fetchChallans = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const res = await clientPortalService.getChallans(apiUrl, {
        search: debouncedSearch || undefined,
        month: monthFilter || undefined,
        year: yearFilter || undefined,
        challanType: typeFilter === 'ALL' ? undefined : typeFilter,
      });
      setChallans(res.data);
      setStats(res.stats);
      if (!debouncedSearch && !monthFilter && !yearFilter && typeFilter === 'ALL') {
        setAllChallansForCounts(res.data);
      }
    } catch (e) {
      console.warn('Fetch client challans error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, debouncedSearch, monthFilter, yearFilter, typeFilter]);

  useFocusEffect(
    useCallback(() => {
      fetchChallans();
    }, [fetchChallans])
  );

  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => fetchChallans();
    socket.on('new_notification', onRealtime);
    return () => {
      socket.off('new_notification', onRealtime);
    };
  }, [token, apiUrl, fetchChallans]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchChallans();
    } finally {
      setRefreshing(false);
    }
  }, [fetchChallans]);

  const visibleChallans = useMemo(() => {
    if (!startDate && !endDate) return challans;
    return challans.filter((c) => {
      const d = new Date(c.challanDate || c.receivedDate || c.createdAt);
      if (Number.isNaN(d.getTime())) return false;
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [challans, startDate, endDate]);

  const typeCounts = useMemo(() => {
    const src = allChallansForCounts.length > 0 ? allChallansForCounts : challans;
    const counts: Record<string, number> = { ALL: src.length };
    for (const c of src) {
      const t = (c.challanType || 'OTHER').toUpperCase();
      counts[t] = (counts[t] || 0) + 1;
    }
    return counts;
  }, [allChallansForCounts, challans]);

  const isFiltered = Boolean(
    searchTerm.trim() ||
      typeFilter !== 'ALL' ||
      monthFilter ||
      yearFilter ||
      startDate ||
      endDate
  );

  const handleReset = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setTypeFilter('ALL');
    setMonthFilter('');
    setYearFilter('');
    setStartDate(null);
    setEndDate(null);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      {/* Top Bar */}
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
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Tax Challans</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : visibleChallans}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientChallanCard
            challan={item}
            onPress={() => setSelectedChallan(item)}
            onDownloadChallan={() => handleDownloadChallan(item)}
            downloading={downloadingId === item.id}
          />
        )}
        contentContainerStyle={styles.listContent}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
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
            <ClientChallanHeaderCard stats={stats} />
            <ClientChallanFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedType={typeFilter}
              onSelectType={setTypeFilter}
              typeCounts={typeCounts}
              selectedMonth={monthFilter}
              onSelectMonth={setMonthFilter}
              selectedYear={yearFilter}
              onSelectYear={setYearFilter}
              startDate={startDate}
              endDate={endDate}
              onChangeDateRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
              onReset={handleReset}
              isFiltered={isFiltered}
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
                  { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' },
                ]}
              >
                <Feather
                  name="filter"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No challans found
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                Try adjusting your filters or search term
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
      />

      <ClientChallanDetailModal
        challan={selectedChallan}
        onClose={() => setSelectedChallan(null)}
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
  topBarTitle: { fontSize: 16, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 110 },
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
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
});
