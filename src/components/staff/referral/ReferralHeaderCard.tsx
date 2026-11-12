// Breadcrumb: bas_mobile/src/components/staff/referral/ReferralHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ReferralStats } from './referralService';

export interface ReferralHeaderCardProps {
  stats: ReferralStats;
}

export const ReferralHeaderCard: React.FC<ReferralHeaderCardProps> = ({ stats }) => {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      {/* Top Banner Tag */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(99, 102, 241, 0.15)'
                : '#eef2ff',
              borderColor: isDark
                ? 'rgba(99, 102, 241, 0.3)'
                : '#c7d2fe',
            },
          ]}
        >
          <Feather name="share-2" size={11} color="#6366f1" />
          <Text style={styles.tagText}>CANDIDATE REFERRAL</Text>
        </View>

        <View style={styles.rewardHint}>
          <Feather name="award" size={12} color={Brand.orange} />
          <Text style={styles.rewardHintText}>Hiring Incentives</Text>
        </View>
      </View>

      {/* Main Title & Subtitle */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Employee Referrals
      </Text>
      <Text
        style={[
          styles.subtitle,
          { color: isDark ? '#8c8c8c' : '#64748b' },
        ]}
      >
        Recommend talented colleagues, track recruitment progress, and earn referral bonuses.
      </Text>

      {/* Stats in Clean Text Form */}
      <View
        style={[
          styles.statsTextRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.statItem}>
          <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
          <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            Total: <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>{stats.total}</Text>
          </Text>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
          <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            In Review: <Text style={[styles.statValue, { color: '#f59e0b' }]}>{stats.inReview}</Text>
          </Text>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
          <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            Joined: <Text style={[styles.statValue, { color: '#10b981' }]}>{stats.joined}</Text>
          </Text>
        </View>

        <View style={styles.statItem}>
          <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
          <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            Rejected: <Text style={[styles.statValue, { color: '#ef4444' }]}>{stats.rejected}</Text>
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#6366f1',
  },
  rewardHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rewardHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    marginBottom: 12,
  },
  statsTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});

