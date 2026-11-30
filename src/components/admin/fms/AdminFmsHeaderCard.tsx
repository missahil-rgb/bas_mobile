// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { AdminFmsLimits } from './adminFmsService';

export interface AdminFmsHeaderCardProps {
  activeCount: number;
  draftCount: number;
  runningCasesCount: number;
  totalStepsCount: number;
  limits: AdminFmsLimits;
}

export const AdminFmsHeaderCard: React.FC<AdminFmsHeaderCardProps> = ({
  activeCount,
  draftCount,
  runningCasesCount,
  totalStepsCount,
  limits,
}) => {
  const { isDark } = useTheme();

  const totalWorkflows = activeCount + draftCount;
  const hasLimit = limits.maxLimit !== null;
  const remainingSlots =
    limits.maxLimit !== null
      ? Math.max(0, limits.maxLimit - limits.activeCount)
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
      {/* Top Row: Title + Right Quota/Step Hint */}
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text
            style={[
              styles.mainTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            FMS Overview
          </Text>
          <Text
            style={[
              styles.subCaption,
              { color: isDark ? '#8c8c8c' : '#64748b' },
            ]}
          >
            Process workflows & live cases
          </Text>
        </View>

        <View
          style={[
            styles.hintBadge,
            {
              backgroundColor: isDark
                ? 'rgba(249, 115, 22, 0.14)'
                : '#fff7ed',
              borderColor: isDark
                ? 'rgba(249, 115, 22, 0.28)'
                : '#fed7aa',
            },
          ]}
        >
          <Feather name="git-merge" size={11} color={Brand.orange} />
          <Text style={[styles.countHint, { color: Brand.orange }]}>
            {hasLimit
              ? `${remainingSlots}/${limits.maxLimit} Slots`
              : `${totalStepsCount} Steps`}
          </Text>
        </View>
      </View>

      {/* 2x2 Colored Dot Stats Grid */}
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
                {totalWorkflows}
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
                {activeCount}
              </Text>
            </Text>
          </View>
        </View>

        <View style={[styles.gridRow, { marginTop: 8 }]}>
          <View style={styles.statCol}>
            <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            <Text
              style={[
                styles.statLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Draft:{' '}
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>
                {draftCount}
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
              Running:{' '}
              <Text style={[styles.statValue, { color: Brand.orange }]}>
                {runningCasesCount}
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  titleBlock: {
    flex: 1,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subCaption: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  hintBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  countHint: {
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
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 7,
  },
  statLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  statValue: {
    fontWeight: '800',
  },
});
