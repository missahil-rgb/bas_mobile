// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { hapticFeedback } from '../../../utils/haptics';
import { VisitorStats } from './adminVisitorService';

export interface AdminVisitorHeaderCardProps {
  stats: VisitorStats;
  onOpenExportCsv?: () => void;
}

export const AdminVisitorHeaderCard: React.FC<AdminVisitorHeaderCardProps> = ({
  stats,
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
      {/* Top Tag & Hint Row matching Users, Department & Appointments */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark ? 'rgba(139, 92, 246, 0.12)' : '#f5f3ff',
              borderColor: isDark ? 'rgba(139, 92, 246, 0.3)' : '#ddd6fe',
            },
          ]}
        >
          <Feather name="user-check" size={10} color="#8b5cf6" />
          <Text style={styles.tagText}>GUEST & VISITOR LOG</Text>
        </View>

        <View style={styles.hintBox}>
          <View style={[styles.pulseDot, { backgroundColor: '#10b981' }]} />
          <Text style={styles.hintText}>{stats.active} On-Site Now</Text>
        </View>
      </View>

      {/* Main Title matching Users & Department */}
      <Text style={[styles.mainTitle, { color: isDark ? '#ffffff' : '#0f172a' }]}>
        Visitor Log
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

      {/* Stats Grid matching Users & Department 2x2 layout */}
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
        {/* Row 1: Active & Today */}
        <View style={styles.gridRow}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Active:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.active}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#0ea5e9' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Today:{' '}
              <Text style={[styles.statValue, { color: '#0ea5e9' }]}>
                {stats.today}
              </Text>
            </Text>
          </View>
        </View>

        {/* Row 2: Checked Out & Total */}
        <View style={[styles.gridRow, { marginTop: 6 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#64748b' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Checked Out:{' '}
              <Text style={[styles.statValue, { color: isDark ? '#d4d4d4' : '#475569' }]}>
                {stats.checkedOut}
              </Text>
            </Text>
          </View>

          <View style={[styles.statCol, styles.statColRight]}>
            <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
            <Text style={[styles.statLabel, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              Total Logs:{' '}
              <Text style={[styles.statValue, { color: '#8b5cf6' }]}>
                {stats.total}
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
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 5,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: '#8b5cf6',
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  hintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7.5,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 10,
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
  },
  statColRight: {
    justifyContent: 'flex-end',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    fontWeight: '700',
  },
});
