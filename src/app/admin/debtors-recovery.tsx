// Breadcrumb: bas_mobile/src/app/admin/debtors-recovery.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand } from '../../constants/theme';
import { connectSocket, getSocket } from '../../utils/socketClient';
import {
  csvEscape,
  exportCsvFile,
  forceExcelText,
  formatCsvDate,
} from '../../utils/csvExportHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  AnalyticsTimeRange,
  DebtorFilterTab,
  DebtorFollowUpHistoryModal,
  DebtorFollowUpModal,
  DebtorKPIStats,
  DebtorPriority,
  DebtorRecord,
  DebtorSocketPayload,
  DebtorSortField,
  DebtorWhatsAppReminderModal,
  DebtorsAnalyticsResponse,
  DebtorsAnalyticsView,
  DebtorsRecoveryDirectoryView,
  DebtorsRecoveryHeaderCard,
  RecoveryPresetRange,
  WhatsAppMetaTemplate,
  debtorsRecoveryService,
} from '../../components/admin/finance';

const PAGE_LIMIT = 20;

const DEBTOR_TALLY_TABLES = new Set([
  'ledger',
  'ledgers',
  'ledgerbalance',
  'ledgerbalances',
  'voucher',
  'vouchers',
  'voucherbill',
  'voucherbills',
  'billallocation',
  'billallocations',
]);

