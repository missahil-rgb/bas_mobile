// Breadcrumb: bas_mobile/src/components/staff/memo/MemoHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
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

        {/* Top Meta Row: Portal Badge & Optional View Mode Switcher */}
        <View style={styles.topMetaRow}>
          <View
            style={[
              styles.portalBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.12)'
                  : '#fff7ed',
                borderColor: isDark
                  ? 'rgba(249, 115, 22, 0.28)'
                  : '#fed7aa',
              },
            ]}
          >
            <Feather name="layers" size={11} color={Brand.orange} />
            <Text style={styles.portalBadgeText}>WORK DISPATCH PORTAL</Text>
          </View>

          {canListAll && canViewOwn && onViewModeChange ? (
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
          ) : (
            <View
              style={[
                styles.cycleBadge,
                {
                  backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
            >
              <Feather
                name="shield"
                size={11}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
              <Text
                style={[
                  styles.cycleBadgeText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {viewMode === 'all' ? 'COMPANY DIRECTORY' : 'ASSIGNED TO ME'}
              </Text>
            </View>
          )}
        </View>

        {/* Title and Subtitle */}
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
          <Text
            style={[
              styles.subtitleText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Track work orders, client deliverables, and deadline milestones.
          </Text>
        </View>

        {/* Text Form Stats Row */}
        <View
          style={[
            styles.textStatsRow,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(0, 0, 0, 0.06)',
            },
          ]}
        >
          {/* Active */}
          <View style={styles.textStatItem}>
            <View
              style={[styles.textStatDot, { backgroundColor: '#3b82f6' }]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Active
            </Text>
            <Text style={[styles.textStatValue, { color: '#3b82f6' }]}>
              {stats.active}
            </Text>
          </View>

          <View
            style={[
              styles.textStatDivider,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(0, 0, 0, 0.08)',
              },
            ]}
          />

          {/* Done */}
          <View style={styles.textStatItem}>
            <View
              style={[styles.textStatDot, { backgroundColor: '#10b981' }]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Done
            </Text>
            <Text style={[styles.textStatValue, { color: '#10b981' }]}>
              {stats.completed}
            </Text>
          </View>

          <View
            style={[
              styles.textStatDivider,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(0, 0, 0, 0.08)',
              },
            ]}
          />

          {/* Overdue */}
          <View style={styles.textStatItem}>
            <View
              style={[styles.textStatDot, { backgroundColor: '#ef4444' }]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Overdue
            </Text>
            <Text style={[styles.textStatValue, { color: '#ef4444' }]}>
              {stats.overdue}
            </Text>
          </View>

          <View
            style={[
              styles.textStatDivider,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.1)'
                  : 'rgba(0, 0, 0, 0.08)',
              },
            ]}
          />

          {/* Total */}
          <View style={styles.textStatItem}>
            <View
              style={[styles.textStatDot, { backgroundColor: Brand.orange }]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Total
            </Text>
            <Text style={[styles.textStatValue, { color: Brand.orange }]}>
              {stats.total}
            </Text>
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
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  portalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  portalBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: Brand.orange,
  },
  cycleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  cycleBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.4,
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
    marginBottom: 14,
  },
  headingText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  subtitleText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  textStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  textStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  textStatDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  textStatLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  textStatValue: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  textStatDivider: {
    width: 1,
    height: 14,
  },
});

