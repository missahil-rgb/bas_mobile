import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export interface ClientMemoStats {
  active: number;
  done: number;
  overdue: number;
  fees: number;
  total: number;
}

export interface ClientMemoHeaderCardProps {
  stats: ClientMemoStats;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
}

const formatCompactCurrency = (amount: number): string => {
  const n = Number(amount || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
  return `₹${n.toLocaleString('en-IN')}`;
};

export const ClientMemoHeaderCard: React.FC<ClientMemoHeaderCardProps> = ({
  stats,
  onSelectStatus,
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
      {/* Top Count */}
      <View style={styles.topRow}>
        <View style={styles.hintRow}>
          <Feather name="file-text" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.total} Memos</Text>
        </View>
      </View>

      {/* Main Title */}
      <View style={styles.titleBlock}>
        <Text
          style={[
            styles.mainTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          My Memos
        </Text>
      </View>

      {/* 2x2 Dot Stats Grid matching AdminMemoHeaderCard */}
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
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.75}
            onPress={() => {
              hapticFeedback.selection();
              onSelectStatus('IN_PROGRESS');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Active:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                {stats.active}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.75}
            onPress={() => {
              hapticFeedback.selection();
              onSelectStatus('COMPLETED');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Done:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.done}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <TouchableOpacity
            style={styles.statCol}
            activeOpacity={0.75}
            onPress={() => {
              hapticFeedback.selection();
              onSelectStatus('OVERDUE');
            }}
          >
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Overdue:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.overdue}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCol, styles.statColRight]}
            activeOpacity={0.75}
            onPress={() => {
              hapticFeedback.selection();
              onSelectStatus('ALL');
            }}
          >
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Fees:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {formatCompactCurrency(stats.fees)}
              </Text>
            </Text>
          </TouchableOpacity>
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
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  titleBlock: {
    marginBottom: 12,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statsGrid: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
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
    gap: 7,
  },
  statColRight: {
    paddingLeft: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
