// Breadcrumb: bas_mobile/src/components/admin/attendance-controls/AdminAttendanceControlHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AttendanceControlStats,
  DetectedSessionNetwork,
} from './adminAttendanceControlService';

export interface AdminAttendanceControlHeaderCardProps {
  mode: 'ip' | 'locations';
  stats: AttendanceControlStats;
  detectedNetwork: DetectedSessionNetwork | null;
  onQuickWhitelistCurrent?: () => void;
}

export const AdminAttendanceControlHeaderCard: React.FC<
  AdminAttendanceControlHeaderCardProps
> = ({ mode, stats, detectedNetwork, onQuickWhitelistCurrent }) => {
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
      {/* Top Row */}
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
          <Feather
            name={mode === 'ip' ? 'wifi' : 'map-pin'}
            size={11}
            color="#6366f1"
          />
          <Text style={styles.tagText}>
            {mode === 'ip' ? 'NETWORK SECURITY' : 'GEOFENCE ZONES'}
          </Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="shield" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>
            {mode === 'ip'
              ? `${stats.totalIps} Allowed IP${stats.totalIps === 1 ? '' : 's'}`
              : `${stats.totalLocations} Zone${
                  stats.totalLocations === 1 ? '' : 's'
                }`}
          </Text>
        </View>
      </View>

      {/* Main Title */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        {mode === 'ip'
          ? 'Allowed Office Networks'
          : 'Office Geofence Locations'}
      </Text>

      {/* Detected Current IP Quick Banner (on IP tab when detected) */}
      {mode === 'ip' && detectedNetwork?.ip ? (
        <View
          style={[
            styles.detectedBanner,
            {
              backgroundColor: stats.isCurrentIpWhitelisted
                ? isDark
                  ? 'rgba(16, 185, 129, 0.1)'
                  : '#ecfdf5'
                : isDark
                ? 'rgba(249, 115, 22, 0.1)'
                : '#fff7ed',
              borderColor: stats.isCurrentIpWhitelisted
                ? isDark
                  ? 'rgba(16, 185, 129, 0.3)'
                  : '#a7f3d0'
                : isDark
                ? 'rgba(249, 115, 22, 0.3)'
                : '#fed7aa',
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.detectedLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              YOUR CURRENT NETWORK ({detectedNetwork.city})
            </Text>
            <Text
              style={[
                styles.detectedIp,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {detectedNetwork.ip}
            </Text>
          </View>

          {stats.isCurrentIpWhitelisted ? (
            <View style={styles.whitelistedBadge}>
              <Feather name="check-circle" size={12} color="#10b981" />
              <Text style={styles.whitelistedText}>Whitelisted</Text>
            </View>
          ) : onQuickWhitelistCurrent ? (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onQuickWhitelistCurrent();
              }}
              style={styles.whitelistBtn}
              activeOpacity={0.82}
            >
              <Feather name="plus" size={12} color="#ffffff" />
              <Text style={styles.whitelistBtnText}>Allow IP</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* 2x2 Dot Indicator Stats Grid */}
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
            >
              Allowed IPs:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {stats.totalIps}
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
            >
              Active Zones:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.activeLocations} / {stats.totalLocations}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: stats.isCurrentIpWhitelisted
                    ? '#10b981'
                    : '#f59e0b',
                },
              ]}
            />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
              numberOfLines={1}
            >
              Current IP:{' '}
              <Text
                style={[
                  styles.statValue,
                  {
                    color: stats.isCurrentIpWhitelisted ? '#10b981' : '#f59e0b',
                  },
                ]}
              >
                {detectedNetwork?.ip
                  ? stats.isCurrentIpWhitelisted
                    ? 'Verified'
                    : 'Not Allowed'
                  : 'Unknown'}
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
            >
              Avg Radius:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {stats.avgRadius > 0 ? `${stats.avgRadius}m` : '--'}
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
  detectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  detectedLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  detectedIp: {
    fontSize: 13.5,
    fontWeight: '800',
    marginTop: 1,
  },
  whitelistedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  whitelistedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10b981',
  },
  whitelistBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Brand.orange,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  whitelistBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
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

