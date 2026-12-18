import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export interface ClientSupportHeaderCardProps {
  total: number;
  open: number;
  active: number;
  resolved: number;
  onNewTicket: () => void;
}

export const ClientSupportHeaderCard: React.FC<ClientSupportHeaderCardProps> = ({
  total,
  open,
  active,
  resolved,
  onNewTicket,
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
        <TouchableOpacity
          style={styles.newBtn}
          activeOpacity={0.85}
          onPress={() => {
            hapticFeedback.selection();
            onNewTicket();
          }}
        >
          <Feather name="plus" size={13} color="#ffffff" />
          <Text style={styles.newBtnText}>Open New Ticket</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Support Tickets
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
            <View style={[styles.dot, { backgroundColor: '#6366f1' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Total:{' '}
              <Text style={[styles.statValue, { color: '#6366f1' }]}>{total}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Open:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>{open}</Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Active:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>{active}</Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: labelColor }]} numberOfLines={1}>
              Resolved:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>{resolved}</Text>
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
    marginBottom: 6,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  newBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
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
