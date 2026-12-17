import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

export interface ClientWorkflowHeaderCardProps {
  overallProgress: number;
  total: number;
  inProgress: number;
  completed: number;
}

export const ClientWorkflowHeaderCard: React.FC<ClientWorkflowHeaderCardProps> = ({
  overallProgress,
  total,
  inProgress,
  completed,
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
          <Feather name="git-branch" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{total} Requests</Text>
        </View>
      </View>

      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        My Workflows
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
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Progress:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {overallProgress}%
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#6366f1' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Total:{' '}
              <Text style={[styles.statValue, { color: '#6366f1' }]}>{total}</Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              In Progress:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {inProgress}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {completed}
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