export default function AdminDebtorsRecoveryScreen() {
  const router = useRouter();
  const { apiUrl, token, user, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canViewDebtors = portal === 'client' || hasCapability('view_debtors_recovery');
  const canSyncTally = hasCapability('tally_sync') || canViewDebtors;

  // View Switcher
  const [viewMode, setViewMode] = useState<'DIRECTORY' | 'ANALYTICS'>('DIRECTORY');

  // Companies & Tally Agent
  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>('ALL');
  const [isAgentOnline, setIsAgentOnline] = useState<boolean | null>(null);

  // Header Recovery Preset Range
  const [recoveryRange, setRecoveryRange] = useState<RecoveryPresetRange>('ALL');
  const [headerFromDate, setHeaderFromDate] = useState('');
  const [headerToDate, setHeaderToDate] = useState('');

  // Directory State & Filters
  const [kpi, setKpi] = useState<DebtorKPIStats | null>(null);
  const [debtors, setDebtors] = useState<DebtorRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [activeTab, setActiveTab] = useState<DebtorFilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState<DebtorSortField>('debitAmount');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Sync & Export
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Real-time Socket Highlights
  const [highlightedDebtorIds, setHighlightedDebtorIds] = useState<number[]>([]);
  const [liveUpdateBanner, setLiveUpdateBanner] = useState<string | null>(null);

  // Analytics State
  const [analytics, setAnalytics] = useState<DebtorsAnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsTimeRange>('30D');
  const [analyticsFromDate, setAnalyticsFromDate] = useState('');
  const [analyticsToDate, setAnalyticsToDate] = useState('');

  // Modals & Templates
  const [metaTemplates, setMetaTemplates] = useState<WhatsAppMetaTemplate[]>([]);
  const [followUpDebtor, setFollowUpDebtor] = useState<DebtorRecord | null>(null);
  const [historyDebtor, setHistoryDebtor] = useState<DebtorRecord | null>(null);
  const [whatsAppDebtor, setWhatsAppDebtor] = useState<DebtorRecord | null>(null);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Only pass custom from/to dates to backend when CUSTOM range is chosen
  // (backend always includes ALL, 15D, 30D, and 1Y metrics in kpi response)
  const dashboardRangeDates = useMemo(() => {
    if (recoveryRange === 'CUSTOM' && headerFromDate && headerToDate) {
      return { fromDate: headerFromDate, toDate: headerToDate };
    }
    return { fromDate: undefined, toDate: undefined };
  }, [recoveryRange, headerFromDate, headerToDate]);

  // Initial load: Companies, Agent Status, WhatsApp Templates
  const loadMetaTemplates = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const res = await debtorsRecoveryService.getWhatsAppTemplates(apiUrl, token);
      if (res.success && Array.isArray(res.templates)) {
        setMetaTemplates(res.templates);
      }
    } catch {
      // non-fatal
    }
  }, [apiUrl, token]);

  useEffect(() => {
    if (!apiUrl || !token || !canViewDebtors) return;
    debtorsRecoveryService
      .getCompanies(apiUrl, token)
      .then((res) => {
        if (res.success && Array.isArray(res.companies) && res.companies.length > 0) {
          setCompanies(res.companies);
          setSelectedCompany((prev) => {
            if (prev && prev !== 'ALL' && res.companies.includes(prev)) return prev;
            if (res.companies.includes('RACA (FY 2025-2026)')) return 'RACA (FY 2025-2026)';
            return res.companies[0];
          });
        }
      })
      .catch(() => {});

    loadMetaTemplates();
  }, [apiUrl, token, canViewDebtors, loadMetaTemplates]);

  const checkAgent = useCallback(async () => {
    if (!apiUrl || !token || !canViewDebtors) return;
    try {
      const companyParam = selectedCompany === 'ALL' ? undefined : selectedCompany;
      const res = await debtorsRecoveryService.checkAgentStatus(apiUrl, token, companyParam);
      setIsAgentOnline(!!res.isOnline);
    } catch {
      setIsAgentOnline(false);
    }
  }, [apiUrl, token, selectedCompany, canViewDebtors]);

  useEffect(() => {
    checkAgent();
  }, [checkAgent]);

  // Fetch Debtors Dashboard
  const fetchDashboard = useCallback(
    async (targetPage = 1, append = false, silent = false) => {
      if (!apiUrl || !token || !canViewDebtors) return;
      if (!silent) {
        if (append) setIsLoadingMore(true);
        else if (targetPage === 1 && debtors.length === 0) setIsLoading(true);
      }

      try {
        const res = await debtorsRecoveryService.getDashboard(apiUrl, token, {
          companyName: selectedCompany === 'ALL' ? undefined : selectedCompany,
          search: debouncedSearch || undefined,
          status: activeTab === 'ALL' ? undefined : activeTab,
          minAmount: minAmount.trim() || undefined,
          maxAmount: maxAmount.trim() || undefined,
          priority: priorityFilter || undefined,
          page: targetPage,
          limit: PAGE_LIMIT,
          sortBy,
          sortOrder,
          fromDate: dashboardRangeDates.fromDate,
          toDate: dashboardRangeDates.toDate,
        });

        setKpi(res.kpi || null);
        setPage(res.pagination?.page || targetPage);
        setTotalCount(res.pagination?.total || 0);
        setTotalPages(res.pagination?.totalPages || 1);

        if (append) {
          setDebtors((prev) => {
            const seen = new Set(prev.map((d) => d.id));
            const additions = (res.debtors || []).filter((d) => !seen.has(d.id));
            return [...prev, ...additions];
          });
        } else {
          setDebtors(res.debtors || []);
        }
      } catch (err: any) {
        if (!silent) {
          Alert.alert('Load Error', err?.message || 'Failed to load debtors dashboard.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [
      apiUrl,
      token,
      canViewDebtors,
      selectedCompany,
      debouncedSearch,
      activeTab,
      minAmount,
      maxAmount,
      priorityFilter,
      sortBy,
      sortOrder,
      dashboardRangeDates,
    ]
  );

  // Trigger dashboard fetch when filters change
  useEffect(() => {
    if (canViewDebtors) {
      fetchDashboard(1, false, false);
    }
  }, [fetchDashboard, canViewDebtors]);

  // Fetch Analytics when Analytics tab active or analytics filters change
  const fetchAnalytics = useCallback(
    async (silent = false) => {
      if (!apiUrl || !token || !canViewDebtors) return;
      if (!silent) setAnalyticsLoading(true);
      try {
        const res = await debtorsRecoveryService.getAnalytics(apiUrl, token, {
          companyName: selectedCompany === 'ALL' ? undefined : selectedCompany,
          range: analyticsRange,
          fromDate: analyticsRange === 'CUSTOM' ? analyticsFromDate || undefined : undefined,
          toDate: analyticsRange === 'CUSTOM' ? analyticsToDate || undefined : undefined,
        });
        setAnalytics(res);
      } catch (err: any) {
        if (!silent) {
          Alert.alert('Analytics Error', err?.message || 'Failed to load debtors analytics.');
        }
      } finally {
        setAnalyticsLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      apiUrl,
      token,
      canViewDebtors,
      selectedCompany,
      analyticsRange,
      analyticsFromDate,
      analyticsToDate,
    ]
  );

  useEffect(() => {
    if (viewMode === 'ANALYTICS' && canViewDebtors) {
      fetchAnalytics(false);
    }
  }, [viewMode, fetchAnalytics, canViewDebtors]);

  // Real-time Socket.IO subscription matching bas_frontend useDebtorSocket
  const companyRef = useRef(selectedCompany);
  companyRef.current = selectedCompany;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const fetchDashRef = useRef(fetchDashboard);
  fetchDashRef.current = fetchDashboard;
  const fetchAnalyticsRef = useRef(fetchAnalytics);
  fetchAnalyticsRef.current = fetchAnalytics;

  useEffect(() => {
    if (!token || !apiUrl || !canViewDebtors) return;
    const socket = connectSocket(token, apiUrl) || getSocket();
    if (!socket) return;

    const handleDebtorsUpdated = (payload: DebtorSocketPayload) => {
      const pCompany = payload.companyName?.trim().toLowerCase();
      const curr = companyRef.current?.trim().toLowerCase();
      if (curr && curr !== 'all' && pCompany && curr !== pCompany) return;

      if (payload.updatedDebtor?.id) {
        const updated = payload.updatedDebtor;
        setDebtors((prev) =>
          prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d))
        );
        setHighlightedDebtorIds((prev) =>
          prev.includes(updated.id) ? prev : [...prev, updated.id]
        );
        setTimeout(() => {
          setHighlightedDebtorIds((prev) => prev.filter((id) => id !== updated.id));
        }, 5000);
      }

      setLiveUpdateBanner(
        payload.partyName
          ? `Real-time update: ${payload.partyName} synced`
          : 'Tally Debtor balances updated in real time'
      );

      fetchDashRef.current(1, false, true);
      if (viewModeRef.current === 'ANALYTICS') {
        fetchAnalyticsRef.current(true);
      }
    };

    const handleTallyDataChanged = (payload: DebtorSocketPayload) => {
      const tName = (payload.tableName || '').toLowerCase();
      if (!DEBTOR_TALLY_TABLES.has(tName)) return;
      handleDebtorsUpdated(payload);
    };

    const handleAgentOnline = () => setIsAgentOnline(true);
    const handleAgentOffline = () => setIsAgentOnline(false);

    socket.on('debtors:updated', handleDebtorsUpdated);
    socket.on('tally:data-changed', handleTallyDataChanged);
    socket.on('tally:agent-online', handleAgentOnline);
    socket.on('tally:agent-offline', handleAgentOffline);

    return () => {
      socket.off('debtors:updated', handleDebtorsUpdated);
      socket.off('tally:data-changed', handleTallyDataChanged);
      socket.off('tally:agent-online', handleAgentOnline);
      socket.off('tally:agent-offline', handleAgentOffline);
    };
  }, [token, apiUrl, canViewDebtors]);

  // Handlers
  const handleSyncDebtors = async () => {
    if (!apiUrl || !token) return;
    if (!selectedCompany || selectedCompany === 'ALL') {
      Alert.alert(
        'Select Company',
        'Please select a specific Tally company from the company selector before triggering sync.'
      );
      return;
    }

    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await debtorsRecoveryService.syncDebtorsFromTally(
        apiUrl,
        token,
        selectedCompany
      );
      Alert.alert(
        'Tally Sync Complete',
        `Synced ${res.totalSynced} ledgers (${res.addedCount} new, ${res.updatedCount} updated, ${res.paymentsDetected} payments detected).`
      );
      fetchDashboard(1, false, true);
      if (viewMode === 'ANALYTICS') fetchAnalytics(true);
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync debtors from Tally.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportCsv = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setIsExporting(true);
    try {
      const res = await debtorsRecoveryService.getDashboard(apiUrl, token, {
        companyName: selectedCompany === 'ALL' ? undefined : selectedCompany,
        search: debouncedSearch || undefined,
        status: activeTab === 'ALL' ? undefined : activeTab,
        minAmount: minAmount.trim() || undefined,
        maxAmount: maxAmount.trim() || undefined,
        priority: priorityFilter || undefined,
        page: 1,
        limit: 500,
        sortBy,
        sortOrder,
        fromDate: dashboardRangeDates.fromDate,
        toDate: dashboardRangeDates.toDate,
      });

      const rows = res.debtors || [];
      if (rows.length === 0) {
        Alert.alert('Nothing to Export', 'No debtor rows match the current filter.');
        return;
      }

      const headers = [
        'Party Name',
        'Company',
        'Parent Group',
        'Mobile No',
        'Opening Amount',
        'Current Debit',
        'Total Recovered',
        'Status',
        'Priority',
        'Aging Days',
        'Aging Bucket',
        'Next Follow-Up',
        'Promised Date',
        'Promised Amount',
        'Last Follow-Up Remark',
        'Remarks',
      ];

      const lines = [
        headers.map(csvEscape).join(','),
        ...rows.map((d) =>
          [
            csvEscape(d.partyName),
            csvEscape(d.companyName),
            csvEscape(d.parentGroup),
            csvEscape(forceExcelText(d.mobileNo)),
            csvEscape(d.openingAmount),
            csvEscape(d.debitAmount),
            csvEscape(d.totalRecovered),
            csvEscape(d.status),
            csvEscape(d.priority),
            csvEscape(d.agingDays ?? ''),
            csvEscape(d.agingBucket ?? ''),
            csvEscape(formatCsvDate(d.nextFollowUpDate)),
            csvEscape(formatCsvDate(d.promisedDate)),
            csvEscape(d.promisedAmount ?? ''),
            csvEscape(d.lastFollowUpRemark),
            csvEscape(d.remarks),
          ].join(',')
        ),
      ];

      const safeCompany = (selectedCompany === 'ALL' ? 'all_companies' : selectedCompany)
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .toLowerCase();
      const todayTag = new Date().toISOString().slice(0, 10);

      await exportCsvFile({
        csvContent: lines.join('\n'),
        fileName: `debtors_recovery_${safeCompany}_${todayTag}.csv`,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to generate CSV report.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleUpdatePriority = async (debtorId: number, priority: DebtorPriority) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setDebtors((prev) =>
      prev.map((d) => (d.id === debtorId ? { ...d, priority } : d))
    );
    try {
      await debtorsRecoveryService.updateDebtorDetails(apiUrl, token, debtorId, { priority });
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Failed to update priority.');
      fetchDashboard(1, false, true);
    }
  };

  const handleUpdateRemark = async (debtorId: number, remarks: string) => {
    if (!apiUrl || !token) return;
    try {
      const res = await debtorsRecoveryService.updateDebtorDetails(apiUrl, token, debtorId, {
        remarks: remarks.trim(),
      });
      setDebtors((prev) =>
        prev.map((d) =>
          d.id === debtorId ? { ...d, remarks: res.debtor?.remarks ?? remarks.trim() } : d
        )
      );
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Failed to update ledger remark.');
    }
  };

  const handleRefreshAll = () => {
    setIsRefreshing(true);
    checkAgent();
    if (viewMode === 'DIRECTORY') {
      fetchDashboard(1, false, true);
    } else {
      fetchAnalytics(true);
    }
  };

  if (!canViewDebtors) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.deniedBox}>
          <Feather name="lock" size={38} color={Brand.orange} />
          <Text style={[styles.deniedTitle, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.deniedSub, { color: theme.textMuted }]}>
            You do not have permission (`view_debtors_recovery`) to view Finance Debtors Recovery.
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: Brand.orange }]}
          >
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const headerNode = (
    <DebtorsRecoveryHeaderCard
      onBack={() => router.back()}
      companies={companies}
      selectedCompany={selectedCompany}
      onSelectCompany={(c) => {
        setSelectedCompany(c);
        setPage(1);
      }}
      isAgentOnline={isAgentOnline}
      kpi={kpi}
      viewMode={viewMode}
      onChangeViewMode={(m) => {
        hapticFeedback.selection();
        setViewMode(m);
      }}
      isSyncing={isSyncing}
      onSyncDebtors={handleSyncDebtors}
      isExporting={isExporting}
      onExportCsv={handleExportCsv}
      recoveryRange={recoveryRange}
      onChangeRecoveryRange={(r) => setRecoveryRange(r)}
      customFromDate={headerFromDate}
      customToDate={headerToDate}
      onApplyCustomDates={(from, to) => {
        setHeaderFromDate(from);
        setHeaderToDate(to);
        setRecoveryRange('CUSTOM');
      }}
      activeTab={activeTab}
      onQuickSelectTab={(tab) => {
        setViewMode('DIRECTORY');
        setActiveTab(tab);
      }}
      canSyncTally={canSyncTally}
    />
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {viewMode === 'DIRECTORY' ? (
        <DebtorsRecoveryDirectoryView
          headerNode={headerNode}
          kpi={kpi}
          debtors={debtors}
          totalCount={totalCount}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isLoadingMore={isLoadingMore}
          hasMore={page < totalPages}
          onRefresh={handleRefreshAll}
          onLoadMore={() => {
            if (page < totalPages && !isLoadingMore) {
              fetchDashboard(page + 1, true, false);
            }
          }}
          activeTab={activeTab}
          onSelectTab={(t) => setActiveTab(t)}
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          priorityFilter={priorityFilter}
          onChangePriorityFilter={setPriorityFilter}
          minAmount={minAmount}
          onChangeMinAmount={setMinAmount}
          maxAmount={maxAmount}
          onChangeMaxAmount={setMaxAmount}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onChangeSort={(f, o) => {
            setSortBy(f);
            setSortOrder(o);
          }}
          onResetFilters={() => {
            setPriorityFilter('');
            setMinAmount('');
            setMaxAmount('');
            setSortBy('debitAmount');
            setSortOrder('desc');
            setSearchQuery('');
            setActiveTab('ALL');
          }}
          highlightedDebtorIds={highlightedDebtorIds}
          liveUpdateBanner={liveUpdateBanner}
          onDismissLiveBanner={() => setLiveUpdateBanner(null)}
          onUpdatePriority={handleUpdatePriority}
          onUpdateRemark={handleUpdateRemark}
          onOpenFollowUp={(d) => {
            hapticFeedback.selection();
            setFollowUpDebtor(d);
          }}
          onOpenHistory={(d) => {
            hapticFeedback.selection();
            setHistoryDebtor(d);
          }}
          onOpenWhatsApp={(d) => {
            hapticFeedback.selection();
            setWhatsAppDebtor(d);
          }}
          onScroll={onScroll}
        />
      ) : (
        <DebtorsAnalyticsView
          headerNode={headerNode}
          analytics={analytics}
          isLoading={analyticsLoading}
          isRefreshing={isRefreshing}
          onRefresh={handleRefreshAll}
          range={analyticsRange}
          onChangeRange={(r) => setAnalyticsRange(r)}
          customFromDate={analyticsFromDate}
          customToDate={analyticsToDate}
          onApplyCustomRange={(from, to) => {
            setAnalyticsFromDate(from);
            setAnalyticsToDate(to);
            setAnalyticsRange('CUSTOM');
          }}
          onInspectPartyInDirectory={(partyName) => {
            setSearchQuery(partyName);
            setViewMode('DIRECTORY');
          }}
          onScroll={onScroll}
        />
      )}

      {/* Follow-Up Action Modal */}
      <DebtorFollowUpModal
        visible={!!followUpDebtor}
        debtor={followUpDebtor}
        apiUrl={apiUrl || ''}
        token={token}
        userName={user?.name || 'Admin'}
        metaTemplates={metaTemplates}
        onClose={() => setFollowUpDebtor(null)}
        onSaved={() => {
          fetchDashboard(1, false, true);
          if (viewMode === 'ANALYTICS') fetchAnalytics(true);
        }}
      />

      {/* Audit History Timeline Modal */}
      <DebtorFollowUpHistoryModal
        visible={!!historyDebtor}
        debtor={historyDebtor}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setHistoryDebtor(null)}
      />

      {/* Dedicated WhatsApp Reminder Modal */}
      <DebtorWhatsAppReminderModal
        visible={!!whatsAppDebtor}
        debtor={whatsAppDebtor}
        apiUrl={apiUrl || ''}
        token={token}
        metaTemplates={metaTemplates}
        onRefreshTemplates={loadMetaTemplates}
        onClose={() => setWhatsAppDebtor(null)}
        onSent={() => {
          fetchDashboard(1, false, true);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  deniedBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  deniedTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  deniedSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
});
