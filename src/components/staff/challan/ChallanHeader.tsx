// Breadcrumb: bas_mobile/src/components/staff/challan/ChallanHeader.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { ChallanStats } from './challanService';
import { Brand } from '@/constants/theme';

interface ChallanHeaderProps {
  stats: ChallanStats;
  onCreate?: () => void;
  canCreate?: boolean;
  isLoading?: boolean;
}

export const ChallanHeader: React.FC<ChallanHeaderProps> = ({
  stats,
  onCreate,
  canCreate = false,
  isLoading = false,
}) => {
  const { theme, isDark } = useTheme();

  const totalReceived = stats.totalReceived || 0;
  const totalPaid = stats.totalPaid || 0;
  const totalBalance = stats.totalBalance || 0;
  const count = stats.count || 0;

  const paidPct =
    totalReceived > 0
      ? Math.min(100, Math.round((totalPaid / totalReceived) * 100))
      : 0;

  const balancePct =
    totalReceived > 0 && totalBalance > 0
      ? Math.min(100, Math.round((totalBalance / totalReceived) * 100))
      : 0;

  const formatAmount = (num: number) => {
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  };

  return (
    <View style={styles.container}>
      {/* Modern Clean Balance Hero matching AppointmentHeader and LeaveHeader */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Soft Ambient Warm Glow */}
        <View style={styles.ambientGlow} pointerEvents="none" />

        {/* Top Row: Total Count & Cycle Badge */}
        <View style={styles.heroTopRow}>
          <View>
            <Text style={[styles.heroPreLabel, { color: theme.textMuted }]}>
              TAX CHALLANS
            </Text>
            <View style={styles.balanceRow}>
              <Text style={[styles.balanceNumber, { color: theme.text }]}>
                {count}
              </Text>
              <Text style={[styles.balanceUnit, { color: theme.textSecondary }]}>
                records
              </Text>
            </View>
          </View>

          {/* Quick Year / Cycle Badge */}
          <View
            style={[
              styles.yearBadge,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            <Feather name="calendar" size={11} color={theme.textMuted} />
            <Text style={[styles.yearBadgeText, { color: theme.textSecondary }]}>
              {new Date().getFullYear()} Cycle
            </Text>
          </View>
        </View>

        {/* Multi-segment Visual Meter */}
        <View style={styles.meterContainer}>
          <View
            style={[
              styles.meterTrack,
              { backgroundColor: isDark ? '#262626' : '#f1f5f9' },
            ]}
          >
            {totalReceived > 0 ? (
              <>
                {paidPct > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${Math.max(6, paidPct)}%`,
                        backgroundColor: '#10b981',
                      },
                    ]}
                  />
                )}
                {balancePct > 0 && (
                  <View
                    style={[
                      styles.meterSegment,
                      {
                        width: `${Math.max(6, balancePct)}%`,
                        backgroundColor: Brand.darkOrange,
                      },
                    ]}
                  />
                )}
              </>
            ) : (
              <View
                style={[
                  styles.meterSegment,
                  {
                    width: '100%',
                    backgroundColor: isDark ? '#2a2a2a' : '#e2e8f0',
                  },
                ]}
              />
            )}
          </View>
        </View>

        {/* Micro-metrics Row: Received | Paid | Balance */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: '#0284c7' }]}>
              {formatAmount(totalReceived)}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
              Received
            </Text>
          </View>

          <View
            style={[
              styles.metaDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />

          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: '#10b981' }]}>
              {formatAmount(totalPaid)}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
              Paid (Govt)
            </Text>
          </View>

          <View
            style={[
              styles.metaDivider,
              { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
            ]}
          />

          <View style={styles.metaItem}>
            <Text
              style={[
                styles.metaValue,
                {
                  color:
                    totalBalance > 0
                      ? Brand.darkOrange
                      : totalBalance < 0
                      ? '#ef4444'
                      : '#10b981',
                },
              ]}
            >
              {formatAmount(totalBalance)}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
              Balance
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
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      web: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroPreLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  balanceNumber: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  balanceUnit: {
    fontSize: 12,
    fontWeight: '600',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  yearBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  meterContainer: {
    marginBottom: 14,
  },
  meterTrack: {
    height: 6,
    borderRadius: 3,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  meterSegment: {
    height: '100%',
    borderRadius: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(100, 116, 139, 0.12)',
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 1,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '600',
  },
  metaDivider: {
    width: 1,
    height: 18,
  },
});
