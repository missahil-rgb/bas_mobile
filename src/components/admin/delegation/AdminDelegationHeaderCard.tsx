// Breadcrumb: bas_mobile/src/components/admin/delegation/AdminDelegationHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { DelegationTabScope } from './adminDelegationService';
import { hapticFeedback } from '../../../utils/haptics';

interface AdminDelegationHeaderCardProps {
  scope: DelegationTabScope;
  onScopeChange: (s: DelegationTabScope) => void;
  totalTasks: number;
  openCount: number;
  reviewCount: number;
  overdueCount: number;
  completedCount: number;
  onCreateSheet: () => void;
  onRunScheduler: () => void;
  onExportCsv: () => void;
  canCreateSheet: boolean;
  canViewAll: boolean;
}

export const AdminDelegationHeaderCard: React.FC<AdminDelegationHeaderCardProps> = ({
  scope,
  onScopeChange,
  totalTasks,
  openCount,
  reviewCount,
  overdueCount,
  completedCount,
  onCreateSheet,
  onRunScheduler,
  onExportCsv,
  canCreateSheet,
  canViewAll,
}) => {
  const { isDark } = useTheme();

  const scopes: { key: DelegationTabScope; label: string }[] = [
    ...(canViewAll ? [{ key: 'all' as const, label: 'All' }] : []),
    { key: 'inbox', label: 'Inbox' },
    { key: 'outbox', label: 'Outbox' },
  ];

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
      {/* Top Tag & Summary */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.tagPill,
            {
              backgroundColor: isDark
                ? 'rgba(139, 92, 246, 0.14)'
                : '#f5f3ff',
              borderColor: isDark
                ? 'rgba(139, 92, 246, 0.35)'
                : '#ddd6fe',
            },
          ]}
        >
          <Feather name="share-2" size={11} color="#7c3aed" />
          <Text style={styles.tagText}>OPERATIONS • DELEGATION</Text>
        </View>

        <View style={styles.hintRow}>
          <Feather name="layers" size={12} color={Brand.orange} />
          <Text style={styles.hintText}>{totalTasks} Tasks</Text>
        </View>
      </View>

      {/* Main Title + Scope Pill Toggle */}
      <View style={styles.titleRow}>
        <Text
          style={[
            styles.mainTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          Delegation Desk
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
          {scopes.map((sc) => {
            const active = scope === sc.key;
            return (
              <TouchableOpacity
                key={sc.key}
                style={[
                  styles.modePill,
                  active && { backgroundColor: Brand.orange },
                ]}
                onPress={() => {
                  if (!active) {
                    hapticFeedback.selection();
                    onScopeChange(sc.key);
                  }
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modePillText,
                    {
                      color: active
                        ? '#ffffff'
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    },
                  ]}
                >
                  {sc.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Quick Action Strip matching AdminGstHeaderCard */}
      <View style={styles.quickActionRow}>
        {canCreateSheet ? (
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
              onCreateSheet();
            }}
            activeOpacity={0.78}
          >
            <Feather name="folder-plus" size={12} color={Brand.orange} />
            <Text style={[styles.quickBtnText, { color: Brand.orange }]}>
              + New Template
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
            onRunScheduler();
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
          >
            Scheduler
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
          >
            Export CSV
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 Dot Stats Grid matching AdminGstHeaderCard */}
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
              <Text
                style={[
                  styles.statValue,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {openCount}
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
              Review Queue:{' '}
              <Text style={[styles.statValue, { color: '#8b5cf6' }]}>
                {reviewCount}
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
                {overdueCount}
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
              Completed:{' '}
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {completedCount}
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
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7c3aed',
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
    paddingHorizontal: 9,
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

