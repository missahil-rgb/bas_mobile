import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

interface StaffAttentionBannerProps {
  urgentTask?: any;
  activePenalties?: any[];
}

export const StaffAttentionBanner: React.FC<StaffAttentionBannerProps> = ({
  urgentTask,
  activePenalties = [],
}) => {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  if (!urgentTask && activePenalties.length === 0) {
    return null;
  }

  // 1. Prioritize active penalty alert if present
  if (activePenalties.length > 0) {
    const penalty = activePenalties[0];
    return (
      <TouchableOpacity
        style={[
          styles.container,
          styles.penaltyBorder,
          {
            backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : '#fef2f2',
            borderColor: isDark ? 'rgba(239,68,68,0.3)' : '#fecaca',
          },
        ]}
        onPress={() => router.push('/staff/penalty' as any)}
        activeOpacity={0.8}
      >
        <View style={styles.leftIconWrap}>
          <Feather name="alert-octagon" size={18} color="#ef4444" />
        </View>
        <View style={styles.content}>
          <View style={styles.topBadgeRow}>
            <Text style={[styles.badgeText, { color: '#ef4444' }]}>
              COMPLIANCE NOTICE
            </Text>
            <Text style={[styles.metaText, { color: theme.textMuted }]}>
              {activePenalties.length} Active {activePenalties.length === 1 ? 'Notice' : 'Notices'}
            </Text>
          </View>
          <Text
            style={[styles.titleText, { color: theme.text }]}
            numberOfLines={1}
          >
            {penalty.reason || 'Work Policy Violation'}
          </Text>
          <Text style={[styles.subText, { color: theme.textSecondary }]}>
            Amount: ₹{Number(penalty.amount || 0).toLocaleString()} • Tap to review details
          </Text>
        </View>
        <Feather name="chevron-right" size={16} color="#ef4444" />
      </TouchableOpacity>
    );
  }

  // 2. Approaching Deadline Alert
  const dateFormatted = urgentTask?._ts
    ? new Date(urgentTask._ts).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      })
    : 'Today';

  const timeFormatted = urgentTask?._ts
    ? new Date(urgentTask._ts).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        styles.urgentBorder,
        {
          backgroundColor: isDark ? 'rgba(249,115,22,0.1)' : '#fff7ed',
          borderColor: isDark ? 'rgba(249,115,22,0.3)' : '#ffedd5',
        },
      ]}
      onPress={() => router.push((urgentTask._url || '/staff/tasks') as any)}
      activeOpacity={0.8}
    >
      <View style={styles.leftIconWrap}>
        <Feather name="clock" size={18} color={Brand.orange} />
      </View>
      <View style={styles.content}>
        <View style={styles.topBadgeRow}>
          <Text style={[styles.badgeText, { color: Brand.orange }]}>
            APPROACHING DEADLINE
          </Text>
          <Text style={[styles.metaText, { color: theme.textMuted }]}>
            {urgentTask._type}
          </Text>
        </View>
        <Text
          style={[styles.titleText, { color: theme.text }]}
          numberOfLines={1}
        >
          {urgentTask._title}
        </Text>
        <Text style={[styles.subText, { color: theme.textSecondary }]}>
          Due by {dateFormatted} {timeFormatted ? `at ${timeFormatted}` : ''} • Tap to resolve
        </Text>
      </View>
      <Feather name="chevron-right" size={16} color={Brand.orange} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    gap: 12,
  },
  penaltyBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  urgentBorder: {
    borderLeftWidth: 4,
    borderLeftColor: Brand.orange,
  },
  leftIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  topBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  metaText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  titleText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subText: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
});

