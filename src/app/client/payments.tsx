import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import {
  clientPortalService,
  ClientPayment,
  ClientPaymentStats,
} from '../../client';
import {
  ClientPaymentHeaderCard,
  ClientPaymentFilterBar,
  ClientPaymentCard,
  ClientPaymentDetailModal,
} from '../../components/client/payment';
import { downloadPaymentReceipt } from '../../components/staff/payment/paymentReceiptPdfHelper';

export default function ClientPaymentsScreen() {
  const router = useRouter();
  const { apiUrl, token, workspaceConfig } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [payments, setPayments] = useState<ClientPayment[]>([]);
  const [stats, setStats] = useState<ClientPaymentStats>({
    totalPaid: 0,
    totalCancelled: 0,
    totalPending: 0,
  });
  const [hasNextPage, setHasNextPage] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<ClientPayment | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownloadReceipt = useCallback(
    async (payment: ClientPayment) => {
      if (downloadingId) return;
      setDownloadingId(payment.id);
      try {
        await downloadPaymentReceipt(payment as any, { workspaceConfig });
      } catch (err: any) {
        Alert.alert('Download Error', err?.message || 'Unable to download receipt.');
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId, workspaceConfig]
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedPayment) {
        setSelectedPayment(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedPayment]);

  const fetchPayments = useCallback(
    async (cursor?: string | null, append = false) => {
      if (!apiUrl) return;
      if (!append) setErrorMsg(null);
      try {
        const [payResult, statsResult] = await Promise.allSettled([
          clientPortalService.getPayments(
            apiUrl,
            {
              startDate: startDate ? startDate.toISOString() : undefined,
              endDate: endDate ? endDate.toISOString() : undefined,
              status: statusFilter !== 'ALL' ? statusFilter : undefined,
              limit: 20,
              cursor: cursor || undefined,
            },
            token
          ),
          !append
            ? clientPortalService.getPaymentStats(apiUrl, token)
            : Promise.resolve(null),
        ]);

        if (payResult.status === 'fulfilled') {
          setPayments((prev) =>
            append ? [...prev, ...payResult.value.data] : payResult.value.data
          );
          setHasNextPage(payResult.value.hasNextPage);
          setNextCursor(payResult.value.nextCursor);
        } else {
          const msg = payResult.reason?.message || 'Unable to load transactions';
          setErrorMsg(msg);
          console.warn('Client payments fetch error:', payResult.reason);
        }

        if (statsResult.status === 'fulfilled' && statsResult.value) {
          setStats(statsResult.value);
        }
      } catch (e: any) {
        setErrorMsg(e?.message || 'Unable to load transactions');
        console.warn('Client payments fetch error:', e);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apiUrl, token, startDate, endDate, statusFilter]
  );

  useFocusEffect(
    useCallback(() => {
      fetchPayments(null, false);
    }, [fetchPayments])
  );

  // Real-time socket sync when admin creates/confirms/updates a payment
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const onRealtime = () => {
      fetchPayments(null, false);
    };

    socket.on('new_notification', onRealtime);
    socket.on('payment_created', onRealtime);
    socket.on('payment_updated', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('payment_created', onRealtime);
      socket.off('payment_updated', onRealtime);
    };
  }, [token, apiUrl, fetchPayments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchPayments(null, false);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPayments]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasNextPage || !nextCursor) return;
    setLoadingMore(true);
    fetchPayments(nextCursor, true);
  }, [loading, loadingMore, hasNextPage, nextCursor, fetchPayments]);

  const filteredPayments = useMemo(() => {
    if (!searchTerm.trim()) return payments;
    const q = searchTerm.trim().toLowerCase();
    return payments.filter(
      (p) =>
        (p.receiptNo || '').toLowerCase().includes(q) ||
        (p.purpose || '').toLowerCase().includes(q) ||
        (p.modeOfPayment || '').toLowerCase().includes(q) ||
        (p.receivingAccount || '').toLowerCase().includes(q)
    );
  }, [payments, searchTerm]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: payments.length };
    for (const p of payments) {
      const st = (p.status || '').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [payments]);

  const isFiltered = Boolean(
    searchTerm.trim() ||
      statusFilter !== 'ALL' ||
      startDate ||
      endDate
  );

  const handleReset = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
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
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Payment History</Text>
        <View style={{ width: 38 }} />
      </View>

      <FlatList
        data={loading ? [] : filteredPayments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClientPaymentCard
            payment={item}
            onPress={() => setSelectedPayment(item)}
            onDownloadReceipt={() => handleDownloadReceipt(item)}
            downloading={downloadingId === item.id}
          />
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
            <ClientPaymentHeaderCard
              stats={stats}
              recordsCount={filteredPayments.length}
            />
            <ClientPaymentFilterBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedStatus={statusFilter}
              onSelectStatus={setStatusFilter}
              statusCounts={statusCounts}
              startDate={startDate}
              endDate={endDate}
              onChangeDateRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
              }}
              onReset={handleReset}
              isFiltered={isFiltered}
            />
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                RECENT TRANSACTIONS
              </Text>
            </View>
            {errorMsg ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                    borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#fecaca',
                  },
                ]}
              >
                <Feather name="alert-circle" size={16} color="#ef4444" />
                <Text style={styles.errorText}>{errorMsg}</Text>
                <TouchableOpacity onPress={() => fetchPayments(null, false)}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null}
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
                  name="inbox"
                  size={24}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                No transactions found
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                Try adjusting your search criteria or date filters.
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

      <ClientPaymentDetailModal
        payment={selectedPayment}
        onClose={() => setSelectedPayment(null)}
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  recordsPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  recordsPillText: { fontSize: 11, fontWeight: '700' },
  clearBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12.5, fontWeight: '700' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  errorText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#ef4444' },
  retryText: { fontSize: 12.5, fontWeight: '800', color: Brand.orange },
});
