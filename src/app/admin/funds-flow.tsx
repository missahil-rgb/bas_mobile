// Breadcrumb: bas_mobile/src/app/admin/funds-flow.tsx

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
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
import { fundsFlowService } from '../../components/admin/funds-flow/fundsFlowService';
import { IFundsFlowStatement } from '../../components/admin/funds-flow/fundsFlowTypes';

type FundsTab = 'analytics' | 'statement' | 'schedule';

export default function AdminFundsFlowScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_funds_flow');

  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [tab, setTab] = useState<FundsTab>('analytics');
  const [statement, setStatement] = useState<IFundsFlowStatement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadForCompany = useCallback(
    async (company: string, f?: string, t?: string) => {
      if (!apiUrl || !token || !company || !canView) return;
      if (!statement) setIsLoading(true);
      try {
        let fd = f;
        let td = t;
        if (!fd || !td) {
          const p = await fundsFlowService.getCompanyPeriod(apiUrl, token, company);
          fd = p.fromDate;
          td = p.toDate;
          setFromDate(fd);
          setToDate(td);
        }
        const data = await fundsFlowService.getStatement(apiUrl, token, {
          companyName: company,
          fromDate: fd,
          toDate: td,
        });
        setStatement(data);
      } catch (err: any) {
        Alert.alert('Funds Flow Error', err?.message || 'Failed to load Funds Flow.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    fundsFlowService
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
      const res = await fundsFlowService.syncFromTally(apiUrl, token, {
        companyName: selectedCompany,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      if (res.statement) setStatement(res.statement);
      Alert.alert('Sync Complete', res.message || 'Funds Flow synced.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync Funds Flow.');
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
        ['Section', 'Particulars', 'Amount (INR)'],
        ...statement.sources.items.map((i) => ['Sources', i.label, String(i.amount)]),
        ['Sources', 'Total Sources', String(statement.sources.total)],
        ...statement.applications.items.map((i) => ['Applications', i.label, String(i.amount)]),
        ['Applications', 'Total Applications', String(statement.applications.total)],
        ['WC Schedule', 'Opening Working Capital', String(statement.workingCapitalSchedule.openingWorkingCapital)],
        ['WC Schedule', 'Closing Working Capital', String(statement.workingCapitalSchedule.closingWorkingCapital)],
        ['WC Schedule', 'Net Change in WC', String(statement.workingCapitalSchedule.netChange)],
      ];
      await exportCsvFile({
        csvContent: rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
        fileName: `funds_flow_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_funds_flow" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const sm = statement?.summary;
  const wc = statement?.workingCapitalSchedule;
  const wcGrowth =
    wc && Math.abs(wc.openingWorkingCapital) > 0
      ? ((wc.netChange / Math.abs(wc.openingWorkingCapital)) * 100).toFixed(1)
      : '0.0';
  const fundCov =
    sm && sm.totalApplications > 0 ? (sm.totalSources / sm.totalApplications).toFixed(2) : '—';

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
          title="Funds Flow"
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
            { key: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
            { key: 'statement', label: 'Statement', icon: 'file-text' },
            { key: 'schedule', label: 'WC Schedule', icon: 'layers' },
          ]}
          activeTab={tab}
          onChange={setTab}
        />

        {isLoading && !statement ? (
          <View style={{ paddingVertical: 54, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : !statement || !sm || !wc ? (
          <TallyEmptyState
            title="Funds Flow Unavailable"
            subtitle="Sync Live Tally to generate Sources, Applications & Working Capital Changes."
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
                      title: 'WC Change',
                      value: formatInrCompact(sm.netWorkingCapitalChange),
                      subtitle: `Growth ${wcGrowth}%`,
                      badge: sm.workingCapitalIncrease ? 'EXPANSION' : 'CONTRACTION',
                      tone: sm.workingCapitalIncrease ? 'emerald' : 'rose',
                      icon: 'trending-up',
                    },
                    {
                      title: 'Total Sources',
                      value: formatInrCompact(sm.totalSources),
                      subtitle: `Coverage ${fundCov}x`,
                      tone: 'blue',
                      icon: 'arrow-down-circle',
                    },
                    {
                      title: 'Total Applications',
                      value: formatInrCompact(sm.totalApplications),
                      subtitle:
                        sm.totalSources > 0
                          ? `${Math.round((sm.totalApplications / sm.totalSources) * 100)}% deployed`
                          : '—',
                      tone: 'amber',
                      icon: 'arrow-up-circle',
                    },
                    {
                      title: 'Funds From Ops',
                      value: formatInrCompact(sm.fundsFromOperations),
                      subtitle:
                        sm.totalSources > 0
                          ? `${Math.round((sm.fundsFromOperations / sm.totalSources) * 100)}% of sources`
                          : '—',
                      tone: 'gold',
                      icon: 'zap',
                    },
                  ]}
                />

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 9 }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                    Sources of Funds Distribution
                  </Text>
                  {statement.sources.items.map((src) => {
                    const pct = statement.sources.total > 0 ? (src.amount / statement.sources.total) * 100 : 0;
                    return (
                      <View key={src.key} style={{ gap: 4 }}>
                        <View style={styles.row}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text, flex: 1 }}>
                            {src.label}
                          </Text>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#10B981' }}>
                            {formatInrCompact(src.amount)} ({pct.toFixed(0)}%)
                          </Text>
                        </View>
                        <TallyProgressBar pct={pct} color="#10B981" />
                      </View>
                    );
                  })}
                </View>
              </>
            )}

            {tab === 'statement' && (
              <>
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.secHead}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#10B981' }}>
                      {statement.sources.title || 'Sources of Funds (Inflows)'}
                    </Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#10B981' }}>
                      {formatInrFull(statement.sources.total)}
                    </Text>
                  </View>
                  {statement.sources.items.map((item) => (
                    <View key={item.key} style={[styles.lineRow, { borderTopColor: theme.border }]}>
                      <Text style={{ fontSize: 12.5, color: theme.text, flex: 1 }}>{item.label}</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                        {formatInrFull(item.amount)}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.secHead}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#F97316' }}>
                      {statement.applications.title || 'Applications of Funds (Outflows)'}
                    </Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#F97316' }}>
                      {formatInrFull(statement.applications.total)}
                    </Text>
                  </View>
                  {statement.applications.items.map((item) => (
                    <View key={item.key} style={[styles.lineRow, { borderTopColor: theme.border }]}>
                      <Text style={{ fontSize: 12.5, color: theme.text, flex: 1 }}>{item.label}</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                        {formatInrFull(item.amount)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            {tab === 'schedule' && (
              <>
                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.secHead}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>A. Current Assets</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: Brand.orange }}>
                      {formatInrCompact(wc.currentAssets.closingTotal)}
                    </Text>
                  </View>
                  {wc.currentAssets.items.map((a, i) => (
                    <View key={`${a.particulars}-${i}`} style={[styles.lineRow, { borderTopColor: theme.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{a.particulars}</Text>
                        <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                          Open: {formatInrCompact(a.openingAmount)} → Close: {formatInrCompact(a.closingAmount)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: a.increaseInWC > 0 ? '#10B981' : '#EF4444' }}>
                        {a.increaseInWC > 0 ? `+${formatInrFull(a.increaseInWC)}` : `-${formatInrFull(a.decreaseInWC)}`}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.secHead}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>B. Current Liabilities</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#F97316' }}>
                      {formatInrCompact(wc.currentLiabilities.closingTotal)}
                    </Text>
                  </View>
                  {wc.currentLiabilities.items.map((l, i) => (
                    <View key={`${l.particulars}-${i}`} style={[styles.lineRow, { borderTopColor: theme.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{l.particulars}</Text>
                        <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                          Open: {formatInrCompact(l.openingAmount)} → Close: {formatInrCompact(l.closingAmount)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: l.increaseInWC > 0 ? '#10B981' : '#EF4444' }}>
                        {l.increaseInWC > 0 ? `+${formatInrFull(l.increaseInWC)}` : `-${formatInrFull(l.decreaseInWC)}`}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={[styles.card, { backgroundColor: primaryAlpha(0.14), borderColor: Brand.orange, padding: 13, gap: 5 }]}>
                  <View style={styles.row}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>Opening WC (A - B)</Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{formatInrFull(wc.openingWorkingCapital)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>Closing WC (A - B)</Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>{formatInrFull(wc.closingWorkingCapital)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: Brand.orange }}>
                      Net {wc.isIncrease ? 'Increase' : 'Decrease'} in WC
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: wc.isIncrease ? '#10B981' : '#EF4444' }}>
                      {formatInrFull(wc.netChange)}
                    </Text>
                  </View>
                </View>
              </>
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
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
