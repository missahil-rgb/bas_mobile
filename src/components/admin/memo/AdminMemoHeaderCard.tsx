// Breadcrumb: bas_mobile/src/components/admin/memo/AdminMemoHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  AdminMemoStats,
  AdminMemoTab,
  formatCompactCurrency,
} from './adminMemoService';

export interface AdminMemoHeaderCardProps {
  stats: AdminMemoStats;
  activeTab: AdminMemoTab;
  onSelectTab: (tab: AdminMemoTab) => void;
  onOpenWorkTypes?: () => void;
  onExportCsv: () => void;
}

export const AdminMemoHeaderCard: React.FC<AdminMemoHeaderCardProps> = ({
  stats,
  activeTab,
  onSelectTab,
  onOpenWorkTypes,
  onExportCsv,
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
      {/* Top Tag & Net Fees Hint matching AdminPaymentHeaderCard */}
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
          <Feather name="layers" size={11} color="#6366f1" />
          <Text style={styles.tagText}>WORK ALLOCATION</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="file-text" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{stats.total} Memos</Text>
        </View>
      </View>

      {/* Main Title & Scope Switcher */}
      <View style={styles.titleRow}>
        <Text
          style={[
            styles.mainTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          Work Memos
        </Text>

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
              onSelectTab('ALL');
            }}
            style={[
              styles.tabPill,
              activeTab === 'ALL' && { backgroundColor: Brand.orange },
            ]}
          >
            <Text
              style={[
                styles.tabPillText,
                {
                  color:
                    activeTab === 'ALL'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              All ({stats.total})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              hapticFeedback.selection();
              onSelectTab('NOT_TRANSFERRED');
            }}
            style={[
              styles.tabPill,
              activeTab === 'NOT_TRANSFERRED' && {
                backgroundColor: Brand.orange,
              },
            ]}
          >
            <Text
              style={[
                styles.tabPillText,
                {
                  color:
                    activeTab === 'NOT_TRANSFERRED'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              No FMS ({stats.notTransferred})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Action Strip matching AdminPaymentHeaderCard */}
      <View style={styles.quickActionRow}>
        {onOpenWorkTypes ? (
          <TouchableOpacity
            style={[
              styles.quickBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.14)'
                  : '#fff7ed',
                borderColor: isDark
                  ? 'rgba(249, 115, 22, 0.3)'
                  : '#fed7aa',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenWorkTypes();
            }}
            activeOpacity={0.78}
          >
            <Feather name="tag" size={12} color={Brand.orange} />
            <Text
              style={[styles.quickBtnText, { color: Brand.orange }]}
              numberOfLines={1}
            >
              Work Types
            </Text>
          </TouchableOpacity>
        ) : null}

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
            onExportCsv();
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

      {/* 2x2 Dot Stats Grid matching AdminReferralHeaderCard / AdminPaymentHeaderCard */}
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
              Active:{' '}
              <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                {stats.active}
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
              Done:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {stats.done}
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
              numberOfLines={1}
            >
              Overdue:{' '}
              <Text style={[styles.statValue, { color: '#ef4444' }]}>
                {stats.overdue}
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
              Fees:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {formatCompactCurrency(stats.fees)}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  tabGroup: {
    flexDirection: 'row',
    borderRadius: 9,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  tabPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  tabPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 11.5,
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

