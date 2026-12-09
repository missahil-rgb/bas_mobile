// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientListMeta } from './adminClientService';

export interface AdminClientHeaderCardProps {
  meta: ClientListMeta;
  loadedCount: number;
  onOpenExportCsv?: () => void;
}

export const AdminClientHeaderCard: React.FC<AdminClientHeaderCardProps> = ({
  meta,
  loadedCount,
  onOpenExportCsv,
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
      {/* Top Tag & Global Total */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(99, 102, 241, 0.12)'
                : '#eef2ff',
              borderColor: isDark
                ? 'rgba(99, 102, 241, 0.3)'
                : '#c7d2fe',
            },
          ]}
        >
          <Feather name="briefcase" size={11} color="#6366f1" />
          <Text style={styles.tagText}>PORTFOLIO DIRECTORY</Text>
        </View>

        <View style={styles.countHint}>
          <Feather name="globe" size={12} color={Brand.orange} />
          <Text style={styles.countHintText}>{meta.globalTotal} Clients</Text>
        </View>
      </View>

      {/* Title */}
      <Text
        style={[
          styles.mainTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        Client Portfolio
      </Text>

      {/* Quick Action Row: Export CSV Modal Trigger */}
      {onOpenExportCsv ? (
        <View style={styles.quickActionRow}>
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
              onOpenExportCsv();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="download"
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
              Export CSV
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* 2x2 Dot Grid matching AdminReferralHeaderCard */}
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
              Total:{' '}
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {meta.globalTotal}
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
              Active:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {meta.activeCount}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Inactive:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {meta.inactiveCount}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Showing:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {loadedCount}/{meta.total}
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
  countHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countHintText: {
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
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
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

