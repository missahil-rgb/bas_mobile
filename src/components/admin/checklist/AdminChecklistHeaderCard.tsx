// Breadcrumb: bas_mobile/src/components/admin/checklist/AdminChecklistHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export type ChecklistScreenMode = 'MASTERS' | 'HISTORY';

interface AdminChecklistHeaderCardProps {
  mode: ChecklistScreenMode;
  onModeChange: (m: ChecklistScreenMode) => void;
  totalGroups: number;
  totalMasters: number;
  dailyCount: number;
  weeklyMonthlyCount: number;
  historyStats: {
    total: number;
    pending: number;
    review: number;
    completed: number;
    missed: number;
  };
  bulkMode: boolean;
  onToggleBulkMode: () => void;
  onCreateGroup: () => void;
  onOpenScheduler: () => void;
  canCreateGroup: boolean;
  canManageScheduler: boolean;
  canEditMaster: boolean;
}

export const AdminChecklistHeaderCard: React.FC<AdminChecklistHeaderCardProps> = ({
  mode,
  onModeChange,
  totalGroups,
  totalMasters,
  dailyCount,
  weeklyMonthlyCount,
  historyStats,
  bulkMode,
  onToggleBulkMode,
  onCreateGroup,
  onOpenScheduler,
  canCreateGroup,
  canManageScheduler,
  canEditMaster,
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
      {/* Top Tag & Count matching AdminGstHeaderCard / AdminPaymentHeaderCard */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(16, 185, 129, 0.12)'
                : '#ecfdf5',
              borderColor: isDark
                ? 'rgba(16, 185, 129, 0.3)'
                : '#a7f3d0',
            },
          ]}
        >
          <Feather name="check-square" size={11} color="#10b981" />
          <Text style={styles.tagText}>OPERATIONS • CHECKLISTS</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="layers" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>
            {mode === 'MASTERS'
              ? `${totalMasters} Rules`
              : `${historyStats.total} Runs`}
          </Text>
        </View>
      </View>

      {/* Main Title + Inline Mode Pill Toggle */}
      <View style={styles.titleRow}>
        <Text
          style={[
            styles.mainTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {mode === 'MASTERS' ? 'Checklist Rules' : 'Execution History'}
        </Text>

        <View
          style={[
            styles.modeSwitch,
            {
              backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.modePill,
              mode === 'MASTERS' && { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              if (mode !== 'MASTERS') {
                hapticFeedback.selection();
                onModeChange('MASTERS');
              }
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    mode === 'MASTERS'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Rules
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modePill,
              mode === 'HISTORY' && { backgroundColor: Brand.orange },
            ]}
            onPress={() => {
              if (mode !== 'HISTORY') {
                hapticFeedback.selection();
                onModeChange('HISTORY');
              }
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    mode === 'HISTORY'
                      ? '#ffffff'
                      : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                },
              ]}
            >
              Runs
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Action Strip matching AdminGstHeaderCard */}
      <View style={styles.quickActionRow}>
        {canCreateGroup ? (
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
              onCreateGroup();
            }}
            activeOpacity={0.78}
          >
            <Feather name="folder-plus" size={12} color={Brand.orange} />
            <Text
              style={[styles.quickBtnText, { color: Brand.orange }]}
              numberOfLines={1}
            >
              + New Group
            </Text>
          </TouchableOpacity>
        ) : null}

        {canManageScheduler ? (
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
              onOpenScheduler();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="play"
              size={12}
              color={isDark ? '#34d399' : '#059669'}
            />
            <Text
              style={[
                styles.quickBtnText,
                { color: isDark ? '#d4d4d4' : '#334155' },
              ]}
              numberOfLines={1}
            >
              Run Scheduler
            </Text>
          </TouchableOpacity>
        ) : null}

        {mode === 'MASTERS' && canEditMaster ? (
          <TouchableOpacity
            style={[
              styles.quickBtn,
              {
                backgroundColor: bulkMode
                  ? Brand.orange
                  : isDark
                    ? '#1e1e1e'
                    : '#f8fafc',
                borderColor: bulkMode
                  ? Brand.orange
                  : isDark
                    ? '#2e2e2e'
                    : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onToggleBulkMode();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="check-square"
              size={12}
              color={
                bulkMode
                  ? '#ffffff'
                  : isDark
                    ? '#d4d4d4'
                    : '#475569'
              }
            />
            <Text
              style={[
                styles.quickBtnText,
                {
                  color: bulkMode
                    ? '#ffffff'
                    : isDark
                      ? '#d4d4d4'
                      : '#334155',
                },
              ]}
              numberOfLines={1}
            >
              {bulkMode ? 'Exit Bulk' : 'Bulk'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 2x2 Dot Stats Grid matching AdminGstHeaderCard / AdminPaymentHeaderCard */}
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
        {mode === 'MASTERS' ? (
          <>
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
                  Groups:{' '}
                  <Text
                    style={[
                      styles.statValue,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {totalGroups}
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
                    {totalMasters}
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
                  Daily:{' '}
                  <Text style={[styles.statValue, { color: Brand.orange }]}>
                    {dailyCount}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#8b5cf6' }]} />
                <Text
                  style={[
                    styles.statLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  Wk / Mo:{' '}
                  <Text style={[styles.statValue, { color: '#8b5cf6' }]}>
                    {weeklyMonthlyCount}
                  </Text>
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <View style={styles.gridRow}>
              <View style={styles.statCol}>
                <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
                <Text
                  style={[
                    styles.statLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  Pending:{' '}
                  <Text style={[styles.statValue, { color: Brand.orange }]}>
                    {historyStats.pending}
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
                  Review:{' '}
                  <Text style={[styles.statValue, { color: '#6366f1' }]}>
                    {historyStats.review}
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
                  Done:{' '}
                  <Text style={[styles.statValue, { color: '#10b981' }]}>
                    {historyStats.completed}
                  </Text>
                </Text>
              </View>

              <View style={[styles.statCol, styles.statColRight]}>
                <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                <Text
                  style={[
                    styles.statLabel,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                  numberOfLines={1}
                >
                  Missed:{' '}
                  <Text style={[styles.statValue, { color: '#ef4444' }]}>
                    {historyStats.missed}
                  </Text>
                </Text>
              </View>
            </View>
          </>
        )}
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
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.4,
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
    marginBottom: 12,
  },
  mainTitle: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  modeSwitch: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
  },
  modePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statsGrid: {
    borderTopWidth: 1,
    paddingTop: 12,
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
    justifyContent: 'flex-end',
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
