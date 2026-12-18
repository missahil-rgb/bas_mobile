// Breadcrumb: bas_mobile/src/components/admin/finance/DebtorsRecoveryHeaderCard.tsx

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import {
  DebtorFilterTab,
  DebtorKPIStats,
  RecoveryPresetRange,
} from './debtorsRecoveryTypes';
import {
  formatCompactInr,
  formatDateTimeShort,
  formatInrCurrency,
  formatShortDate,
} from './debtorsRecoveryFormatters';

interface DebtorsRecoveryHeaderCardProps {
  onBack: () => void;
  companies: string[];
  selectedCompany: string;
  onSelectCompany: (company: string) => void;
  isAgentOnline: boolean | null;
  kpi: DebtorKPIStats | null;
  viewMode: 'DIRECTORY' | 'ANALYTICS';
  onChangeViewMode: (mode: 'DIRECTORY' | 'ANALYTICS') => void;
  isSyncing: boolean;
  onSyncDebtors: () => void;
  isExporting: boolean;
  onExportCsv: () => void;
  recoveryRange: RecoveryPresetRange;
  onChangeRecoveryRange: (range: RecoveryPresetRange) => void;
  customFromDate: string;
  customToDate: string;
  onApplyCustomDates: (from: string, to: string) => void;
  activeTab: DebtorFilterTab;
  onQuickSelectTab: (tab: DebtorFilterTab) => void;
  canSyncTally?: boolean;
}

const RECOVERY_PRESETS: { key: RecoveryPresetRange; label: string }[] = [
  { key: 'ALL', label: 'All Time' },
  { key: '15D', label: '15 Days' },
  { key: '30D', label: '30 Days' },
  { key: '1Y', label: '1 Year' },
  { key: 'CUSTOM', label: 'Custom' },
];

