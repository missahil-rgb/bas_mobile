import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { LeaveBalance } from './leaveService';

interface LeaveHeaderProps {
  availableCount: number;
  pendingCount: number;
  usedCount: number;
  totalQuotaCount: number;
  balances: LeaveBalance[];
  activeTab: 'overview' | 'records';
  onTabChange: (tab: 'overview' | 'records') => void;
  pastRecordsCount: number;
  onRequestLeave: (preset?: { leaveTypeId?: string; isHalfDay?: boolean; isToday?: boolean }) => void;
}

export const LeaveHeader: React.FC<LeaveHeaderProps> = ({
  availableCount,
  pendingCount,
  usedCount,
  totalQuotaCount,
  balances,
  activeTab,
  onTabChange,
  pastRecordsCount,
  onRequestLeave,
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // Find Sick and Casual leave type IDs for quick chips
  const sickBalance = balances.find((b) =>
    (b.leaveType?.name || '').toLowerCase().includes('sick') ||
    (b.leaveType?.name || '').toLowerCase().includes('med')
  );

  const casualBalance = balances.find((b) =>
    (b.leaveType?.name || '').toLowerCase().includes('casual')
  );

  return (
    <View style={styles.container}>
      {/* 1. Sleek Navigation Bar */}
      <View style={styles.navBar}>
        <TouchableOpacity
          onPress={() => router.replace('/staff/settings' as any)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={[
            styles.backCircle,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.titleCol}>
          <Text style={[styles.screenTitle, { color: theme.text }]}>Time Off</Text>
        </View>

        <View style={{ width: 36 }} />
      </View>

      {/* 2. Modern Fintech Balance Hero (Borderless & Clean) */}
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

        <View style={styles.heroTopRow}>
          <View>
            <Text style={[styles.heroPreLabel, { color: theme.textMuted }]}>
              TOTAL AVAILABLE QUOTA
            </Text>
            <View style={styles.balanceRow}>
              <Text style={[styles.balanceNumber, { color: theme.text }]}>
                {availableCount}
              </Text>
              <Text style={[styles.balanceUnit, { color: Brand.orange }]}>
                days
              </Text>
            </View>
          </View>

          {/* Quick Year Badge */}
          <View style={[styles.yearBadge, { backgroundColor: isDark ? 'rgba(249,115,22,0.14)' : '#fff7ed' }]}>
            <Feather name="calendar" size={11} color={Brand.orange} />
            <Text style={styles.yearBadgeText}>{new Date().getFullYear()} Cycle</Text>
          </View>
        </View>

        {/* Multi-segment Quota Visual Meter */}
        <View style={styles.meterContainer}>
          <View style={[styles.meterTrack, { backgroundColor: isDark ? '#262626' : '#f1f5f9' }]}>
            {balances.map((b, idx) => {
              const total = totalQuotaCount > 0 ? totalQuotaCount : 1;
              const widthPct = Math.max(4, Math.min(100, (b.available / total) * 100));
              const name = (b.leaveType?.name || '').toLowerCase();

              let barColor: string = Brand.orange;
              if (name.includes('sick') || name.includes('med')) barColor = '#10b981';
              else if (name.includes('earned') || name.includes('privilege')) barColor = '#3b82f6';
              else if (idx === 3) barColor = '#8b5cf6';

              return (
                <View
                  key={b.id || idx}
                  style={[
                    styles.meterSegment,
                    {
                      width: `${widthPct}%`,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Micro-metrics Row */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: theme.text }]}>{totalQuotaCount}</Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Total Quota</Text>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: theme.border }]} />
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: theme.text }]}>{usedCount}</Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Used</Text>
          </View>
          <View style={[styles.metaDivider, { backgroundColor: theme.border }]} />
          <View style={styles.metaItem}>
            <Text style={[styles.metaValue, { color: pendingCount > 0 ? '#f59e0b' : theme.text }]}>
              {pendingCount}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Pending</Text>
          </View>
        </View>
      </View>

      {/* 3. Text Tabs with Active Highlight Underline (Below Total Available Quota) */}
      <View
        style={[
          styles.textTabsContainer,
          { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
        ]}
      >
        {/* Tab 1: Leave Overview */}
        <TouchableOpacity
          style={styles.textTabItem}
          activeOpacity={0.75}
          onPress={() => onTabChange('overview')}
        >
          <View style={styles.textTabTitleRow}>
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'overview'
                      ? isDark
                        ? '#ffffff'
                        : Brand.orange
                      : theme.textMuted,
                  fontWeight: activeTab === 'overview' ? '800' : '600',
                },
              ]}
            >
              Leave Overview
            </Text>
            {pendingCount > 0 && (
              <View
                style={[
                  styles.tabMiniPill,
                  {
                    backgroundColor:
                      activeTab === 'overview'
                        ? isDark
                          ? 'rgba(249, 115, 22, 0.25)'
                          : '#ffedd5'
                        : isDark
                        ? 'rgba(255,255,255,0.06)'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabMiniPillText,
                    {
                      color:
                        activeTab === 'overview'
                          ? Brand.orange
                          : theme.textMuted,
                    },
                  ]}
                >
                  {pendingCount}
                </Text>
              </View>
            )}
          </View>

          {/* Active Highlight Underline */}
          {activeTab === 'overview' ? (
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

        {/* Tab 2: Leave Records */}
        <TouchableOpacity
          style={styles.textTabItem}
          activeOpacity={0.75}
          onPress={() => onTabChange('records')}
        >
          <View style={styles.textTabTitleRow}>
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'records'
                      ? isDark
                        ? '#ffffff'
                        : Brand.orange
                      : theme.textMuted,
                  fontWeight: activeTab === 'records' ? '800' : '600',
                },
              ]}
            >
              Leave Records
            </Text>
            {pastRecordsCount > 0 && (
              <View
                style={[
                  styles.tabMiniPill,
                  {
                    backgroundColor:
                      activeTab === 'records'
                        ? isDark
                          ? 'rgba(249, 115, 22, 0.25)'
                          : '#ffedd5'
                        : isDark
                        ? 'rgba(255,255,255,0.06)'
                        : '#f1f5f9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabMiniPillText,
                    {
                      color:
                        activeTab === 'records'
                          ? Brand.orange
                          : theme.textMuted,
                    },
                  ]}
                >
                  {pastRecordsCount}
                </Text>
              </View>
            )}
          </View>

          {/* Active Highlight Underline */}
          {activeTab === 'records' ? (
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

      {/* 4. Fast One-Tap Presets (Displayed in Overview tab) */}
      {activeTab === 'overview' && (
        <View style={styles.quickActionsContainer}>
          <Text style={[styles.quickActionsHeader, { color: theme.textMuted }]}>
            QUICK ACTIONS
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsScroll}
          >
            {/* Preset 1: Sick Leave Today */}
            <TouchableOpacity
              style={[
                styles.quickChip,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#d1fae5',
                },
              ]}
              activeOpacity={0.75}
              onPress={() =>
                onRequestLeave({
                  leaveTypeId: sickBalance?.leaveTypeId,
                  isToday: true,
                })
              }
            >
              <View style={[styles.quickChipIcon, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#ecfdf5' }]}>
                <Feather name="activity" size={13} color="#10b981" />
              </View>
              <Text style={[styles.quickChipText, { color: theme.text }]}>
                Medical Leave Today
              </Text>
            </TouchableOpacity>

            {/* Preset 2: Half Day */}
            <TouchableOpacity
              style={[
                styles.quickChip,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#ffedd5',
                },
              ]}
              activeOpacity={0.75}
              onPress={() =>
                onRequestLeave({
                  leaveTypeId: casualBalance?.leaveTypeId,
                  isHalfDay: true,
                  isToday: true,
                })
              }
            >
              <View style={[styles.quickChipIcon, { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.2)' : '#fff7ed' }]}>
                <Feather name="sun" size={13} color={Brand.orange} />
              </View>
              <Text style={[styles.quickChipText, { color: theme.text }]}>
                Apply Half Day
              </Text>
            </TouchableOpacity>

            {/* Preset 3: Custom Application */}
            <TouchableOpacity
              style={[
                styles.quickChip,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                },
              ]}
              activeOpacity={0.75}
              onPress={() => onRequestLeave()}
            >
              <View style={[styles.quickChipIcon, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9' }]}>
                <Feather name="plus" size={13} color={theme.text} />
              </View>
              <Text style={[styles.quickChipText, { color: theme.text }]}>
                Custom Range
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    alignItems: 'center',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
  },
  pendingChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f59e0b',
  },
  heroCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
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
        boxShadow: '0 4px 16px rgba(0,0,0,0.05)',
      },
    }),
  },
  ambientGlow: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroPreLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  balanceNumber: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 48,
  },
  balanceUnit: {
    fontSize: 18,
    fontWeight: '800',
    textTransform: 'lowercase',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  yearBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Brand.orange,
  },
  meterContainer: {
    marginTop: 18,
    marginBottom: 16,
  },
  meterTrack: {
    height: 7,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  meterSegment: {
    height: '100%',
    borderRadius: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  metaDivider: {
    width: 1,
    height: 22,
  },
  textTabsContainer: {
    flexDirection: 'row',
    marginTop: 18,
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
  tabMiniPill: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 8,
  },
  tabMiniPillText: {
    fontSize: 11,
    fontWeight: '800',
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
  quickActionsContainer: {
    marginTop: 18,
    gap: 8,
  },
  quickActionsHeader: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    paddingHorizontal: 2,
  },
  quickActionsScroll: {
    gap: 10,
    paddingVertical: 2,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
      },
    }),
  },
  quickChipIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
