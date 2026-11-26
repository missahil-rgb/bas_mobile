// Breadcrumb: bas_mobile/src/components/admin/tally/AdminTallyHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { TallyStats } from './adminTallyService';

export interface AdminTallyHeaderCardProps {
  stats: TallyStats;
}

export const AdminTallyHeaderCard: React.FC<AdminTallyHeaderCardProps> = ({
  stats,
}) => {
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
      {/* Top Tag & Count Hint matching AdminReferralHeaderCard */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
              borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe',
            },
          ]}
        >
          <Feather name="server" size={11} color="#6366f1" />
          <Text style={styles.tagText}>TALLY SYNC BRIDGE</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="link" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>
            {stats.totalConnections}{' '}
            {stats.totalConnections === 1 ? 'Connection' : 'Connections'}
          </Text>
        </View>
      </View>

      {/* Main Title */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Tally Connector Agents
      </Text>

      {/* 2x2 Dot Indicator Stats Grid */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Total Agents:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.totalConnections}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Active:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.activeConnections}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Companies:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.totalCompanies}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor:
                    stats.inactiveConnections > 0 ? '#ef4444' : '#94a3b8',
                },
              ]}
            />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Inactive:{' '}
              <Text
                style={[
                  styles.statValue,
                  {
                    color:
                      stats.inactiveConnections > 0
                        ? '#ef4444'
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {stats.inactiveConnections}
              </Text>
            </Text>
          </View>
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
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  statsGrid: {
    paddingTop: 10,
    borderTopWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statColRight: {
    paddingLeft: 10,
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