export const DebtorsRecoveryHeaderCard: React.FC<DebtorsRecoveryHeaderCardProps> = ({
  onBack,
  companies,
  selectedCompany,
  onSelectCompany,
  isAgentOnline,
  kpi,
  viewMode,
  onChangeViewMode,
  isSyncing,
  onSyncDebtors,
  isExporting,
  onExportCsv,
  recoveryRange,
  onChangeRecoveryRange,
  customFromDate,
  customToDate,
  onApplyCustomDates,
  activeTab,
  onQuickSelectTab,
  canSyncTally = true,
}) => {
  const { theme, isDark } = useTheme();
  const [companyPickerOpen, setCompanyPickerOpen] = useState(false);
  const [customDateModalOpen, setCustomDateModalOpen] = useState(false);

  const debtorsDebtAmount =
    kpi?.netDebitAmount ?? kpi?.totalDebitAmount ?? kpi?.totalOutstanding ?? 0;
  const firstSyncDebt =
    kpi?.firstSyncTotalDebt ?? kpi?.totalDebtorsAmount ?? debtorsDebtAmount;

  const displayedRecovered = (() => {
    if (!kpi) return 0;
    if (recoveryRange === '15D') return kpi.recovered15Days ?? 0;
    if (recoveryRange === '30D') return kpi.recovered30Days ?? 0;
    if (recoveryRange === '1Y') return kpi.recovered1Year ?? 0;
    if (recoveryRange === 'CUSTOM') return kpi.customRangeRecovered ?? 0;
    return kpi.totalRecovered ?? 0;
  })();

  const displayedDebtIncrease = (() => {
    if (!kpi) return 0;
    if (recoveryRange === '15D') return kpi.debtIncrease15Days ?? 0;
    if (recoveryRange === '30D') return kpi.debtIncrease30Days ?? 0;
    if (recoveryRange === '1Y') return kpi.debtIncrease1Year ?? 0;
    if (recoveryRange === 'CUSTOM') return kpi.customRangeDebtIncrease ?? 0;
    return (
      kpi.totalDebtIncrease ??
      Math.max(
        0,
        (kpi.totalDebitAmount ?? debtorsDebtAmount) -
          (firstSyncDebt - (kpi.totalRecovered ?? 0))
      )
    );
  })();

  const expectedRemainingDebt =
    kpi?.expectedRemainingDebt ??
    Math.max(0, firstSyncDebt - (kpi?.totalRecovered ?? 0));

  const netDebtChange =
    kpi?.netDebtChange ??
    (kpi?.totalDebitAmount ?? debtorsDebtAmount) - firstSyncDebt;

  const totalBase = Math.max(0, debtorsDebtAmount) + displayedRecovered;
  const recoveryPercent =
    totalBase > 0 ? Math.min(100, Math.round((displayedRecovered / totalBase) * 100)) : 0;

  const agentColor =
    isAgentOnline === true ? '#10B981' : isAgentOnline === false ? '#EF4444' : theme.textMuted;
  const agentLabel =
    isAgentOnline === true ? 'Tally Live' : isAgentOnline === false ? 'Agent Offline' : 'Checking...';

  const quickStats: {
    tab: DebtorFilterTab;
    label: string;
    count: number;
    subtitle: string;
    accent: string;
  }[] = [
    {
      tab: 'DUE_TODAY',
      label: 'Due Today',
      count: kpi?.todayFollowUps ?? 0,
      subtitle: 'Scheduled Today',
      accent: '#F59E0B',
    },
    {
      tab: 'OVERDUE',
      label: 'Overdue',
      count: kpi?.overdueFollowUps ?? 0,
      subtitle: 'Passed Due Dates',
      accent: '#EF4444',
    },
    {
      tab: 'NO_DATE',
      label: 'No Date',
      count: kpi?.noDateFollowUps ?? 0,
      subtitle: 'Needs Schedule',
      accent: '#8B5CF6',
    },
    {
      tab: 'DISPUTED',
      label: 'Disputed',
      count: kpi?.disputedCount ?? 0,
      subtitle: 'Under Dispute',
      accent: '#EC4899',
    },
  ];

  const cardBg = isDark ? '#141414' : '#ffffff';
  const cardBorder = isDark ? '#262626' : '#e2e8f0';
  const titleColor = isDark ? '#ffffff' : '#0f172a';
  const subColor = isDark ? '#a3a3a3' : '#64748b';
  const subtleBg = isDark ? '#1c1c1e' : '#f8fafc';

  return (
    <View style={styles.wrapper}>
      {/* Sticky-style Top Navbar matching Grievances / Tally screens */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: cardBorder,
          },
        ]}
      >
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: subColor }]}>Back</Text>
        </TouchableOpacity>

        <Text style={[styles.navTitle, { color: titleColor }]} numberOfLines={1}>
          Debtors Recovery
        </Text>

        <View style={styles.topActions}>
          <TouchableOpacity
            onPress={onExportCsv}
            disabled={isExporting}
            style={[styles.iconCircleBtn, { backgroundColor: subtleBg, borderColor: cardBorder }]}
            activeOpacity={0.75}
          >
            {isExporting ? (
              <ActivityIndicator size="small" color={Brand.orange} />
            ) : (
              <Feather name="download" size={15} color={titleColor} />
            )}
          </TouchableOpacity>
          {canSyncTally && (
            <TouchableOpacity
              onPress={onSyncDebtors}
              disabled={isSyncing}
              style={[
                styles.syncBtn,
                {
                  backgroundColor: Brand.orange,
                  opacity: isSyncing ? 0.75 : 1,
                },
              ]}
              activeOpacity={0.8}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Feather name="refresh-cw" size={12} color="#ffffff" />
              )}
              <Text style={styles.syncBtnText}>{isSyncing ? 'Syncing' : 'Sync'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.bodyContent}>
        {/* Rounded Status + Company + Mode Card matching AdminTallyHeaderCard */}
        <View
          style={[
            styles.metaControlsCard,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <View style={styles.metaTopLine}>
            <View
              style={[
                styles.agentPill,
                {
                  backgroundColor:
                    isAgentOnline === true
                      ? 'rgba(16, 185, 129, 0.14)'
                      : isAgentOnline === false
                        ? 'rgba(239, 68, 68, 0.14)'
                        : subtleBg,
                  borderColor:
                    isAgentOnline === true
                      ? 'rgba(16, 185, 129, 0.35)'
                      : isAgentOnline === false
                        ? 'rgba(239, 68, 68, 0.35)'
                        : cardBorder,
                },
              ]}
            >
              <View style={[styles.agentDot, { backgroundColor: agentColor }]} />
              <Text style={[styles.agentText, { color: agentColor }]}>{agentLabel}</Text>
            </View>
            <Text style={[styles.syncSubtitle, { color: subColor }]} numberOfLines={1}>
              Last Sync: {formatDateTimeShort(kpi?.lastSyncTimestamp)}
            </Text>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity
              onPress={() => setCompanyPickerOpen(true)}
              style={[
                styles.companyPickerBtn,
                { backgroundColor: subtleBg, borderColor: cardBorder },
              ]}
              activeOpacity={0.75}
            >
              <Feather name="briefcase" size={13} color={Brand.orange} />
              <Text style={[styles.companyText, { color: titleColor }]} numberOfLines={1}>
                {selectedCompany === 'ALL' || !selectedCompany
                  ? 'All Tally Companies'
                  : selectedCompany}
              </Text>
              <Feather name="chevron-down" size={14} color={subColor} />
            </TouchableOpacity>

            <View
              style={[
                styles.segmentedBox,
                { backgroundColor: subtleBg, borderColor: cardBorder },
              ]}
            >
              <TouchableOpacity
                onPress={() => onChangeViewMode('DIRECTORY')}
                style={[
                  styles.segmentTab,
                  viewMode === 'DIRECTORY' && { backgroundColor: Brand.orange },
                ]}
                activeOpacity={0.8}
              >
                <Feather
                  name="list"
                  size={13}
                  color={viewMode === 'DIRECTORY' ? '#ffffff' : subColor}
                />
                <Text
                  style={[
                    styles.segmentText,
                    { color: viewMode === 'DIRECTORY' ? '#ffffff' : subColor },
                  ]}
                >
                  Directory
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onChangeViewMode('ANALYTICS')}
                style={[
                  styles.segmentTab,
                  viewMode === 'ANALYTICS' && { backgroundColor: Brand.orange },
                ]}
                activeOpacity={0.8}
              >
                <Feather
                  name="bar-chart-2"
                  size={13}
                  color={viewMode === 'ANALYTICS' ? '#ffffff' : subColor}
                />
                <Text
                  style={[
                    styles.segmentText,
                    { color: viewMode === 'ANALYTICS' ? '#ffffff' : subColor },
                  ]}
                >
                  Analysis
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

      {/* Executive Balance Card (Theme-Matched to bas_mobile) */}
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
            <Text style={[styles.heroOverline, { color: theme.textMuted }]}>DEBTORS DEBT AMOUNT</Text>
            <Text style={[styles.heroAmount, { color: isDark ? '#ffffff' : '#0f172a' }]}>
              {formatInrCurrency(debtorsDebtAmount)}
            </Text>
            <Text style={[styles.heroBaseline, { color: theme.textSecondary }]}>
              1st Sync Baseline: {formatInrCurrency(firstSyncDebt)}
            </Text>
          </View>
          <View
            style={[
              styles.activeBadgeBox,
              {
                backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.3) : Brand.orangeBorder,
              },
            ]}
          >
            <Text style={styles.activeBadgeNum}>{kpi?.totalDebtors ?? 0}</Text>
            <Text style={[styles.activeBadgeLabel, { color: theme.textSecondary }]}>Debtors</Text>
          </View>
        </View>

        {/* Recovery vs Debt Increase Comparison */}
        <View
          style={[
            styles.heroSplitRow,
            {
              backgroundColor: isDark ? '#1c1c1e' : '#f8fafc',
              borderColor: theme.border,
              borderWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          <View style={styles.heroMetricBox}>
            <View style={styles.heroMetricHeader}>
              <View style={[styles.dotIndicator, { backgroundColor: '#10b981' }]} />
              <Text style={[styles.heroMetricLabel, { color: theme.textMuted }]}>
                Recovered ({recoveryRange === 'CUSTOM' ? 'Range' : recoveryRange})
              </Text>
              {recoveryPercent > 0 && (
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#10b981' }}>
                  {recoveryPercent}%
                </Text>
              )}
            </View>
            <Text style={[styles.heroMetricValue, { color: '#10b981' }]}>
              {formatInrCurrency(displayedRecovered)}
            </Text>
            <Text style={{ fontSize: 9.5, color: theme.textMuted, marginTop: 2 }}>
              Post-sync cleared
            </Text>
          </View>

          <View style={[styles.heroDivider, { backgroundColor: theme.border }]} />

          <View style={styles.heroMetricBox}>
            <View style={styles.heroMetricHeader}>
              <View style={[styles.dotIndicator, { backgroundColor: '#ef4444' }]} />
              <Text style={[styles.heroMetricLabel, { color: theme.textMuted }]}>Debt Increase</Text>
            </View>
            <Text style={[styles.heroMetricValue, { color: '#ef4444' }]}>
              {formatInrCurrency(displayedDebtIncrease)}
            </Text>
            <Text
              style={{
                fontSize: 9.5,
                color: netDebtChange > 0 ? '#ef4444' : '#10b981',
                marginTop: 2,
              }}
              numberOfLines={1}
            >
              {recoveryRange === 'ALL'
                ? `Net ${netDebtChange >= 0 ? '+' : ''}${formatCompactInr(netDebtChange)} · Rem ${formatCompactInr(expectedRemainingDebt)}`
                : `New debt in ${recoveryRange}`}
            </Text>
          </View>
        </View>

        {/* Recovery Time Horizon Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {RECOVERY_PRESETS.map((preset) => {
            const active = recoveryRange === preset.key;
            return (
              <TouchableOpacity
                key={preset.key}
                onPress={() => {
                  if (preset.key === 'CUSTOM') {
                    setCustomDateModalOpen(true);
                  } else {
                    onChangeRecoveryRange(preset.key);
                  }
                }}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? Brand.orange : isDark ? '#1c1c1e' : '#f1f5f9',
                    borderColor: active ? Brand.orange : theme.border,
                  },
                ]}
                activeOpacity={0.75}
              >
                {preset.key === 'CUSTOM' && (
                  <Feather
                    name="calendar"
                    size={11}
                    color={active ? '#ffffff' : theme.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text
                  style={[
                    styles.presetChipText,
                    { color: active ? '#ffffff' : theme.textSecondary },
                  ]}
                >
                  {preset.key === 'CUSTOM' && customFromDate && customToDate
                    ? `${formatShortDate(customFromDate)} - ${formatShortDate(customToDate)}`
                    : preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Unified 4-Tile Attention Matrix */}
      <View
        style={[
          styles.attentionBar,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        {quickStats.map((q, idx) => {
          const isSelected = viewMode === 'DIRECTORY' && activeTab === q.tab;
          const iconName: keyof typeof Feather.glyphMap =
            q.tab === 'DUE_TODAY'
              ? 'clock'
              : q.tab === 'OVERDUE'
                ? 'alert-triangle'
                : q.tab === 'NO_DATE'
                  ? 'calendar'
                  : 'shield-off';
          return (
            <TouchableOpacity
              key={q.tab}
              onPress={() => onQuickSelectTab(isSelected ? 'ALL' : q.tab)}
              style={[
                styles.attentionTile,
                idx > 0 && {
                  borderLeftWidth: StyleSheet.hairlineWidth,
                  borderLeftColor: theme.border,
                },
                isSelected && {
                  backgroundColor: `${q.accent}16`,
                },
              ]}
              activeOpacity={0.75}
            >
              <View style={[styles.attentionIconPill, { backgroundColor: `${q.accent}1F` }]}>
                <Feather name={iconName} size={12} color={q.accent} />
              </View>
              <Text style={[styles.attentionCount, { color: theme.text }]}>
                {q.count}
              </Text>
              <Text
                style={[
                  styles.attentionLabel,
                  { color: isSelected ? q.accent : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {q.label}
              </Text>
              {isSelected && (
                <View style={[styles.attentionActiveBar, { backgroundColor: q.accent }]} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Company Picker Sheet */}
      <Modal
        visible={companyPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCompanyPickerOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setCompanyPickerOpen(false)}>
          <View style={styles.pickerOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.pickerCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={[styles.pickerHeader, { borderBottomColor: theme.border }]}>
                  <Text style={[styles.pickerTitle, { color: theme.text }]}>
                    Select Tally Company
                  </Text>
                  <TouchableOpacity onPress={() => setCompanyPickerOpen(false)}>
                    <Feather name="x" size={20} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 340 }}>
                  {['ALL', ...companies].map((c, idx) => {
                    const selected =
                      (c === 'ALL' && (!selectedCompany || selectedCompany === 'ALL')) ||
                      c === selectedCompany;
                    return (
                      <TouchableOpacity
                        key={`${c}-${idx}`}
                        onPress={() => {
                          onSelectCompany(c);
                          setCompanyPickerOpen(false);
                        }}
                        style={[
                          styles.companyOption,
                          {
                            backgroundColor: selected ? primaryAlpha(0.14) : 'transparent',
                            borderBottomColor: theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.companyOptionText,
                            { color: selected ? Brand.orange : theme.text },
                          ]}
                        >
                          {c === 'ALL' ? 'All Tally Companies' : c}
                        </Text>
                        {selected && <Feather name="check" size={16} color={Brand.orange} />}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Custom Recovery Range Calendar */}
      </View>
      <DateRangeCalendar
        visible={customDateModalOpen}
        onClose={() => setCustomDateModalOpen(false)}
        startDate={customFromDate}
        endDate={customToDate}
        title="Custom Recovery Period"
        onApply={(range) => {
          onApplyCustomDates(range.startDate, range.endDate);
          setCustomDateModalOpen(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 0,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '500',
  },
  navTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  bodyContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
  },
  metaControlsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: { elevation: 1 },
    }),
  },
  metaTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  agentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  agentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  agentText: {
    fontSize: 10,
    fontWeight: '700',
  },
  syncSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  syncPillBtnSpacer: {},
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: 17,
  },
  syncBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  companyPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
  },
  companyText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  segmentedBox: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segmentTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 9,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 4 },
    }),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroOverline: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#A1A1AA',
  },
  heroAmount: {
    fontSize: 27,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  heroBaseline: {
    fontSize: 11,
    color: '#A1A1AA',
    marginTop: 2,
  },
  activeBadgeBox: {
    backgroundColor: 'rgba(226, 194, 133, 0.14)',
    borderColor: 'rgba(226, 194, 133, 0.3)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  activeBadgeNum: {
    fontSize: 16,
    fontWeight: '800',
    color: Brand.orange,
  },
  activeBadgeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#D4D4D8',
  },
  heroSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  heroMetricBox: {
    flex: 1,
  },
  heroMetricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  dotIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroMetricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  heroMetricValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginHorizontal: 10,
  },
  presetRow: {
    paddingTop: 11,
    gap: 7,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  attentionBar: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  attentionTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 4,
    gap: 3,
    position: 'relative',
  },
  attentionIconPill: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  attentionCount: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  attentionLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  attentionActiveBar: {
    position: 'absolute',
    bottom: 0,
    left: 14,
    right: 14,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  pickerCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  companyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  companyOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
});
