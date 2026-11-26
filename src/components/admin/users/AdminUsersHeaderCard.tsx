// Breadcrumb: bas_mobile/src/components/admin/users/AdminUsersHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { UserStats } from './adminUserService';

export interface AdminUsersHeaderCardProps {
  stats: UserStats;
}

export const AdminUsersHeaderCard: React.FC<AdminUsersHeaderCardProps> = ({ stats }) => {
  const { isDark } = useTheme();

  const usagePercent = stats.maxLimit
    ? Math.min(100, Math.round((stats.active / stats.maxLimit) * 100))
    : null;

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
      {/* Top Tag: Security & RBAC */}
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
          <Feather name="shield" size={10} color="#6366f1" />
          <Text style={styles.tagText}>SECURITY & RBAC</Text>
        </View>
      </View>

      {/* Main Title */}
      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Users Management
      </Text>

      {/* Progress bar if system limit exists */}
      {stats.maxLimit && usagePercent !== null ? (
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Account Limit Usage
            </Text>
            <Text
              style={[
                styles.progressValue,
                {
                  color:
                    usagePercent > 90
                      ? '#ef4444'
                      : usagePercent > 75
                        ? '#f59e0b'
                        : '#10b981',
                },
              ]}
            >
              {usagePercent}% ({stats.active}/{stats.maxLimit})
            </Text>
          </View>
          <View
            style={[
              styles.progressBarTrack,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${usagePercent}%`,
                  backgroundColor:
                    usagePercent > 90
                      ? '#ef4444'
                      : usagePercent > 75
                        ? '#f59e0b'
                        : '#10b981',
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      {/* Stats Grid matching Penalties format (Total Account / Active, Suspended) */}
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
        {/* Row 1: Total Account & Active */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total Account:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Active:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.active}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Suspended */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Suspended:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.inactive}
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
    marginTop: 8,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#6366f1',
  },
  mainTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  progressContainer: {
    marginBottom: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressBarTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  statsGrid: {
    paddingTop: 8,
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
    gap: 5,
  },
  statColRight: {
    paddingLeft: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});
