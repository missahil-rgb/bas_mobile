// Breadcrumb: bas_mobile/src/components/staff/help/HelpHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';

export interface HelpHeaderCardProps {
  pendingCount: number;
  acceptedCount: number;
  completedCount: number;
  totalCount: number;
}

export const HelpHeaderCard: React.FC<HelpHeaderCardProps> = ({
  pendingCount,
  acceptedCount,
  completedCount,
  totalCount,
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
        {/* Ambient Glow */}
        <View
          style={[
            styles.ambientGlow,
            {
              backgroundColor:
                pendingCount > 0
                  ? isDark
                    ? primaryAlpha(0.08)
                    : primaryAlpha(0.04)
                  : isDark
                  ? 'rgba(59, 130, 246, 0.08)'
                  : 'rgba(59, 130, 246, 0.04)',
            },
          ]}
          pointerEvents="none"
        />

        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text
            style={[
              styles.headingText,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Support <Text style={{ color: Brand.orange }}>Tickets</Text>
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
          {/* Row 1: Total & Closed */}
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
                <Text
                  style={[
                    styles.statValue,
                    { color: isDark ? '#f5f5f5' : '#0f172a' },
                  ]}
                >
                  {totalCount}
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
                Closed:{' '}
                <Text style={[styles.statValue, { color: '#10b981' }]}>
                  {completedCount}
                </Text>
              </Text>
            </View>
          </View>

          {/* Row 2: Active & Pending */}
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
                  {acceptedCount}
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
                Pending:{' '}
                <Text style={[styles.statValue, { color: Brand.orange }]}>
                  {pendingCount}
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
    paddingTop: 12,
    paddingBottom: 8,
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
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  titleSection: {
    marginBottom: 12,
  },
  headingText: {
    fontSize: 20,
    fontWeight: '800',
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
