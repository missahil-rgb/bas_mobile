// Breadcrumb: bas_mobile/src/app/admin/gp-sheet.tsx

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
  formatInrCompact,
  formatInrFull,
  pickDefaultTallyCompany,
} from '../../components/admin/tally-suite';
import {
  IGpBreakdownItem,
  IGpSheetStatement,
  gpSheetService,
} from '../../components/admin/gp-sheet';

type DrillKey = keyof IGpSheetStatement['ledgerDetails'];

export default function AdminGpSheetScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_gp_sheet');

  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [periodPreset, setPeriodPreset] = useState<string | undefined>(undefined);

  const [statement, setStatement] = useState<IGpSheetStatement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [drillModal, setDrillModal] = useState<{
    title: string;
    items: IGpBreakdownItem[];
  } | null>(null);
  const [drillSearch, setDrillSearch] = useState('');

  const loadForCompany = useCallback(
    async (company: string, customFrom?: string, customTo?: string, preset?: string) => {
      if (!apiUrl || !token || !company || !canView) return;
      if (!statement) setIsLoading(true);
      try {
        let f = customFrom;
        let t = customTo;
        if (!f || !t) {
          const p = await gpSheetService.getCompanyPeriod(apiUrl, token, company);
          f = p.fromDate;
          t = p.toDate;
          setFromDate(f);
          setToDate(t);
        }
        const data = await gpSheetService.getStatement(apiUrl, token, {
          companyName: company,
          fromDate: f,
          toDate: t,
          periodPreset: preset,
        });
        setStatement(data);
      } catch (err: any) {
        Alert.alert('Load Error', err?.message || 'Failed to load GP Sheet.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    gpSheetService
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
      const res = await gpSheetService.syncFromTally(apiUrl, token, {
        companyName: selectedCompany,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        periodPreset,
      });
      if (res.data) setStatement(res.data);
      Alert.alert('Sync Complete', res.message || 'GP Sheet synced from live Tally.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync GP Sheet.');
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
        ['Revenue', 'Gross Sales', String(statement.revenue.grossSales)],
        ['Revenue', 'Less: Sales Returns', String(-statement.revenue.salesReturns)],
        ['Revenue', 'Less: Discounts Allowed', String(-statement.revenue.discountsAllowed)],
        ['Revenue', 'A. Net Sales', String(statement.revenue.netSales)],
        ['COGS', 'Opening Stock', String(statement.cogs.openingStock)],
        ['COGS', 'Add: Purchases', String(statement.cogs.purchases)],
        ['COGS', 'Less: Purchase Returns', String(-statement.cogs.purchaseReturns)],
        ['COGS', 'Add: Direct Expenses', String(statement.cogs.directExpenses)],
        ['COGS', 'Goods Available for Sale', String(statement.cogs.goodsAvailableForSale)],
        ['COGS', 'Less: Closing Stock', String(-statement.cogs.closingStock)],
        ['COGS', 'B. Cost of Goods Sold', String(statement.cogs.costOfGoodsSold)],
        ['Profit', 'C. Gross Profit / (Loss)', String(statement.profit.grossProfit)],
        ['Profit', 'Gross Profit Margin %', `${statement.profit.grossProfitMarginPct.toFixed(2)}%`],
      ];
      await exportCsvFile({
        csvContent: rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
        fileName: `gp_sheet_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const filteredDrillItems = useMemo(() => {
    if (!drillModal) return [];
    const q = drillSearch.trim().toLowerCase();
    if (!q) return drillModal.items;
    return drillModal.items.filter(
      (i) =>
        i.ledgerName.toLowerCase().includes(q) ||
        (i.groupName || '').toLowerCase().includes(q)
    );
  }, [drillModal, drillSearch]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_gp_sheet" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const openDrill = (key: DrillKey, title: string) => {
    const items = statement?.ledgerDetails?.[key] || [];
    if (items.length === 0) return;
    setDrillSearch('');
    setDrillModal({ title, items });
  };

  const renderLine = (
    label: string,
    amount: number,
    options?: {
      isNegative?: boolean;
      isSubtotal?: boolean;
      isGrand?: boolean;
      drillKey?: DrillKey;
    }
  ) => {
    const hasDrill =
      options?.drillKey && (statement?.ledgerDetails?.[options.drillKey]?.length || 0) > 0;
    return (
      <TouchableOpacity
        disabled={!hasDrill}
        onPress={() => options?.drillKey && openDrill(options.drillKey, label)}
        activeOpacity={0.75}
        style={[
          styles.stmtRow,
          {
            borderBottomColor: theme.border,
            backgroundColor: options?.isGrand
              ? primaryAlpha(0.14)
              : options?.isSubtotal
                ? theme.surface
                : 'transparent',
          },
        ]}
      >
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text
            style={{
              fontSize: options?.isSubtotal || options?.isGrand ? 13 : 12.5,
              fontWeight: options?.isSubtotal || options?.isGrand ? '800' : '600',
              color: options?.isGrand ? Brand.orange : theme.text,
            }}
          >
            {label}
          </Text>
          {hasDrill && <Feather name="chevron-right" size={14} color={Brand.orange} />}
        </View>
        <Text
          style={{
            fontSize: options?.isGrand ? 14 : 13,
            fontWeight: options?.isSubtotal || options?.isGrand ? '900' : '700',
            color: options?.isNegative
              ? '#EF4444'
              : options?.isGrand
                ? Brand.orange
                : theme.text,
          }}
        >
          {options?.isNegative ? `-${formatInrFull(Math.abs(amount))}` : formatInrFull(amount)}
        </Text>
      </TouchableOpacity>
    );
  };

  const drillTotal = (drillModal?.items || []).reduce((s, i) => s + Number(i.amount || 0), 0);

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
              loadForCompany(selectedCompany, fromDate, toDate, periodPreset);
            }}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        <TallyHeaderBar
          title="GP Sheet"
          subtitle={statement ? `${statement.period.financialYear} · ${statement.sourceType}` : undefined}
          companies={companies}
          selectedCompany={selectedCompany}
          onSelectCompany={(c) => {
            setSelectedCompany(c);
            setPeriodPreset(undefined);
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
            setPeriodPreset('CUSTOM');
            loadForCompany(selectedCompany, f, t, 'CUSTOM');
          }}
        />

        {isLoading && !statement ? (
          <View style={{ paddingVertical: 54, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : !statement ? (
          <TallyEmptyState
            title="GP Statement Not Ready"
            subtitle="Sync live Tally data to compute Sales, COGS & Gross Profit."
            actionLabel="Sync Live Tally"
            onAction={handleSync}
          />
        ) : (
          <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 12 }}>
            <TallyKpiGrid
              items={[
                {
                  title: 'A. Net Sales',
                  value: formatInrCompact(statement.kpi.netSales),
                  subtitle: `Gross ${formatInrCompact(statement.revenue.grossSales)}`,
                  tone: 'blue',
                  icon: 'trending-up',
                },
                {
                  title: 'B. Cost of Goods Sold',
                  value: formatInrCompact(statement.kpi.costOfGoodsSold),
                  subtitle: `Avail ${formatInrCompact(statement.kpi.goodsAvailableForSale)}`,
                  tone: 'amber',
                  icon: 'layers',
                },
                {
                  title: 'C. Gross Profit',
                  value: formatInrCompact(statement.kpi.grossProfit),
                  subtitle: statement.profit.status,
                  tone: statement.profit.isProfitable ? 'emerald' : 'rose',
                  icon: 'award',
                },
                {
                  title: 'GP Margin %',
                  value: `${statement.kpi.grossProfitMarginPct.toFixed(2)}%`,
                  subtitle: `Direct Exp ${statement.kpi.directExpensesRatioPct.toFixed(1)}%`,
                  tone: statement.kpi.grossProfitMarginPct >= 20 ? 'emerald' : 'gold',
                  icon: 'percent',
                },
              ]}
            />

            {/* Revenue Section */}
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>1. Revenue (Tap rows to drilldown)</Text>
              {renderLine('Gross Sales', statement.revenue.grossSales, { drillKey: 'grossSales' })}
              {renderLine('Less: Sales Returns', statement.revenue.salesReturns, {
                isNegative: true,
                drillKey: 'salesReturns',
              })}
              {renderLine('Less: Discounts Allowed', statement.revenue.discountsAllowed, {
                isNegative: true,
                drillKey: 'discountsAllowed',
              })}
              {renderLine('A. Net Sales', statement.revenue.netSales, { isSubtotal: true })}
            </View>

            {/* COGS Section */}
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>2. Cost of Goods Sold (COGS)</Text>
              {renderLine('Opening Stock', statement.cogs.openingStock)}
              {renderLine('Add: Purchases', statement.cogs.purchases, { drillKey: 'purchases' })}
              {renderLine('Less: Purchase Returns', statement.cogs.purchaseReturns, {
                isNegative: true,
                drillKey: 'purchaseReturns',
              })}
              {renderLine('Add: Direct Expenses', statement.cogs.directExpenses, {
                drillKey: 'directExpenses',
              })}
              {renderLine('Cost of Goods Available for Sale', statement.cogs.goodsAvailableForSale, {
                isSubtotal: true,
              })}
              {renderLine('Less: Closing Stock', statement.cogs.closingStock, { isNegative: true })}
              {renderLine('B. Cost of Goods Sold', statement.cogs.costOfGoodsSold, {
                isSubtotal: true,
              })}
            </View>

            {/* Gross Profit Result */}
            <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.secTitle, { color: theme.text }]}>3. Gross Profit Summary</Text>
              {renderLine('C. Gross Profit / (Loss) (A - B)', statement.profit.grossProfit, {
                isGrand: true,
              })}
              <View style={[styles.stmtRow, { borderBottomWidth: 0 }]}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textSecondary }}>
                  Gross Profit Margin % (C ÷ A × 100)
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '900', color: statement.profit.isProfitable ? '#10B981' : '#EF4444' }}>
                  {statement.profit.grossProfitMarginPct.toFixed(2)}%
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Ledger Drilldown Bottom Sheet */}
      <TallyBottomSheet
        visible={!!drillModal}
        onClose={() => setDrillModal(null)}
        title={drillModal?.title || 'Ledger Breakdown'}
        subtitle={`Total: ${formatInrFull(drillTotal)} · ${drillModal?.items.length || 0} Ledgers`}
      >
        <View style={[styles.searchBox, { backgroundColor: theme.inputBg, borderColor: theme.border, marginBottom: 10 }]}>
          <Feather name="search" size={14} color={theme.textMuted} />
          <TextInput
            value={drillSearch}
            onChangeText={setDrillSearch}
            placeholder="Filter ledgers or groups..."
            placeholderTextColor={theme.textMuted}
            style={{ flex: 1, fontSize: 13, color: theme.text }}
          />
        </View>
        <View style={{ gap: 8, paddingBottom: 16 }}>
          {filteredDrillItems.map((item, idx) => {
            const pct = drillTotal > 0 ? Math.min(100, (item.amount / drillTotal) * 100) : 0;
            return (
              <View
                key={`${item.ledgerName}-${idx}`}
                style={[styles.drillRow, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                      {item.ledgerName}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      {item.groupName || 'Tally Ledger'}
                      {item.voucherCount ? ` · ${item.voucherCount} vouchers` : ''}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: Brand.orange }}>
                      {formatInrFull(item.amount)}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>{pct.toFixed(1)}%</Text>
                  </View>
                </View>
                <TallyProgressBar pct={pct} height={4} />
              </View>
            );
          })}
        </View>
      </TallyBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  secTitle: { fontSize: 13.5, fontWeight: '800', paddingHorizontal: 14, paddingTop: 13, paddingBottom: 8 },
  stmtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
  },
  drillRow: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 6 },
});
