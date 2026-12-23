// Breadcrumb: bas_mobile/src/app/admin/stock-analytics.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { csvEscape, exportCsvFile } from '../../utils/csvExportHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  TallyProgressBar,
  TallySegmentedTabs,
  formatInrCompact,
  formatInrFull,
  pickDefaultTallyCompany,
} from '../../components/admin/tally-suite';
import {
  AbcMethod,
  IStockAbcSummary,
  IStockAgingBucket,
  IStockForecastItem,
  IStockFsndSummary,
  IStockItemRecord,
  IStockOverviewResponse,
  IStockReorderAlertItem,
  StockProduct360Modal,
  StockViewMode,
  stockAnalyticsService,
} from '../../components/admin/stock';

const STOCK_TABS: { key: StockViewMode; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'overview', label: 'Overview', icon: 'grid' },
  { key: 'register', label: 'Register', icon: 'box' },
  { key: 'fsnd-aging', label: 'FSND & Aging', icon: 'clock' },
  { key: 'abc-profit', label: 'ABC & Profit', icon: 'layers' },
  { key: 'reorder-risk', label: 'Reorder & Risk', icon: 'shield' },
];

const FSND_META: Record<string, { label: string; color: string }> = {
  fast: { label: 'Fast Moving (<30d)', color: '#10B981' },
  slow: { label: 'Slow (30-89d)', color: '#F59E0B' },
  non_moving: { label: 'Non-Moving (90-179d)', color: '#F97316' },
  dead: { label: 'Dead Stock (180d+)', color: '#EF4444' },
};

