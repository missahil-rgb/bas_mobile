// Breadcrumb: bas_mobile/src/components/staff/opportunities/OpportunityHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import {
  OpportunityStatsSummary,
  crmOpportunityService,
} from '../../../services/crmOpportunityService';

interface OpportunityHeaderCardProps {
  stats: OpportunityStatsSummary;
}

export const OpportunityHeaderCard: React.FC<OpportunityHeaderCardProps> = ({
  stats,
}) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.cardContainer,
        {
          backgroundColor: isDark ? '#141414' : '#1e1b4b',
          borderColor: isDark ? '#262626' : '#312e81',
        },
      ]}
    >
      {/* Decorative Blur / Highlight */}
      <View
        style={[
          styles.decorativeGlow,
          { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.15)' },
        ]}
      />

      {/* Header Top Row */}
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <View style={styles.iconBadge}>
            <Feather name="trending-up" size={17} color="#a5b4fc" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Sales Opportunities</Text>
          </View>
        </View>
      </View>

      {/* Metrics Grid (2 columns) */}
      <View
        style={[
          styles.statsGrid,
          {
            backgroundColor: isDark ? '#1a1a1a' : 'rgba(15, 23, 42, 0.45)',
            borderColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.08)',
          },
        ]}
      >
        {/* Row 1: Total Deals & Total Value */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>TOTAL DEALS</Text>
            <Text style={styles.statValue}>{stats.totalCount}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>PIPELINE VALUE</Text>
            <Text style={[styles.statValue, { color: '#38bdf8' }]}>
              {crmOpportunityService.formatCurrency(stats.totalValue)}
            </Text>
          </View>
        </View>

        <View style={[styles.gridDivider, { backgroundColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.08)' }]} />

        {/* Row 2: Active Open & Closed Won */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>ACTIVE OPEN</Text>
            <View style={styles.valWithSub}>
              <Text style={[styles.statValue, { color: '#60a5fa' }]}>{stats.openCount}</Text>
              <Text style={styles.statSubValue}>
                ({crmOpportunityService.formatCurrency(stats.openValue)})
              </Text>
            </View>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>CLOSED WON</Text>
            <View style={styles.valWithSub}>
              <Text style={[styles.statValue, { color: '#34d399' }]}>{stats.wonCount}</Text>
              <Text style={styles.statSubValue}>
                ({crmOpportunityService.formatCurrency(stats.wonValue)})
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.gridDivider, { backgroundColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.08)' }]} />

        {/* Row 3: Closed Lost & Win Rate */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>CLOSED LOST</Text>
            <Text style={[styles.statValue, { color: '#f87171' }]}>{stats.lostCount}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>WIN CONVERSION RATE</Text>
            <Text style={[styles.statValue, { color: '#f59e0b' }]}>{stats.winRate}%</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  decorativeGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    color: '#c7d2fe',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  statsGrid: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 4,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  statBoxRightBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
  },
  gridDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  valWithSub: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  statSubValue: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
});

