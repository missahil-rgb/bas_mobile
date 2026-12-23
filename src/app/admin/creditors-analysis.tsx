// Breadcrumb: bas_mobile/src/app/admin/creditors-analysis.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { connectSocket } from '../../utils/socketClient';
import { csvEscape, exportCsvFile, formatCsvDate } from '../../utils/csvExportHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyEmptyState,
  TallyHeaderBar,
  TallyProgressBar,
  TallySegmentedTabs,
  formatDateIn,
  formatInrCompact,
  formatInrFull,
  pickDefaultTallyCompany,
} from '../../components/admin/tally-suite';
import {
  Creditors360Modal,
  ICreditorAnalyticsResult,
  ICreditorItem,
  ICreditorsKpiData,
  creditorsService,
} from '../../components/admin/creditors';

const PAGE_LIMIT = 25;

const AGING_TABS = [
  { key: 'ALL', label: 'All Creditors' },
  { key: '0-30 Days', label: '0-30d' },
  { key: '31-60 Days', label: '31-60d' },
  { key: '61-90 Days', label: '61-90d' },
  { key: 'CRITICAL', label: '90+ Critical' },
  { key: 'ADVANCE', label: 'Advance (Dr)' },
];

const RISK_OPTIONS = ['ALL', 'low', 'medium', 'high', 'critical'] as const;
const SORT_OPTIONS = [
  { field: 'totalPayable', label: 'Payable Balance' },
  { field: 'maxAgingDays', label: 'Aging Days' },
  { field: 'pendingBillsCount', label: 'Pending Bills' },
  { field: 'name', label: 'Vendor Name' },
];

const RISK_COLOR: Record<string, string> = {
  low: '#10B981',
  medium: '#F59E0B',
  high: '#F97316',
  critical: '#EF4444',
};

export default function AdminCreditorsAnalysisScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_creditors_analysis');

  const [viewMode, setViewMode] = useState<'DIRECTORY' | 'ANALYSIS'>('DIRECTORY');
  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>('');
  const [isAgentOnline, setIsAgentOnline] = useState<boolean | null>(null);

  // Directory State
  const [kpi, setKpi] = useState<ICreditorsKpiData | null>(null);
  const [creditors, setCreditors] = useState<ICreditorItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Filters
  const [agingBucket, setAgingBucket] = useState('ALL');
  const [riskLevel, setRiskLevel] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState('totalPayable');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Analysis State
  const [analytics, setAnalytics] = useState<ICreditorAnalyticsResult | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Sync / Export / Detail
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedCreditorName, setSelectedCreditorName] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    creditorsService
      .getCompanies(apiUrl, token)
      .then((list) => {
        setCompanies(list);
        if (list.length > 0) {
          setSelectedCompany((prev) => pickDefaultTallyCompany(list, prev));
        }
      })
      .catch(() => {});
  }, [apiUrl, token, canView]);

  const checkAgent = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const res = await creditorsService.checkAgentStatus(apiUrl, token, selectedCompany || undefined);
      setIsAgentOnline(!!res.isOnline);
    } catch {
      setIsAgentOnline(false);
    }
  }, [apiUrl, token, selectedCompany, canView]);

  useEffect(() => {
    checkAgent();
  }, [checkAgent]);

  const fetchDashboard = useCallback(
    async (targetPage = 1, append = false, silent = false) => {
      if (!apiUrl || !token || !canView) return;
      if (!silent) {
        if (append) setIsLoadingMore(true);
        else if (targetPage === 1 && creditors.length === 0) setIsLoading(true);
      }
      try {
        const res = await creditorsService.getDashboard(apiUrl, token, {
          companyName: selectedCompany || undefined,
          search: debouncedSearch || undefined,
          agingBucket: agingBucket === 'ALL' ? undefined : agingBucket,
          riskLevel: riskLevel === 'ALL' ? undefined : riskLevel,
          minAmount: minAmount ? parseFloat(minAmount) : undefined,
          maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
          page: targetPage,
          limit: PAGE_LIMIT,
          sortBy,
          sortOrder,
        });
        setKpi(res.kpi || null);
        setPage(res.pagination?.page || targetPage);
        setTotalPages(res.pagination?.totalPages || 1);
        setTotalRecords(res.pagination?.total || 0);
        if (res.availableCompanies?.length && companies.length === 0) {
          setCompanies(res.availableCompanies);
          setSelectedCompany((prev) => pickDefaultTallyCompany(res.availableCompanies, prev));
        }
        if (append) {
          setCreditors((prev) => {
            const seen = new Set(prev.map((p) => p.id || p.name));
            return [...prev, ...(res.creditors || []).filter((x) => !seen.has(x.id || x.name))];
          });
        } else {
          setCreditors(res.creditors || []);
        }
      } catch (err: any) {
        if (!silent) Alert.alert('Load Error', err?.message || 'Failed to load creditors.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [
      apiUrl,
      token,
      canView,
      selectedCompany,
      debouncedSearch,
      agingBucket,
      riskLevel,
      minAmount,
      maxAmount,
      sortBy,
      sortOrder,
    ]
  );

  useEffect(() => {
    if (canView) fetchDashboard(1, false, false);
  }, [fetchDashboard, canView]);

  const fetchAnalytics = useCallback(
    async (silent = false) => {
      if (!apiUrl || !token || !canView) return;
      if (!silent) setAnalyticsLoading(true);
      try {
        const res = await creditorsService.getAnalytics(apiUrl, token, selectedCompany || undefined);
        setAnalytics(res);
      } catch (err: any) {
        if (!silent) Alert.alert('Analytics Error', err?.message || 'Failed to load analytics.');
      } finally {
        setAnalyticsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView, selectedCompany]
  );

  useEffect(() => {
    if (viewMode === 'ANALYSIS' && canView) fetchAnalytics(false);
  }, [viewMode, fetchAnalytics, canView]);

  // Real-time Socket.IO room 'creditors'
  const companyRef = useRef(selectedCompany);
  companyRef.current = selectedCompany;
  const dashRef = useRef(fetchDashboard);
  dashRef.current = fetchDashboard;
  const analyticsRef = useRef(fetchAnalytics);
  analyticsRef.current = fetchAnalytics;
  const modeRef = useRef(viewMode);
  modeRef.current = viewMode;

  useEffect(() => {
    if (!token || !apiUrl || !canView) return;
    const socket = connectSocket(token, apiUrl);
    socket.emit('join-room', 'creditors');

    const matchesCompany = (payload: any) => {
      const pc = payload?.companyName?.trim().toLowerCase();
      const cc = companyRef.current?.trim().toLowerCase();
      return !pc || !cc || pc === cc;
    };

    const onUpdated = (payload: any) => {
      if (!matchesCompany(payload)) return;
      dashRef.current(1, false, true);
      if (modeRef.current === 'ANALYSIS') analyticsRef.current(true);
    };
    const onTallyChange = (payload: any) => {
      const t = String(payload?.tableName || '').toLowerCase();
      if (!/creditor|sundry_creditors|payable|bills_payable|outstandings|ledger|voucher/.test(t)) return;
      onUpdated(payload);
    };
    const onConnected = (p: any) => {
      if (matchesCompany(p)) setIsAgentOnline(true);
    };
    const onDisconnected = (p: any) => {
      if (matchesCompany(p)) setIsAgentOnline(false);
    };

    socket.on('creditors:updated', onUpdated);
    socket.on('tally:data-changed', onTallyChange);
    socket.on('tally:agent-connected', onConnected);
    socket.on('tally:agent-disconnected', onDisconnected);

    return () => {
      socket.emit('leave-room', 'creditors');
      socket.off('creditors:updated', onUpdated);
      socket.off('tally:data-changed', onTallyChange);
      socket.off('tally:agent-connected', onConnected);
      socket.off('tally:agent-disconnected', onDisconnected);
    };
  }, [token, apiUrl, canView]);

  const handleSync = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await creditorsService.syncFromTally(apiUrl, token, selectedCompany || undefined);
      Alert.alert('Sync Complete', res.message || 'Creditors synced from Tally.');
      fetchDashboard(1, false, true);
      if (viewMode === 'ANALYSIS') fetchAnalytics(true);
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync creditors from Tally.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExport = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setIsExporting(true);
    try {
      const res = await creditorsService.getDashboard(apiUrl, token, {
        companyName: selectedCompany || undefined,
        search: debouncedSearch || undefined,
        agingBucket: agingBucket === 'ALL' ? undefined : agingBucket,
        riskLevel: riskLevel === 'ALL' ? undefined : riskLevel,
        minAmount: minAmount ? parseFloat(minAmount) : undefined,
        maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
        page: 1,
        limit: 500,
        sortBy,
        sortOrder,
      });
      const rows = res.creditors || [];
      if (rows.length === 0) {
        Alert.alert('No Data', 'No creditor records to export.');
        return;
      }
      const headers = [
        'Vendor Name',
        'Company',
        'Group',
        'Total Payable',
        'Advance (Dr)',
        'Pending Bills',
        'Max Aging Days',
        'Avg Aging Days',
        'Aging Bucket',
        'Risk Level',
        'Oldest Bill',
        'Mobile',
        'GSTIN',
        '0-30d',
        '31-60d',
        '61-90d',
        '91-180d',
        '180+d',
      ];
      const csvLines = [
        headers.map(csvEscape).join(','),
        ...rows.map((c) =>
          [
            csvEscape(c.name),
            csvEscape(c.companyName),
            csvEscape(c.parentGroup),
            csvEscape(c.totalPayable),
            csvEscape(c.advanceAmount ?? 0),
            csvEscape(c.pendingBillsCount),
            csvEscape(c.maxAgingDays),
            csvEscape(c.avgAgingDays),
            csvEscape(c.agingBucket),
            csvEscape(c.agingRisk),
            csvEscape(formatCsvDate(c.oldestBillDate)),
            csvEscape(c.mobileNo),
            csvEscape(c.gstin),
            csvEscape(c.bucketBreakdown?.b0_30 ?? 0),
            csvEscape(c.bucketBreakdown?.b31_60 ?? 0),
            csvEscape(c.bucketBreakdown?.b61_90 ?? 0),
            csvEscape(c.bucketBreakdown?.b91_180 ?? 0),
            csvEscape(c.bucketBreakdown?.b180Plus ?? 0),
          ].join(',')
        ),
      ];
      await exportCsvFile({
        csvContent: csvLines.join('\n'),
        fileName: `creditors_analysis_${new Date().toISOString().slice(0, 10)}.csv`,
      });
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Failed to export CSV.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_creditors_analysis" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const netLiability =
    kpi?.netPayableAmount ??
    Math.max(0, (kpi?.totalPayableAmount || 0) - (kpi?.totalAdvanceAmount || 0));

  const headerSection = (
    <View style={{ gap: 10 }}>
      <TallyHeaderBar
        title="Creditors Analysis"
        companies={companies}
        selectedCompany={selectedCompany}
        onSelectCompany={(c) => {
          setSelectedCompany(c);
          setPage(1);
        }}
        isAgentOnline={isAgentOnline}
        lastSyncTimestamp={kpi?.lastSyncTimestamp}
        isSyncing={isSyncing}
        onSync={handleSync}
        isExporting={isExporting}
        onExport={handleExport}
        onBack={() => router.back()}
      />

      {/* Mode Switcher */}
      <View style={{ paddingHorizontal: 14 }}>
        <View style={[styles.segBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {(['DIRECTORY', 'ANALYSIS'] as const).map((m) => {
            const active = viewMode === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => {
                  hapticFeedback.selection();
                  setViewMode(m);
                }}
                style={[styles.segBtn, active && { backgroundColor: Brand.orange }]}
              >
                <Feather
                  name={m === 'DIRECTORY' ? 'list' : 'bar-chart-2'}
                  size={13}
                  color={active ? '#ffffff' : theme.textSecondary}
                />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#ffffff' : theme.textSecondary }}>
                  {m === 'DIRECTORY' ? 'Creditors Directory' : 'Analysis & Forecast'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Executive Liability Summary Card */}
      <View style={{ paddingHorizontal: 16 }}>
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.heroOverline, { color: theme.textMuted }]}>TOTAL PAYABLES (CR)</Text>
              <Text style={[styles.heroVal, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {formatInrFull(kpi?.totalPayableAmount ?? 0)}
              </Text>
              <Text style={[styles.heroSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {kpi?.totalCreditors ?? 0} Vendors · Top:{' '}
                {kpi?.topCreditorName ? `${kpi.topCreditorName} (${formatInrCompact(kpi.topCreditorExposureAmount)})` : '—'}
              </Text>
            </View>
            <View
              style={[
                styles.heroBadge,
                {
                  backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                  borderColor: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
                },
              ]}
            >
              <Text style={{ fontSize: 15, fontWeight: '900', color: Brand.orange }}>
                {kpi?.averageDpo ?? 0}d
              </Text>
              <Text style={{ fontSize: 9.5, color: theme.textSecondary, fontWeight: '700' }}>Avg DPO</Text>
            </View>
          </View>

          <View
            style={[
              styles.heroSplit,
              { backgroundColor: isDark ? '#1c1c1e' : '#f8fafc', borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.splitLabel, { color: theme.textMuted }]}>SUPPLIER ADVANCES (DR)</Text>
              <Text style={[styles.splitVal, { color: '#0284c7' }]}>
                {formatInrCompact(kpi?.totalAdvanceAmount ?? 0)} ({kpi?.advanceCount ?? 0})
              </Text>
            </View>
            <View style={[styles.splitDiv, { backgroundColor: theme.border }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.splitLabel, { color: theme.textMuted }]}>NET PAYABLE LIABILITY</Text>
              <Text style={[styles.splitVal, { color: '#ef4444' }]}>
                {formatInrCompact(netLiability)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 4-Tile Attention Matrix */}
      <View style={{ paddingHorizontal: 14 }}>
        <View style={[styles.matrixBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {[
            {
              key: '0-30 Days',
              lbl: '0-30d Current',
              val: formatInrCompact(kpi?.dueWithin30Days ?? 0),
              color: '#10B981',
            },
            {
              key: '31-60 Days',
              lbl: 'Overdue >30d',
              val: formatInrCompact(kpi?.totalOverdueAmount ?? 0),
              color: '#F59E0B',
            },
            {
              key: 'CRITICAL',
              lbl: '>90d Critical',
              val: formatInrCompact(kpi?.criticalOverdueAmount ?? 0),
              color: '#EF4444',
            },
            {
              key: 'TOP5',
              lbl: 'Top 5 Share',
              val: `${Number(kpi?.top5ExposureShare ?? 0).toFixed(0)}%`,
              color: Brand.orange,
            },
          ].map((tile, i) => {
            const clickable = tile.key !== 'TOP5';
            const selected = clickable && viewMode === 'DIRECTORY' && agingBucket === tile.key;
            return (
              <TouchableOpacity
                key={tile.key}
                disabled={!clickable}
                onPress={() => {
                  setViewMode('DIRECTORY');
                  setAgingBucket(selected ? 'ALL' : tile.key);
                }}
                style={[
                  styles.matrixTile,
                  i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: theme.border },
                  selected && { backgroundColor: `${tile.color}16` },
                ]}
              >
                <Text style={[styles.matrixVal, { color: tile.color }]} numberOfLines={1}>
                  {tile.val}
                </Text>
                <Text style={[styles.matrixLbl, { color: theme.textMuted }]} numberOfLines={1}>
                  {tile.lbl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );

  const activeFilterCount =
    (riskLevel !== 'ALL' ? 1 : 0) +
    (minAmount ? 1 : 0) +
    (maxAmount ? 1 : 0) +
    (sortBy !== 'totalPayable' || sortOrder !== 'desc' ? 1 : 0);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      {viewMode === 'DIRECTORY' ? (
        <FlatList
          data={creditors}
          keyExtractor={(item, idx) => String(item.id || `${item.name}-${idx}`)}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onEndReachedThreshold={0.35}
          onEndReached={() => {
            if (page < totalPages && !isLoadingMore && !isLoading) {
              fetchDashboard(page + 1, true, false);
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                checkAgent();
                fetchDashboard(1, false, true);
              }}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          ListHeaderComponent={
            <View>
              {headerSection}
              <TallySegmentedTabs
                tabs={AGING_TABS}
                activeTab={agingBucket}
                onChange={(t) => setAgingBucket(t)}
              />
              <View style={styles.searchRow}>
                <View style={[styles.searchBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Feather name="search" size={15} color={theme.textMuted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search vendor, GSTIN, mobile, group..."
                    placeholderTextColor={theme.textMuted}
                    style={[styles.searchInput, { color: theme.text }]}
                  />
                  {!!search && (
                    <TouchableOpacity onPress={() => setSearch('')}>
                      <Feather name="x-circle" size={15} color={theme.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => setFilterSheetOpen(true)}
                  style={[
                    styles.filterBtn,
                    {
                      backgroundColor: activeFilterCount > 0 ? primaryAlpha(0.16) : theme.card,
                      borderColor: activeFilterCount > 0 ? Brand.orange : theme.border,
                    },
                  ]}
                >
                  <Feather name="sliders" size={15} color={activeFilterCount > 0 ? Brand.orange : theme.text} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: activeFilterCount > 0 ? Brand.orange : theme.text }}>
                    {activeFilterCount > 0 ? `Filter (${activeFilterCount})` : 'Filter'}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: 11, color: theme.textMuted, paddingHorizontal: 14, paddingBottom: 6 }}>
                Showing {creditors.length} of {totalRecords} vendors
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const riskCol = RISK_COLOR[item.agingRisk] || Brand.orange;
            return (
              <TouchableOpacity
                onPress={() => setSelectedCreditorName(item.name)}
                activeOpacity={0.8}
                style={[styles.vendorCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.cardHead}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: theme.textMuted }}>
                        #{index + 1}
                      </Text>
                      <View style={[styles.riskBadge, { backgroundColor: `${riskCol}1C` }]}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: riskCol }}>
                          {item.maxAgingDays}d · {item.agingBucket}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.text }} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }} numberOfLines={1}>
                      {item.parentGroup || 'Sundry Creditors'}
                      {item.gstin ? ` · ${item.gstin}` : ''}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '900',
                        color: item.isAdvance ? '#38BDF8' : theme.text,
                      }}
                    >
                      {item.isAdvance
                        ? `${formatInrFull(item.advanceAmount ?? Math.abs(item.closingBalance))} Dr`
                        : formatInrFull(item.totalPayable)}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                      {item.pendingBillsCount > 0 ? `${item.pendingBillsCount} Bills` : 'On Account'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.cardFoot, { borderTopColor: theme.border }]}>
                  <Text style={{ fontSize: 11, color: theme.textMuted, flex: 1 }}>
                    Oldest: {formatDateIn(item.oldestBillDate)}
                  </Text>
                  {!!item.mobileNo && (
                    <TouchableOpacity
                      onPress={() => {
                        const clean = String(item.mobileNo).replace(/\D/g, '');
                        Linking.openURL(`https://wa.me/${clean}`);
                      }}
                      style={styles.smallWaBtn}
                    >
                      <Feather name="message-circle" size={12} color="#25D366" />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#25D366' }}>WA</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => setSelectedCreditorName(item.name)}
                    style={[styles.profileBtn, { backgroundColor: primaryAlpha(0.16) }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: Brand.orange }}>
                      360° Profile
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            isLoading ? (
              <View style={{ paddingVertical: 50, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Brand.orange} />
              </View>
            ) : (
              <TallyEmptyState
                title="No Creditors Match Filter"
                subtitle="Try adjusting aging filters or sync creditors from Tally."
                actionLabel="Sync Creditors"
                onAction={handleSync}
              />
            )
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={{ paddingVertical: 20, paddingBottom: 90 }}>
                <ActivityIndicator size="small" color={Brand.orange} />
              </View>
            ) : (
              <View style={{ height: 100 }} />
            )
          }
        />
      ) : (
        <ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                fetchAnalytics(true);
              }}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          {headerSection}
          {analyticsLoading && !analytics ? (
            <View style={{ paddingVertical: 50, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Brand.orange} />
            </View>
          ) : !analytics ? (
            <TallyEmptyState title="No Analytics Available" subtitle="Sync from Tally to generate forecast." />
          ) : (
            <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 12 }}>
              {/* Aging Buckets */}
              <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.secTitle, { color: theme.text }]}>Aging Schedule Exposure</Text>
                {(analytics.agingSchedule || []).map((b) => (
                  <TouchableOpacity
                    key={b.bucket}
                    onPress={() => {
                      setAgingBucket(b.bucket);
                      setViewMode('DIRECTORY');
                    }}
                    style={{ gap: 5 }}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                        {b.bucket} ({b.count})
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: b.color || Brand.orange }}>
                        {formatInrCompact(b.amount)} · {Number(b.percentage || 0).toFixed(1)}%
                      </Text>
                    </View>
                    <TallyProgressBar pct={b.percentage} color={b.color || Brand.orange} />
                  </TouchableOpacity>
                ))}
              </View>

              {/* Cash Outflow Forecast */}
              <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.secTitle, { color: theme.text }]}>Rolling 60-Day Cash Outflow Forecast</Text>
                {(analytics.outflowForecast || []).map((f) => {
                  const col = RISK_COLOR[f.riskTier] || Brand.orange;
                  const maxF = Math.max(1, ...(analytics.outflowForecast || []).map((x) => x.amount));
                  return (
                    <View key={f.timeframe} style={{ gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                          {f.label} ({f.billsCount} bills)
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: col }}>
                          {formatInrCompact(f.amount)}
                        </Text>
                      </View>
                      <TallyProgressBar pct={(f.amount / maxF) * 100} color={col} />
                    </View>
                  );
                })}
              </View>

              {/* Top Creditors Concentration */}
              <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.secTitle, { color: theme.text }]}>Top Creditors Exposure</Text>
                {(analytics.topCreditors || []).slice(0, 7).map((tc, i) => (
                  <TouchableOpacity
                    key={`${tc.name}-${i}`}
                    onPress={() => setSelectedCreditorName(tc.name)}
                    style={[styles.topRow, { borderBottomColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange, width: 24 }}>
                      #{i + 1}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                        {tc.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {tc.agingBucket} · {tc.pendingBills} bills
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
                        {formatInrCompact(tc.amount)}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                        {Number(tc.percentage || 0).toFixed(1)}%
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Filter & Sort Sheet */}
      <TallyBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sort Creditors"
        headerRight={
          <TouchableOpacity
            onPress={() => {
              setRiskLevel('ALL');
              setMinAmount('');
              setMaxAmount('');
              setSortBy('totalPayable');
              setSortOrder('desc');
              setFilterSheetOpen(false);
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#EF4444' }}>Reset</Text>
          </TouchableOpacity>
        }
        footer={
          <TouchableOpacity
            onPress={() => setFilterSheetOpen(false)}
            style={[styles.applyBtn, { backgroundColor: Brand.orange }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>Apply</Text>
          </TouchableOpacity>
        }
      >
        <Text style={[styles.sheetLbl, { color: theme.textMuted }]}>Risk Tier</Text>
        <View style={styles.chipWrap}>
          {RISK_OPTIONS.map((r) => {
            const active = riskLevel === r;
            return (
              <TouchableOpacity
                key={r}
                onPress={() => setRiskLevel(r)}
                style={[
                  styles.sheetChip,
                  {
                    backgroundColor: active ? Brand.orange : theme.card,
                    borderColor: active ? Brand.orange : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#ffffff' : theme.textSecondary }}>
                  {r.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sheetLbl, { color: theme.textMuted, marginTop: 14 }]}>Payable Range (₹)</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TextInput
            value={minAmount}
            onChangeText={setMinAmount}
            placeholder="Min ₹"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
            style={[styles.amtInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
          />
          <TextInput
            value={maxAmount}
            onChangeText={setMaxAmount}
            placeholder="Max ₹"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
            style={[styles.amtInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
          />
        </View>

        <Text style={[styles.sheetLbl, { color: theme.textMuted, marginTop: 14 }]}>Sort By</Text>
        <View style={styles.chipWrap}>
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.field;
            return (
              <TouchableOpacity
                key={opt.field}
                onPress={() => setSortBy(opt.field)}
                style={[
                  styles.sheetChip,
                  {
                    backgroundColor: active ? Brand.orange : theme.card,
                    borderColor: active ? Brand.orange : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#ffffff' : theme.textSecondary }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, paddingBottom: 8 }}>
          {(['desc', 'asc'] as const).map((dir) => (
            <TouchableOpacity
              key={dir}
              onPress={() => setSortOrder(dir)}
              style={[
                styles.dirBtn,
                {
                  backgroundColor: sortOrder === dir ? primaryAlpha(0.16) : theme.card,
                  borderColor: sortOrder === dir ? Brand.orange : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: sortOrder === dir ? Brand.orange : theme.textSecondary }}>
                {dir === 'desc' ? 'Highest First' : 'Lowest First'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </TallyBottomSheet>

      <Creditors360Modal
        visible={!!selectedCreditorName}
        creditorName={selectedCreditorName}
        companyName={selectedCompany || undefined}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setSelectedCreditorName(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segBox: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segBtn: { flex: 1, height: 34, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroCard: { borderRadius: 18, padding: 15, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  heroOverline: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  heroVal: { fontSize: 24, fontWeight: '900', marginTop: 2 },
  heroSub: { fontSize: 11, marginTop: 2 },
  heroBadge: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  heroSplit: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 10,
    marginTop: 11,
  },
  splitLabel: { fontSize: 9.5, fontWeight: '700' },
  splitVal: { fontSize: 13.5, fontWeight: '800', marginTop: 2 },
  splitDiv: { width: 1, marginHorizontal: 10 },
  matrixBox: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  matrixTile: { flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 },
  matrixVal: { fontSize: 13.5, fontWeight: '900' },
  matrixLbl: { fontSize: 9.5, fontWeight: '700', marginTop: 2 },
  searchRow: { flexDirection: 'row', paddingHorizontal: 14, gap: 8, marginBottom: 6 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 11 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  vendorCard: { marginHorizontal: 14, marginBottom: 9, borderRadius: 15, borderWidth: 1, padding: 12, gap: 9 },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  riskBadge: { paddingHorizontal: 7, paddingVertical: 1.5, borderRadius: 6 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  smallWaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(37, 211, 102, 0.14)',
  },
  profileBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  secTitle: { fontSize: 14, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  sheetLbl: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 7 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  sheetChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  amtInput: { flex: 1, height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, fontSize: 13 },
  dirBtn: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  applyBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
