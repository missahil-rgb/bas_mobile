// Breadcrumb: bas_mobile/src/app/admin/cash-flow.tsx

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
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
import { cashFlowService } from '../../components/admin/cash-flow/cashFlowService';
import { ICashFlowLineItem, ICashFlowStatement } from '../../components/admin/cash-flow/cashFlowTypes';

type CashFlowTab = 'analytics' | 'statement' | 'accounts';

export default function AdminCashFlowScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_cash_flow');

  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [tab, setTab] = useState<CashFlowTab>('analytics');
  const [statement, setStatement] = useState<ICashFlowStatement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const loadForCompany = useCallback(
    async (company: string, f?: string, t?: string) => {
      if (!apiUrl || !token || !company || !canView) return;
      if (!statement) setIsLoading(true);
      try {
        let fd = f;
        let td = t;
        if (!fd || !td) {
          const p = await cashFlowService.getCompanyPeriod(apiUrl, token, company);
          fd = p.fromDate;
          td = p.toDate;
          setFromDate(fd);
          setToDate(td);
        }
        const data = await cashFlowService.getStatement(apiUrl, token, {
          companyName: company,
          fromDate: fd,
          toDate: td,
        });
        setStatement(data);
      } catch (err: any) {
        Alert.alert('Cash Flow Error', err?.message || 'Failed to load Cash Flow.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    cashFlowService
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
      const res = await cashFlowService.syncFromTally(apiUrl, token, {
        companyName: selectedCompany,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      if (res.statement) setStatement(res.statement);
      Alert.alert('Sync Complete', res.message || 'Cash Flow synced from live Tally.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync Cash Flow.');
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
        ['Activity', 'Particulars', 'Amount (INR)'],
        ...statement.operatingActivities.items.map((i) => ['Operating', i.label, String(i.amount)]),
        ['Operating', 'Subtotal Operating', String(statement.operatingActivities.subtotal)],
        ...statement.investingActivities.items.map((i) => ['Investing', i.label, String(i.amount)]),
        ['Investing', 'Subtotal Investing', String(statement.investingActivities.subtotal)],
        ...statement.financingActivities.items.map((i) => ['Financing', i.label, String(i.amount)]),
        ['Financing', 'Subtotal Financing', String(statement.financingActivities.subtotal)],
        ['Summary', 'Opening Cash', String(statement.cashSummary.openingCash)],
        ['Summary', 'Net Cash Flow', String(statement.cashSummary.netCashFlow)],
        ['Summary', 'Closing Cash', String(statement.cashSummary.closingCash)],
      ];
      await exportCsvFile({
        csvContent: rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
        fileName: `cash_flow_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_cash_flow" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const cs = statement?.cashSummary;
  const totalInflows = cs ? (cs.totalInflows || (cs.netCashFlow > 0 ? cs.netCashFlow : 0)) : 0;
  const totalOutflows = cs ? (cs.totalOutflows || (cs.netCashFlow < 0 ? Math.abs(cs.netCashFlow) : 0)) : 0;
  const volume = Math.max(1, totalInflows + totalOutflows);
  const inflowRate = Math.round((totalInflows / volume) * 100);
  const coverageRatio = totalOutflows > 0 ? (totalInflows / totalOutflows).toFixed(2) : '—';
  const growthPct =
    cs && Math.abs(cs.openingCash) > 0
      ? (((cs.closingCash - cs.openingCash) / Math.abs(cs.openingCash)) * 100).toFixed(1)
      : '0.0';

  const renderSectionItems = (title: string, items: ICashFlowLineItem[], subtotal: number) => (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.secHead}>
        <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>{title}</Text>
        <Text style={{ fontSize: 13, fontWeight: '900', color: subtotal >= 0 ? '#10B981' : '#EF4444' }}>
          {formatInrFull(subtotal)}
        </Text>
      </View>
      {items.map((it) => {
        const hasBd = (it.breakdown?.length || 0) > 0;
        const expanded = expandedKey === it.key;
        return (
          <View key={it.key} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }}>
            <TouchableOpacity
              disabled={!hasBd}
              onPress={() => setExpandedKey(expanded ? null : it.key)}
              style={styles.lineRow}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 12.5, fontWeight: it.isSubtotal ? '800' : '600', color: theme.text }}>
                  {it.label}
                </Text>
                {hasBd && (
                  <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={13} color={Brand.orange} />
                )}
              </View>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: it.amount >= 0 ? theme.text : '#EF4444' }}>
                {formatInrFull(it.amount)}
              </Text>
            </TouchableOpacity>
            {expanded && it.breakdown && (
              <View style={[styles.bdBox, { backgroundColor: theme.surface }]}>
                {it.breakdown.map((b, i) => (
                  <View key={`${b.ledgerName}-${i}`} style={styles.bdRow}>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary, flex: 1 }}>{b.ledgerName}</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: b.type === 'INFLOW' ? '#10B981' : '#EF4444' }}>
                      {formatInrFull(b.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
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
          title="Cash Flow"
          subtitle={statement ? `${statement.period.financialYear} · ${statement.isLiveTallyData ? 'Live Tally' : 'DB Computed'}` : undefined}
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
            { key: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
            { key: 'statement', label: 'Statement', icon: 'file-text' },
            { key: 'accounts', label: 'Bank & Cash', badge: statement?.bankAndCashAccounts.length, icon: 'credit-card' },
          ]}
          activeTab={tab}
          onChange={setTab}
        />

        {isLoading && !statement ? (
          <View style={{ paddingVertical: 54, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : !statement || !cs ? (
          <TallyEmptyState
            title="Cash Flow Unavailable"
            subtitle="Sync Live Tally to compute Operating, Investing & Financing cash flows."
            actionLabel="Sync Live Tally"
            onAction={handleSync}
          />
        ) : (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            {tab === 'analytics' && (
              <>
                <TallyKpiGrid
                  items={[
                    {
                      title: 'Net Cash Flow',
                      value: formatInrCompact(cs.netCashFlow),
                      subtitle: `Growth ${growthPct}%`,
                      badge: cs.isPositiveFlow ? 'SURPLUS' : 'DEFICIT',
                      tone: cs.isPositiveFlow ? 'emerald' : 'rose',
                      icon: 'activity',
                    },
                    {
                      title: 'Total Inflows',
                      value: formatInrCompact(totalInflows),
                      subtitle: `${inflowRate}% of volume`,
                      tone: 'emerald',
                      icon: 'arrow-down-left',
                    },
                    {
                      title: 'Total Outflows',
                      value: formatInrCompact(totalOutflows),
                      subtitle: `Coverage ${coverageRatio}x`,
                      tone: 'rose',
                      icon: 'arrow-up-right',
                    },
                    {
                      title: 'Closing Liquid Cash',
                      value: formatInrCompact(cs.closingCash),
                      subtitle: `Open ${formatInrCompact(cs.openingCash)}`,
                      tone: 'gold',
                      icon: 'briefcase',
                    },
                  ]}
                />

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 10 }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                    Activity Classification
                  </Text>
                  {[
                    { label: 'Operating Activities', val: statement.operatingActivities.subtotal, col: '#10B981' },
                    { label: 'Investing Activities', val: statement.investingActivities.subtotal, col: '#3B82F6' },
                    { label: 'Financing Activities', val: statement.financingActivities.subtotal, col: '#A855F7' },
                  ].map((act) => {
                    const maxA = Math.max(
                      1,
                      Math.abs(statement.operatingActivities.subtotal),
                      Math.abs(statement.investingActivities.subtotal),
                      Math.abs(statement.financingActivities.subtotal)
                    );
                    return (
                      <View key={act.label} style={{ gap: 4 }}>
                        <View style={styles.bdRow}>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{act.label}</Text>
                          <Text style={{ fontSize: 12.5, fontWeight: '800', color: act.val >= 0 ? act.col : '#EF4444' }}>
                            {formatInrFull(act.val)}
                          </Text>
                        </View>
                        <TallyProgressBar pct={(Math.abs(act.val) / maxA) * 100} color={act.col} />
                      </View>
                    );
                  })}
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 8 }]}>
                  <View style={styles.bdRow}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>Inflows vs Outflows Split</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>{inflowRate}% Inflow</Text>
                  </View>
                  <TallyProgressBar pct={inflowRate} color="#10B981" height={9} />
                </View>
              </>
            )}

            {tab === 'statement' && (
              <>
                {renderSectionItems(
                  statement.operatingActivities.title || 'A. Operating Activities',
                  statement.operatingActivities.items,
                  statement.operatingActivities.subtotal
                )}
                {renderSectionItems(
                  statement.investingActivities.title || 'B. Investing Activities',
                  statement.investingActivities.items,
                  statement.investingActivities.subtotal
                )}
                {renderSectionItems(
                  statement.financingActivities.title || 'C. Financing Activities',
                  statement.financingActivities.items,
                  statement.financingActivities.subtotal
                )}
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.lineRow}>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                      Net Cash Increase / (Decrease) (A + B + C)
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: cs.isPositiveFlow ? '#10B981' : '#EF4444' }}>
                      {formatInrFull(cs.netCashFlow)}
                    </Text>
                  </View>
                  <View style={[styles.lineRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.textSecondary }}>
                      Opening Cash & Equivalents
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                      {formatInrFull(cs.openingCash)}
                    </Text>
                  </View>
                  <View style={[styles.lineRow, { backgroundColor: primaryAlpha(0.14) }]}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: Brand.orange }}>
                      Closing Cash & Equivalents
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: Brand.orange }}>
                      {formatInrFull(cs.closingCash)}
                    </Text>
                  </View>
                </View>
              </>
            )}

            {tab === 'accounts' && (
              <View style={{ gap: 9 }}>
                {(statement.bankAndCashAccounts || []).map((acc, i) => (
                  <View
                    key={`${acc.name}-${i}`}
                    style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 6 }]}
                  >
                    <View style={styles.bdRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>{acc.name}</Text>
                        <Text style={{ fontSize: 11, color: theme.textMuted }}>{acc.parent || 'Bank / Cash'}</Text>
                      </View>
                      <Text style={{ fontSize: 14, fontWeight: '900', color: Brand.orange }}>
                        {formatInrFull(acc.closingBalance)}
                      </Text>
                    </View>
                    <View style={styles.bdRow}>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>Open: {formatInrCompact(acc.openingBalance)}</Text>
                      <Text style={{ fontSize: 11, color: '#10B981' }}>Dr +{formatInrCompact(acc.inflow)}</Text>
                      <Text style={{ fontSize: 11, color: '#EF4444' }}>Cr -{formatInrCompact(acc.outflow)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 13 },
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, gap: 8 },
  bdBox: { paddingHorizontal: 14, paddingVertical: 8, gap: 5 },
  bdRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
