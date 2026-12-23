// Breadcrumb: bas_mobile/src/app/admin/tally-ledgers.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { connectSocket } from '../../utils/socketClient';
import { csvEscape, exportCsvFile } from '../../utils/csvExportHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  formatInrCompact,
  formatInrFull,
} from '../../components/admin/tally-suite';
import { tallySyncService } from '../../components/admin/tally-sync/tallySyncService';
import { gpSheetService } from '../../components/admin/gp-sheet/gpSheetService';
import {
  TallyCompleteLedgerItem,
  TallyCompleteLedgersSyncResponse,
  TallyLedgerSortField,
} from '../../components/admin/tally-sync/tallySyncTypes';
import { TallyLedgerDetailModal } from '../../components/admin/tally-sync/TallySyncDetailModals';

export default function AdminTallyLedgersSyncScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView =
    portal === 'client' ||
    hasCapability('view_finance_gst_audit') ||
    hasCapability('view_2a_vs_tally') ||
    hasCapability('view_2b_vs_tally') ||
    hasCapability('view_3b_vs_tally');

  const [profileId, setProfileId] = useState('');
  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [openCompanies, setOpenCompanies] = useState<string[]>([]);
  const [syncData, setSyncData] = useState<TallyCompleteLedgersSyncResponse | null>(null);
  const [rows, setRows] = useState<TallyCompleteLedgerItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [activeOnly, setActiveOnly] = useState(false);
  const [sortBy, setSortBy] = useState<TallyLedgerSortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedLedger, setSelectedLedger] = useState<TallyCompleteLedgerItem | null>(null);
  const [highlightedGuids, setHighlightedGuids] = useState<string[]>([]);

  const PAGE_SIZE = 20;
  const pageReqSeqRef = useRef(0);
  const isFetchingMoreRef = useRef(false);
  const lastSummaryKeyRef = useRef('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 280);
    return () => clearTimeout(t);
  }, [search]);

  const loadSummaryMeta = useCallback(
    async (pid: string, comp: string) => {
      if (!apiUrl || !token || !pid || !comp || !canView) return;
      try {
        const snap = await tallySyncService
          .lookupSnapshot<TallyCompleteLedgersSyncResponse>(apiUrl, token, {
            pageType: 'TALLY_LEDGERS',
            profileId: pid,
            companyName: comp,
            dataSource: 'DATABASE',
          })
          .catch(() => null);

        let res = (snap?.found && (snap.snapshot?.payload || snap.snapshot?.result || snap.snapshot)) as
          | TallyCompleteLedgersSyncResponse
          | undefined;

        if (!res || !res.summary) {
          res = await tallySyncService.syncLedgers(apiUrl, token, {
            profileId: pid,
            companyName: comp,
            dataSource: 'DATABASE',
          });
        }
        if (res.openCompanies?.length) {
          setOpenCompanies(res.openCompanies);
          setCompanies((prev) => Array.from(new Set([...prev, ...res.openCompanies!])));
        }
        setSyncData(res);
      } catch {
        // summary cards remain optional if paged query succeeds
      }
    },
    [apiUrl, token, canView]
  );

  const fetchLedgersBatch = useCallback(
    async (targetPage: number, append: boolean, pidOverride?: string, compOverride?: string) => {
      const pid = pidOverride ?? profileId;
      const comp = compOverride ?? selectedCompany;
      if (!apiUrl || !token || !pid || !comp || !canView) return;

      const reqId = ++pageReqSeqRef.current;
      if (append) {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await tallySyncService.fetchLedgersPage(apiUrl, token, {
          profileId: pid,
          companyName: comp,
          group: groupFilter === 'ALL' ? undefined : groupFilter,
          activeOnly,
          search: debouncedSearch || undefined,
          page: targetPage,
          pageSize: PAGE_SIZE,
          sortBy,
          sortDir,
        });

        if (reqId !== pageReqSeqRef.current) return;
        const incoming = res.ledgers || [];
        setRows((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((r) => r.guid || r.name));
          return [...prev, ...incoming.filter((item) => !seen.has(item.guid || item.name))];
        });
        setPage(res.pagination?.page || targetPage);
        setTotalItems(res.pagination?.totalItems ?? incoming.length);
        setTotalPages(res.pagination?.totalPages || 1);
      } catch (err: any) {
        if (reqId === pageReqSeqRef.current && !append) {
          Alert.alert('Load Error', err?.message || 'Failed to load Tally Ledgers.');
        }
      } finally {
        if (append) {
          isFetchingMoreRef.current = false;
          setIsLoadingMore(false);
        } else if (reqId === pageReqSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [apiUrl, token, canView, profileId, selectedCompany, groupFilter, activeOnly, debouncedSearch, sortBy, sortDir]
  );

  const reloadAll = useCallback(
    async (pid: string, comp: string) => {
      await Promise.all([loadSummaryMeta(pid, comp), fetchLedgersBatch(1, false, pid, comp)]);
    },
    [loadSummaryMeta, fetchLedgersBatch]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    tallySyncService
      .getContext(apiUrl, token)
      .then(async (ctx) => {
        const pid = ctx.gstProfiles?.[0]?.id || 'default';
        setProfileId(pid);
        const ts = ctx.tallyStatus;
        const openComps = ts?.openCompanies || ctx.openCompanies || [];
        setOpenCompanies(openComps);
        let comps = Array.from(
          new Set([
            ...(ts?.allCompanies || []),
            ...(ts?.dbCompanies?.map((d) => d.companyName) || []),
            ...(ctx.dbCompanies?.map((d) => d.companyName) || []),
            ...(ctx.companies || []),
            ...openComps,
          ].filter(Boolean))
        );
        if (comps.length === 0) {
          try {
            const dbComps = await gpSheetService.getCompanies(apiUrl, token);
            comps = Array.from(new Set(dbComps.filter(Boolean)));
          } catch {
            // keep empty if fallback also unavailable
          }
        }
        setCompanies(comps);
        const firstComp =
          (ts?.activeCompany && comps.includes(ts.activeCompany) ? ts.activeCompany : '') ||
          openComps[0] ||
          comps[0] ||
          '';
        setSelectedCompany(firstComp);
        if (!firstComp) setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, [apiUrl, token, canView]);

  // Load summary once per company and always load page 1 (20 items) on company/filter/search/sort changes
  useEffect(() => {
    if (!apiUrl || !token || !profileId || !selectedCompany || !canView) return;
    const companyKey = `${profileId}:${selectedCompany}`;
    if (lastSummaryKeyRef.current !== companyKey) {
      lastSummaryKeyRef.current = companyKey;
      loadSummaryMeta(profileId, selectedCompany);
    }
    fetchLedgersBatch(1, false);
  }, [apiUrl, token, canView, profileId, selectedCompany, loadSummaryMeta, fetchLedgersBatch]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isFetchingMoreRef.current) return;
    if (page >= totalPages) return;
    fetchLedgersBatch(page + 1, true);
  }, [isLoading, isRefreshing, isLoadingMore, page, totalPages, fetchLedgersBatch]);

  // Socket real-time delta
  const reloadRef = useRef(reloadAll);
  reloadRef.current = reloadAll;

  useEffect(() => {
    if (!token || !apiUrl || !canView) return;
    const socket = connectSocket(token, apiUrl);
    const onDelta = (payload: any) => {
      if (Array.isArray(payload?.ledgers)) {
        const guids = payload.ledgers.map((l: any) => l.guid).filter(Boolean);
        setHighlightedGuids(guids);
        setTimeout(() => setHighlightedGuids([]), 8000);
        if (profileId && selectedCompany) reloadRef.current(profileId, selectedCompany);
      }
    };
    const onChange = (p: any) => {
      const t = String(p?.tableName || '').toLowerCase();
      if (['mst_ledger', 'trn_voucher', 'trn_accounting'].includes(t) && profileId && selectedCompany) {
        reloadRef.current(profileId, selectedCompany);
      }
    };
    socket.on('tally:ledgers-delta', onDelta);
    socket.on('tally:data-changed', onChange);
    return () => {
      socket.off('tally:ledgers-delta', onDelta);
      socket.off('tally:data-changed', onChange);
    };
  }, [token, apiUrl, canView, profileId, selectedCompany]);

  const handleSyncLive = async () => {
    if (!apiUrl || !token || !profileId || !selectedCompany) return;
    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await tallySyncService.syncLedgers(apiUrl, token, {
        profileId,
        companyName: selectedCompany,
        dataSource: 'AUTO',
      });
      setSyncData(res);
      await fetchLedgersBatch(1, false);
      Alert.alert('Synced', `Loaded ${res.summary?.totalLedgers || 0} ledgers (${res.dataSourceUsed}).`);
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync ledgers.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUploadJson = async () => {
    if (!apiUrl || !token || !profileId) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      setIsSyncing(true);
      const out = await tallySyncService.importLedgersJsonFile(
        apiUrl,
        token,
        res.assets[0].uri,
        profileId,
        selectedCompany || undefined
      );
      setSyncData(out);
      await fetchLedgersBatch(1, false);
      Alert.alert('JSON Imported', `Imported ${out.summary?.totalLedgers || 0} ledgers.`);
    } catch (err: any) {
      Alert.alert('Import Error', err?.message || 'Failed to import Tally JSON.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteAll = () => {
    if (!apiUrl || !token || !selectedCompany) return;
    Alert.alert(
      'Delete All Ledgers?',
      `Delete all synced ledgers for "${selectedCompany}" from the database?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await tallySyncService.deleteAllLedgers(apiUrl, token, selectedCompany, profileId);
            Alert.alert('Deleted', res.message || `Deleted ${res.deletedCount} ledgers.`);
            reloadAll(profileId, selectedCompany);
          },
        },
      ]
    );
  };

  const handleExport = async () => {
    if (rows.length === 0) return;
    hapticFeedback.selection();
    setIsExporting(true);
    try {
      const headers = [
        'Ledger Name', 'Parent Group', 'Opening Bal', 'Total Debit',
        'Total Credit', 'Closing Bal', 'Vouchers', 'GSTIN', 'PAN', 'State',
      ];
      const lines = [
        headers.map(csvEscape).join(','),
        ...rows.map((l) =>
          [
            csvEscape(l.name), csvEscape(l.parent), csvEscape(l.openingBalance),
            csvEscape(l.periodDebit), csvEscape(l.periodCredit), csvEscape(l.closingBalance),
            csvEscape(l.voucherCount), csvEscape(l.gstin), csvEscape(l.pan), csvEscape(l.state),
          ].join(',')
        ),
      ];
      await exportCsvFile({
        csvContent: lines.join('\n'),
        fileName: `tally_ledgers_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_finance_gst_audit" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const sum = syncData?.summary;

  const isSelectedCompanyLive = openCompanies.some(
    (c) => c.trim().toLowerCase() === selectedCompany.trim().toLowerCase()
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={rows}
        keyExtractor={(item, idx) => String(item.guid || `${item.name}-${idx}`)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.35}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              reloadAll(profileId, selectedCompany);
            }}
            tintColor={Brand.orange}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <TallyHeaderBar
              title="Tally Ledgers (Sync)"
              subtitle={syncData ? `${syncData.dataSourceUsed} · ${totalItems} Ledgers` : undefined}
              companies={companies}
              selectedCompany={selectedCompany}
              isAgentOnline={isSelectedCompanyLive ? true : openCompanies.length > 0 ? true : undefined}
              onSelectCompany={(c) => {
                setSelectedCompany(c);
                setRows([]);
                setPage(1);
              }}
              isSyncing={isSyncing}
              onSync={handleSyncLive}
              isExporting={isExporting}
              onExport={handleExport}
              extraAction={
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={handleUploadJson}
                    style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <Feather name="upload" size={15} color={Brand.orange} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleDeleteAll}
                    style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <Feather name="trash-2" size={15} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              }
              onBack={() => router.back()}
            />

            {sum && (
              <View style={{ paddingHorizontal: 14 }}>
                <TallyKpiGrid
                  items={[
                    { title: 'Total Ledgers', value: String(sum.totalLedgers), subtitle: `${sum.activeInPeriodCount} active`, tone: 'gold', icon: 'book-open' },
                    { title: 'Debit Turnover', value: formatInrCompact(sum.totalPeriodDebit), tone: 'blue', icon: 'arrow-up-right' },
                    { title: 'Credit Turnover', value: formatInrCompact(sum.totalPeriodCredit), tone: 'emerald', icon: 'arrow-down-left' },
                    { title: 'Closing Dr / Cr', value: `${formatInrCompact(sum.totalClosingDr)}`, subtitle: `Cr: ${formatInrCompact(sum.totalClosingCr)}`, tone: 'purple', icon: 'layers' },
                  ]}
                />
              </View>
            )}

            <View style={styles.searchRow}>
              <TextInput
                value={search}
                onChangeText={(t) => {
                  setSearch(t);
                  setPage(1);
                }}
                placeholder="Search ledger, group, GSTIN, PAN, amount..."
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <TouchableOpacity
                onPress={() => setFilterSheetOpen(true)}
                style={[styles.filterBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <Feather name="sliders" size={15} color={Brand.orange} />
              </TouchableOpacity>
            </View>

            {rows.length > 0 && (
              <View style={styles.listMetaRow}>
                <Text style={[styles.listMetaText, { color: theme.textMuted }]}>
                  Showing {rows.length} of {totalItems} ledgers
                </Text>
                <Text style={[styles.listMetaText, { color: theme.textMuted }]}>
                  20 per scroll · {sortBy} ({sortDir.toUpperCase()})
                </Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isHl = highlightedGuids.includes(item.guid);
          return (
            <TouchableOpacity
              onPress={() => setSelectedLedger(item)}
              style={[
                styles.rowCard,
                {
                  backgroundColor: theme.card,
                  borderColor: isHl ? '#10B981' : theme.border,
                  borderWidth: isHl ? 1.5 : 1,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                    {item.parent}
                    {item.gstin ? ` · ${item.gstin}` : ''}
                    {` · ${item.voucherCount} txns`}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '900', color: Brand.orange }}>
                    {formatInrFull(Math.abs(item.closingBalance))} {item.closingBalance < 0 ? 'Dr' : 'Cr'}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                    Dr {formatInrCompact(item.periodDebit)} · Cr {formatInrCompact(item.periodCredit)}
                  </Text>
                </View>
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
            <TallyEmptyState title="No Ledgers Found" actionLabel="Sync Ledgers" onAction={handleSyncLive} />
          )
        }
        ListFooterComponent={
          <View style={styles.footerLoader}>
            {isLoadingMore ? (
              <View style={styles.footerRow}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textMuted }}>
                  Loading 20 more ledgers...
                </Text>
              </View>
            ) : rows.length > 0 ? (
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                {page < totalPages
                  ? `Showing ${rows.length} of ${totalItems} · Scroll for next 20`
                  : `All ${rows.length} ledgers loaded`}
              </Text>
            ) : null}
          </View>
        }
      />

      <TallyBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sort Ledgers"
      >
        <View style={{ gap: 12, paddingBottom: 18 }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>Active Ledgers Only</Text>
            <Switch value={activeOnly} onValueChange={setActiveOnly} />
          </View>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>ORDER</Text>
          <View style={styles.chipWrap}>
            {(['asc', 'desc'] as const).map((dir) => (
              <TouchableOpacity
                key={dir}
                onPress={() => {
                  setSortDir(dir);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: sortDir === dir ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: sortDir === dir ? '#ffffff' : theme.textSecondary }}>
                  {dir === 'asc' ? 'Ascending' : 'Descending'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>SORT BY</Text>
          <View style={styles.chipWrap}>
            {(['name', 'closingBalance', 'periodDebit', 'periodCredit', 'voucherCount'] as TallyLedgerSortField[]).map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => {
                  setSortBy(f);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: sortBy === f ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: sortBy === f ? '#ffffff' : theme.textSecondary }}>
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>PARENT GROUP</Text>
          <View style={styles.chipWrap}>
            {['ALL', ...(syncData?.groupBreakdown || []).slice(0, 14).map((g) => g.groupName)].map((grp) => (
              <TouchableOpacity
                key={grp}
                onPress={() => {
                  setGroupFilter(grp);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: groupFilter === grp ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: groupFilter === grp ? '#ffffff' : theme.textSecondary }}>
                  {grp}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </TallyBottomSheet>

      <TallyLedgerDetailModal
        visible={!!selectedLedger}
        ledger={selectedLedger}
        onClose={() => setSelectedLedger(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', paddingHorizontal: 14, gap: 8, marginBottom: 2 },
  searchInput: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  filterBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  listMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 4 },
  listMetaText: { fontSize: 11, fontWeight: '600' },
  rowCard: { marginHorizontal: 14, marginBottom: 8, borderRadius: 13, padding: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLoader: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16, paddingBottom: 104 },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, borderWidth: 1 },
});
