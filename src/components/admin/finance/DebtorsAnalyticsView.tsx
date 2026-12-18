// Breadcrumb: bas_mobile/src/components/admin/finance/DebtorsAnalyticsView.tsx

import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { DateRangeCalendar } from '../../common/DateRangeCalendar';
import {
  AnalyticsTimeRange,
  DebtorsAnalyticsResponse,
  TopDebtorItem,
} from './debtorsRecoveryTypes';
import { formatCompactInr, formatInrCurrency, formatShortDate } from './debtorsRecoveryFormatters';

interface DebtorsAnalyticsViewProps {
  headerNode: React.ReactNode;
  analytics: DebtorsAnalyticsResponse | null;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  range: AnalyticsTimeRange;
  onChangeRange: (range: AnalyticsTimeRange) => void;
  customFromDate: string;
  customToDate: string;
  onApplyCustomRange: (from: string, to: string) => void;
  onInspectPartyInDirectory: (partyName: string) => void;
  onScroll?: (event: any) => void;
}

const RANGE_OPTIONS: { key: AnalyticsTimeRange; label: string }[] = [
  { key: '15D', label: '15D' },
  { key: '30D', label: '30D' },
  { key: '90D', label: '90D' },
  { key: '1Y', label: '1Y' },
  { key: 'ALL', label: 'All Time' },
  { key: 'CUSTOM', label: 'Custom' },
];

const FUNNEL_COLORS = ['#64748B', '#F59E0B', '#A855F7', '#3B82F6', '#10B981'];
const AGING_COLORS: Record<string, string> = {
  '0-30 Days': '#10B981',
  '31-60 Days': '#F59E0B',
  '61-90 Days': '#F97316',
  '90+ Days': '#EF4444',
};

