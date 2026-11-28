// Breadcrumb: bas_mobile/src/app/admin/payments.tsx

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
  AdminPaymentSortKey,
  AdminPaymentStats,
  AdminPaymentTab,
  BankAccount,
  ClientOption,
  PaymentLog,
  adminPaymentService,
  getClientDisplayName,
  getReceiverDisplayName,
  AdminPaymentHeaderCard,
  AdminPaymentFilterBar,
  AdminPaymentCard,
  AdminPaymentEditModal,
  AdminPaymentCancelModal,
  AdminBankAccountsModal,
  AdminPaymentFiltersModal,
} from '../../components/admin/payment';
import { PaymentReceiptModal } from '../../components/staff/payment/PaymentReceiptModal';
import { RecordPaymentModal } from '../../components/staff/payment/RecordPaymentModal';
import { downloadPaymentReceipt } from '../../components/staff/payment/paymentReceiptPdfHelper';

const PAGE_SIZE = 20;

export default function AdminPaymentsScreen() {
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

  const canCreate = hasCap('create_payment');
  const canEdit = hasCap('edit_payment');
  const canCancel = hasCap('cancel_payment');
  const canListBanks = hasCap('list_bank_accounts');
  const canCreateBank = hasCap('create_bank_account');
  const canEditBank = hasCap('edit_bank_account');
  const canDeleteBank = hasCap('delete_bank_account');

  // Full dataset matching bas_frontend Admin PaymentPage + 20-row progressive display
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allPayments, setAllPayments] = useState<PaymentLog[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filters & Sort matching bas_frontend PaymentPage
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<AdminPaymentTab>('ALL');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortKey, setSortKey] = useState<AdminPaymentSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const SORT_CYCLE: {
    key: AdminPaymentSortKey;
    dir: 'asc' | 'desc';
    label: string;
  }[] = [
    { key: 'date', dir: 'desc', label: 'Date' },
    { key: 'date', dir: 'asc', label: 'Date' },
    { key: 'amount', dir: 'desc', label: 'Amount' },
    { key: 'amount', dir: 'asc', label: 'Amount' },
    { key: 'client', dir: 'asc', label: 'Client' },
    { key: 'receiptNo', dir: 'desc', label: 'Receipt #' },
  ];

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Date';

  const handleCycleSort = () => {
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortKey(next.key);
    setSortDir(next.dir);
    setVisibleCount(PAGE_SIZE);
  };

  // Modals
  const [selectedPayment, setSelectedPayment] = useState<PaymentLog | null>(
    null
  );
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  const [isChipsScrolling, setIsChipsScrolling] = useState(false);

  const loadData = useCallback(
    async (options: { isRefresh?: boolean; silent?: boolean } = {}) => {
      if (!apiUrl || !token) return;
      const { isRefresh = false, silent = false } = options;

      if (isRefresh) setRefreshing(true);
      else if (!silent) setLoading(true);

      try {
        const [paymentList, clientList, bankList] = await Promise.all([
          adminPaymentService.getAllPayments(apiUrl, token),
          adminPaymentService.getClients(apiUrl, token).catch(() => []),
          canListBanks
            ? adminPaymentService.getBankAccounts(apiUrl, token).catch(() => [])
            : Promise.resolve([]),
        ]);
        setAllPayments(paymentList || []);
        if (clientList.length > 0) setClients(clientList);
        setBankAccounts(bankList || []);
      } catch (err: any) {
        console.warn('Failed to load admin payments:', err?.message || err);
        if (!silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load client payment records.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, canListBanks]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Socket real-time sync
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);

    const onRealtime = () => {
      loadData({ silent: true });
    };

    socket.on('new_notification', onRealtime);
    socket.on('payment_created', onRealtime);
    socket.on('payment_updated', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('payment_created', onRealtime);
      socket.off('payment_updated', onRealtime);
    };
  }, [token, apiUrl, loadData]);

  // Reset 20-row window when filters or sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    searchTerm,
    activeTab,
    clientFilter,
    modeFilter,
    startDate,
    endDate,
    sortKey,
    sortDir,
  ]);

  const clientsById = useMemo(() => {
    const map = new Map<string, ClientOption>();
    clients.forEach((c) => map.set(c.id, c));
    return map;
  }, [clients]);

  // Enrich client phone/company safely from clients directory without touching backend
  const enrichedPayments = useMemo(() => {
    if (clientsById.size === 0) return allPayments;
    return allPayments.map((p) => {
      const extra = clientsById.get(p.clientId);
      if (!extra) return p;
      return {
        ...p,
        client: {
          ...p.client,
          phoneNumber:
            p.client?.phoneNumber || p.client?.contactNumber || extra.phone,
          fileNo: p.client?.fileNo || extra.fileNo,
        },
      };
    });
  }, [allPayments, clientsById]);

  // Step 1: Search, Client, Mode, Date filtering (exact bas_frontend PaymentPage.tsx)
  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fromTime = startDate.trim()
      ? new Date(`${startDate.trim()}T00:00:00`).getTime()
      : null;
    const toTime = endDate.trim()
      ? new Date(`${endDate.trim()}T23:59:59.999`).getTime()
      : null;

    return enrichedPayments.filter((p) => {
      const clientName = getClientDisplayName(p.client).toLowerCase();

      const matchesSearch =
        !q ||
        (p.receiptNo || '').toLowerCase().includes(q) ||
        String(p.amount ?? '').includes(q) ||
        (p.modeOfPayment || '').toLowerCase().includes(q) ||
        (p.purpose || '').toLowerCase().includes(q) ||
        (p.receivingAccount || '').toLowerCase().includes(q) ||
        clientName.includes(q);

      const matchesClient =
        clientFilter === 'ALL' ||
        p.clientId === clientFilter ||
        p.client?.companyName === clientFilter;

      const matchesMode =
        modeFilter === 'ALL' ||
        (p.modeOfPayment || '').toUpperCase() === modeFilter.toUpperCase();

      let matchesDate = true;
      const pTime = new Date(p.createdAt).getTime();
      if (!isNaN(pTime)) {
        if (fromTime && !isNaN(fromTime) && pTime < fromTime) {
          matchesDate = false;
        }
        if (toTime && !isNaN(toTime) && pTime > toTime) {
          matchesDate = false;
        }
      }

      return matchesSearch && matchesClient && matchesMode && matchesDate;
    });
  }, [enrichedPayments, searchTerm, clientFilter, modeFilter, startDate, endDate]);

  // Step 2: Tab Counts & Revenue KPIs matching bas_frontend lines 372-395
  const { stats, tabCounts } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    let totalCollected = 0;
    let monthCollected = 0;
    let todayCollected = 0;
    let completeCount = 0;
    let cancelledCount = 0;
    let editedCount = 0;

    for (const p of baseFiltered) {
      const isCancelled = (p.status || '').toUpperCase() === 'CANCELLED';
      const amt = Number(p.amount || 0);

      if (isCancelled) {
        cancelledCount += 1;
      } else {
        completeCount += 1;
        totalCollected += amt;
        const d = new Date(p.createdAt);
        if (!isNaN(d.getTime())) {
          if (
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          ) {
            monthCollected += amt;
          }
          if (d >= startOfToday) {
            todayCollected += amt;
          }
        }
      }

      if (p.isEdited) {
        editedCount += 1;
      }
    }

    return {
      stats: {
        totalCollected,
        monthCollected,
        todayCollected,
        allCount: baseFiltered.length,
        completeCount,
        cancelledCount,
        editedCount,
      } as AdminPaymentStats,
      tabCounts: {
        ALL: baseFiltered.length,
        COMPLETE: completeCount,
        EDITED: editedCount,
        CANCELLED: cancelledCount,
      } as Record<AdminPaymentTab, number>,
    };
  }, [baseFiltered]);

  // Step 3: Active Tab Filter + Sort matching bas_frontend
  const processedPayments = useMemo(() => {
    const list = baseFiltered.filter((p) => {
      if (activeTab === 'COMPLETE') return p.status !== 'CANCELLED';
      if (activeTab === 'CANCELLED') return p.status === 'CANCELLED';
      if (activeTab === 'EDITED') return !!p.isEdited;
      return true;
    });

    list.sort((a, b) => {
      let aVal: any;
      let bVal: any;
      if (sortKey === 'client') {
        aVal = getClientDisplayName(a.client).toLowerCase();
        bVal = getClientDisplayName(b.client).toLowerCase();
      } else if (sortKey === 'amount') {
        aVal = Number(a.amount || 0);
        bVal = Number(b.amount || 0);
      } else if (sortKey === 'receiptNo') {
        aVal = (a.receiptNo || '').toLowerCase();
        bVal = (b.receiptNo || '').toLowerCase();
      } else {
        aVal = new Date(a.createdAt).getTime();
        bVal = new Date(b.createdAt).getTime();
      }

      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [baseFiltered, activeTab, sortKey, sortDir]);

  const displayedPayments = useMemo(
    () => processedPayments.slice(0, visibleCount),
    [processedPayments, visibleCount]
  );
  const hasMore = visibleCount < processedPayments.length;

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      setVisibleCount((prev) => prev + PAGE_SIZE);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveTab('ALL');
    setClientFilter('ALL');
    setModeFilter('ALL');
    setStartDate('');
    setEndDate('');
    setSortKey('date');
    setSortDir('desc');
  };

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showReceiptModal) {
        setShowReceiptModal(false);
        return true;
      }
      if (showRecordModal) {
        setShowRecordModal(false);
        return true;
      }
      if (showEditModal) {
        setShowEditModal(false);
        return true;
      }
      if (showCancelModal) {
        setShowCancelModal(false);
        return true;
      }
      if (showBankModal) {
        setShowBankModal(false);
        return true;
      }
      if (showFiltersModal) {
        setShowFiltersModal(false);
        return true;
      }
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [
    handleBack,
    showReceiptModal,
    showRecordModal,
    showEditModal,
    showCancelModal,
    showBankModal,
    showFiltersModal,
  ]);

  const handleExportCsv = async () => {
    if (!processedPayments.length) {
      Alert.alert('No Records', 'There are no matching payments to export.');
      return;
    }

    const headers = [
      'Receipt No',
      'Date',
      'Client',
      'Amount',
      'Mode',
      'Receiving Account',
      'Purpose',
      'Status',
      'Received By',
    ];
    const rows = processedPayments.map((p) => [
      `"${p.receiptNo || ''}"`,
      `"${new Date(p.createdAt).toLocaleDateString('en-IN')}"`,
      `"${getClientDisplayName(p.client).replace(/"/g, '""')}"`,
      p.amount,
      `"${p.modeOfPayment || ''}"`,
      `"${(p.receivingAccount || '').replace(/"/g, '""')}"`,
      `"${(p.purpose || '').replace(/"/g, '""')}"`,
      `"${p.status || ''}"`,
      `"${getReceiverDisplayName(p.receivedBy).replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    try {
      await Share.share({
        title: `Client Payments (${processedPayments.length})`,
        message: csv,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to export payments.');
    }
  };

  const handleDownloadPdf = async (p: PaymentLog) => {
    try {
      await downloadPaymentReceipt(p);
    } catch (err: any) {
      Alert.alert('PDF Error', err?.message || 'Unable to generate receipt PDF.');
    }
  };

  const handlePaymentMutated = (updated: PaymentLog) => {
    setAllPayments((prev) =>
      prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
    );
    if (selectedPayment && selectedPayment.id === updated.id) {
      setSelectedPayment({ ...selectedPayment, ...updated });
    }
    loadData({ silent: true });
  };

  const activeAdvancedCount =
    (clientFilter !== 'ALL' ? 1 : 0) +
    (modeFilter !== 'ALL' ? 1 : 0) +
    (startDate.trim() ? 1 : 0) +
    (endDate.trim() ? 1 : 0);

  const isFiltered =
    Boolean(searchTerm.trim()) ||
    activeTab !== 'ALL' ||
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
          <Feather name="dollar-sign" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {isFiltered ? 'No Payments Found' : 'No Payment Records'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {isFiltered
            ? 'No payment receipts match your current search and filter criteria.'
            : 'Record client collections, issue PDF receipts, and audit bank entries here.'}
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
            onPress={() => setShowRecordModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Record Payment</Text>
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
              Load More ({displayedPayments.length} of{' '}
              {processedPayments.length})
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

      {/* Screen Header Bar matching AdminReferralsScreen */}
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
            Client Payments
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.navRightBtn,
            { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            loadData({ isRefresh: true });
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
          data={loading ? [] : displayedPayments}
          keyExtractor={(item) => item.id}
          scrollEnabled={!isChipsScrolling}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <AdminPaymentCard
              payment={item}
              canEdit={canEdit}
              canCancel={canCancel}
              onPress={() => {
                setSelectedPayment(item);
                setShowReceiptModal(true);
              }}
              onDownloadPdf={() => handleDownloadPdf(item)}
              onEdit={() => {
                setSelectedPayment(item);
                setShowEditModal(true);
              }}
              onCancel={() => {
                setSelectedPayment(item);
                setShowCancelModal(true);
              }}
            />
          )}
          ListHeaderComponent={
            <>
              <AdminPaymentHeaderCard
                stats={stats}
                canManageBanks={canListBanks}
                onOpenBankAccounts={() => setShowBankModal(true)}
                onExportCsv={handleExportCsv}
              />

              <AdminPaymentFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedTab={activeTab}
                onSelectTab={setActiveTab}
                tabCounts={tabCounts}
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
          ListFooterComponent={renderFooter}
          showsVerticalScrollIndicator={false}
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
        {canCreate && (
          <View style={styles.floatingActionContainer} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                setShowRecordModal(true);
              }}
            >
              <Feather name="plus" size={17} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Record Payment</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Receipt Preview + Share + PDF Modal */}
      <PaymentReceiptModal
        visible={showReceiptModal}
        onClose={() => {
          setShowReceiptModal(false);
          setSelectedPayment(null);
        }}
        payment={selectedPayment}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canCancel={canCancel}
        onUpdated={() => loadData({ isRefresh: true })}
      />

      {/* Record Payment Modal */}
      <RecordPaymentModal
        visible={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => loadData({ isRefresh: true })}
      />

      {/* Edit Receipt Modal */}
      <AdminPaymentEditModal
        visible={showEditModal}
        payment={selectedPayment}
        bankAccounts={bankAccounts}
        onClose={() => setShowEditModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onUpdated={handlePaymentMutated}
      />

      {/* Cancel Receipt Modal */}
      <AdminPaymentCancelModal
        visible={showCancelModal}
        payment={selectedPayment}
        onClose={() => setShowCancelModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onCancelled={handlePaymentMutated}
      />

      {/* Bank Accounts Manager Modal */}
      <AdminBankAccountsModal
        visible={showBankModal}
        onClose={() => setShowBankModal(false)}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canCreate={canCreateBank}
        canEdit={canEditBank}
        canDelete={canDeleteBank}
        onChanged={() => loadData({ silent: true })}
      />

      {/* Mode / Client / Date Range Filters Modal */}
      <AdminPaymentFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        clients={clients}
        clientFilter={clientFilter}
        setClientFilter={setClientFilter}
        modeFilter={modeFilter}
        setModeFilter={setModeFilter}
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
