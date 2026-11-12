// Breadcrumb: bas_mobile/src/components/staff/help/HelpHeaderCard.tsx

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';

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
                    ? 'rgba(249, 115, 22, 0.08)'
                    : 'rgba(249, 115, 22, 0.04)'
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
          <Text
            style={[
              styles.subtitleText,
              { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Track technical support requests and assigned team tasks.
          </Text>
        </View>

        {/* Live Metrics Row (Text Form Only) */}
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
          {/* Pending / Incoming */}
          <View style={styles.textStatItem}>
            <View
              style={[styles.textStatDot, { backgroundColor: '#f97316' }]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Pending
            </Text>
            <Text style={[styles.textStatValue, { color: '#f97316' }]}>
              {pendingCount}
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

          {/* Accepted / In Progress */}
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
              {acceptedCount}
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

          {/* Completed / Closed */}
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
              Closed
            </Text>
            <Text style={[styles.textStatValue, { color: '#10b981' }]}>
              {completedCount}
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
              style={[
                styles.textStatDot,
                { backgroundColor: isDark ? '#a3a3a3' : '#475569' },
              ]}
            />
            <Text
              style={[
                styles.textStatLabel,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              Total
            </Text>
            <Text
              style={[
                styles.textStatValue,
                { color: isDark ? '#f5f5f5' : '#0f172a' },
              ]}
            >
              {totalCount}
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
    marginBottom: 14,
  },
  headingText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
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
    fontSize: 11,
    fontWeight: '600',
  },
  textStatValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  textStatDivider: {
    width: 1,
    height: 12,
  },
});
