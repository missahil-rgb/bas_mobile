// Breadcrumb: bas_mobile/src/components/admin/dashboard/MdExecutiveHeroCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  MdFinancialOverview,
  MdTimeframe,
  formatInrCompact,
  formatInrFull,
} from './adminDashboardService';
import { hapticFeedback } from '../../../utils/haptics';
import { Brand } from '@/constants/theme';

interface MdExecutiveHeroCardProps {
  executiveName: string;
  timeframe: MdTimeframe;
  onTimeframeChange: (tf: MdTimeframe) => void;
  financial: MdFinancialOverview;
  pendingApprovalsCount: number;
  onOpenPayments: () => void;
  onOpenMemos: () => void;
  lastSyncedAt?: string;
}

const TIMEFRAMES: { key: MdTimeframe; label: string }[] = [
  { key: 'TODAY', label: 'Today' },
  { key: 'MONTH', label: 'This Month' },
  { key: 'ALL', label: 'All Time' },
];

const getGreetingPrefix = (): string => {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
};

export const MdExecutiveHeroCard: React.FC<MdExecutiveHeroCardProps> = ({
  executiveName,
  timeframe,
  onTimeframeChange,
  financial,
  pendingApprovalsCount,
  onOpenPayments,
  onOpenMemos,
  lastSyncedAt,
}) => {
  const efficiencyPct = Math.max(
    0,
    Math.min(100, Math.round(financial.collectionEfficiency || 0))
  );
  const periodCashLabel =
    timeframe === 'TODAY'
      ? "Today's Realized Cash"
      : timeframe === 'MONTH'
        ? 'Month Cash & Advances'
        : 'Lifetime Collections';

  const cashHeadline =
    timeframe === 'TODAY' && financial.todayCollected > 0 && financial.collectedTotal === 0
      ? financial.todayCollected
      : financial.collectedTotal;

  const marginPositive = financial.grossMarginPayroll >= 0;

  return (
    <View style={styles.card}>
      {/* Subtle geometric boardroom accent */}
      <View style={styles.glowTopRight} />
      <View style={styles.glowBottomLeft} />

      {/* Top identity + status strip */}
      <View style={styles.topRow}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <View style={styles.roleBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.roleBadgeText}>EXECUTIVE COMMAND • MD VIEW</Text>
          </View>
          <Text style={styles.greeting} numberOfLines={1}>
            {getGreetingPrefix()}, {executiveName}
          </Text>
        </View>

        <View style={styles.rightHeaderCol}>
          {pendingApprovalsCount > 0 ? (
            <View style={styles.attentionChip}>
              <Feather name="zap" size={11} color="#FBBF24" />
              <Text style={styles.attentionChipText}>
                {pendingApprovalsCount} Action{pendingApprovalsCount === 1 ? '' : 's'}
              </Text>
            </View>
          ) : (
            <View style={[styles.attentionChip, styles.clearChip]}>
              <Feather name="shield" size={11} color="#34D399" />
              <Text style={[styles.attentionChipText, { color: '#34D399' }]}>
                All Clear
              </Text>
            </View>
          )}
          {lastSyncedAt ? (
            <Text style={styles.syncText}>Synced {lastSyncedAt}</Text>
          ) : null}
        </View>
      </View>

      {/* Timeframe selector */}
      <View style={styles.timeframeBar}>
        {TIMEFRAMES.map((tf) => {
          const active = timeframe === tf.key;
          return (
            <TouchableOpacity
              key={tf.key}
              style={[styles.tfBtn, active && styles.tfBtnActive]}
              onPress={() => {
                if (!active) {
                  hapticFeedback.selection();
                  onTimeframeChange(tf.key);
                }
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.tfText, active && styles.tfTextActive]}>
                {tf.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Primary Financial Headline */}
      <View style={styles.headlineSection}>
        <View style={styles.headlineLeft}>
          <Text style={styles.headlineLabel}>{periodCashLabel}</Text>
          <View style={styles.headlineValueRow}>
            <Text style={styles.headlineValue}>
              {financial.available ? formatInrCompact(cashHeadline) : 'Restricted'}
            </Text>
            {financial.available && financial.todayCollected > 0 && timeframe !== 'TODAY' ? (
              <View style={styles.todayPill}>
                <Feather name="arrow-up-right" size={11} color="#34D399" />
                <Text style={styles.todayPillText}>
                  {formatInrCompact(financial.todayCollected)} today
                </Text>
              </View>
            ) : null}
          </View>
          {financial.available ? (
            <Text style={styles.subCaption}>
              Expected Fees: {formatInrFull(financial.expectedRevenue)}
            </Text>
          ) : (
            <Text style={styles.subCaption}>
              Financial metrics require billing permissions
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.efficiencyBadge}
          onPress={() => {
            hapticFeedback.selection();
            onOpenPayments();
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.efficiencyNum}>{efficiencyPct}%</Text>
          <Text style={styles.efficiencyLabel}>Collection{'\n'}Efficiency</Text>
        </TouchableOpacity>
      </View>

      {/* Collection progress track */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${efficiencyPct}%` }]} />
      </View>

      {/* Bottom 3 Executive Financial Pillars */}
      <View style={styles.pillarsRow}>
        <TouchableOpacity
          style={styles.pillarBox}
          onPress={() => {
            hapticFeedback.selection();
            onOpenPayments();
          }}
          activeOpacity={0.75}
        >
          <Text style={styles.pillarLabel}>Receivables</Text>
          <Text style={[styles.pillarValue, { color: '#FBBF24' }]} numberOfLines={1}>
            {financial.available ? formatInrCompact(financial.outstandingRevenue) : '—'}
          </Text>
          <Text style={styles.pillarHint} numberOfLines={1}>
            View ledger →
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.pillarBox}
          onPress={() => {
            hapticFeedback.selection();
            onOpenMemos();
          }}
          activeOpacity={0.75}
        >
          <Text style={styles.pillarLabel}>Payroll Outflow</Text>
          <Text style={styles.pillarValue} numberOfLines={1}>
            {financial.available ? formatInrCompact(financial.payrollActualCost) : '—'}
          </Text>
          <Text style={styles.pillarHint} numberOfLines={1}>
            CTC {formatInrCompact(financial.ctcMonthlyCost)}
          </Text>
        </TouchableOpacity>

        <View style={styles.pillarBox}>
          <Text style={styles.pillarLabel}>Net Margin</Text>
          <Text
            style={[
              styles.pillarValue,
              { color: marginPositive ? '#34D399' : '#F87171' },
            ]}
            numberOfLines={1}
          >
            {financial.available ? formatInrCompact(financial.grossMarginPayroll) : '—'}
          </Text>
          <Text style={styles.pillarHint} numberOfLines={1}>
            {financial.available
              ? `${financial.marginPercentPayroll}% of expected`
              : '—'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0B1220',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  glowTopRight: {
    position: 'absolute',
    top: -45,
    right: -35,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  glowBottomLeft: {
    position: 'absolute',
    bottom: -55,
    left: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#F59E0B',
  },
  greeting: {
    fontSize: 19,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
  },
  rightHeaderCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  attentionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.32)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  clearChip: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(16, 185, 129, 0.32)',
  },
  attentionChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FBBF24',
  },
  syncText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
  },
  timeframeBar: {
    flexDirection: 'row',
    backgroundColor: '#111C31',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  tfBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  tfBtnActive: {
    backgroundColor: Brand.orange,
  },
  tfText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  tfTextActive: {
    color: '#FFFFFF',
  },
  headlineSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headlineLeft: {
    flex: 1,
    paddingRight: 10,
  },
  headlineLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: '#94A3B8',
    marginBottom: 4,
  },
  headlineValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  headlineValue: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  todayPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34D399',
  },
  subCaption: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 4,
  },
  efficiencyBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 82,
  },
  efficiencyNum: {
    fontSize: 20,
    fontWeight: '900',
    color: '#34D399',
  },
  efficiencyLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#CBD5E1',
    textAlign: 'center',
    marginTop: 2,
    lineHeight: 11,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#1E293B',
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 99,
  },
  pillarsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillarBox: {
    flex: 1,
    backgroundColor: '#111C31',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 14,
    padding: 10,
  },
  pillarLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 4,
  },
  pillarValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  pillarHint: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 3,
  },
});

