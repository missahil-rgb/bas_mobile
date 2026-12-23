// Breadcrumb: bas_mobile/src/app/admin/tally-vouchers.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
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
import { Brand } from '../../constants/theme';
import { connectSocket } from '../../utils/socketClient';
import { csvEscape, exportCsvFile, formatCsvDate } from '../../utils/csvExportHelper';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyBottomSheet,
  TallyDateRangeBar,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  formatDateIn,
  formatInrCompact,
  formatInrFull,
} from '../../components/admin/tally-suite';
import { tallySyncService } from '../../components/admin/tally-sync/tallySyncService';
import { gpSheetService } from '../../components/admin/gp-sheet/gpSheetService';
import {
  TallyCompleteVoucherItem,
  TallyCompleteVouchersSyncResponse,
  TallyVoucherSortField,
} from '../../components/admin/tally-sync/tallySyncTypes';
import { TallyVoucherCompleteDetailModal } from '../../components/admin/tally-sync/TallySyncDetailModals';

export default function AdminTallyVouchersSyncScreen() {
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
  const [syncData, setSyncData] = useState<TallyCompleteVouchersSyncResponse | null>(null);
  const [rows, setRows] = useState<TallyCompleteVoucherItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [voucherTypeFilter, setVoucherTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'OPTIONAL' | 'CANCELLED'>('ALL');
  const [sortBy, setSortBy] = useState<TallyVoucherSortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<TallyCompleteVoucherItem | null>(null);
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
          .lookupSnapshot<TallyCompleteVouchersSyncResponse>(apiUrl, token, {
            pageType: 'TALLY_VOUCHERS',
            profileId: pid,
            companyName: comp,
            dataSource: 'DATABASE',
          })
          .catch(() => null);

        let res = (snap?.found && (snap.snapshot?.payload || snap.snapshot?.result || snap.snapshot)) as
          | TallyCompleteVouchersSyncResponse
          | undefined;

        if (!res || !res.summary) {
          res = await tallySyncService.syncVouchers(apiUrl, token, {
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
        // summary KPIs are optional if paged query succeeds
      }
    },
    [apiUrl, token, canView]
  );

  const fetchVouchersBatch = useCallback(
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
        const res = await tallySyncService.fetchVouchersPage(apiUrl, token, {
          profileId: pid,
          companyName: comp,
          periodMode: fromDate && toDate ? 'CUSTOM' : 'FY',
          year: 'ALL',
          month: 'ALL',
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          voucherType: voucherTypeFilter === 'ALL' ? undefined : voucherTypeFilter,
          statusFilter,
          search: debouncedSearch || undefined,
          page: targetPage,
          pageSize: PAGE_SIZE,
          sortBy,
          sortDir,
        });

        if (reqId !== pageReqSeqRef.current) return;
        const incoming = res.vouchers || [];
        setRows((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((v) => v.guid || `${v.voucherType}-${v.voucherNumber}-${v.date}`));
          return [
            ...prev,
            ...incoming.filter((v) => !seen.has(v.guid || `${v.voucherType}-${v.voucherNumber}-${v.date}`)),
          ];
        });
        setPage(res.pagination?.page || targetPage);
        setTotalItems(res.pagination?.totalItems ?? incoming.length);
        setTotalPages(res.pagination?.totalPages || 1);
      } catch (err: any) {
        if (reqId === pageReqSeqRef.current && !append) {
          Alert.alert('Load Error', err?.message || 'Failed to load Tally Vouchers.');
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
    [
      apiUrl,
      token,
      canView,
      profileId,
      selectedCompany,
      fromDate,
      toDate,
      voucherTypeFilter,
      statusFilter,
      debouncedSearch,
      sortBy,
      sortDir,
    ]
  );

  const reloadAll = useCallback(
    async (pid: string, comp: string) => {
      await Promise.all([loadSummaryMeta(pid, comp), fetchVouchersBatch(1, false, pid, comp)]);
    },
    [loadSummaryMeta, fetchVouchersBatch]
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

  // Load summary once per company and always load latest 20 items (page 1) on company/filter/search/sort changes
  useEffect(() => {
    if (!apiUrl || !token || !profileId || !selectedCompany || !canView) return;
    const companyKey = `${profileId}:${selectedCompany}`;
    if (lastSummaryKeyRef.current !== companyKey) {
      lastSummaryKeyRef.current = companyKey;
      loadSummaryMeta(profileId, selectedCompany);
    }
    fetchVouchersBatch(1, false);
  }, [apiUrl, token, canView, profileId, selectedCompany, loadSummaryMeta, fetchVouchersBatch]);

  const handleLoadMore = useCallback(() => {
    if (isLoading || isRefreshing || isLoadingMore || isFetchingMoreRef.current) return;
    if (page >= totalPages) return;
    fetchVouchersBatch(page + 1, true);
  }, [isLoading, isRefreshing, isLoadingMore, page, totalPages, fetchVouchersBatch]);

  const reloadRef = useRef(reloadAll);
  reloadRef.current = reloadAll;

  useEffect(() => {
    if (!token || !apiUrl || !canView) return;
    const socket = connectSocket(token, apiUrl);
    const onDelta = (payload: any) => {
      if (Array.isArray(payload?.vouchers)) {
        const guids = payload.vouchers.map((v: any) => v.guid).filter(Boolean);
        setHighlightedGuids(guids);
        setTimeout(() => setHighlightedGuids([]), 8000);
        if (profileId && selectedCompany) reloadRef.current(profileId, selectedCompany);
      }
    };
    const onChange = (p: any) => {
      const t = String(p?.tableName || '').toLowerCase();
      if (['trn_voucher', 'trn_accounting'].includes(t) && profileId && selectedCompany) {
        reloadRef.current(profileId, selectedCompany);
      }
    };
    socket.on('tally:vouchers-delta', onDelta);
    socket.on('tally:data-changed', onChange);
    return () => {
      socket.off('tally:vouchers-delta', onDelta);
      socket.off('tally:data-changed', onChange);
    };
  }, [token, apiUrl, canView, profileId, selectedCompany]);

  const handleSyncLive = async () => {
    if (!apiUrl || !token || !profileId || !selectedCompany) return;
    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await tallySyncService.syncVouchers(apiUrl, token, {
        profileId,
        companyName: selectedCompany,
        dataSource: 'AUTO',
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setSyncData(res);
      await fetchVouchersBatch(1, false);
      Alert.alert('Synced', `Loaded ${res.summary?.totalVouchers || 0} vouchers (${res.dataSourceUsed}).`);
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync vouchers.');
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
      const out = await tallySyncService.importVouchersJsonFile(
        apiUrl,
        token,
        res.assets[0].uri,
        profileId,
        selectedCompany || undefined
      );
      setSyncData(out);
      await fetchVouchersBatch(1, false);
      Alert.alert('JSON Imported', `Imported ${out.summary?.totalVouchers || 0} vouchers.`);
    } catch (err: any) {
      Alert.alert('Import Error', err?.message || 'Failed to import Tally Vouchers JSON.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteAll = () => {
    if (!apiUrl || !token || !selectedCompany) return;
    Alert.alert(
      'Delete All Vouchers?',
      `Delete all synced vouchers for "${selectedCompany}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await tallySyncService.deleteAllVouchers(apiUrl, token, selectedCompany, profileId);
            Alert.alert('Deleted', res.message || `Deleted ${res.deletedCount} vouchers.`);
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
        'Date', 'Voucher Type', 'Voucher No', 'Reference', 'Party Ledger',
        'Party GSTIN', 'Amount', 'Status', 'Narration', 'GUID',
      ];
      const lines = [
        headers.map(csvEscape).join(','),
        ...rows.map((v) =>
          [
            csvEscape(formatCsvDate(v.date)),
            csvEscape(v.voucherType),
            csvEscape(v.voucherNumber),
            csvEscape(v.reference),
            csvEscape(v.partyLedgerName),
            csvEscape(v.partyGstin),
            csvEscape(v.amount),
            csvEscape(v.isCanceled ? 'CANCELLED' : v.isOptional ? 'OPTIONAL' : 'ACTIVE'),
            csvEscape(v.narration),
            csvEscape(v.guid),
          ].join(',')
        ),
      ];
      await exportCsvFile({
        csvContent: lines.join('\n'),
        fileName: `tally_vouchers_${selectedCompany.replace(/\W+/g, '_')}.csv`,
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
        keyExtractor={(item, idx) => String(item.guid || `${item.voucherNumber}-${idx}`)}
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
              title="Tally Vouchers (All)"
              subtitle={syncData ? `${syncData.dataSourceUsed} · ${totalItems} Vouchers` : undefined}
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

            <TallyDateRangeBar
              fromDate={fromDate}
              toDate={toDate}
              label={fromDate && toDate ? 'Custom' : 'All Dates'}
              onApply={(f, t) => {
                setFromDate(f);
                setToDate(t);
                setPage(1);
              }}
            />

            {sum && (
              <View style={{ paddingHorizontal: 14 }}>
                <TallyKpiGrid
                  items={[
                    { title: 'Total Vouchers', value: String(sum.totalVouchers), subtitle: `${sum.activeCount} active`, tone: 'gold', icon: 'file-text' },
                    { title: 'Total Value', value: formatInrCompact(sum.totalAmount), tone: 'emerald', icon: 'trending-up' },
                    { title: 'Invoices & Inv', value: String(sum.invoiceCount), subtitle: `${sum.inventoryVoucherCount} inventory`, tone: 'blue', icon: 'box' },
                    { title: 'Cancelled / Opt', value: `${sum.canceledCount} / ${sum.optionalCount}`, tone: 'rose', icon: 'slash' },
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
                placeholder="Search voucher no, party, item, narration..."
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
                  Showing {rows.length} of {totalItems} vouchers
                </Text>
                <Text style={[styles.listMetaText, { color: theme.textMuted }]}>
                  20 per scroll · {sortBy} ({sortDir === 'desc' ? 'Latest First' : 'Oldest First'})
                </Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isHl = highlightedGuids.includes(item.guid);
          const billsCount = (item.ledgerEntries || []).reduce((s, e) => s + (e.billAllocations?.length || 0), 0);
          const bankCount = (item.ledgerEntries || []).reduce((s, e) => s + (e.bankAllocations?.length || 0), 0);
          return (
            <TouchableOpacity
              onPress={() => setSelectedVoucher(item)}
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
                    {item.voucherType} #{item.voucherNumber || '—'} · {item.partyLedgerName || 'Cash/Self'}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                    {formatDateIn(item.date)}
                    {item.partyGstin ? ` · ${item.partyGstin}` : ''}
                    {item.isCanceled ? ' · CANCELLED' : item.isOptional ? ' · OPTIONAL' : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '900', color: Brand.orange }}>
                  {formatInrFull(item.amount)}
                </Text>
              </View>
              <Text style={{ fontSize: 10.5, color: theme.textMuted, marginTop: 4 }}>
                {item.ledgerEntries?.length || 0} Ledgers · {item.inventoryEntries?.length || 0} Items · {billsCount} Bills · {bankCount} Bank
              </Text>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={{ paddingVertical: 50, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Brand.orange} />
            </View>
          ) : (
            <TallyEmptyState title="No Vouchers Found" actionLabel="Sync Vouchers" onAction={handleSyncLive} />
          )
        }
        ListFooterComponent={
          <View style={styles.footerLoader}>
            {isLoadingMore ? (
              <View style={styles.footerRow}>
                <ActivityIndicator size="small" color={Brand.orange} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textMuted }}>
                  Loading 20 more vouchers...
                </Text>
              </View>
            ) : rows.length > 0 ? (
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                {page < totalPages
                  ? `Showing ${rows.length} of ${totalItems} · Scroll for next 20`
                  : `All ${rows.length} vouchers loaded`}
              </Text>
            ) : null}
          </View>
        }
      />

      <TallyBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sort Vouchers"
        headerRight={
          <TouchableOpacity
            onPress={() => {
              setFromDate('');
              setToDate('');
              setVoucherTypeFilter('ALL');
              setStatusFilter('ALL');
              setSortBy('date');
              setSortDir('desc');
              setPage(1);
              setFilterSheetOpen(false);
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#EF4444' }}>Reset</Text>
          </TouchableOpacity>
        }
      >
        <View style={{ gap: 12, paddingBottom: 18 }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>STATUS</Text>
          <View style={styles.chipWrap}>
            {(['ALL', 'ACTIVE', 'OPTIONAL', 'CANCELLED'] as const).map((st) => (
              <TouchableOpacity
                key={st}
                onPress={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: statusFilter === st ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: statusFilter === st ? '#ffffff' : theme.textSecondary }}>
                  {st}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>VOUCHER TYPE</Text>
          <View style={styles.chipWrap}>
            {['ALL', ...Object.keys(sum?.voucherTypeCounts || {})].map((vt) => (
              <TouchableOpacity
                key={vt}
                onPress={() => {
                  setVoucherTypeFilter(vt);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: voucherTypeFilter === vt ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: voucherTypeFilter === vt ? '#ffffff' : theme.textSecondary }}>
                  {vt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>ORDER</Text>
          <View style={styles.chipWrap}>
            {(['desc', 'asc'] as const).map((dir) => (
              <TouchableOpacity
                key={dir}
                onPress={() => {
                  setSortDir(dir);
                  setPage(1);
                }}
                style={[styles.chip, { backgroundColor: sortDir === dir ? Brand.orange : theme.card, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: sortDir === dir ? '#ffffff' : theme.textSecondary }}>
                  {dir === 'desc' ? 'Latest First (Desc)' : 'Oldest First (Asc)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>SORT BY</Text>
          <View style={styles.chipWrap}>
            {(['date', 'voucherType', 'voucherNumber', 'partyLedgerName', 'amount'] as TallyVoucherSortField[]).map((f) => (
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
        </View>
      </TallyBottomSheet>

      <TallyVoucherCompleteDetailModal
        visible={!!selectedVoucher}
        voucher={selectedVoucher}
        onClose={() => setSelectedVoucher(null)}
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
