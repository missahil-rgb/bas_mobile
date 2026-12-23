// Breadcrumb: bas_mobile/src/app/admin/fss.tsx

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
import * as DocumentPicker from 'expo-document-picker';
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
  formatInrFull,
  formatScaledInr,
  pickDefaultTallyCompany,
} from '../../components/admin/tally-suite';
import {
  FssDisplayUnit,
  IFssStatement,
  IFssStatementRow,
  fssService,
} from '../../components/admin/fss';

type FssTab =
  | 'analytics'
  | 'statements'
  | 'notes'
  | 'assets_dta'
  | 'audit_ratios'
  | 'grouping_ageing';

const FSS_TABS: { key: FssTab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
  { key: 'statements', label: 'BS & P&L', icon: 'file-text' },
  { key: 'notes', label: 'Notes & Policies', icon: 'book-open' },
  { key: 'assets_dta', label: 'Assets & DTA', icon: 'layers' },
  { key: 'audit_ratios', label: 'Audit & Ratios', icon: 'shield' },
  { key: 'grouping_ageing', label: 'Grouping & Ageing', icon: 'list' },
];

const SCALE_UNITS: { key: FssDisplayUnit; label: string }[] = [
  { key: 'inr', label: '₹' },
  { key: 'hundreds', label: "₹ '00" },
  { key: 'lakhs', label: 'Lakhs' },
  { key: 'crores', label: 'Cr' },
];

