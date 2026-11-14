// Breadcrumb: bas_mobile/src/components/staff/memo/MemoHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { MemoStatsSummary } from './memoService';

export interface MemoHeaderCardProps {
  stats: MemoStatsSummary;
  viewMode?: 'my' | 'all';
  onViewModeChange?: (mode: 'my' | 'all') => void;
  canListAll?: boolean;
  canViewOwn?: boolean;
}

export const MemoHeaderCard: React.FC<MemoHeaderCardProps> = ({
  stats,
  viewMode = 'my',
  onViewModeChange,
  canListAll = false,
  canViewOwn = true,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Soft Ambient Background Glow */}
        <View
          style={[
            styles.ambientGlow,
            {
              backgroundColor:
                stats.overdue > 0
                  ? isDark
                    ? 'rgba(239, 68, 68, 0.07)'
                    : 'rgba(239, 68, 68, 0.04)'
                  : isDark
                  ? 'rgba(99, 102, 241, 0.07)'
                  : 'rgba(99, 102, 241, 0.04)',
            },
          ]}
          pointerEvents="none"
        />

        {/* Optional View Mode Switcher if user has permission */}
        {canListAll && canViewOwn && onViewModeChange ? (
          <View style={[styles.topMetaRow, { justifyContent: 'flex-end' }]}>
            <View
              style={[
                styles.modeToggleGroup,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => onViewModeChange('my')}
                style={[
                  styles.modeToggleBtn,
                  viewMode === 'my' && {
                    backgroundColor: Brand.orange,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    {
                      color:
                        viewMode === 'my'
                          ? '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      fontWeight: viewMode === 'my' ? '800' : '600',
                    },
                  ]}
                >
                  My Memos
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onViewModeChange('all')}
                style={[
                  styles.modeToggleBtn,
                  viewMode === 'all' && {
                    backgroundColor: Brand.orange,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    {
                      color:
                        viewMode === 'all'
                          ? '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      fontWeight: viewMode === 'all' ? '800' : '600',
                    },
                  ]}
                >
                  All Staff
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Title */}
        <View style={styles.titleSection}>
          <Text
            style={[
              styles.headingText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            {viewMode === 'all' ? 'Company ' : 'My '}
            <Text style={{ color: Brand.orange }}>Memos</Text>
          </Text>
        </View>

        {/* 2x2 Stats Grid */}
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
          {/* Row 1: Total & Done */}
          <View style={styles.gridRow}>
            <View style={styles.statCol}>
              <View style={[styles.dot, { backgroundColor: Brand.orange }]} />
              <Text
                style={[
                  styles.statLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Total:{' '}
                <Text style={[styles.statValue, { color: Brand.orange }]}>
                  {stats.total}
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
                Done:{' '}
                <Text style={[styles.statValue, { color: '#10b981' }]}>
                  {stats.completed}
                </Text>
              </Text>
            </View>
          </View>

          {/* Row 2: Active & Overdue */}
          <View style={[styles.gridRow, { marginTop: 8 }]}>
            <View style={styles.statCol}>
              <View style={[styles.dot, { backgroundColor: '#3b82f6' }]} />
              <Text
                style={[
                  styles.statLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Active:{' '}
                <Text style={[styles.statValue, { color: '#3b82f6' }]}>
                  {stats.active}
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
              >
                Overdue:{' '}
                <Text style={[styles.statValue, { color: '#ef4444' }]}>
                  {stats.overdue}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  modeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    padding: 2,
  },
  modeToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeToggleText: {
    fontSize: 10.5,
  },
  titleSection: {
    marginBottom: 12,
  },
  headingText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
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
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  statColRight: {
    justifyContent: 'flex-end',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  statValue: {
    fontWeight: '800',
  },
});