export const DebtorsAnalyticsView: React.FC<DebtorsAnalyticsViewProps> = ({
  headerNode,
  analytics,
  isLoading,
  isRefreshing,
  onRefresh,
  range,
  onChangeRange,
  customFromDate,
  customToDate,
  onApplyCustomRange,
  onInspectPartyInDirectory,
  onScroll,
}) => {
  const { theme } = useTheme();
  const [dateModalOpen, setDateModalOpen] = useState(false);

  const maxTrendVal = useMemo(() => {
    const pts = analytics?.trend || [];
    const max = Math.max(
      1,
      ...pts.map((p) => Math.max(Number(p.debtAmount || 0), Number(p.recoveredAmount || 0)))
    );
    return max;
  }, [analytics]);

  const maxAgingAmount = useMemo(() => {
    const buckets = analytics?.agingBuckets || [];
    return Math.max(1, ...buckets.map((b) => Number(b.amount || 0)));
  }, [analytics]);

  const totalStatusAmount = useMemo(() => {
    const dist = analytics?.statusDistribution || [];
    return Math.max(
      1,
      dist.reduce((sum, d) => sum + Number(d.amount || 0), 0)
    );
  }, [analytics]);

  const kpi = analytics?.kpi;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={Brand.orange}
          colors={[Brand.orange]}
        />
      }
      contentContainerStyle={{ paddingBottom: 110 }}
    >
      {headerNode}

      {/* Horizon Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizonRow}
      >
        {RANGE_OPTIONS.map((opt) => {
          const active = range === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => {
                if (opt.key === 'CUSTOM') {
                  setDateModalOpen(true);
                } else {
                  onChangeRange(opt.key);
                }
              }}
              style={[
                styles.horizonPill,
                {
                  backgroundColor: active ? Brand.orange : theme.card,
                  borderColor: active ? Brand.orange : theme.border,
                },
              ]}
            >
              {opt.key === 'CUSTOM' && (
                <Feather
                  name="calendar"
                  size={12}
                  color={active ? '#ffffff' : theme.textSecondary}
                />
              )}
              <Text
                style={[
                  styles.horizonText,
                  { color: active ? '#ffffff' : theme.textSecondary },
                ]}
              >
                {opt.key === 'CUSTOM' && customFromDate && customToDate
                  ? `${formatShortDate(customFromDate)} - ${formatShortDate(customToDate)}`
                  : opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {isLoading && !analytics ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Brand.orange} />
          <Text style={{ fontSize: 13, color: theme.textMuted }}>
            Computing Financial Telemetry...
          </Text>
        </View>
      ) : !analytics ? (
        <View style={styles.loadingState}>
          <Feather name="bar-chart-2" size={34} color={theme.textMuted} />
          <Text style={{ fontSize: 13, color: theme.textMuted }}>
            Analytics data unavailable. Pull to refresh.
          </Text>
        </View>
      ) : (
        <View style={styles.bodyContainer}>
          {/* 4 Executive KPI Cards */}
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Outstanding Dues</Text>
              <Text style={[styles.kpiVal, { color: theme.text }]}>
                {formatCompactInr(kpi?.totalOutstanding ?? 0)}
              </Text>
              <Text style={[styles.kpiHint, { color: Brand.orange }]}>
                {kpi?.totalDebtors ?? 0} active parties
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Recovered Capital</Text>
              <Text style={[styles.kpiVal, { color: '#10B981' }]}>
                {formatCompactInr(kpi?.totalRecovered ?? 0)}
              </Text>
              <Text style={[styles.kpiHint, { color: '#10B981' }]}>
                {Number(kpi?.recoveryRate || 0).toFixed(1)}% ({kpi?.clearedDebtors ?? 0} cleared)
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Critical Risk (&gt;90d)</Text>
              <Text style={[styles.kpiVal, { color: '#EF4444' }]}>
                {formatCompactInr(kpi?.criticalRiskAmount ?? 0)}
              </Text>
              <Text style={[styles.kpiHint, { color: '#EF4444' }]}>
                {kpi?.criticalRiskCount ?? 0} chronic accounts
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Collection Velocity</Text>
              <Text style={[styles.kpiVal, { color: '#60A5FA' }]}>
                {kpi?.avgOverdueDays ?? 0}d DSO
              </Text>
              <Text style={[styles.kpiHint, { color: '#60A5FA' }]}>
                {Number(kpi?.collectionEfficiency || 0).toFixed(0)}% eff · {kpi?.totalFollowUps ?? 0} logs
              </Text>
            </View>
          </View>

          {/* 5-Stage Pipeline Conversion Funnel */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="filter" size={15} color={Brand.orange} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Recovery Pipeline Funnel
              </Text>
            </View>
            <View style={styles.funnelList}>
              {(analytics.funnelStages || []).map((stage, idx) => {
                const barColor = stage.color || FUNNEL_COLORS[idx % FUNNEL_COLORS.length];
                const pct = Math.min(100, Math.max(4, Number(stage.conversionRate || 0)));
                return (
                  <View key={`funnel-${stage.stage}-${idx}`} style={styles.funnelRow}>
                    <View style={styles.funnelMeta}>
                      <Text style={[styles.funnelStage, { color: theme.text }]}>
                        {stage.stage}. {stage.name} ({stage.count})
                      </Text>
                      <Text style={[styles.funnelAmount, { color: theme.textSecondary }]}>
                        {formatCompactInr(stage.amount)} · {Number(stage.conversionRate || 0).toFixed(1)}%
                      </Text>
                    </View>
                    <View style={[styles.trackBar, { backgroundColor: theme.surface }]}>
                      <View
                        style={[
                          styles.fillBar,
                          { width: `${pct}%`, backgroundColor: barColor },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Aging Schedule & Bucket Exposure */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="layers" size={15} color="#EF4444" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Aging Schedule & Bucket Exposure
              </Text>
            </View>

            {/* Visual Vertical Columns */}
            <View style={styles.agingColsRow}>
              {(analytics.agingBuckets || []).map((b, idx) => {
                const colColor = b.color || AGING_COLORS[b.bucket] || Brand.orange;
                const heightPct = Math.max(
                  10,
                  Math.round((Number(b.amount || 0) / maxAgingAmount) * 100)
                );
                return (
                  <View key={`aging-${b.bucket}-${idx}`} style={styles.agingCol}>
                    <Text style={[styles.agingColPct, { color: colColor }]}>
                      {Number(b.percentage || 0).toFixed(0)}%
                    </Text>
                    <View style={[styles.agingBarTrack, { backgroundColor: theme.surface }]}>
                      <View
                        style={[
                          styles.agingBarFill,
                          { height: `${heightPct}%`, backgroundColor: colColor },
                        ]}
                      />
                    </View>
                    <Text style={[styles.agingColLabel, { color: theme.textSecondary }]} numberOfLines={1}>
                      {String(b.bucket || '').replace(' Days', 'd')}
                    </Text>
                    <Text style={[styles.agingColVal, { color: theme.text }]} numberOfLines={1}>
                      {formatCompactInr(b.amount)}
                    </Text>
                    <Text style={[styles.agingColCount, { color: theme.textMuted }]}>
                      {b.count ?? 0} accts
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Cash Recovery Trajectory (Trend Bars) */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="trending-up" size={15} color="#10B981" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Cash Recovery Trajectory
              </Text>
            </View>
            {analytics.trend && analytics.trend.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.trendBarsRow}
                >
                  {analytics.trend.map((pt, i) => {
                    const debtH = Math.max(
                      6,
                      Math.round((Number(pt.debtAmount || 0) / maxTrendVal) * 86)
                    );
                    const recH = Math.max(
                      4,
                      Math.round((Number(pt.recoveredAmount || 0) / maxTrendVal) * 86)
                    );
                    return (
                      <View key={`trend-${pt.date || i}-${i}`} style={styles.trendPointCol}>
                        <View style={styles.trendPairWrap}>
                          <View
                            style={[
                              styles.trendBar,
                              { height: debtH, backgroundColor: Brand.orange },
                            ]}
                          />
                          <View
                            style={[
                              styles.trendBar,
                              { height: recH, backgroundColor: '#10B981' },
                            ]}
                          />
                        </View>
                        <Text style={[styles.trendDateLabel, { color: theme.textMuted }]} numberOfLines={1}>
                          {pt.formattedDate || pt.date || ''}
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
                <View style={[styles.legendFooter, { borderTopColor: theme.border }]}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Brand.orange }]} />
                    <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                      Dues: {formatCompactInr(kpi?.totalOutstanding)}
                    </Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                    <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                      Collected: {formatCompactInr(kpi?.totalRecovered)}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 16 }}>
                No trajectory snapshots available for this period.
              </Text>
            )}
          </View>

          {/* Status Distribution */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="pie-chart" size={15} color="#A855F7" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Debtor Status Distribution
              </Text>
            </View>

            {/* Stacked Horizontal Bar */}
            <View style={[styles.stackedBar, { backgroundColor: theme.surface }]}>
              {(analytics.statusDistribution || [])
                .filter((st) => (Number(st.amount || 0) / totalStatusAmount) * 100 > 0.5)
                .map((st, idx) => {
                  const widthPct = (Number(st.amount || 0) / totalStatusAmount) * 100;
                  return (
                    <View
                      key={`stack-${st.status || idx}-${idx}`}
                      style={{
                        width: `${widthPct}%`,
                        height: '100%',
                        backgroundColor: st.color || Brand.orange,
                      }}
                    />
                  );
                })}
            </View>

            <View style={styles.statusList}>
              {(analytics.statusDistribution || []).map((st, idx) => (
                <View key={`status-${st.status || idx}-${idx}`} style={styles.statusRow}>
                  <View style={styles.statusRowLeft}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: st.color || Brand.orange },
                      ]}
                    />
                    <Text style={[styles.statusLabel, { color: theme.text }]}>
                      {String(st.label || st.status || '')}
                    </Text>
                    <Text style={[styles.statusCount, { color: theme.textMuted }]}>
                      ({st.count ?? 0})
                    </Text>
                  </View>
                  <Text style={[styles.statusAmt, { color: theme.textSecondary }]}>
                    {formatInrCurrency(st.amount)}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Follow-Up Channel Conversion Rates */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="activity" size={15} color="#3B82F6" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Follow-Up Channel Conversion
              </Text>
            </View>

            <View style={styles.channelList}>
              {(analytics.followUpChannels || []).length === 0 ? (
                <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 10 }}>
                  No follow-up logs recorded yet.
                </Text>
              ) : (
                analytics.followUpChannels.map((ch, idx) => (
                  <View key={`ch-${ch.channel || idx}-${idx}`} style={styles.channelRow}>
                    <View style={styles.channelTop}>
                      <Text style={[styles.channelMode, { color: theme.text }]}>
                        {String(ch.label || ch.channel || '').toUpperCase()} ({ch.count ?? 0} touches)
                      </Text>
                      <Text style={styles.channelRate}>
                        {Number(ch.conversionRate || 0).toFixed(0)}% conv
                      </Text>
                    </View>
                    <View style={[styles.trackBar, { backgroundColor: theme.surface }]}>
                      <View
                        style={[
                          styles.fillBar,
                          {
                            width: `${Math.min(100, Math.max(4, Number(ch.conversionRate || 0)))}%`,
                            backgroundColor: '#3B82F6',
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.channelMeta, { color: theme.textMuted }]}>
                      Successful: {ch.successCount ?? 0} / {ch.count ?? 0} converted
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>

          {/* Top High-Exposure Debtors */}
          <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="alert-circle" size={15} color="#F97316" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Top High-Exposure Debtors
              </Text>
            </View>
            {(analytics.topDebtors || []).length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 12 }}>
                No active debtor dues recorded.
              </Text>
            ) : (
              analytics.topDebtors.map((td: TopDebtorItem, idx) => (
                <TouchableOpacity
                  key={`top-${td.id || idx}-${idx}`}
                  onPress={() => onInspectPartyInDirectory(td.partyName)}
                  style={[styles.topDebtorRow, { borderBottomColor: theme.border }]}
                  activeOpacity={0.75}
                >
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>#{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.topParty, { color: theme.text }]} numberOfLines={1}>
                      {td.partyName}
                    </Text>
                    <Text style={[styles.topMeta, { color: theme.textMuted }]} numberOfLines={1}>
                      {td.agingDays ?? 0}d · {td.status} · {td.sharePercentage ?? 0}% share
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.topAmt, { color: theme.text }]}>
                      {formatCompactInr(td.debitAmount)}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#10B981', fontWeight: '600' }}>
                      Rec: {formatCompactInr(td.totalRecovered)}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={15} color={theme.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      )}

      <DateRangeCalendar
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        startDate={customFromDate}
        endDate={customToDate}
        title="Analytics Time Horizon"
        onApply={(r) => {
          onApplyCustomRange(r.startDate, r.endDate);
          setDateModalOpen(false);
        }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  horizonRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 7,
  },
  horizonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  horizonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  loadingState: {
    paddingVertical: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  bodyContainer: {
    paddingHorizontal: 14,
    gap: 12,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  kpiCard: {
    width: '48.5%',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    gap: 3,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 18,
    fontWeight: '900',
  },
  kpiHint: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  funnelList: {
    gap: 10,
  },
  funnelRow: {
    gap: 5,
  },
  funnelMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  funnelStage: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  funnelAmount: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  trackBar: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fillBar: {
    height: '100%',
    borderRadius: 4,
  },
  agingColsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 6,
  },
  agingCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  agingColPct: {
    fontSize: 11,
    fontWeight: '800',
  },
  agingBarTrack: {
    width: '62%',
    height: 92,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  agingBarFill: {
    width: '100%',
    borderRadius: 6,
  },
  agingColLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  agingColVal: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  agingColCount: {
    fontSize: 10,
  },
  trendBarsRow: {
    gap: 14,
    paddingTop: 8,
    paddingBottom: 4,
  },
  trendPointCol: {
    alignItems: 'center',
    gap: 6,
    minWidth: 38,
  },
  trendPairWrap: {
    height: 90,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  trendBar: {
    width: 10,
    borderRadius: 4,
  },
  trendDateLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  legendFooter: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  stackedBar: {
    height: 12,
    borderRadius: 6,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  statusList: {
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  statusCount: {
    fontSize: 11.5,
  },
  statusAmt: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  channelList: {
    gap: 10,
  },
  channelRow: {
    gap: 4,
  },
  channelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  channelMode: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  channelRate: {
    fontSize: 12,
    fontWeight: '800',
    color: '#3B82F6',
  },
  channelMeta: {
    fontSize: 11,
  },
  topDebtorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(226, 194, 133, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  topParty: {
    fontSize: 13,
    fontWeight: '700',
  },
  topMeta: {
    fontSize: 11,
    marginTop: 1,
  },
  topAmt: {
    fontSize: 13,
    fontWeight: '800',
  },
});
