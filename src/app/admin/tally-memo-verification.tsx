// Breadcrumb: bas_mobile/src/app/admin/tally-memo-verification.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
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
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import {
  TallyAccessDenied,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  TallySegmentedTabs,
  formatDateTimeIn,
  formatInrCompact,
  formatInrFull,
} from '../../components/admin/tally-suite';
import { memoVerifyService } from '../../components/admin/memo-verify/memoVerifyService';
import {
  MemoTallyDashboardResponse,
  MemoTallyVerificationItem,
} from '../../components/admin/memo-verify/memoVerifyTypes';
import {
  MemoBulkVerifyModal,
  MemoRejectModal,
  MemoVerifyActionModal,
  TallyLedgerPickerModal,
} from '../../components/admin/memo-verify/MemoVerifyModals';

export default function AdminMemoTallyVerificationScreen() {
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView =
    hasCapability('list_memos') ||
    hasCapability('view_finance_gst_audit') ||
    hasCapability('view_debtors_recovery') ||
    hasCapability('view_tally_auto_entry') ||
    hasCapability('tally_sync');

  const [mainTab, setMainTab] = useState<'queue' | 'training'>('queue');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'latest' | 'seq_asc' | 'seq_desc'>('latest');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [dashboard, setDashboard] = useState<MemoTallyDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [verifyItem, setVerifyItem] = useState<MemoTallyVerificationItem | null>(null);
  const [rejectItem, setRejectItem] = useState<MemoTallyVerificationItem | null>(null);
  const [mapTargetItem, setMapTargetItem] = useState<MemoTallyVerificationItem | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  // Training Form State
  const [trainMemoLabel, setTrainMemoLabel] = useState('');
  const [trainLedgerName, setTrainLedgerName] = useState('');
  const [trainLedgerGroup, setTrainLedgerGroup] = useState('Sundry Debtors');
  const [trainAllCompanies, setTrainAllCompanies] = useState(false);
  const [trainPickOpen, setTrainPickOpen] = useState(false);
  const [trainSearch, setTrainSearch] = useState('');
  const [savingRule, setSavingRule] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchDash = useCallback(
    async (targetPage = page, forceRefresh = false, silent = false) => {
      if (!apiUrl || !token || !canView) return;
      if (!silent && !dashboard) setIsLoading(true);
      try {
        const res = await memoVerifyService.getDashboard(apiUrl, token, {
          companyName: selectedCompany || undefined,
          status: statusFilter,
          eventType: eventFilter,
          search: debouncedSearch || undefined,
          sortBy,
          page: targetPage,
          limit: 25,
          refresh: forceRefresh ? '1' : undefined,
        });
        setDashboard(res);
        if (!selectedCompany && res.selectedCompany) {
          setSelectedCompany(res.selectedCompany);
        }
      } catch (err: any) {
        if (!silent) Alert.alert('Load Error', err?.message || 'Unable to load queue.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView, selectedCompany, statusFilter, eventFilter, debouncedSearch, sortBy, page]
  );

  useEffect(() => {
    if (canView) fetchDash(page, false, false);
  }, [fetchDash, page, canView]);

  // Real-time Socket.IO 'memo_tally:updated'
  const fetchRef = useRef(fetchDash);
  fetchRef.current = fetchDash;

  useEffect(() => {
    if (!token || !apiUrl || !canView) return;
    const socket = connectSocket(token, apiUrl);
    const onUpdate = () => {
      fetchRef.current(1, true, true);
    };
    socket.on('memo_tally:updated', onUpdate);
    return () => {
      socket.off('memo_tally:updated', onUpdate);
    };
  }, [token, apiUrl, canView]);

  const handleQuickMap = async (item: MemoTallyVerificationItem, ledgerName: string, group?: string | null) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    try {
      const res = await memoVerifyService.mapLedger(apiUrl, token, item.id, {
        companyName: selectedCompany || undefined,
        tallyLedgerName: ledgerName,
        tallyLedgerGroup: group || 'Sundry Debtors',
        applyToMatchingPending: true,
      });
      Alert.alert(
        'Mapped & Trained',
        `Linked "${ledgerName}" (updated ${res.appliedCount} matching pending items).`
      );
      fetchDash(page, true, true);
    } catch (err: any) {
      Alert.alert('Map Failed', err?.message || 'Could not map ledger.');
    }
  };

  const handleReopen = async (id: string) => {
    if (!apiUrl || !token) return;
    try {
      await memoVerifyService.reopenEntry(apiUrl, token, id);
      fetchDash(page, true, true);
    } catch (err: any) {
      Alert.alert('Reopen Error', err?.message || 'Could not reopen item.');
    }
  };

  const handleSaveTrainingRule = async () => {
    if (!apiUrl || !token || !trainMemoLabel.trim() || !trainLedgerName.trim()) {
      Alert.alert('Missing Fields', 'Please enter Memo Party Name and select Target Tally Ledger.');
      return;
    }
    setSavingRule(true);
    try {
      const res = await memoVerifyService.saveTrainingRule(apiUrl, token, {
        companyName: trainAllCompanies ? '*' : selectedCompany || '*',
        memoPartyLabel: trainMemoLabel.trim(),
        tallyLedgerName: trainLedgerName.trim(),
        tallyLedgerGroup: trainLedgerGroup,
        applyToPending: true,
      });
      Alert.alert('Trained', `Rule saved and applied to ${res.appliedCount} pending item(s).`);
      setTrainMemoLabel('');
      setTrainLedgerName('');
      fetchDash(1, true, true);
    } catch (err: any) {
      Alert.alert('Save Error', err?.message || 'Failed to save training rule.');
    } finally {
      setSavingRule(false);
    }
  };

  const filteredRules = useMemo(() => {
    const list = dashboard?.trainingRules || [];
    if (!trainSearch.trim()) return list;
    const q = trainSearch.trim().toLowerCase();
    return list.filter(
      (r) =>
        r.memoPartyLabel.toLowerCase().includes(q) ||
        r.tallyLedgerName.toLowerCase().includes(q)
    );
  }, [dashboard, trainSearch]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="list_memos / tally_sync" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const kpi = dashboard?.kpi;
  const agentOnline = dashboard?.agentStatus?.tallyReachable ?? dashboard?.agentStatus?.agentReachable ?? null;

  const headerSection = (
    <View>
      <TallyHeaderBar
        title="Memo Tally Verify"
        subtitle={
          dashboard?.agentStatus?.tallyReachable
            ? 'Agent Live • Tally Ready'
            : dashboard?.agentStatus?.agentReachable
              ? 'Agent Online • Open Tally'
              : 'Agent Offline'
        }
        companies={dashboard?.companies || []}
        selectedCompany={selectedCompany}
        onSelectCompany={(c) => {
          setSelectedCompany(c);
          setPage(1);
        }}
        isAgentOnline={agentOnline}
        isSyncing={isRefreshing}
        onSync={() => {
          setIsRefreshing(true);
          fetchDash(1, true, true);
        }}
        syncLabel="Refresh"
        extraAction={
          (kpi?.pendingCount || 0) > 0 ? (
            <TouchableOpacity
              onPress={() => setBulkOpen(true)}
              style={[styles.bulkBtn, { backgroundColor: primaryAlpha(0.18), borderColor: Brand.orange }]}
            >
              <Feather name="send" size={12} color={Brand.orange} />
              <Text style={{ fontSize: 11, fontWeight: '800', color: Brand.orange }}>
                Bulk ({selectedIds.length || kpi?.pendingCount})
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
        onBack={() => router.back()}
      />

      <TallySegmentedTabs
        tabs={[
          { key: 'queue', label: 'Queue', badge: kpi?.pendingCount ?? 0, icon: 'check-square' },
          { key: 'training', label: 'Training Rules', badge: dashboard?.matchStats?.trainedRulesCount ?? 0, icon: 'cpu' },
        ]}
        activeTab={mainTab}
        onChange={setMainTab}
      />

      {kpi && (
        <View style={{ paddingHorizontal: 14, paddingBottom: 8 }}>
          <TallyKpiGrid
            items={[
              {
                title: 'Pending Queue',
                value: String(kpi.pendingCount),
                subtitle: `${kpi.pendingNewMemos} memos · ${kpi.pendingClientEdits} edits · ${kpi.pendingCancellations} cancel`,
                tone: kpi.pendingCount > 0 ? 'amber' : 'emerald',
                icon: 'clock',
              },
              {
                title: 'Pending Fees',
                value: formatInrCompact(kpi.pendingFeesTotal),
                subtitle: `In Tally: ${kpi.postedInTallyCount} live`,
                tone: 'gold',
                icon: 'trending-up',
              },
              {
                title: 'Verified',
                value: String(kpi.verifiedCount),
                subtitle: `Rejected: ${kpi.rejectedCount}`,
                tone: 'emerald',
                icon: 'check-circle',
              },
              {
                title: 'Avg Match',
                value: `${dashboard?.matchStats?.avgMatchScore ?? 0}%`,
                subtitle: `${dashboard?.matchStats?.trainedRulesCount ?? 0} trained rules`,
                tone: 'blue',
                icon: 'zap',
              },
            ]}
          />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      {mainTab === 'queue' ? (
        <FlatList
          data={dashboard?.items || []}
          keyExtractor={(item) => item.id}
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                fetchDash(1, true, true);
              }}
              tintColor={Brand.orange}
            />
          }
          ListHeaderComponent={
            <View>
              {headerSection}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
                {(['PENDING', 'ALL', 'VERIFIED', 'REJECTED', 'SUPERSEDED'] as const).map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => {
                      setStatusFilter(st);
                      setPage(1);
                    }}
                    style={[
                      styles.fChip,
                      { backgroundColor: statusFilter === st ? Brand.orange : theme.card, borderColor: theme.border },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: statusFilter === st ? '#ffffff' : theme.textSecondary }}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
                {[
                  { k: 'ALL', l: 'All Events' },
                  { k: 'MEMO_CREATED', l: 'New Memo' },
                  { k: 'CLIENT_EDITED', l: 'Client Edit' },
                  { k: 'MEMO_CANCELLED', l: 'Cancelled' },
                ].map((ev) => (
                  <TouchableOpacity
                    key={ev.k}
                    onPress={() => {
                      setEventFilter(ev.k);
                      setPage(1);
                    }}
                    style={[
                      styles.fChip,
                      { backgroundColor: eventFilter === ev.k ? primaryAlpha(0.18) : theme.card, borderColor: eventFilter === ev.k ? Brand.orange : theme.border },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: eventFilter === ev.k ? Brand.orange : theme.textSecondary }}>
                      {ev.l}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() =>
                    setSortBy((prev) =>
                      prev === 'latest' ? 'seq_asc' : prev === 'seq_asc' ? 'seq_desc' : 'latest'
                    )
                  }
                  style={[styles.fChip, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <Feather name="arrow-up" size={11} color={Brand.orange} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Brand.orange }}>
                    {sortBy === 'latest' ? 'Latest' : sortBy === 'seq_asc' ? 'Seq Asc' : 'Seq Desc'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>

              <View style={{ paddingHorizontal: 14, paddingBottom: 8 }}>
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search memo no, client, ledger..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const isPending = item.verificationStatus === 'PENDING';
            const checked = selectedIds.includes(item.id);
            const bestCandidate = item.topCandidates?.[0];
            return (
              <View style={[styles.itemCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    {isPending && (
                      <TouchableOpacity
                        onPress={() =>
                          setSelectedIds((prev) =>
                            checked ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                          )
                        }
                        style={[
                          styles.checkbox,
                          {
                            borderColor: checked ? Brand.orange : theme.border,
                            backgroundColor: checked ? Brand.orange : 'transparent',
                          },
                        ]}
                      >
                        {checked && <Feather name="check" size={12} color="#ffffff" />}
                      </TouchableOpacity>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }} numberOfLines={1}>
                        {item.memoNo || 'Profile'} · {item.firmName || item.clientName}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {item.eventType} · {item.workType || 'General'} · {item.verificationStatus}
                      </Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 14, fontWeight: '900', color: Brand.orange }}>
                    {formatInrFull(item.tentativeFees)}
                  </Text>
                </View>

                {!!item.tallyError && (
                  <Text style={{ fontSize: 11, color: '#EF4444' }}>Error: {item.tallyError}</Text>
                )}

                {/* Tally Ledger Match Strip */}
                <View style={[styles.matchBox, { backgroundColor: theme.surface }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                      Tally Ledger ({item.matchSource || 'NONE'} · {item.matchScore ?? 0}%)
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                      {item.matchedTallyLedger || item.partyLedgerName || 'Unmapped'}
                    </Text>
                  </View>
                  {isPending && bestCandidate && bestCandidate.name !== (item.matchedTallyLedger || item.partyLedgerName) && (
                    <TouchableOpacity
                      onPress={() => handleQuickMap(item, bestCandidate.name, bestCandidate.parent)}
                      style={styles.useBestBtn}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#10B981' }}>
                        Use ({bestCandidate.score}%)
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isPending && (
                    <TouchableOpacity onPress={() => setMapTargetItem(item)}>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>Map</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => setVerifyItem(item)}
                    style={[styles.verifyBtn, { backgroundColor: isPending ? Brand.orange : theme.surface }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: isPending ? '#ffffff' : theme.text }}>
                      {isPending ? 'Verify & Push' : 'Inspect'}
                    </Text>
                  </TouchableOpacity>
                  {isPending ? (
                    <TouchableOpacity
                      onPress={() => setRejectItem(item)}
                      style={[styles.secActBtn, { backgroundColor: 'rgba(239,68,68,0.14)' }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#EF4444' }}>Reject</Text>
                    </TouchableOpacity>
                  ) : (
                    (item.verificationStatus === 'REJECTED' || item.verificationStatus === 'SUPERSEDED') && (
                      <TouchableOpacity
                        onPress={() => handleReopen(item.id)}
                        style={[styles.secActBtn, { backgroundColor: primaryAlpha(0.14) }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: Brand.orange }}>Reopen</Text>
                      </TouchableOpacity>
                    )
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            isLoading ? (
              <View style={{ paddingVertical: 50, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Brand.orange} />
              </View>
            ) : (
              <TallyEmptyState title="Queue Empty" subtitle="No memo verification items match filters." />
            )
          }
          ListFooterComponent={
            dashboard && dashboard.pagination.totalPages > 1 ? (
              <View style={styles.pager}>
                <TouchableOpacity
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  style={[styles.pageBtn, { borderColor: theme.border, opacity: page <= 1 ? 0.4 : 1 }]}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>Prev</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  Page {page} / {dashboard.pagination.totalPages}
                </Text>
                <TouchableOpacity
                  disabled={page >= dashboard.pagination.totalPages}
                  onPress={() => setPage((p) => p + 1)}
                  style={[styles.pageBtn, { borderColor: theme.border, opacity: page >= dashboard.pagination.totalPages ? 0.4 : 1 }]}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>Next</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ height: 100 }} />
            )
          }
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
          {headerSection}
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            <View style={[styles.itemCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                Train Client → Tally Ledger Mapping
              </Text>
              <TextInput
                value={trainMemoLabel}
                onChangeText={setTrainMemoLabel}
                placeholder="Memo Client / Firm Name..."
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
              />
              <TouchableOpacity
                onPress={() => setTrainPickOpen(true)}
                style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, justifyContent: 'center' }]}
              >
                <Text style={{ fontSize: 13, color: trainLedgerName ? theme.text : theme.textMuted }}>
                  {trainLedgerName || 'Select Target Tally Ledger...'}
                </Text>
              </TouchableOpacity>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12, color: theme.textSecondary }}>Apply to All Companies (*)</Text>
                <Switch value={trainAllCompanies} onValueChange={setTrainAllCompanies} />
              </View>
              <TouchableOpacity
                onPress={handleSaveTrainingRule}
                disabled={savingRule}
                style={[styles.verifyBtn, { backgroundColor: Brand.orange }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                  {savingRule ? 'Saving...' : 'Train & Apply to Pending'}
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={trainSearch}
              onChangeText={setTrainSearch}
              placeholder="Search trained rules..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
            />

            {filteredRules.map((r) => (
              <View key={r.id} style={[styles.itemCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{r.memoPartyLabel}</Text>
                    <Text style={{ fontSize: 12, color: Brand.orange, fontWeight: '700' }}>
                      → {r.tallyLedgerName}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                      Scope: {r.companyName} · Hits: {r.hitCount} · Success: {r.successCount} · {formatDateTimeIn(r.lastUsedAt)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={async () => {
                      if (!apiUrl || !token) return;
                      await memoVerifyService.deleteTrainingRule(apiUrl, token, r.id);
                      fetchDash(1, true, true);
                    }}
                  >
                    <Feather name="trash-2" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <MemoVerifyActionModal
        visible={!!verifyItem}
        item={verifyItem}
        apiUrl={apiUrl || ''}
        token={token}
        selectedCompany={selectedCompany}
        agentStatus={dashboard?.agentStatus}
        ledgers={dashboard?.ledgers || []}
        onClose={() => setVerifyItem(null)}
        onSuccess={() => fetchDash(page, true, true)}
      />

      <MemoBulkVerifyModal
        visible={bulkOpen}
        selectedIds={selectedIds}
        pendingCount={kpi?.pendingCount || 0}
        selectedCompany={selectedCompany}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setBulkOpen(false)}
        onCompleted={() => {
          setSelectedIds([]);
          fetchDash(page, true, true);
        }}
      />

      <MemoRejectModal
        visible={!!rejectItem}
        item={rejectItem}
        apiUrl={apiUrl || ''}
        token={token}
        onClose={() => setRejectItem(null)}
        onRejected={() => fetchDash(page, true, true)}
      />

      <TallyLedgerPickerModal
        visible={!!mapTargetItem}
        onClose={() => setMapTargetItem(null)}
        ledgers={dashboard?.ledgers || []}
        title={`Map Ledger — ${mapTargetItem?.firmName || mapTargetItem?.clientName || ''}`}
        onSelect={(l) => {
          if (mapTargetItem) handleQuickMap(mapTargetItem, l.name, l.parent);
        }}
      />

      <TallyLedgerPickerModal
        visible={trainPickOpen}
        onClose={() => setTrainPickOpen(false)}
        ledgers={dashboard?.ledgers || []}
        title="Target Tally Ledger"
        onSelect={(l) => {
          setTrainLedgerName(l.name);
          if (l.parent) setTrainLedgerGroup(l.parent);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 34, borderRadius: 12, borderWidth: 1 },
  filterChips: { paddingHorizontal: 14, paddingBottom: 8, gap: 6 },
  fChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  searchInput: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  itemCard: { marginHorizontal: 14, marginBottom: 9, borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  matchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 10 },
  useBestBtn: { backgroundColor: 'rgba(16,185,129,0.14)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  actionRow: { flexDirection: 'row', gap: 8 },
  verifyBtn: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  secActBtn: { paddingHorizontal: 14, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 14, paddingBottom: 100 },
  pageBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
});
