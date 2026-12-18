import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { LeaveBalance } from './leaveService';

interface LeaveBalanceCardsProps {
  balances: LeaveBalance[];
  onSelectType: (leaveTypeId: string) => void;
}

export const LeaveBalanceCards: React.FC<LeaveBalanceCardsProps> = ({
  balances,
  onSelectType,
}) => {
  const { theme, isDark } = useTheme();

  const getThemeConfig = (name: string = '') => {
    const lower = name.toLowerCase();

    if (lower.includes('sick') || lower.includes('med')) {
      return {
        accent: '#10b981',
        iconBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5',
        cardBorder: isDark ? 'rgba(16, 185, 129, 0.28)' : '#d1fae5',
        barColor: '#10b981',
        icon: 'heart' as const,
        label: name || 'Medical Leave',
      };
    }

    if (lower.includes('casual')) {
      return {
        accent: Brand.orange,
        iconBg: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
        cardBorder: isDark ? primaryAlpha(0.28) : '#fed7aa',
        barColor: Brand.orange,
        icon: 'coffee' as const,
        label: name || 'Casual Leave',
      };
    }

    if (lower.includes('earned') || lower.includes('privilege') || lower.includes('annual')) {
      return {
        accent: '#3b82f6',
        iconBg: isDark ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
        cardBorder: isDark ? 'rgba(59, 130, 246, 0.28)' : '#bfdbfe',
        barColor: '#3b82f6',
        icon: 'award' as const,
        label: name || 'Earned Leave',
      };
    }

    return {
      accent: '#8b5cf6',
      iconBg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#f5f3ff',
      cardBorder: isDark ? 'rgba(139, 92, 246, 0.28)' : '#ddd6fe',
      barColor: '#8b5cf6',
      icon: 'calendar' as const,
      label: name || 'Other Leave',
    };
  };

  if (!balances || balances.length === 0) {
    return null;
  }

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Leave Categories</Text>
        <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
          Tap to apply
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {balances.map((item, index) => {
          const cfg = getThemeConfig(item.leaveType?.name);
          const total = item.entitled || item.available + item.used + (item.pending || 0) || 1;
          const usedPct = Math.min(100, Math.max(0, (item.used / total) * 100));
          const pendingPct = Math.min(100 - usedPct, Math.max(0, ((item.pending || 0) / total) * 100));

          return (
            <TouchableOpacity
              key={item.id || `bal-${index}`}
              activeOpacity={0.85}
              onPress={() => onSelectType(item.leaveTypeId)}
              style={[
                styles.balanceCard,
                {
                  backgroundColor: isDark ? '#141414' : '#ffffff',
                  borderColor: cfg.cardBorder,
                },
              ]}
            >
              {/* Card Top: Small Icon + Available Count */}
              <View style={styles.cardTop}>
                <View style={[styles.typeIconBox, { backgroundColor: cfg.iconBg }]}>
                  <Feather name={cfg.icon} size={13} color={cfg.accent} />
                </View>

                <View style={styles.availCol}>
                  <Text style={[styles.availNumber, { color: theme.text }]}>
                    {item.available}
                  </Text>
                  <Text style={[styles.availUnit, { color: theme.textMuted }]}>
                    left
                  </Text>
                </View>
              </View>

              {/* Title & Quota */}
              <View style={styles.cardMiddle}>
                <Text
                  style={[styles.leaveTypeName, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {cfg.label}
                </Text>
                <Text style={[styles.quotaSubText, { color: theme.textSecondary }]}>
                  {total} quota
                </Text>
              </View>

              {/* Compact Progress Bar */}
              <View style={styles.progressWrap}>
                <View
                  style={[
                    styles.progressBarTrack,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.08)'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFillUsed,
                      {
                        width: `${usedPct}%`,
                        backgroundColor: cfg.barColor,
                      },
                    ]}
                  />
                  {item.pending > 0 && (
                    <View
                      style={[
                        styles.progressFillPending,
                        {
                          width: `${pendingPct}%`,
                          backgroundColor: '#f59e0b',
                        },
                      ]}
                    />
                  )}
                </View>

                {/* Micro Legend */}
                <View style={styles.legendRow}>
                  <Text style={[styles.legendText, { color: theme.textMuted }]}>
                    Used: {item.used}
                  </Text>
                  {item.pending > 0 ? (
                    <Text style={[styles.legendText, { color: '#f59e0b', fontWeight: '700' }]}>
                      +{item.pending} pending
                    </Text>
                  ) : (
                    <Text style={[styles.legendText, { color: theme.textMuted }]}>
                      /{total}
                    </Text>
                  )}
                </View>
              </View>

              {/* Compact Quick Apply Link */}
              <View style={styles.quickApplyRow}>
                <Text style={[styles.quickApplyText, { color: cfg.accent }]}>
                  Apply
                </Text>
                <Feather name="arrow-right" size={11} color={cfg.accent} />
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionWrap: {
    marginTop: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  scrollList: {
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 10,
  },
  balanceCard: {
    width: 150, // Reduced from 220 to 150
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 12,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 5,
      },
      android: {
        elevation: 1.5,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
      },
    }),
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typeIconBox: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  availCol: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  availNumber: {
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 22,
  },
  availUnit: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardMiddle: {
    gap: 1,
  },
  leaveTypeName: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  quotaSubText: {
    fontSize: 10,
    fontWeight: '500',
  },
  progressWrap: {
    gap: 4,
  },
  progressBarTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  progressFillUsed: {
    height: '100%',
  },
  progressFillPending: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendText: {
    fontSize: 9.5,
  },
  quickApplyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    paddingTop: 2,
  },
  quickApplyText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
