import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export const StatsGrid: React.FC = () => {
  const { theme, isDark } = useTheme();

  const stats = [
    {
      title: 'Pending Tasks',
      value: '12',
      change: '4 due today',
      icon: 'check-circle',
      iconBg: isDark ? primaryAlpha(0.18) : Brand.orangeBorder,
      iconColor: Brand.orange,
    },
    {
      title: 'Completed',
      value: '28',
      change: '+18% this wk',
      icon: 'award',
      iconBg: isDark ? 'rgba(34,197,94,0.18)' : '#dcfce7',
      iconColor: '#22c55e',
    },
    {
      title: 'Unread Chats',
      value: '5',
      change: '3 channels',
      icon: 'message-square',
      iconBg: isDark ? 'rgba(99,102,241,0.18)' : '#e0e7ff',
      iconColor: '#6366f1',
    },
    {
      title: 'Performance',
      value: '+24.8%',
      change: 'Score 98/100',
      icon: 'trending-up',
      iconBg: isDark ? 'rgba(234,179,8,0.18)' : '#fef3c7',
      iconColor: '#eab308',
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Overview & Metrics</Text>
      <View style={styles.grid}>
        {stats.map((item, idx) => (
          <View
            key={idx}
            style={[
              styles.statCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                <Feather name={item.icon as any} size={16} color={item.iconColor} />
              </View>
              <Text style={[styles.statValue, { color: theme.text }]}>{item.value}</Text>
            </View>
            <Text style={[styles.statTitle, { color: theme.textSecondary }]}>{item.title}</Text>
            <Text style={[styles.statChange, { color: theme.textMuted }]}>{item.change}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  statChange: {
    fontSize: 10,
    color: Brand.slate,
    fontWeight: '600',
    marginTop: 2,
  },
});
