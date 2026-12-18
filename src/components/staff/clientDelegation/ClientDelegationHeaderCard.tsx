// Breadcrumb: bas_mobile/src/components/staff/clientDelegation/ClientDelegationHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';

export interface ClientDelegationStats {
  total: number;
  pendingReview: number;
  inProgress: number;
  completed: number;
  totalTemplates: number;
}

export interface ClientDelegationHeaderCardProps {
  stats: ClientDelegationStats;
}

export const ClientDelegationHeaderCard: React.FC<ClientDelegationHeaderCardProps> = ({ stats }) => {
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
              backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg,
              borderColor: isDark ? primaryAlpha(0.3) : '#fed7aa',
            },
          ]}
        >
          <Feather name="users" size={11} color={Brand.orange} />
          <Text style={styles.tagText}>CLIENT SERVICES & DELEGATION</Text>
        </View>

        <View style={styles.scopeHint}>
          <Feather name="external-link" size={11} color={isDark ? '#737373' : '#94a3b8'} />
          <Text style={[styles.scopeHintText, { color: isDark ? '#737373' : '#94a3b8' }]}>
            External Clients
          </Text>
        </View>
      </View>

      {/* Main Title */}
      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Client Delegation
      </Text>
      <Text style={[styles.mainSubtitle, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
        Allocate form sheets, collect deliverables and review client submissions.
      </Text>

      {/* Stats Summary Grid:
          Row 1: Total Tasks | Needs Review
          Row 2: In Progress | Completed
          Row 3: Template Sheets
      */}
      <View
        style={[
          styles.statsGrid,
          {
            borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        {/* Row 1: Total & Needs Review */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.total}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View
              style={[
                styles.dot,
                { backgroundColor: stats.pendingReview > 0 ? '#f59e0b' : '#94a3b8' },
              ]}
            />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Review:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: stats.pendingReview > 0 ? '#f59e0b' : isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.pendingReview}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: In Progress & Completed */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#6366f1' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Active:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                {stats.inProgress}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>{stats.completed}</Text>
            </Text>
          </View>
        </View>

        {/* Row 3: Template Sheets */}
        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Sheets:{' '}
              <Text style={[styles.statValue, { color: '#8b5cf6' }]}>{stats.totalTemplates}</Text>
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
    marginTop: 14,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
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
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    gap: 5,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Brand.orange,
    letterSpacing: 0.4,
  },
  scopeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scopeHintText: {
    fontSize: 11,
    fontWeight: '500',
  },
  mainTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  mainSubtitle: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },
  statsGrid: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statColRight: {
    paddingLeft: 12,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    fontWeight: '800',
  },
});

