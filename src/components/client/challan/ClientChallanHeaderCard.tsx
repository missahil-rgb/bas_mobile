import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { ClientChallanStats } from '../../../client';

export interface ClientChallanHeaderCardProps {
  stats: ClientChallanStats;
}

const formatCompactInr = (amount: number): string => {
  const n = Number(amount || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
  return `₹${n.toLocaleString('en-IN')}`;
};

export const ClientChallanHeaderCard: React.FC<ClientChallanHeaderCardProps> = ({
  stats,
}) => {
  const { isDark } = useTheme();
  const labelColor = isDark ? '#a3a3a3' : '#64748b';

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
      <View style={styles.topRow}>
        <View style={styles.hintRow}>
          <Feather name="file-text" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.count} Records</Text>
        </View>
      </View>

      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Tax Challans
      </Text>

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
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Received:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {formatCompactInr(stats.totalReceived)}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Paid:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                {formatCompactInr(stats.totalPaid)}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Balance:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {formatCompactInr(stats.totalBalance)}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Records:{' '}
              <Text style={[styles.statValue, { color: '#8b5cf6' }]}>
                {stats.count}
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
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 4,
  },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hintText: { fontSize: 12, fontWeight: '700', color: Brand.orange },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  statsGrid: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statCol: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  statColRight: { paddingLeft: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statLabel: { fontSize: 13, fontWeight: '600' },
  statValue: { fontSize: 13.5, fontWeight: '800' },
});