export default function AdminFssScreen() {
  const router = useRouter();
  const { apiUrl, token, portal, hasCapability } = useAuth();
  const { theme } = useTheme();
  const { onScroll } = useTabBarScroll();

  const canView = portal === 'client' || hasCapability('view_fss_analysis');

  const [companies, setCompanies] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [displayUnit, setDisplayUnit] = useState<FssDisplayUnit>('inr');
  const [activeTab, setActiveTab] = useState<FssTab>('analytics');

  const [statement, setStatement] = useState<IFssStatement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Inner Sub-States
  const [stmtMode, setStmtMode] = useState<'bs' | 'pl'>('bs');
  const [noteGroup, setNoteGroup] = useState<string>('all');
  const [noteSearch, setNoteSearch] = useState('');
  const [focusedNote, setFocusedNote] = useState<number | null>(null);
  const [groupingSubTab, setGroupingSubTab] = useState<'party_ageing' | 'grouping'>('party_ageing');
  const [ageingPartyType, setAgeingPartyType] = useState<'all' | 'debtors' | 'creditors'>('all');
  const [groupingSearch, setGroupingSearch] = useState('');

  const loadForCompany = useCallback(
    async (company: string, f?: string, t?: string) => {
      if (!apiUrl || !token || !company || !canView) return;
      if (!statement) setIsLoading(true);
      try {
        let fd = f;
        let td = t;
        if (!fd || !td) {
          const p = await fssService.getCompanyPeriod(apiUrl, token, company);
          fd = p.fromDate;
          td = p.toDate;
          setFromDate(fd);
          setToDate(td);
        }
        const data = await fssService.getStatement(apiUrl, token, {
          companyName: company,
          fromDate: fd,
          toDate: td,
        });
        setStatement(data);
        if (data?.metadata?.defaultDisplayUnit) {
          setDisplayUnit(data.metadata.defaultDisplayUnit);
        }
      } catch (err: any) {
        Alert.alert('FSS Load Error', err?.message || 'Unable to load Schedule III statement.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, token, canView]
  );

  useEffect(() => {
    if (!apiUrl || !token || !canView) return;
    fssService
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
      const res = await fssService.syncFromTally(apiUrl, token, {
        companyName: selectedCompany,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      if (res.statement) setStatement(res.statement);
      Alert.alert('Sync Complete', res.message || 'FSS synced from live Tally.');
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Unable to sync FSS.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUploadExcel = async () => {
    if (!apiUrl || !token) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
        ],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setIsSyncing(true);
      const res = await fssService.uploadExcel(
        apiUrl,
        token,
        { uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        selectedCompany || undefined
      );
      if (res.statement) setStatement(res.statement);
      Alert.alert('Excel Imported', res.message || 'FSS imported from Excel.');
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not import Excel workbook.');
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
        ['Statement', 'Particulars', 'Note No', 'Current Year', 'Previous Year', 'YoY %'],
        ...(statement.balanceSheet?.rows || []).map((r) => [
          'Balance Sheet',
          r.particulars,
          r.noteNo ?? '',
          r.currentYear,
          r.previousYear,
          r.changePercent ?? '',
        ]),
        ...(statement.profitAndLoss?.rows || []).map((r) => [
          'Profit & Loss',
          r.particulars,
          r.noteNo ?? '',
          r.currentYear,
          r.previousYear,
          r.changePercent ?? '',
        ]),
      ];
      await exportCsvFile({
        csvContent: rows.map((r) => r.map(csvEscape).join(',')).join('\n'),
        fileName: `fss_schedule3_${selectedCompany.replace(/\W+/g, '_')}.csv`,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const noteEntries = useMemo(() => {
    if (!statement?.notes) return [];
    return Object.entries(statement.notes)
      .map(([key, val]: [string, any]) => ({
        key,
        noteNo: Number(val?.noteNo || String(key).replace(/\D+/g, '')) || 0,
        title: String(val?.title || key),
        items: Array.isArray(val?.items) ? val.items : Array.isArray(val?.rows) ? val.rows : [],
        totalCY: Number(val?.totalCY ?? val?.closingCY ?? 0),
        totalPY: Number(val?.totalPY ?? val?.closingPY ?? 0),
        raw: val,
      }))
      .filter((n) => {
        if (noteGroup === '3-4' && (n.noteNo < 3 || n.noteNo > 4)) return false;
        if (noteGroup === '5-9' && (n.noteNo < 5 || n.noteNo > 9)) return false;
        if (noteGroup === '10-18' && (n.noteNo < 10 || n.noteNo > 18)) return false;
        if (noteGroup === '19-27' && (n.noteNo < 19 || n.noteNo > 27)) return false;
        if (noteGroup === '28-29' && (n.noteNo < 28 || n.noteNo > 29)) return false;
        if (noteSearch.trim()) {
          const q = noteSearch.trim().toLowerCase();
          return (
            String(n.noteNo).includes(q) || n.title.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [statement, noteGroup, noteSearch]);

  const ageingRows = useMemo(() => {
    if (!statement?.partySchedules) return [];
    const debtors = (statement.partySchedules.debtors || []).map((d: any) => ({ ...d, _type: 'Debtor' }));
    const creditors = (statement.partySchedules.creditors || []).map((c: any) => ({ ...c, _type: 'Creditor' }));
    let list =
      ageingPartyType === 'debtors'
        ? debtors
        : ageingPartyType === 'creditors'
          ? creditors
          : [...debtors, ...creditors];
    if (groupingSearch.trim()) {
      const q = groupingSearch.trim().toLowerCase();
      list = list.filter((p: any) =>
        String(p.partyName || p.name || '').toLowerCase().includes(q)
      );
    }
    return list.slice(0, 150);
  }, [statement, ageingPartyType, groupingSearch]);

  const groupingRows = useMemo(() => {
    const list = statement?.grouping?.mappings || [];
    if (!groupingSearch.trim()) return list;
    const q = groupingSearch.trim().toLowerCase();
    return list.filter(
      (m) =>
        m.tallyLedger.toLowerCase().includes(q) ||
        m.tallyGroup.toLowerCase().includes(q) ||
        m.noteTitle.toLowerCase().includes(q)
    );
  }, [statement, groupingSearch]);

  if (!canView) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <TallyAccessDenied capability="view_fss_analysis" onBack={() => router.back()} />
      </SafeAreaView>
    );
  }

  const fmt = (v?: number | null) => formatScaledInr(v, displayUnit);
  const k = statement?.kpis;

  const renderStmtRows = (rows: IFssStatementRow[]) =>
    rows.map((r, i) => (
      <View
        key={`${r.id}-${i}`}
        style={[
          styles.stmtRow,
          {
            borderBottomColor: theme.border,
            backgroundColor: r.isTotal ? theme.surface : 'transparent',
          },
        ]}
      >
        <View style={{ flex: 1, paddingLeft: (r.level || 0) * 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text
              style={{
                fontSize: r.isHeading || r.isTotal ? 12.5 : 12,
                fontWeight: r.isHeading || r.isTotal ? '800' : '600',
                color: r.isHeading ? Brand.orange : theme.text,
              }}
            >
              {r.particulars}
            </Text>
            {!!r.noteNo && (
              <TouchableOpacity
                onPress={() => {
                  setFocusedNote(r.noteNo!);
                  setNoteGroup('all');
                  setActiveTab('notes');
                }}
                style={styles.noteChip}
              >
                <Text style={{ fontSize: 10, fontWeight: '800', color: Brand.orange }}>
                  Note {r.noteNo}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {!r.isHeading && (
            <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
              PY: {r.isPerShare ? `₹${Number(r.previousYear || 0).toFixed(2)}` : fmt(r.previousYear)}
              {r.changePercent !== null ? ` · ${r.changePercent > 0 ? '+' : ''}${r.changePercent.toFixed(1)}% YoY` : ''}
            </Text>
          )}
        </View>
        {!r.isHeading && (
          <Text style={{ fontSize: 12.5, fontWeight: r.isTotal ? '900' : '700', color: theme.text }}>
            {r.isPerShare ? `₹${Number(r.currentYear || 0).toFixed(2)}` : fmt(r.currentYear)}
          </Text>
        )}
      </View>
    ));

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
          title="FSS Schedule III"
          subtitle={statement ? `${statement.metadata.financialYear} · ${statement.metadata.sourceType}` : undefined}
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
          extraAction={
            <TouchableOpacity
              onPress={handleUploadExcel}
              style={[styles.uploadIconBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <Feather name="upload" size={16} color={Brand.orange} />
            </TouchableOpacity>
          }
          onBack={() => router.back()}
        />

        <TallyDateRangeBar
          fromDate={fromDate}
          toDate={toDate}
          label={statement?.metadata.financialYear}
          onApply={(f, t) => {
            setFromDate(f);
            setToDate(t);
            loadForCompany(selectedCompany, f, t);
          }}
        />

        {/* Display Scale Switcher */}
        <View style={styles.scaleRow}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>Scale:</Text>
          {SCALE_UNITS.map((u) => (
            <TouchableOpacity
              key={u.key}
              onPress={() => setDisplayUnit(u.key)}
              style={[
                styles.scalePill,
                {
                  backgroundColor: displayUnit === u.key ? Brand.orange : theme.card,
                  borderColor: displayUnit === u.key ? Brand.orange : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: displayUnit === u.key ? '#ffffff' : theme.textSecondary }}>
                {u.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TallySegmentedTabs tabs={FSS_TABS} activeTab={activeTab} onChange={setActiveTab} />

        {isLoading && !statement ? (
          <View style={{ paddingVertical: 50, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Brand.orange} />
          </View>
        ) : !statement ? (
          <TallyEmptyState
            title="Schedule III Snapshot Missing"
            subtitle="Sync Live Tally or import an FSS Excel workbook."
            actionLabel="Sync Live Tally"
            onAction={handleSync}
          />
        ) : (
          <View style={{ paddingHorizontal: 14, gap: 12 }}>
            {activeTab === 'analytics' && k && (
              <>
                <View
                  style={[
                    styles.bannerBox,
                    {
                      backgroundColor: k.isReconciledCY ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                      borderColor: k.isReconciledCY ? '#10B981' : '#EF4444',
                    },
                  ]}
                >
                  <Feather name={k.isReconciledCY ? 'check-circle' : 'alert-triangle'} size={16} color={k.isReconciledCY ? '#10B981' : '#EF4444'} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: k.isReconciledCY ? '#10B981' : '#EF4444' }}>
                      {k.isReconciledCY ? 'Balance Sheet Reconciled' : `Variance Detected (${fmt(k.reconciliationDiffCY)})`}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      {k.varianceAlertCount} ratio variance alert(s) · {k.auditWarnings?.length || 0} audit notes
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setActiveTab('audit_ratios')}>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: Brand.orange }}>Review →</Text>
                  </TouchableOpacity>
                </View>

                <TallyKpiGrid
                  items={[
                    { title: 'Revenue (Ops)', value: fmt(k.revenueFromOperations), subtitle: `PY ${fmt(k.prevRevenueFromOperations)}`, tone: 'blue', icon: 'trending-up' },
                    { title: 'EBITDA', value: fmt(k.ebitda), subtitle: `${k.ebitdaMargin.toFixed(1)}% margin`, tone: 'gold', icon: 'activity' },
                    { title: 'Net Profit (PAT)', value: fmt(k.profitAfterTax), subtitle: `${k.netProfitMargin.toFixed(1)}% net margin`, tone: k.profitAfterTax >= 0 ? 'emerald' : 'rose', icon: 'award' },
                    { title: 'BS Footing', value: fmt(k.totalAssets), subtitle: `Equity ${fmt(k.shareholdersEquity)}`, tone: 'purple', icon: 'layers' },
                    { title: 'Working Capital', value: fmt(k.workingCapital), subtitle: `Current Ratio ${k.currentRatio.toFixed(2)}x`, tone: 'amber', icon: 'repeat' },
                    { title: 'Leverage & Return', value: `${k.debtToEquity.toFixed(2)}x D/E`, subtitle: `ROE ${k.roe.toFixed(1)}% · ROCE ${k.roce.toFixed(1)}%`, tone: 'emerald', icon: 'shield' },
                  ]}
                />

                <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13 }]}>
                  <Text style={[styles.secTitleInline, { color: theme.text }]}>MCA Schedule III Ratios ({statement.additionalRegulatory?.ratios?.length || 0})</Text>
                  {(statement.additionalRegulatory?.ratios || []).slice(0, 6).map((rt) => (
                    <TouchableOpacity
                      key={rt.key}
                      onPress={() => setActiveTab('audit_ratios')}
                      style={[styles.ratioRow, { borderBottomColor: theme.border }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text, flex: 1 }}>
                        {rt.srNo}. {rt.name}
                      </Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '900', color: rt.requiresExplanation ? '#F59E0B' : '#10B981' }}>
                        {rt.ratioCY.toFixed(2)}{rt.unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {(k.auditWarnings || []).length > 0 && (
                  <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13 }]}>
                    <Text style={[styles.secTitleInline, { color: theme.text }]}>Audit Formula Log</Text>
                    {k.auditWarnings.map((w, idx) => (
                      <View key={`${w.code}-${idx}`} style={{ paddingVertical: 5 }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: w.severity === 'critical' ? '#EF4444' : Brand.orange }}>
                          {w.title}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{w.detail}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}

            {activeTab === 'statements' && (
              <>
                <View style={styles.subToggleRow}>
                  {(['bs', 'pl'] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setStmtMode(m)}
                      style={[
                        styles.subToggleBtn,
                        { backgroundColor: stmtMode === m ? Brand.orange : theme.card, borderColor: theme.border },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: stmtMode === m ? '#ffffff' : theme.textSecondary }}>
                        {m === 'bs' ? 'Balance Sheet (Part I)' : 'Profit & Loss (Part II)'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  {renderStmtRows(stmtMode === 'bs' ? statement.balanceSheet.rows : statement.profitAndLoss.rows)}
                </View>
              </>
            )}

            {activeTab === 'notes' && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {['all', '3-4', '5-9', '10-18', '19-27', '28-29', 'policies'].map((g) => (
                    <TouchableOpacity
                      key={g}
                      onPress={() => setNoteGroup(g)}
                      style={[styles.scalePill, { backgroundColor: noteGroup === g ? Brand.orange : theme.card, borderColor: theme.border }]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: noteGroup === g ? '#ffffff' : theme.textSecondary }}>
                        {g === 'all' ? 'All Notes' : g === 'policies' ? 'Policies A-S' : `Notes ${g}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TextInput
                  value={noteSearch}
                  onChangeText={setNoteSearch}
                  placeholder="Search note no or title..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
                {noteGroup === 'policies' ? (
                  <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 10 }]}>
                    <Text style={[styles.secTitleInline, { color: theme.text }]}>Accounting Policies</Text>
                    {(statement.accountingPolicies?.clauses || []).map((c) => (
                      <View key={c.code} style={{ gap: 3 }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                          {c.code}. {c.title}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{c.content}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  noteEntries.map((n) => (
                    <View
                      key={n.key}
                      style={[
                        styles.sectionCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: focusedNote === n.noteNo ? Brand.orange : theme.border,
                          padding: 13,
                          gap: 6,
                        },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: Brand.orange }}>
                          Note {n.noteNo}: {n.title}
                        </Text>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>{fmt(n.totalCY)}</Text>
                      </View>
                      {n.items.slice(0, 12).map((it: any, idx: number) => (
                        <View key={idx} style={styles.rowBetween}>
                          <Text style={{ fontSize: 11.5, color: theme.textSecondary, flex: 1 }}>
                            {it.label || it.particulars || it.name || `Item ${idx + 1}`}
                          </Text>
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text }}>
                            {fmt(it.currentYear ?? it.amount ?? 0)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))
                )}
              </>
            )}

            {activeTab === 'assets_dta' && (
              <>
                <TallyKpiGrid
                  items={[
                    { title: 'Co. Act Net Block', value: formatInrFull(statement.deferredTax?.closingNetBlockCoAct), tone: 'gold', icon: 'layers' },
                    { title: 'IT Act Closing WDV', value: formatInrFull(statement.deferredTax?.closingNetBlockItAct), tone: 'blue', icon: 'file' },
                    { title: 'Timing Diff', value: formatInrFull(statement.deferredTax?.totalTimingDifference), tone: 'amber', icon: 'activity' },
                    { title: 'AS-22 Net DTA/(DTL)', value: formatInrFull(statement.deferredTax?.netDtaOrDtl), tone: 'emerald', icon: 'shield' },
                  ]}
                />
                <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 8 }]}>
                  <Text style={[styles.secTitleInline, { color: theme.text }]}>
                    Deferred Tax Computation (Rate {statement.deferredTax?.effectiveTaxRatePct ?? 0}%)
                  </Text>
                  {(statement.deferredTax?.items || []).map((d) => (
                    <View key={d.id} style={[styles.ratioRow, { borderBottomColor: theme.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{d.particulars}</Text>
                        <Text style={{ fontSize: 11, color: theme.textMuted }}>
                          Books {formatInrFull(d.asPerBooks)} vs IT {formatInrFull(d.asPerItAct)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                        {formatInrFull(d.timingDifference)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            {activeTab === 'audit_ratios' && (
              <>
                <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 8 }]}>
                  <Text style={[styles.secTitleInline, { color: theme.text }]}>11 Mandatory Schedule III Ratios</Text>
                  {(statement.additionalRegulatory?.ratios || []).map((r) => (
                    <View key={r.key} style={[styles.ratioCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <View style={styles.rowBetween}>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text, flex: 1 }}>
                          {r.srNo}. {r.name}
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: r.requiresExplanation ? '#F59E0B' : '#10B981' }}>
                          {r.ratioCY.toFixed(2)}{r.unit} (PY {r.ratioPY.toFixed(2)}{r.unit})
                        </Text>
                      </View>
                      {r.changePct !== null && (
                        <Text style={{ fontSize: 11, color: r.requiresExplanation ? '#F59E0B' : theme.textMuted }}>
                          Variance: {r.changePct > 0 ? '+' : ''}{r.changePct.toFixed(1)}%
                          {r.requiresExplanation ? ' · Explanation Required (>25%)' : ''}
                        </Text>
                      )}
                      {!!(r.reasonForVariance || r.autoSuggestedReason) && (
                        <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                          {r.reasonForVariance || r.autoSuggestedReason}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>

                <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13, gap: 8 }]}>
                  <Text style={[styles.secTitleInline, { color: theme.text }]}>Form 3CB Clause 44 (GST Expenditure)</Text>
                  {(statement.auditWorking?.clause44?.rows || []).map((c44) => (
                    <View key={c44.id} style={[styles.ratioRow, { borderBottomColor: theme.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{c44.natureOfExpenditure}</Text>
                        <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                          Reg: {formatInrFull(c44.totalRegistered)} · Unreg: {formatInrFull(c44.unregistered)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                        {formatInrFull(c44.totalAmount)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            {activeTab === 'grouping_ageing' && (
              <>
                <View style={styles.subToggleRow}>
                  {(['party_ageing', 'grouping'] as const).map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      onPress={() => setGroupingSubTab(sub)}
                      style={[
                        styles.subToggleBtn,
                        { backgroundColor: groupingSubTab === sub ? Brand.orange : theme.card, borderColor: theme.border },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: groupingSubTab === sub ? '#ffffff' : theme.textSecondary }}>
                        {sub === 'party_ageing' ? 'Bills Ageing' : `Tally Grouping (${statement.grouping?.mappings?.length || 0})`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  value={groupingSearch}
                  onChangeText={setGroupingSearch}
                  placeholder="Search party, ledger, group, note..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text }]}
                />
                {groupingSubTab === 'party_ageing' ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 7 }}>
                      {(['all', 'debtors', 'creditors'] as const).map((pt) => (
                        <TouchableOpacity
                          key={pt}
                          onPress={() => setAgeingPartyType(pt)}
                          style={[styles.scalePill, { backgroundColor: ageingPartyType === pt ? Brand.orange : theme.card, borderColor: theme.border }]}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '800', color: ageingPartyType === pt ? '#ffffff' : theme.textSecondary }}>
                            {pt.toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13 }]}>
                      {ageingRows.map((p: any, idx: number) => (
                        <View key={idx} style={[styles.ratioRow, { borderBottomColor: theme.border }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>
                              {p.partyName || p.name}
                            </Text>
                            <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                              {p._type} · {p.ageingBucket || p.bucket || '—'}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 12.5, fontWeight: '800', color: Brand.orange }}>
                            {formatInrFull(p.amount ?? p.totalAmount ?? 0)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border, padding: 13 }]}>
                    {groupingRows.slice(0, 150).map((m, idx) => (
                      <View key={`${m.id}-${idx}`} style={[styles.ratioRow, { borderBottomColor: theme.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>{m.tallyLedger}</Text>
                          <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                            {m.tallyGroup} → Note {m.noteNo}: {m.noteTitle}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                          {fmt(m.currentYear)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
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
  uploadIconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  scaleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingTop: 10 },
  scalePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  bannerBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  secTitleInline: { fontSize: 13.5, fontWeight: '800', marginBottom: 4 },
  stmtRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 13, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  noteChip: { backgroundColor: primaryAlpha(0.16), paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 6 },
  subToggleRow: { flexDirection: 'row', gap: 8 },
  subToggleBtn: { flex: 1, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchInput: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  ratioRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  ratioCard: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 4 },
});
