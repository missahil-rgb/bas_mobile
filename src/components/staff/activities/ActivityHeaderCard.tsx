// Breadcrumb: bas_mobile/src/components/staff/activities/ActivityHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { ActivityTabCounts } from '../../../services/crmActivityService';

interface ActivityHeaderCardProps {
  stats: ActivityTabCounts;
  onLogActivity?: () => void;
}

export const ActivityHeaderCard: React.FC<ActivityHeaderCardProps> = ({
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
      {/* Decorative Glow */}
      <View
        style={[
          styles.decorativeGlow,
          { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(99, 102, 241, 0.22)' },
        ]}
      />

      {/* Header Top Row */}
      <View style={styles.topRow}>
        <View style={styles.titleArea}>
          <View style={styles.iconBadge}>
            <Feather name="activity" size={17} color="#a5b4fc" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>My Activities</Text>
          </View>
        </View>
      </View>

      {/* Metrics Grid (2x2) */}
      <View
        style={[
          styles.statsGrid,
          {
            backgroundColor: isDark ? '#1a1a1a' : 'rgba(30, 27, 75, 0.65)',
            borderColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.12)',
          },
        ]}
      >
        {/* Row 1: Pending & Overdue */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>PENDING TASKS</Text>
            <Text style={[styles.statValue, { color: '#818cf8' }]}>
              {stats.PENDING}
            </Text>
          </View>
          <View style={styles.statBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.statLabel}>OVERDUE</Text>
              {stats.OVERDUE > 0 && <View style={styles.urgentDot} />}
            </View>
            <Text
              style={[
                styles.statValue,
                { color: stats.OVERDUE > 0 ? '#ef4444' : '#94a3b8' },
              ]}
            >
              {stats.OVERDUE}
            </Text>
          </View>
        </View>

        {/* Separator Line */}
        <View
          style={[
            styles.gridDivider,
            { backgroundColor: isDark ? '#262626' : 'rgba(255, 255, 255, 0.1)' },
          ]}
        />

        {/* Row 2: Completed & All Activities */}
        <View style={styles.gridRow}>
          <View style={[styles.statBox, styles.statBoxRightBorder]}>
            <Text style={styles.statLabel}>COMPLETED</Text>
            <Text style={[styles.statValue, { color: '#34d399' }]}>
              {stats.COMPLETED}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>ALL ACTIVITIES</Text>
            <Text style={[styles.statValue, { color: '#e2e8f0' }]}>
              {stats.ALL}
            </Text>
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
    top: -30,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  titleArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: '#cbd5e1',
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  statsGrid: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridDivider: {
    height: 1,
    marginVertical: 8,
    marginHorizontal: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  statBoxRightBorder: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  urgentDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ef4444',
  },
});
