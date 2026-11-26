// Breadcrumb: bas_mobile/src/components/admin/notifications/AdminNotificationHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { NotificationControlStats } from './adminNotificationControlService';

export interface AdminNotificationHeaderCardProps {
  stats: NotificationControlStats;
  syncingMeta: boolean;
  onSyncMeta: () => void;
  onOpenBroadcast: () => void;
  onOpenDeliveryLogs: () => void;
}

export const AdminNotificationHeaderCard: React.FC<
  AdminNotificationHeaderCardProps
> = ({
  stats,
  syncingMeta,
  onSyncMeta,
  onOpenBroadcast,
  onOpenDeliveryLogs,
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
      {/* Top Row matching AdminReferralHeaderCard */}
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
          <Feather name="cpu" size={11} color="#6366f1" />
          <Text style={styles.tagText}>SYSTEM CONFIGURATION</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="bell" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.activeRules} Active</Text>
        </View>
      </View>

      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Notification Control Center
      </Text>

      {/* Quick Action Strip (Sync Meta WA / Broadcast / Delivery Logs) */}
      <View style={styles.quickActionRow}>
        <TouchableOpacity
          style={[
            styles.quickBtn,
            {
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
              borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#a7f3d0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onSyncMeta();
          }}
          disabled={syncingMeta}
          activeOpacity={0.78}
        >
          {syncingMeta ? (
            <ActivityIndicator size="small" color="#10b981" />
          ) : (
            <Feather
              name="refresh-cw"
              size={12}
              color={isDark ? '#34d399' : '#059669'}
            />
          )}
          <Text
            style={[
              styles.quickBtnText,
              { color: isDark ? '#34d399' : '#059669' },
            ]}
            numberOfLines={1}
          >
            {syncingMeta ? 'Syncing...' : 'Sync Meta'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickBtn,
            {
              backgroundColor: isDark ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed',
              borderColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onOpenBroadcast();
          }}
          activeOpacity={0.78}
        >
          <Feather name="send" size={12} color={Brand.orange} />
          <Text
            style={[styles.quickBtnText, { color: Brand.orange }]}
            numberOfLines={1}
          >
            Broadcast
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickBtn,
            {
              backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onOpenDeliveryLogs();
          }}
          activeOpacity={0.78}
        >
          <Feather
            name="activity"
            size={12}
            color={isDark ? '#d4d4d4' : '#475569'}
          />
          <Text
            style={[
              styles.quickBtnText,
              { color: isDark ? '#d4d4d4' : '#334155' },
            ]}
            numberOfLines={1}
          >
            WA Logs
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 Dot Indicator Grid */}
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
              Events:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.totalEvents}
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
              Active Rules:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.activeRules}/{stats.totalRules}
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
              Templates:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.templatesCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#6366f1' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Modules:{' '}
              <Text style={[styles.statValue, { color: '#6366f1' }]}>
                {stats.categoriesCount}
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
  quickActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 11,
    fontWeight: '800',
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

