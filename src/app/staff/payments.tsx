// Breadcrumb: bas_mobile/src/app/staff/payments.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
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
import { Brand } from '../../constants/theme';
import {
  PaymentLog,
  PaymentStats,
  paymentService,
} from '../../components/staff/payment/paymentService';
import { PaymentHeaderCard } from '../../components/staff/payment/PaymentHeaderCard';
import { PaymentFilterBar } from '../../components/staff/payment/PaymentFilterBar';
import { PaymentCard } from '../../components/staff/payment/PaymentCard';
import { PaymentReceiptModal } from '../../components/staff/payment/PaymentReceiptModal';
import { RecordPaymentModal } from '../../components/staff/payment/RecordPaymentModal';

export default function PaymentsScreen() {
  const router = useRouter();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  // Data States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [payments, setPayments] = useState<PaymentLog[]>([]);
  const [todayCollected, setTodayCollected] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('ALL');

  // Pagination State (load 20 entries at a time)
  const PAGE_SIZE = 20;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset pagination when search query or filter changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, selectedFilter]);

  // Modal States
  const [selectedPayment, setSelectedPayment] = useState<PaymentLog | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);

  // Capabilities
  const hasCap = useCallback(
    (cap?: string) => {
      if (!cap) return true;
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canCreatePayment = hasCap('create_payment');
  const canCancelPayment = hasCap('cancel_payment');

  // Back Navigation Handler
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/staff/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler (Android)
  useEffect(() => {
    const backAction = () => {
      handleBack();
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );
    return () => backHandler.remove();
  }, [handleBack]);

  // Fetch payments & statistics
  const loadPayments = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setPermissionDenied(false);

      try {
        const [paymentList, stats] = await Promise.all([
          paymentService.fetchPayments(apiUrl, token),
          paymentService.fetchStats(apiUrl, token),
        ]);

        // Sort descending by date
        const sorted = paymentList.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        setPayments(sorted);
        setTodayCollected(stats.collectedToday);
        if (isRefresh) {
          setVisibleCount(PAGE_SIZE);
        }

        // Update selected payment if receipt modal is currently open
        if (selectedPayment) {
          const updated = sorted.find((p) => p.id === selectedPayment.id);
          if (updated) {
            setSelectedPayment(updated);
          }
        }
      } catch (err: any) {
        if (err.message === 'PERMISSION_DENIED') {
          setPermissionDenied(true);
        } else {
          console.warn('Failed to load payments:', err.message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, selectedPayment]
  );

  useEffect(() => {
    loadPayments(false);
  }, []);

  // Calculate Aggregate Financial Stats
  const stats: PaymentStats = useMemo(() => {
    return paymentService.calculateStats(payments, todayCollected);
  }, [payments, todayCollected]);

  // Filter Counts for Pills (Aligned with 4 Payment Modes)
  const filterCounts = useMemo(() => {
    let cash = 0;
    let upi = 0;
    let cheque = 0;
    let neft = 0;
    let cancelled = 0;

    for (const p of payments) {
      if (p.status === 'CANCELLED') {
        cancelled++;
      } else {
        const mode = (p.modeOfPayment || '').toUpperCase();
        if (mode === 'CASH') {
          cash++;
        } else if (mode === 'UPI') {
          upi++;
        } else if (mode === 'CHEQUE') {
          cheque++;
        } else if (mode === 'NEFT' || mode === 'RTGS' || mode === 'IMPS') {
          neft++;
        }
      }
    }

    return {
      ALL: payments.length,
      CASH: cash,
      UPI: upi,
      CHEQUE: cheque,
      NEFT: neft,
      CANCELLED: cancelled,
    };
  }, [payments]);

  // Filtered Payments List
  const filteredPayments = useMemo(() => {
    return payments.filter((item) => {
      const q = searchTerm.toLowerCase().trim();
      const receipt = (item.receiptNo || '').toLowerCase();
      const clientFirm = (item.client?.companyName || '').toLowerCase();
      const clientName = `${item.client?.firstName || ''} ${item.client?.lastName || ''}`.toLowerCase();
      const account = (item.receivingAccount || '').toLowerCase();
      const purpose = (item.purpose || '').toLowerCase();
      const amountStr = String(item.amount || '');

      const matchesSearch =
        !q ||
        receipt.includes(q) ||
        clientFirm.includes(q) ||
        clientName.includes(q) ||
        account.includes(q) ||
        purpose.includes(q) ||
        amountStr.includes(q);

      let matchesFilter = true;
      const isCancelled = item.status === 'CANCELLED';
      const mode = (item.modeOfPayment || '').toUpperCase();

      if (selectedFilter === 'CASH') {
        matchesFilter = !isCancelled && mode === 'CASH';
      } else if (selectedFilter === 'UPI') {
        matchesFilter = !isCancelled && mode === 'UPI';
      } else if (selectedFilter === 'CHEQUE') {
        matchesFilter = !isCancelled && mode === 'CHEQUE';
      } else if (selectedFilter === 'NEFT') {
        matchesFilter = !isCancelled && (mode === 'NEFT' || mode === 'RTGS' || mode === 'IMPS');
      } else if (selectedFilter === 'CANCELLED') {
        matchesFilter = isCancelled;
      }

      return matchesSearch && matchesFilter;
    });
  }, [payments, searchTerm, selectedFilter]);

  // Slice filtered payments down to the current visible batch (load 20 entries at a time)
  const displayedPayments = useMemo(() => {
    return filteredPayments.slice(0, visibleCount);
  }, [filteredPayments, visibleCount]);

  const hasMore = visibleCount < filteredPayments.length;

  const handleLoadMore = useCallback(() => {
    if (visibleCount < filteredPayments.length) {
      setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredPayments.length));
    }
  }, [visibleCount, filteredPayments.length]);

  // Empty List Render Component
  const renderEmptyComponent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text
            style={[
              styles.loadingText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Fetching payment records...
          </Text>
        </View>
      );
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
                ? 'rgba(16, 185, 129, 0.12)'
                : '#ecfdf5',
            },
          ]}
        >
          <Feather name="dollar-sign" size={26} color="#10b981" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || selectedFilter !== 'ALL'
            ? 'No Matching Payments'
            : 'No Payment Records Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
            !searchTerm && selectedFilter === 'ALL' && { marginBottom: 0 },
          ]}
        >
          {searchTerm || selectedFilter !== 'ALL'
            ? 'Try adjusting your search criteria or resetting the active filters.'
            : 'Inbound customer settlements and cash receipts will appear here once logged.'}
        </Text>

        {Boolean(searchTerm || selectedFilter !== 'ALL') && (
          <TouchableOpacity
            style={styles.emptyResetBtn}
            onPress={() => {
              setSearchTerm('');
              setSelectedFilter('ALL');
            }}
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
        )}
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

      {/* Screen Top Navbar */}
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
          <Feather
            name="chevron-left"
            size={20}
            color={theme.text}
          />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Payments
          </Text>
          <Text
            style={[
              styles.navSub,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            {payments.length} {payments.length === 1 ? 'transaction' : 'transactions'} recorded
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => loadPayments(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="refresh-cw"
            size={16}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      {/* Access Restricted State */}
      {permissionDenied ? (
        <View style={styles.restrictedContainer}>
          <View
            style={[
              styles.restrictedCard,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <View
              style={[
                styles.restrictedIconBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.15)'
                    : '#fee2e2',
                },
              ]}
            >
              <Feather name="lock" size={32} color="#ef4444" />
            </View>
            <Text
              style={[
                styles.restrictedTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Access Restricted
            </Text>
            <Text
              style={[
                styles.restrictedText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              You do not currently have permissions to view payment records or
              financial ledgers. Please contact an administrator to request access.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <FlatList
            data={displayedPayments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <PaymentCard
                payment={item}
                onPress={() => {
                  setSelectedPayment(item);
                  setShowReceiptModal(true);
                }}
              />
            )}
            ListHeaderComponent={
              <>
                <PaymentHeaderCard stats={stats} />
                <PaymentFilterBar
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  selectedFilter={selectedFilter}
                  onSelectFilter={setSelectedFilter}
                  filterCounts={filterCounts}
                  onReset={() => {
                    setSearchTerm('');
                    setSelectedFilter('ALL');
                  }}
                />
              </>
            }
            ListEmptyComponent={renderEmptyComponent}
            ListFooterComponent={
              hasMore ? (
                <View style={styles.loadMoreWrap}>
                  <TouchableOpacity
                    style={[
                      styles.loadMoreBtn,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                    onPress={handleLoadMore}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.loadMoreBtnText,
                        { color: Brand.orange },
                      ]}
                    >
                      Load More Entries ({displayedPayments.length} of {filteredPayments.length})
                    </Text>
                    <Feather name="chevron-down" size={14} color={Brand.orange} />
                  </TouchableOpacity>
                </View>
              ) : filteredPayments.length > 0 ? (
                <View style={styles.endOfListWrap}>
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
                    Showing all {filteredPayments.length} entries
                  </Text>
                  <View
                    style={[
                      styles.endOfListLine,
                      { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                    ]}
                  />
                </View>
              ) : (
                <View style={{ height: 80 }} />
              )
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadPayments(true)}
                colors={[Brand.orange]}
                tintColor={Brand.orange}
              />
            }
          />

          {/* Floating Action Button: + Record Payment (Centered) */}
          {canCreatePayment && (
            <View style={styles.fabWrap} pointerEvents="box-none">
              <TouchableOpacity
                style={[styles.fabBtn, { backgroundColor: Brand.orange }]}
                onPress={() => setShowRecordModal(true)}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={18} color="#ffffff" />
                <Text style={styles.fabBtnText}>Record Payment</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Payment Receipt Modal */}
      <PaymentReceiptModal
        visible={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        payment={selectedPayment}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canCancel={canCancelPayment}
        onUpdated={() => loadPayments(false)}
      />

      {/* Record Payment Modal */}
      <RecordPaymentModal
        visible={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadPayments(false)}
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
    fontSize: 12,
    fontWeight: '700',
  },
  navTitleContainer: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    textAlign: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyResetBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  restrictedContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  restrictedCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  restrictedIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  restrictedTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  restrictedText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  fabWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 26,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
      },
    }),
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  loadMoreWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
    alignItems: 'center',
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    width: '100%',
  },
  loadMoreBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  endOfListWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 90,
    gap: 12,
  },
  endOfListLine: {
    flex: 1,
    height: 1,
  },
  endOfListText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
});

