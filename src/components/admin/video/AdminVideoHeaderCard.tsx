// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  StorageMetrics,
  VideoMeetingScope,
  VideoMeetingStats,
} from './adminVideoService';

export interface AdminVideoHeaderCardProps {
  stats: VideoMeetingStats;
  storageMetrics: StorageMetrics | null;
  storageLoading?: boolean;
  canListAllMeetings: boolean;
  viewScope: VideoMeetingScope;
  onChangeScope: (scope: VideoMeetingScope) => void;
  canStartMeeting: boolean;
  startingInstant?: boolean;
  onStartInstant: () => void;
  canSyncZoom: boolean;
  syncingZoom?: boolean;
  onSyncZoom: () => void;
  onPressStorageWarning?: () => void;
}

export const AdminVideoHeaderCard: React.FC<AdminVideoHeaderCardProps> = ({
  stats,
  storageMetrics,
  storageLoading,
  canListAllMeetings,
  viewScope,
  onChangeScope,
  canStartMeeting,
  startingInstant,
  onStartInstant,
  canSyncZoom,
  syncingZoom,
  onSyncZoom,
  onPressStorageWarning,
}) => {
  const { isDark } = useTheme();
  const isStorageHigh = (storageMetrics?.percentage ?? 0) >= 70;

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
      {/* Main Title & Today Hint + Scope Switcher */}
      <View style={styles.titleRow}>
        <View style={styles.titleLeftWrap}>
          <Text
            style={[
              styles.mainTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Video Meetings
          </Text>
          <View style={styles.hintRow}>
            <Feather name="clock" size={11.5} color={Brand.orange} />
            <Text style={styles.hintText}>{stats.today} Today</Text>
          </View>
        </View>

        {canListAllMeetings ? (
          <View
            style={[
              styles.tabGroup,
              {
                backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onChangeScope('all');
              }}
              style={[
                styles.tabPill,
                viewScope === 'all' && { backgroundColor: Brand.orange },
              ]}
            >
              <Text
                style={[
                  styles.tabPillText,
                  {
                    color:
                      viewScope === 'all'
                        ? '#ffffff'
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onChangeScope('mine');
              }}
              style={[
                styles.tabPill,
                viewScope === 'mine' && { backgroundColor: Brand.orange },
              ]}
            >
              <Text
                style={[
                  styles.tabPillText,
                  {
                    color:
                      viewScope === 'mine'
                        ? '#ffffff'
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                Mine
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Quick Text Action Links: Sync Zoom followed directly by Instant Call */}
      {(canStartMeeting || canSyncZoom) && (
        <View style={styles.quickActionRow}>
          {canSyncZoom ? (
            <TouchableOpacity
              style={styles.quickTextAction}
              onPress={() => {
                hapticFeedback.selection();
                onSyncZoom();
              }}
              disabled={syncingZoom}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              {syncingZoom ? (
                <ActivityIndicator
                  size={12}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              ) : (
                <Feather
                  name="refresh-cw"
                  size={13}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              )}
              <Text
                style={[
                  styles.quickBtnText,
                  { color: isDark ? '#e2e8f0' : '#334155' },
                ]}
                numberOfLines={1}
              >
                {syncingZoom ? 'Syncing...' : 'Sync Zoom'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {canSyncZoom && canStartMeeting ? (
            <Text
              style={[
                styles.actionDivider,
                { color: isDark ? '#404040' : '#cbd5e1' },
              ]}
            >
              •
            </Text>
          ) : null}

          {canStartMeeting ? (
            <TouchableOpacity
              style={styles.quickTextAction}
              onPress={() => {
                hapticFeedback.selection();
                onStartInstant();
              }}
              disabled={startingInstant}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              {startingInstant ? (
                <ActivityIndicator size={12} color={Brand.orange} />
              ) : (
                <Feather name="zap" size={13} color={Brand.orange} />
              )}
              <Text
                style={[styles.quickBtnText, { color: Brand.orange }]}
                numberOfLines={1}
              >
                {startingInstant ? 'Provisioning...' : 'Instant Call'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Zoom Cloud Storage Bar (when available) */}
      {storageMetrics ? (
        <TouchableOpacity
          activeOpacity={isStorageHigh && onPressStorageWarning ? 0.78 : 1}
          onPress={() => {
            if (isStorageHigh && onPressStorageWarning) {
              hapticFeedback.selection();
              onPressStorageWarning();
            }
          }}
          style={[
            styles.storageCard,
            {
              backgroundColor: isStorageHigh
                ? isDark
                  ? 'rgba(239, 68, 68, 0.12)'
                  : '#fef2f2'
                : isDark
                  ? '#1a1a1a'
                  : '#f8fafc',
              borderColor: isStorageHigh
                ? isDark
                  ? 'rgba(239, 68, 68, 0.35)'
                  : '#fecaca'
                : isDark
                  ? '#262626'
                  : '#e2e8f0',
            },
          ]}
        >
          <View style={styles.storageTopRow}>
            <View style={styles.storageLabelWrap}>
              <Feather
                name={isStorageHigh ? 'alert-triangle' : 'hard-drive'}
                size={12}
                color={isStorageHigh ? '#ef4444' : isDark ? '#a3a3a3' : '#64748b'}
              />
              <Text
                style={[
                  styles.storageLabel,
                  {
                    color: isStorageHigh
                      ? '#ef4444'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {isStorageHigh
                  ? 'Cloud Storage Warning'
                  : 'Zoom Cloud Storage'}
              </Text>
            </View>
            <Text
              style={[
                styles.storageValue,
                {
                  color: isStorageHigh
                    ? '#ef4444'
                    : isDark
                      ? '#ffffff'
                      : '#0f172a',
                },
              ]}
            >
              {storageLoading
                ? 'Checking...'
                : `${storageMetrics.usedGB} / ${storageMetrics.totalGB} GB (${storageMetrics.percentage}%)`}
            </Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, storageMetrics.percentage))}%`,
                  backgroundColor: isStorageHigh ? '#ef4444' : '#10b981',
                },
              ]}
            />
          </View>
        </TouchableOpacity>
      ) : null}

      {/* 2x2 Dot Stats Grid matching all Management Header Cards */}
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
              Total:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.total}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#06b6d4' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Upcoming:{' '}
              <Text style={[styles.statValue, { color: '#06b6d4' }]}>
                {stats.upcoming}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.completed}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Zoom Sync:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.synced}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  titleLeftWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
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
  },
  tabGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tabPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    paddingVertical: 2,
  },
  quickTextAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  actionDivider: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  storageCard: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  storageTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  storageLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  storageLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  storageValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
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
