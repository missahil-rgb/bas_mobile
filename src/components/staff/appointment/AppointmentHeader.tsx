import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';

interface AppointmentStats {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
}

interface AppointmentHeaderProps {
  onNewClick?: () => void;
  canCreate?: boolean;
  stats: AppointmentStats;
}

export const AppointmentHeader: React.FC<AppointmentHeaderProps> = ({
  stats,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      {/* Modern Clean Balance Hero matching LeaveHeader */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Soft Ambient Warm Glow */}
        <View style={styles.ambientGlow} pointerEvents="none" />

        {/* Top Row: Total Count & Cycle Badge */}
        <View style={styles.heroTopRow}>
          <View>
            <Text style={[styles.heroPreLabel, { color: theme.textMuted }]}>
              SCHEDULED SESSIONS
            </Text>
            <View style={styles.balanceRow}>
              <Text style={[styles.balanceNumber, { color: theme.text }]}>
                {stats.total}
              </Text>
              <Text style={[styles.balanceUnit, { color: theme.textSecondary }]}>
                sessions
              </Text>
            </View>
          </View>

          {/* Quick Year / Cycle Badge */}
          <View style={[styles.yearBadge, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}>
            <Feather name="calendar" size={11} color={theme.textMuted} />
            <Text style={[styles.yearBadgeText, { color: theme.textSecondary }]}>
              {new Date().getFullYear()} Cycle
            </Text>
          </View>
        </View>

        {/* Multi-segment Visual Meter */}
        <View style={styles.meterContainer}>
          <View style={[styles.meterTrack, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}>
            {stats.total > 0 ? (
              <>
                {stats.upcoming > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${Math.max(6, (stats.upcoming / stats.total) * 100)}%`,
                        backgroundColor: '#3b82f6',
                      },
                    ]}
                  />
                )}
                {stats.completed > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${Math.max(6, (stats.completed / stats.total) * 100)}%`,
                        backgroundColor: '#10b981',
                      },
                    ]}
                  />
                )}
                {stats.cancelled > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${Math.max(6, (stats.cancelled / stats.total) * 100)}%`,
                        backgroundColor: '#ef4444',
                      },
                    ]}
                  />
                )}
              </>
            ) : (
              <View
                style={[
                  styles.meterSegment,
                  { width: '100%', backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0' },
                ]}
              />
            )}
          </View>
        </View>

        {/* Micro-metrics Row: Upcoming | Completed | Cancelled */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: '#3b82f6' }]}>{stats.upcoming}</Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Upcoming</Text>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]} />
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: '#10b981' }]}>{stats.completed}</Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Completed</Text>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: isDark ? '#262626' : '#e2e8f0' }]} />
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: stats.cancelled > 0 ? '#ef4444' : theme.textMuted }]}>
              {stats.cancelled}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Cancelled</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0,0,0,0.05)',
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroPreLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  balanceNumber: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 48,
  },
  balanceUnit: {
    fontSize: 18,
    fontWeight: '800',
    textTransform: 'lowercase',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  yearBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  meterContainer: {
    marginTop: 18,
    marginBottom: 16,
  },
  meterTrack: {
    height: 7,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  meterSegment: {
    height: '100%',
    borderRadius: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  metaDivider: {
    width: 1,
    height: 22,
  },
});
