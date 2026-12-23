// Breadcrumb: bas_mobile/src/app/admin/net-worth.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  TallyDateRangeBar,
  TallyEmptyState,
  TallyHeaderBar,
  TallyKpiGrid,
  TallyProgressBar,
  TallySegmentedTabs,
  formatInrCompact,
  formatInrFull,
  pickDefaultTallyCompany,
} from '../../components/admin/tally-suite';
import { netWorthService } from '../../components/admin/net-worth/netWorthService';
import { INetWorthSection, INetWorthStatement } from '../../components/admin/net-worth/netWorthTypes';

type NetWorthTab = 'overview' | 'dual' | 'asset' | 'equity' | 'ledgers';

export default function AdminNetWorthScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_net_worth');

  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [tab, setTab] = useState<NetWorthTab>('overview');
  const [statement, setStatement] = useState<INetWorthStatement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [drillSection, setDrillSection] = useState<INetWorthSection | null>(null);
  const [ledgerClassFilter, setLedgerClassFilter] = useState<'ALL' | 'ASSET' | 'OUTSIDE_LIABILITY' | 'EQUITY'>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');

  const loadForCompany = useCallback(
    async (company: string, f?: string, t?: string) => {
      if (!apiUrl || !token || !company || !canView) return;
      if (!statement) setIsLoading(true);
      try {
        let fd = f;
        let td = t;
        if (!fd || !td) {
          const p = await netWorthService.getCompanyPeriod(apiUrl, token, company);
          fd = p.fromDate;
          td = p.toDate;
          setFromDate(fd);
          setToDate(td);
        }
        const data = await netWorthService.getStatement(apiUrl, token, {
          companyName: company,
          fromDate: fd,
          toDate: td,
        });
        setStatement(data);
      } catch (err: any) {
        Alert.alert('Net Worth Error', err?.message || 'Failed to load Net Worth.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    netWorthService
      .getCompanies(apiUrl, token)
      .then((list) => {
        setCompanies(list);
        const def = pickDefaultTallyCompany(list);
        setSelectedCompany(def);
        if (def) loadForCompany(def);
        else setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, [apiUrl, token, canView]);

  const handleSync = async () => {
    if (!apiUrl || !token || !selectedCompany) return;
    hapticFeedback.medium();
    setIsSyncing(true);
    try {
      const res = await netWorthService.syncFromTally(apiUrl, token, {
        companyName: selectedCompany,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      if (res.statement) setStatement(res.statement);
      Alert.alert('Sync Complete', res.message || 'Net Worth synced from Tally.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync Net Worth.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExport = async () => {
    if (!statement) return;
    hapticFeedback.selection();
    setIsExporting(true);
    try {
      const rows = [
        ['Classification', 'Ledger / Group', 'Group', 'Closing Balance'],
        ...(statement.allLedgers || []).map((l) => [
          l.classification,
          l.name,
          l.group,
          String(l.amount),
        ]),
      ];
      await exportCsvFile({
        csvContent: rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
        fileName: `net_worth_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const filteredLedgers = useMemo(() => {
    const list = statement?.allLedgers || [];
    return list.filter((l) => {
      if (ledgerClassFilter !== 'ALL' && l.classification !== ledgerClassFilter) return false;
      if (ledgerSearch.trim()) {
        const q = ledgerSearch.trim().toLowerCase();
        return l.name.toLowerCase().includes(q) || l.group.toLowerCase().includes(q);
      }
      return true;
    });
  }, [statement, ledgerClassFilter, ledgerSearch]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_net_worth" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const s = statement?.summary;
  const aa = statement?.assetApproach;
  const ea = statement?.equityApproach;

  const renderSectionCard = (sec: INetWorthSection, accent = Brand.orange) => (
    <TouchableOpacity
      key={sec.title}
      onPress={() => sec.items?.length > 0 && setDrillSection(sec)}
      activeOpacity={0.8}
      style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 7 }]}
    >
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>{sec.title}</Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>
            {sec.items?.length || 0} sub-groups · Tap to drilldown
          </Text>
        </View>
        <Text style={{ fontSize: 14, fontWeight: '900', color: accent }}>{formatInrFull(sec.total)}</Text>
      </View>
      {(sec.items || []).slice(0, 4).map((it) => (
        <View key={it.key} style={{ gap: 3 }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 12, color: theme.textSecondary, flex: 1 }}>{it.label}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{formatInrCompact(it.amount)}</Text>
          </View>
          <TallyProgressBar pct={it.sharePercent} color={accent} height={4} />
        </View>
      ))}
    </TouchableOpacity>
  );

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
              loadForCompany(selectedCompany, fromDate, toDate);
            }}
            tintColor={Brand.orange}
          />
        }
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        <TallyHeaderBar
          title="Net Worth Analysis"
          subtitle={statement ? `${statement.period.financialYear}` : undefined}
          companies={companies}
          selectedCompany={selectedCompany}
          onSelectCompany={(c) => {
            setSelectedCompany(c);
            loadForCompany(c);
          }}
          isSyncing={isSyncing}
          onSync={handleSync}
          isExporting={isExporting}
          onExport={handleExport}
          onBack={() => router.back()}
        />

        <TallyDateRangeBar
          fromDate={fromDate}
          toDate={toDate}
          label={statement?.period.financialYear}
          onApply={(f, t) => {
            setFromDate(f);
            setToDate(t);
            loadForCompany(selectedCompany, f, t);
          }}
        />

        <TallySegmentedTabs
          tabs={[
            { key: 'overview', label: 'Funnel', icon: 'bar-chart-2' },
            { key: 'dual', label: 'Reconcile', icon: 'columns' },
            { key: 'asset', label: 'Assets', icon: 'layers' },
            { key: 'equity', label: 'Equity', icon: 'shield' },
            { key: 'ledgers', label: 'Ledgers', badge: statement?.allLedgers?.length || 0, icon: 'list' },
          ]}
          activeTab={tab}
          onChange={setTab}
        />

        {isLoading && !statement ? (
          <View style={{ paddingVertical: 54, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : !statement || !s || !aa || !ea ? (
          <TallyEmptyState
            title="Net Worth Statement Missing"
            subtitle="Sync Live Tally to compute Asset & Equity Approaches."
            actionLabel="Sync Live Tally"
            onAction={handleSync}
          />
        ) : (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            <TallyKpiGrid
              items={[
                {
                  title: 'Book Value Net Worth',
                  value: formatInrCompact(s.netWorth),
                  subtitle: `Solvency ${s.solvencyRatio.toFixed(1)}%`,
                  badge: s.netWorth >= 0 ? 'SOLVENT' : 'DEFICIT',
                  tone: s.netWorth >= 0 ? 'emerald' : 'rose',
                  icon: 'award',
                },
                {
                  title: 'Total Assets',
                  value: formatInrCompact(s.totalAssets),
                  subtitle: `Current ${s.totalAssets > 0 ? Math.round((aa.currentAssets.total / s.totalAssets) * 100) : 0}%`,
                  tone: 'blue',
                  icon: 'layers',
                },
                {
                  title: 'Outside Liabilities',
                  value: formatInrCompact(s.totalOutsideLiabilities),
                  subtitle: `D/E ${s.debtToEquityRatio.toFixed(2)}x`,
                  tone: s.debtToEquityRatio < 1.5 ? 'emerald' : 'amber',
                  icon: 'shield',
                },
                {
                  title: 'Current Ratio & ROE',
                  value: `${s.currentRatio.toFixed(2)}x`,
                  subtitle: `ROE ${s.returnOnEquity.toFixed(1)}%`,
                  tone: 'gold',
                  icon: 'trending-up',
                },
              ]}
            />

            {/* Double-Entry Verification Banner */}
            <View
              style={[
                styles.banner,
                {
                  backgroundColor: s.isReconciled ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                  borderColor: s.isReconciled ? '#10B981' : '#EF4444',
                },
              ]}
            >
              <Feather name={s.isReconciled ? 'check-circle' : 'alert-triangle'} size={15} color={s.isReconciled ? '#10B981' : '#EF4444'} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: s.isReconciled ? '#10B981' : '#EF4444', flex: 1 }}>
                {s.isReconciled
                  ? `Double-Entry Reconciled (${statement.isLiveTallyData ? 'Live Tally' : 'Snapshot'})`
                  : `Reconciliation Discrepancy: ${formatInrFull(s.reconciliationDifference)}`}
              </Text>
            </View>

            {tab === 'overview' && (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 10 }]}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                  5-Stage Capital Funnel
                </Text>
                {[
                  { label: '1. Gross Enterprise Assets', val: s.totalAssets, col: '#3B82F6' },
                  { label: '2. Capital Employed', val: s.totalAssets - aa.currentLiabilities.total, col: '#8B5CF6' },
                  { label: '3. Book Value Net Worth', val: s.netWorth, col: '#10B981' },
                  { label: '4. Paid-Up / Equity Capital', val: s.equityCapital, col: Brand.orange },
                  { label: '5. Reserves & Retained P&L', val: s.netWorth - s.equityCapital, col: '#F59E0B' },
                ].map((stage) => {
                  const pct = s.totalAssets > 0 ? (Math.max(0, stage.val) / s.totalAssets) * 100 : 0;
                  return (
                    <View key={stage.label} style={{ gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{stage.label}</Text>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: stage.col }}>{formatInrCompact(stage.val)}</Text>
                      </View>
                      <TallyProgressBar pct={pct} color={stage.col} height={7} />
                    </View>
                  );
                })}
              </View>
            )}

            {tab === 'dual' && (
              <>
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 7 }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#3B82F6' }}>
                    Method 1: Net Asset Approach
                  </Text>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: theme.textSecondary }}>Total Assets (A)</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{formatInrFull(aa.totalAssets)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: theme.textSecondary }}>Less: Outside Liabilities (B)</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#EF4444' }}>-{formatInrFull(aa.totalOutsideLiabilities)}</Text>
                  </View>
                  <View style={[styles.rowBetween, { paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: Brand.orange }}>Net Worth (A - B)</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: Brand.orange }}>{formatInrFull(aa.netWorth)}</Text>
                  </View>
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 7 }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#10B981' }}>
                    Method 2: Capital & Equity Approach
                  </Text>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: theme.textSecondary }}>Equity Capital</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{formatInrFull(ea.equityCapital.total)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: theme.textSecondary }}>Reserves & Surplus</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{formatInrFull(ea.reservesAndSurplus.total)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, color: theme.textSecondary }}>Retained Earnings</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{formatInrFull(ea.retainedEarnings.total)}</Text>
                  </View>
                  <View style={[styles.rowBetween, { paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#10B981' }}>Total Equity & Reserves</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#10B981' }}>{formatInrFull(ea.netWorth)}</Text>
                  </View>
                </View>
              </>
            )}

            {tab === 'asset' && (
              <>
                {renderSectionCard(aa.fixedAssets, '#3B82F6')}
                {renderSectionCard(aa.investments, '#8B5CF6')}
                {renderSectionCard(aa.currentAssets, '#10B981')}
                {aa.otherAssets?.total !== 0 && renderSectionCard(aa.otherAssets, '#64748B')}
                {renderSectionCard(aa.securedLoans, '#F97316')}
                {renderSectionCard(aa.unsecuredLoans, '#F59E0B')}
                {renderSectionCard(aa.currentLiabilities, '#EF4444')}
              </>
            )}

            {tab === 'equity' && (
              <>
                {renderSectionCard(ea.equityCapital, Brand.orange)}
                {renderSectionCard(ea.reservesAndSurplus, '#10B981')}
                {renderSectionCard(ea.retainedEarnings, '#3B82F6')}
              </>
            )}

            {tab === 'ledgers' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {(['ALL', 'ASSET', 'OUTSIDE_LIABILITY', 'EQUITY'] as const).map((cls) => (
                    <TouchableOpacity
                      key={cls}
                      onPress={() => setLedgerClassFilter(cls)}
                      style={[
                        styles.pill,
                        { backgroundColor: ledgerClassFilter === cls ? Brand.orange : theme.card, borderColor: theme.border },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: ledgerClassFilter === cls ? '#ffffff' : theme.textSecondary }}>
                        {cls === 'OUTSIDE_LIABILITY' ? 'LIABILITIES' : cls}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TextInput
                  value={ledgerSearch}
                  onChangeText={setLedgerSearch}
                  placeholder="Search ledgers or groups..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  {filteredLedgers.slice(0, 150).map((l, idx) => (
                    <View key={`${l.name}-${idx}`} style={[styles.ledgerRow, { borderBottomColor: theme.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{l.name}</Text>
                        <Text style={{ fontSize: 10.5, color: theme.textMuted }}>{l.group} · {l.classification}</Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                        {formatInrFull(l.amount)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      <TallyBottomSheet
        visible={!!drillSection}
        onClose={() => setDrillSection(null)}
        title={drillSection?.title || 'Section Breakdown'}
        subtitle={drillSection ? `Total: ${formatInrFull(drillSection.total)}` : undefined}
      >
        <View style={{ gap: 9, paddingBottom: 18 }}>
          {(drillSection?.items || []).map((it) => (
            <View key={it.key} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 11, gap: 5 }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{it.label}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{it.groupName}</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: Brand.orange }}>{formatInrFull(it.amount)}</Text>
              </View>
              <TallyProgressBar pct={it.sharePercent} height={4} />
            </View>
          ))}
        </View>
      </TallyBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12, borderWidth: 1 },
  pill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  searchInput: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  ledgerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
});