export default function AdminStockAnalyticsScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_stock_analytics');

  const [viewMode, setViewMode] = useState<StockViewMode>('overview');
  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [isAgentOnline, setIsAgentOnline] = useState<boolean | null>(null);

  const [overview, setOverview] = useState<IStockOverviewResponse | null>(null);
  const [overviewDim, setOverviewDim] = useState<'purchase' | 'stock' | 'sales'>('stock');

  // Register State
  const [registerItems, setRegisterItems] = useState<IStockItemRecord[]>([]);
  const [regPage, setRegPage] = useState(1);
  const [regTotalPages, setRegTotalPages] = useState(1);
  const [regTotal, setRegTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [selectedGodown, setSelectedGodown] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedFsnd, setSelectedFsnd] = useState('ALL');
  const [sortBy, setSortBy] = useState('stockValue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // FSND & Aging State
  const [fsndData, setFsndData] = useState<{
    fsndSummary: IStockFsndSummary;
    ageingSummary: IStockAgingBucket[];
    items: IStockItemRecord[];
  } | null>(null);
  const [inactiveMinDays, setInactiveMinDays] = useState<number>(0);

  // ABC & Profitability State
  const [abcMethod, setAbcMethod] = useState<AbcMethod>('stockValue');
  const [abcData, setAbcData] = useState<{
    abcSummaries: Record<AbcMethod, IStockAbcSummary>;
    currentMethod: AbcMethod;
    profitabilityRanking: {
      highestRevenue: IStockItemRecord[];
      highestGrossProfit: IStockItemRecord[];
      highestMargin: IStockItemRecord[];
      lowestMargin: IStockItemRecord[];
    };
    items: IStockItemRecord[];
  } | null>(null);
  const [profitTab, setProfitTab] = useState<'highestRevenue' | 'highestGrossProfit' | 'highestMargin' | 'lowestMargin'>('highestRevenue');

  // Reorder & Risk State
  const [reorderData, setReorderData] = useState<{
    reorderAlerts: IStockReorderAlertItem[];
    forecasts: IStockForecastItem[];
    healthScore: number;
    healthBreakdown: {
      deadStockScore: number;
      turnoverVelocityScore: number;
      stockoutBufferScore: number;
      capitalEfficiencyScore: number;
      ageingHealthScore: number;
    };
    recommendedOrdersTotal: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    stockAnalyticsService
      .getCompanies(apiUrl, token)
      .then((list) => {
        setCompanies(list);
        if (list.length > 0) setSelectedCompany((p) => pickDefaultTallyCompany(list, p));
      })
      .catch(() => {});
  }, [apiUrl, token, canView]);

  const checkAgent = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    try {
      const res = await stockAnalyticsService.checkAgentStatus(apiUrl, token, selectedCompany || undefined);
      setIsAgentOnline(!!res.isOnline);
    } catch {
      setIsAgentOnline(false);
    }
  }, [apiUrl, token, selectedCompany, canView]);

  useEffect(() => {
    checkAgent();
  }, [checkAgent]);

  const fetchOverview = useCallback(async (silent = false) => {
    if (!apiUrl || !token || !canView) return;
    if (!silent) setIsLoading(true);
    try {
      const res = await stockAnalyticsService.getOverview(apiUrl, token, selectedCompany || undefined);
      setOverview(res);
    } catch (err: any) {
      if (!silent) Alert.alert('Stock Load Error', err?.message || 'Failed to load stock overview.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [apiUrl, token, canView, selectedCompany]);

  const fetchRegister = useCallback(
    async (page = 1, append = false, silent = false) => {
      if (!apiUrl || !token || !canView) return;
      if (!silent) {
        if (append) setIsLoadingMore(true);
        else if (page === 1 && registerItems.length === 0) setIsLoading(true);
      }
      try {
        const res = await stockAnalyticsService.getRegister(apiUrl, token, {
          companyName: selectedCompany || undefined,
          search: debouncedSearch || undefined,
          stockGroup: selectedGroup,
          godown: selectedGodown,
          status: selectedStatus,
          fsnd: selectedFsnd,
          page,
          limit: 15,
          sortBy,
          sortOrder,
        });
        setRegPage(res.pagination?.page || page);
        setRegTotalPages(res.pagination?.totalPages || 1);
        setRegTotal(res.pagination?.total || 0);
        if (append) {
          setRegisterItems((prev) => {
            const seen = new Set(prev.map((p) => p.id || p.sku));
            return [...prev, ...(res.items || []).filter((x) => !seen.has(x.id || x.sku))];
          });
        } else {
          setRegisterItems(res.items || []);
        }
      } catch (err: any) {
        if (!silent) Alert.alert('Register Error', err?.message || 'Failed to load stock register.');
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
      selectedGroup,
      selectedGodown,
      selectedStatus,
      selectedFsnd,
      sortBy,
      sortOrder,
    ]
  );

  const fetchFsnd = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    setIsLoading(true);
    try {
      const res = await stockAnalyticsService.getFsndAgeing(apiUrl, token, selectedCompany || undefined);
      setFsndData(res);
    } catch (err: any) {
      Alert.alert('FSND Error', err?.message || 'Failed to load FSND analysis.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [apiUrl, token, canView, selectedCompany]);

  const fetchAbc = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    setIsLoading(true);
    try {
      const res = await stockAnalyticsService.getAbcProfitability(
        apiUrl,
        token,
        selectedCompany || undefined,
        abcMethod
      );
      setAbcData(res);
    } catch (err: any) {
      Alert.alert('ABC Error', err?.message || 'Failed to load ABC & profitability.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [apiUrl, token, canView, selectedCompany, abcMethod]);

  const fetchReorder = useCallback(async () => {
    if (!apiUrl || !token || !canView) return;
    setIsLoading(true);
    try {
      const res = await stockAnalyticsService.getReorderRisk(apiUrl, token, selectedCompany || undefined);
      setReorderData(res);
    } catch (err: any) {
      Alert.alert('Reorder Error', err?.message || 'Failed to load reorder & risk.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [apiUrl, token, canView, selectedCompany]);

  useEffect(() => {
    if (!canView) return;
    fetchOverview(false);
  }, [fetchOverview, canView]);

  useEffect(() => {
    if (!canView) return;
    if (viewMode === 'register') fetchRegister(1, false, false);
    else if (viewMode === 'fsnd-aging') fetchFsnd();
    else if (viewMode === 'abc-profit') fetchAbc();
    else if (viewMode === 'reorder-risk') fetchReorder();
  }, [viewMode, canView, fetchRegister, fetchFsnd, fetchAbc, fetchReorder]);

  const handleSync = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await stockAnalyticsService.syncFromTally(apiUrl, token, selectedCompany || undefined);
      Alert.alert('Sync Complete', res.message || 'Stock Analytics synced from Tally.');
      fetchOverview(true);
      if (viewMode === 'register') fetchRegister(1, false, true);
      else if (viewMode === 'fsnd-aging') fetchFsnd();
      else if (viewMode === 'abc-profit') fetchAbc();
      else if (viewMode === 'reorder-risk') fetchReorder();
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync stock.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExport = async () => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setIsExporting(true);
    try {
      const res = await stockAnalyticsService.getRegister(apiUrl, token, {
        companyName: selectedCompany || undefined,
        page: 1,
        limit: 500,
        sortBy,
        sortOrder,
      });
      const items = res.items || [];
      if (items.length === 0) {
        Alert.alert('Empty', 'No stock items to export.');
        return;
      }
      const headers = [
        'Name', 'SKU', 'Group', 'Godown', 'UOM', 'Closing Qty',
        'Purchase Rate', 'Sales Rate', 'Stock Value', 'Net Sales',
        'Gross Profit', 'Margin %', 'ITR', 'FSND', 'ABC Stock', 'Status',
      ];
      const lines = [
        headers.map(csvEscape).join(','),
        ...items.map((it) =>
          [
            csvEscape(it.name), csvEscape(it.sku), csvEscape(it.stockGroup),
            csvEscape(it.primaryGodown), csvEscape(it.uom), csvEscape(it.closingQty),
            csvEscape(it.purchaseRate), csvEscape(it.salesRate), csvEscape(it.stockValue),
            csvEscape(it.netSales), csvEscape(it.grossProfit), csvEscape(it.grossMarginPct),
            csvEscape(it.inventoryTurnoverRatio), csvEscape(it.fsndClassification),
            csvEscape(it.abcStockValueCategory), csvEscape(it.stockStatus),
          ].join(',')
        ),
      ];
      await exportCsvFile({
        csvContent: lines.join('\n'),
        fileName: `stock_analytics_${new Date().toISOString().slice(0, 10)}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const availableGroups = useMemo(
    () => (overview?.categoryDistribution || []).map((c) => c.category),
    [overview]
  );
  const availableGodowns = useMemo(
    () => (overview?.godownDistribution || []).map((g) => g.godown),
    [overview]
  );

  const filteredFsndItems = useMemo(() => {
    const items = fsndData?.items || [];
    return items.filter((it) => {
      if (selectedFsnd !== 'ALL' && it.fsndClassification !== selectedFsnd) return false;
      if (inactiveMinDays > 0 && (it.daysSinceLastSale || 0) < inactiveMinDays) return false;
      return true;
    });
  }, [fsndData, selectedFsnd, inactiveMinDays]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_stock_analytics" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const kpi = overview?.kpi;

  const topChrome = (
    <View>
      <TallyHeaderBar
        title="Stock Analytics"
        companies={companies}
        selectedCompany={selectedCompany}
        onSelectCompany={(c) => {
          setSelectedCompany(c);
          setRegPage(1);
        }}
        isAgentOnline={isAgentOnline}
        lastSyncTimestamp={kpi?.lastSyncTimestamp}
        isSyncing={isSyncing}
        onSync={handleSync}
        isExporting={isExporting}
        onExport={handleExport}
        onBack={() => router.back()}
      />
      <TallySegmentedTabs
        tabs={STOCK_TABS}
        activeTab={viewMode}
        onChange={(k) => {
          hapticFeedback.selection();
          setViewMode(k);
        }}
      />
      {kpi && (
        <View style={{ paddingHorizontal: 14, paddingBottom: 8 }}>
          <TallyKpiGrid
            items={[
              {
                title: 'Stock Valuation',
                value: formatInrCompact(kpi.totalInventoryValue?.current),
                subtitle: `${kpi.totalStockItems?.current ?? 0} SKUs · ${kpi.totalStockQuantity?.current ?? 0} units`,
                tone: 'gold',
                icon: 'box',
              },
              {
                title: 'Gross Profit',
                value: formatInrCompact(kpi.grossProfit?.current),
                subtitle: `${Number(kpi.grossProfit?.marginPct || 0).toFixed(1)}% margin`,
                tone: 'emerald',
                icon: 'trending-up',
              },
              {
                title: 'Dead Stock (>180d)',
                value: formatInrCompact(kpi.deadStockValue?.current),
                subtitle: `ITR ${Number(kpi.inventoryTurnoverRatio?.current || 0).toFixed(1)}x (${kpi.inventoryDays?.current ?? 0}d)`,
                tone: 'rose',
                icon: 'alert-triangle',
              },
              {
                title: 'Health Score',
                value: `${kpi.healthScore ?? 0}/100`,
                subtitle: `${kpi.reorderAlertsCount?.current ?? 0} Reorder Alerts`,
                tone: (kpi.healthScore ?? 0) >= 70 ? 'emerald' : 'amber',
                icon: 'shield',
              },
            ]}
          />
        </View>
      )}
    </View>
  );

  const renderStockItemCard = ({ item }: { item: IStockItemRecord }) => {
    const negStock = item.stockValue < 0 || item.closingQty < 0;
    const fsndInfo = FSND_META[item.fsndClassification] || { label: item.fsndClassification, color: Brand.orange };
    return (
      <TouchableOpacity
        onPress={() => setSelectedItemId(item.id || item.sku)}
        activeOpacity={0.8}
        style={[styles.itemCard, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
              {item.stockGroup} · {item.primaryGodown || 'Main'} · SKU {item.sku}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 14.5, fontWeight: '900', color: negStock ? '#EF4444' : theme.text }}>
              {formatInrFull(item.stockValue)}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
              {item.closingQty} {item.uom}
            </Text>
          </View>
        </View>

        <View style={styles.badgeRow}>
          {negStock && (
            <View style={[styles.badge, { backgroundColor: 'rgba(239,68,68,0.16)' }]}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#EF4444' }}>Negative Stock</Text>
            </View>
          )}
          <View style={[styles.badge, { backgroundColor: `${fsndInfo.color}1C` }]}>
            <Text style={{ fontSize: 10, fontWeight: '800', color: fsndInfo.color }}>
              {item.fsndClassification.toUpperCase()} · {item.daysSinceLastSale}d idle
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: primaryAlpha(0.14) }]}>
            <Text style={{ fontSize: 10, fontWeight: '800', color: Brand.orange }}>
              Margin {Number(item.grossMarginPct || 0).toFixed(1)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (viewMode === 'register') {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
        <FlatList
          data={registerItems}
          keyExtractor={(item, i) => String(item.id || `${item.sku}-${i}`)}
          renderItem={renderStockItemCard}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onEndReachedThreshold={0.35}
          onEndReached={() => {
            if (regPage < regTotalPages && !isLoadingMore) {
              fetchRegister(regPage + 1, true, false);
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                fetchRegister(1, false, true);
              }}
              tintColor={Brand.orange}
            />
          }
          ListHeaderComponent={
            <View>
              {topChrome}
              <View style={styles.searchRow}>
                <View style={[styles.searchBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
                  <Feather name="search" size={15} color={theme.textMuted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search item, SKU, group..."
                    placeholderTextColor={theme.textMuted}
                    style={{ flex: 1, fontSize: 13, color: theme.text }}
                  />
                </View>
                <TouchableOpacity
                  onPress={() => setFilterSheetOpen(true)}
                  style={[styles.filterBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <Feather name="sliders" size={15} color={Brand.orange} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>Filter</Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: 11, color: theme.textMuted, paddingHorizontal: 14, paddingBottom: 6 }}>
                Showing {registerItems.length} of {regTotal} items
              </Text>
            </View>
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={{ paddingVertical: 48, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Brand.orange} />
              </View>
            ) : (
              <TallyEmptyState title="No Stock Items Found" actionLabel="Reset Filters" onAction={() => {
                setSelectedGroup('ALL');
                setSelectedGodown('ALL');
                setSelectedStatus('ALL');
                setSelectedFsnd('ALL');
                setSearch('');
              }} />
            )
          }
          ListFooterComponent={<View style={{ height: 100 }} />}
        />

        {/* Register Filters Bottom Sheet */}
        <TallyBottomSheet
          visible={filterSheetOpen}
          onClose={() => setFilterSheetOpen(false)}
          title="Filter Stock Register"
          footer={
            <TouchableOpacity
              onPress={() => setFilterSheetOpen(false)}
              style={[styles.applyBtn, { backgroundColor: Brand.orange }]}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>Apply</Text>
            </TouchableOpacity>
          }
        >
          <Text style={[styles.sheetLbl, { color: theme.textMuted }]}>FSND Classification</Text>
          <View style={styles.chipWrap}>
            {['ALL', 'fast', 'slow', 'non_moving', 'dead'].map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setSelectedFsnd(f)}
                style={[styles.sheetChip, { backgroundColor: selectedFsnd === f ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: selectedFsnd === f ? '#ffffff' : theme.textSecondary }}>
                  {f.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sheetLbl, { color: theme.textMuted, marginTop: 12 }]}>Stock Status</Text>
          <View style={styles.chipWrap}>
            {['ALL', 'in_stock', 'low_stock', 'reorder', 'overstock', 'out_of_stock'].map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSelectedStatus(s)}
                style={[styles.sheetChip, { backgroundColor: selectedStatus === s ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: selectedStatus === s ? '#ffffff' : theme.textSecondary }}>
                  {s.replace(/_/g, ' ').toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {availableGroups.length > 0 && (
            <>
              <Text style={[styles.sheetLbl, { color: theme.textMuted, marginTop: 12 }]}>Stock Group</Text>
              <View style={styles.chipWrap}>
                {['ALL', ...availableGroups.slice(0, 12)].map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setSelectedGroup(g)}
                    style={[styles.sheetChip, { backgroundColor: selectedGroup === g ? Brand.orange : theme.card, borderColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: selectedGroup === g ? '#ffffff' : theme.textSecondary }}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {availableGodowns.length > 0 && (
            <>
              <Text style={[styles.sheetLbl, { color: theme.textMuted, marginTop: 12 }]}>Godown</Text>
              <View style={styles.chipWrap}>
                {['ALL', ...availableGodowns.slice(0, 10)].map((gd) => (
                  <TouchableOpacity
                    key={gd}
                    onPress={() => setSelectedGodown(gd)}
                    style={[styles.sheetChip, { backgroundColor: selectedGodown === gd ? Brand.orange : theme.card, borderColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: selectedGodown === gd ? '#ffffff' : theme.textSecondary }}>
                      {gd}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </TallyBottomSheet>

        <StockProduct360Modal
          visible={!!selectedItemId}
          itemId={selectedItemId}
          companyName={selectedCompany || undefined}
          apiUrl={apiUrl || ''}
          token={token}
          onClose={() => setSelectedItemId(null)}
        />
      </SafeAreaView>
    );
  }

  const rankingList =
    overviewDim === 'purchase'
      ? overview?.topPurchaseRanking || []
      : overviewDim === 'sales'
        ? overview?.topSalesRanking || []
        : overview?.topStockRanking || [];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              if (viewMode === 'overview') fetchOverview(true);
              else if (viewMode === 'fsnd-aging') fetchFsnd();
              else if (viewMode === 'abc-profit') fetchAbc();
              else fetchReorder();
            }}
            tintColor={Brand.orange}
          />
        }
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {topChrome}

        {isLoading && !overview ? (
          <View style={{ paddingVertical: 50, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : viewMode === 'overview' && overview ? (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            {/* Insights Banner */}
            {(overview.insights || []).length > 0 && (
              <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.secTitle, { color: theme.text }]}>AI Inventory Insights</Text>
                {overview.insights.map((ins) => (
                  <View key={ins.id} style={[styles.insightRow, { backgroundColor: theme.surface }]}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                      {ins.title} · {ins.metric}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{ins.description}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Top 10 Dimension Ranking */}
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Top 10 Stock Leaderboard</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['stock', 'purchase', 'sales'] as const).map((dim) => (
                  <TouchableOpacity
                    key={dim}
                    onPress={() => setOverviewDim(dim)}
                    style={[
                      styles.dimPill,
                      {
                        backgroundColor: overviewDim === dim ? Brand.orange : theme.surface,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: overviewDim === dim ? '#ffffff' : theme.textSecondary }}>
                      {dim === 'stock' ? 'Stock Valuation' : dim === 'purchase' ? 'Purchases' : 'Sales'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {rankingList.slice(0, 10).map((r, i) => {
                const maxV = Math.max(1, ...rankingList.map((x) => Number(x.value || 0)));
                return (
                  <TouchableOpacity
                    key={`${r.name}-${i}`}
                    onPress={() => setSelectedItemId(r.id || r.sku || r.name)}
                    style={{ gap: 4 }}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, flex: 1 }} numberOfLines={1}>
                        #{i + 1} {r.name}
                      </Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                        {formatInrCompact(r.value)}
                      </Text>
                    </View>
                    <TallyProgressBar pct={(Number(r.value || 0) / maxV) * 100} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Category & Godown Allocation */}
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Category Allocation (Tap to filter Register)</Text>
              {(overview.categoryDistribution || []).slice(0, 6).map((c) => (
                <TouchableOpacity
                  key={c.category}
                  onPress={() => {
                    setSelectedGroup(c.category);
                    setViewMode('register');
                  }}
                  style={{ gap: 4 }}
                >
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                      {c.category} ({c.itemCount})
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>
                      {formatInrCompact(c.totalValue)} · {Number(c.percentage || 0).toFixed(1)}%
                    </Text>
                  </View>
                  <TallyProgressBar pct={c.percentage} color="#3B82F6" />
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Godown & Warehouse Distribution</Text>
              {(overview.godownDistribution || []).map((g) => (
                <TouchableOpacity
                  key={g.godown}
                  onPress={() => {
                    setSelectedGodown(g.godown);
                    setViewMode('register');
                  }}
                  style={{ gap: 4 }}
                >
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                      {g.godown} ({g.itemCount} items)
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#10B981' }}>
                      {formatInrCompact(g.totalValue)}
                    </Text>
                  </View>
                  <TallyProgressBar pct={g.percentage} color="#10B981" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : viewMode === 'fsnd-aging' && fsndData ? (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>FSND Velocity Classification</Text>
              <View style={styles.grid2}>
                {(
                  [
                    { key: 'fast', info: fsndData.fsndSummary.fast },
                    { key: 'slow', info: fsndData.fsndSummary.slow },
                    { key: 'non_moving', info: fsndData.fsndSummary.nonMoving },
                    { key: 'dead', info: fsndData.fsndSummary.dead },
                  ] as const
                ).map((entry) => {
                  const meta = FSND_META[entry.key];
                  const active = selectedFsnd === entry.key;
                  return (
                    <TouchableOpacity
                      key={entry.key}
                      onPress={() => setSelectedFsnd(active ? 'ALL' : entry.key)}
                      style={[
                        styles.fsndBox,
                        {
                          backgroundColor: active ? `${meta.color}1C` : theme.surface,
                          borderColor: active ? meta.color : theme.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: meta.color }}>
                        {meta.label}
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: theme.text }}>
                        {formatInrCompact(entry.info.value)}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                        {entry.info.count} SKUs · {Number(entry.info.sharePct || 0).toFixed(1)}%
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>6-Bucket Ageing Schedule</Text>
              {(fsndData.ageingSummary || []).map((b) => (
                <View key={b.bucket} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                      {b.bucket} ({b.itemCount})
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: b.isHighRisk ? '#EF4444' : '#10B981' }}>
                      {formatInrCompact(b.value)} ({Number(b.percentage || 0).toFixed(0)}%)
                    </Text>
                  </View>
                  <TallyProgressBar pct={b.percentage} color={b.isHighRisk ? '#EF4444' : '#10B981'} />
                </View>
              ))}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              {[0, 30, 60, 90, 180, 365].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setInactiveMinDays(d)}
                  style={[
                    styles.dimPill,
                    { backgroundColor: inactiveMinDays === d ? Brand.orange : theme.card, borderWidth: 1, borderColor: theme.border },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: inactiveMinDays === d ? '#ffffff' : theme.textSecondary }}>
                    {d === 0 ? 'All Idle' : `>${d}d Idle`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {filteredFsndItems.slice(0, 15).map((item, idx) => (
              <View key={`${item.id}-${idx}`}>{renderStockItemCard({ item })}</View>
            ))}
          </View>
        ) : viewMode === 'abc-profit' && abcData ? (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>ABC Pareto Methodology</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(['stockValue', 'sales', 'profit', 'consumption'] as AbcMethod[]).map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setAbcMethod(m)}
                    style={[
                      styles.dimPill,
                      { backgroundColor: abcMethod === m ? Brand.orange : theme.surface },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: abcMethod === m ? '#ffffff' : theme.textSecondary }}>
                      {m === 'stockValue' ? 'Stock Value' : m.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {abcData.abcSummaries?.[abcMethod] && (
                <View style={{ gap: 8, marginTop: 4 }}>
                  {[
                    { cls: 'Class A', cnt: abcData.abcSummaries[abcMethod].aItems, val: abcData.abcSummaries[abcMethod].aValue, pct: abcData.abcSummaries[abcMethod].aPct, col: '#10B981' },
                    { cls: 'Class B', cnt: abcData.abcSummaries[abcMethod].bItems, val: abcData.abcSummaries[abcMethod].bValue, pct: abcData.abcSummaries[abcMethod].bPct, col: '#F59E0B' },
                    { cls: 'Class C', cnt: abcData.abcSummaries[abcMethod].cItems, val: abcData.abcSummaries[abcMethod].cValue, pct: abcData.abcSummaries[abcMethod].cPct, col: '#64748B' },
                  ].map((row) => (
                    <View key={row.cls} style={{ gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                          {row.cls} ({row.cnt} SKUs)
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: row.col }}>
                          {formatInrCompact(row.val)} · {Number(row.pct || 0).toFixed(1)}%
                        </Text>
                      </View>
                      <TallyProgressBar pct={row.pct} color={row.col} />
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Profitability Rankings</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {[
                  { key: 'highestRevenue', label: 'Top Revenue' },
                  { key: 'highestGrossProfit', label: 'Top Profit' },
                  { key: 'highestMargin', label: 'Highest Margin' },
                  { key: 'lowestMargin', label: 'Margin Alerts' },
                ].map((pt) => (
                  <TouchableOpacity
                    key={pt.key}
                    onPress={() => setProfitTab(pt.key as any)}
                    style={[
                      styles.dimPill,
                      { backgroundColor: profitTab === pt.key ? Brand.orange : theme.surface },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: profitTab === pt.key ? '#ffffff' : theme.textSecondary }}>
                      {pt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {(abcData.profitabilityRanking?.[profitTab] || []).slice(0, 12).map((item, idx) => (
                <TouchableOpacity
                  key={`${item.id}-${idx}`}
                  onPress={() => setSelectedItemId(item.id || item.sku)}
                  style={[styles.topRow, { borderBottomColor: theme.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      Sales {formatInrCompact(item.netSales)} · Profit {formatInrCompact(item.grossProfit)}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: item.grossMarginPct >= 0 ? '#10B981' : '#EF4444' }}>
                    {Number(item.grossMarginPct || 0).toFixed(1)}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : viewMode === 'reorder-risk' && reorderData ? (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>
                Inventory Health Index ({reorderData.healthScore}/100)
              </Text>
              {[
                { label: 'Dead Stock Control', val: reorderData.healthBreakdown.deadStockScore, max: 30 },
                { label: 'Turnover Velocity', val: reorderData.healthBreakdown.turnoverVelocityScore, max: 25 },
                { label: 'Stockout Buffer', val: reorderData.healthBreakdown.stockoutBufferScore, max: 20 },
                { label: 'Capital Efficiency', val: reorderData.healthBreakdown.capitalEfficiencyScore, max: 15 },
                { label: 'Ageing Health', val: reorderData.healthBreakdown.ageingHealthScore, max: 10 },
              ].map((hb) => (
                <View key={hb.label} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text }}>{hb.label}</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>
                      {hb.val}/{hb.max}
                    </Text>
                  </View>
                  <TallyProgressBar pct={(hb.val / hb.max) * 100} />
                </View>
              ))}
            </View>

            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>
                Reorder Point Alerts ({reorderData.reorderAlerts.length}) · Est {formatInrCompact(reorderData.recommendedOrdersTotal)}
              </Text>
              {(reorderData.reorderAlerts || []).length === 0 ? (
                <Text style={{ fontSize: 12, color: theme.textMuted }}>All stock items above reorder point.</Text>
              ) : (
                reorderData.reorderAlerts.map((a, i) => (
                  <TouchableOpacity
                    key={`${a.id}-${i}`}
                    onPress={() => setSelectedItemId(a.id || a.sku)}
                    style={[styles.topRow, { borderBottomColor: theme.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                        {a.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        Stock {a.currentStock} / ROP {a.reorderPoint} {a.uom} · {a.supplierName} ({a.leadTimeDays}d)
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '900', color: a.urgency === 'critical' ? '#EF4444' : '#F59E0B' }}>
                        Order {a.suggestedOrderQty}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                        {formatInrCompact(a.estimatedOrderCost)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>

            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>Predictive Demand Runway</Text>
              {(reorderData.forecasts || []).slice(0, 12).map((f, i) => (
                <TouchableOpacity
                  key={`${f.id}-${i}`}
                  onPress={() => setSelectedItemId(f.id || f.sku)}
                  style={[styles.topRow, { borderBottomColor: theme.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                      {f.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      Stock {f.currentStock} {f.uom} · 30d Need: {f.forecast30d} · 90d: {f.forecast90d}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: f.daysRemaining <= 15 ? '#EF4444' : '#10B981' }}>
                    {f.daysRemaining}d left
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <StockProduct360Modal
        visible={!!selectedItemId}
        itemId={selectedItemId}
        companyName={selectedCompany || undefined}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setSelectedItemId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchRow: { flexDirection: 'row', paddingHorizontal: 14, gap: 8, marginBottom: 6 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 11 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  itemCard: { marginHorizontal: 14, marginBottom: 9, borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  secTitle: { fontSize: 14, fontWeight: '800' },
  insightRow: { borderRadius: 10, padding: 10, gap: 3 },
  dimPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fsndBox: { width: '48.5%', borderRadius: 12, borderWidth: 1, padding: 10, gap: 2 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  sheetLbl: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  sheetChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  applyBtn: { height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
