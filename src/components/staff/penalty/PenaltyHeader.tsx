// Breadcrumb: bas_mobile/src/components/staff/penalty/PenaltyHeader.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { PenaltyStats } from './penaltyService';

interface PenaltyHeaderProps {
  stats: PenaltyStats;
  viewMode?: 'my' | 'all';
  onViewModeChange?: (mode: 'my' | 'all') => void;
  canListAll?: boolean;
  canViewOwn?: boolean;
}

export const PenaltyHeader: React.FC<PenaltyHeaderProps> = ({
  stats,
  viewMode = 'my',
  onViewModeChange,
  canListAll = false,
  canViewOwn = true,
}) => {
  const { theme, isDark } = useTheme();

  const isAllSettled = stats.pendingCount === 0;
  const currentYear = new Date().getFullYear();

  // Progress Bar Percentages
  const totalAmount = stats.totalAmount > 0 ? stats.totalAmount : 1;
  const paidPct = Math.min(100, (stats.paidCount / (stats.total || 1)) * 100);
  const deductedPct = Math.min(100, (stats.deductedCount / (stats.total || 1)) * 100);
  const waivedPct = Math.min(100, (stats.waivedCount / (stats.total || 1)) * 100);
  const pendingPct = Math.min(100, (stats.pendingCount / (stats.total || 1)) * 100);

  return (
    <View style={styles.container}>
      {/* Modern Mobile Fintech Hero Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Soft Ambient Glow in background */}
        <View
          style={[
            styles.ambientGlow,
            {
              backgroundColor: isAllSettled
                ? isDark
                  ? 'rgba(34, 197, 94, 0.06)'
                  : 'rgba(34, 197, 94, 0.04)'
                : isDark
                ? 'rgba(239, 68, 68, 0.08)'
                : 'rgba(239, 68, 68, 0.04)',
            },
          ]}
          pointerEvents="none"
        />

        {/* Top Metadata Row */}
        <View style={styles.topMetaRow}>
          <View
            style={[
              styles.complianceBadge,
              {
                backgroundColor: isDark ? '#1f1315' : '#fef2f2',
                borderColor: isDark ? '#3d1a1d' : '#fee2e2',
              },
            ]}
          >
            <MaterialCommunityIcons
              name="shield-alert-outline"
              size={13}
              color="#ef4444"
            />
            <Text style={styles.complianceBadgeText}>COMPLIANCE LEDGER</Text>
          </View>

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
              name="calendar"
              size={11}
              color={isDark ? '#a3a3a3' : '#64748b'}
            />
            <Text
              style={[
                styles.cycleBadgeText,
                { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {currentYear} Cycle
            </Text>
          </View>
        </View>

        {/* Primary Outstanding Balance Metric */}
        <View style={styles.metricSection}>
          <Text
            style={[
              styles.preLabel,
              { color: isDark ? '#737373' : '#94a3b8' },
            ]}
          >
            OUTSTANDING FINES
          </Text>

          <View style={styles.amountDisplayRow}>
            <Text
              style={[
                styles.currencySymbol,
                { color: isAllSettled ? '#10b981' : '#ef4444' },
              ]}
            >
              ₹
            </Text>
            <Text
              style={[
                styles.bigAmountText,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {stats.pendingAmount.toLocaleString()}
            </Text>

            {/* Status Pill Badge next to amount */}
            <View
              style={[
                styles.standingPill,
                {
                  backgroundColor: isAllSettled
                    ? isDark
                      ? '#052e16'
                      : '#dcfce7'
                    : isDark
                    ? '#331215'
                    : '#fee2e2',
                },
              ]}
            >
              <View
                style={[
                  styles.standingDot,
                  { backgroundColor: isAllSettled ? '#16a34a' : '#ef4444' },
                ]}
              />
              <Text
                style={[
                  styles.standingPillText,
                  { color: isAllSettled ? '#16a34a' : '#dc2626' },
                ]}
              >
                {isAllSettled
                  ? 'Good Standing'
                  : `${stats.pendingCount} Pending`}
              </Text>
            </View>
          </View>
        </View>

        {/* Multi-segment Status Progress Bar */}
        {stats.total > 0 && (
          <View style={styles.meterContainer}>
            <View
              style={[
                styles.meterTrack,
                { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
              ]}
            >
              {paidPct > 0 && (
                <View
                  style={[
                    styles.meterSegment,
                    { width: `${paidPct}%`, backgroundColor: '#10b981' },
                  ]}
                />
              )}
              {deductedPct > 0 && (
                <View
                  style={[
                    styles.meterSegment,
                    { width: `${deductedPct}%`, backgroundColor: '#3b82f6' },
                  ]}
                />
              )}
              {waivedPct > 0 && (
                <View
                  style={[
                    styles.meterSegment,
                    { width: `${waivedPct}%`, backgroundColor: '#64748b' },
                  ]}
                />
              )}
              {pendingPct > 0 && (
                <View
                  style={[
                    styles.meterSegment,
                    { width: `${pendingPct}%`, backgroundColor: '#ef4444' },
                  ]}
                />
              )}
            </View>
          </View>
        )}

        {/* Micro-Metrics Row */}
        <View
          style={[
            styles.microMetricsRow,
            { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
          ]}
        >
          {/* Total Infractions */}
          <View style={styles.metricCol}>
            <Text
              style={[
                styles.metricColVal,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {stats.total}
            </Text>
            <Text
              style={[
                styles.metricColLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Total Records
            </Text>
          </View>

          <View
            style={[
              styles.metricDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />

          {/* Pending Resolution */}
          <View style={styles.metricCol}>
            <Text
              style={[
                styles.metricColVal,
                {
                  color:
                    stats.pendingCount > 0
                      ? '#ef4444'
                      : isDark
                      ? '#10b981'
                      : '#059669',
                },
              ]}
            >
              {stats.pendingCount}
            </Text>
            <Text
              style={[
                styles.metricColLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Pending Action
            </Text>
          </View>

          <View
            style={[
              styles.metricDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />

          {/* Resolved */}
          <View style={styles.metricCol}>
            <Text style={[styles.metricColVal, { color: '#10b981' }]}>
              {stats.paidCount + stats.deductedCount + stats.waivedCount}
            </Text>
            <Text
              style={[
                styles.metricColLabel,
                { color: isDark ? '#737373' : '#94a3b8' },
              ]}
            >
              Resolved
            </Text>
          </View>
        </View>
      </View>

      {/* Text Tabs with Active Highlight Underline: ONLY if user has both list_penalties and view_own_penalties */}
      {canListAll && canViewOwn && onViewModeChange && (
        <View
          style={[
            styles.textTabsContainer,
            { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
          ]}
        >
          {/* Tab 1: My Penalties */}
          <TouchableOpacity
            style={styles.textTabItem}
            activeOpacity={0.75}
            onPress={() => onViewModeChange('my')}
          >
            <View style={styles.textTabTitleRow}>
              <Feather
                name="user"
                size={14}
                color={
                  viewMode === 'my'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b'
                }
              />
              <Text
                style={[
                  styles.textTabLabel,
                  {
                    color:
                      viewMode === 'my'
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: viewMode === 'my' ? '800' : '600',
                  },
                ]}
              >
                My Penalties
              </Text>
            </View>

            {/* Active Highlight Underline */}
            {viewMode === 'my' ? (
              <View
                style={[
                  styles.activeTabUnderline,
                  { backgroundColor: Brand.orange },
                ]}
              />
            ) : (
              <View style={styles.inactiveTabUnderline} />
            )}
          </TouchableOpacity>

          {/* Tab 2: All Staff */}
          <TouchableOpacity
            style={styles.textTabItem}
            activeOpacity={0.75}
            onPress={() => onViewModeChange('all')}
          >
            <View style={styles.textTabTitleRow}>
              <Feather
                name="users"
                size={14}
                color={
                  viewMode === 'all'
                    ? Brand.orange
                    : isDark
                    ? '#a3a3a3'
                    : '#64748b'
                }
              />
              <Text
                style={[
                  styles.textTabLabel,
                  {
                    color:
                      viewMode === 'all'
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                    fontWeight: viewMode === 'all' ? '800' : '600',
                  },
                ]}
              >
                All Staff
              </Text>
            </View>

            {/* Active Highlight Underline */}
            {viewMode === 'all' ? (
              <View
                style={[
                  styles.activeTabUnderline,
                  { backgroundColor: Brand.orange },
                ]}
              />
            ) : (
              <View style={styles.inactiveTabUnderline} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  complianceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  complianceBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ef4444',
    letterSpacing: 0.6,
  },
  cycleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  cycleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metricSection: {
    marginBottom: 14,
  },
  preLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    flexWrap: 'wrap',
  },
  currencySymbol: {
    fontSize: 22,
    fontWeight: '900',
  },
  bigAmountText: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginRight: 10,
  },
  standingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'center',
  },
  standingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  standingPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  meterContainer: {
    marginBottom: 14,
  },
  meterTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  meterSegment: {
    height: '100%',
  },
  microMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricColVal: {
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  metricColLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  textTabsContainer: {
    flexDirection: 'row',
    marginTop: 16,
    borderBottomWidth: 1,
    gap: 24,
    paddingHorizontal: 4,
  },
  textTabItem: {
    paddingBottom: 10,
    position: 'relative',
    alignItems: 'center',
  },
  textTabTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textTabLabel: {
    fontSize: 15,
    letterSpacing: -0.2,
  },
  activeTabUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 2,
  },
  inactiveTabUnderline: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'transparent',
  },
});
