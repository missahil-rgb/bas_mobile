import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientMemo } from '../../../client';

export interface ClientMemoCardProps {
  memo: ClientMemo;
  onPress: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCurrency = (amount?: number) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const getStatusStyle = (status: string, dueDate?: string) => {
  const s = (status || '').toUpperCase();
  const isPastDue =
    dueDate &&
    !['COMPLETED', 'CLOSED', 'CANCELLED'].includes(s) &&
    new Date(dueDate).getTime() < Date.now();

  if (s === 'OVERDUE' || isPastDue) {
    return { label: 'OVERDUE', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' };
  }
  if (s === 'COMPLETED' || s === 'CLOSED') {
    return { label: s, color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' };
  }
  if (s === 'IN_PROGRESS') {
    return { label: 'IN PROGRESS', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)' };
  }
  return { label: s || 'PENDING', color: '#f97316', bg: 'rgba(249, 115, 22, 0.14)' };
};

export const ClientMemoCard: React.FC<ClientMemoCardProps> = ({ memo, onPress }) => {
  const { isDark } = useTheme();
  const title = memo.workType || 'Work Memo';
  const initial = title.charAt(0).toUpperCase() || 'M';
  const statusTheme = getStatusStyle(memo.status, memo.dueDate);
  const inCharge = memo.primaryInCharge
    ? `${memo.primaryInCharge.firstName} ${memo.primaryInCharge.lastName}`.trim()
    : 'Unassigned';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      activeOpacity={0.78}
    >
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View
            style={[
              styles.avatarBox,
              { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
            ]}
          >
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              #{memo.memoNo || 'MEMO'}
              {memo.department?.name ? ` • ${memo.department.name}` : ''}
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg }]}>
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {statusTheme.label}
          </Text>
        </View>
      </View>

      {memo.description ? (
        <Text
          style={[styles.desc, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          numberOfLines={2}
        >
          {memo.description}
        </Text>
      ) : null}

      <View
        style={[
          styles.metaRow,
          { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      >
        <View style={styles.metaItem}>
          <Feather name="user" size={12} color={isDark ? '#737373' : '#94a3b8'} />
          <Text
            style={[styles.metaText, { color: isDark ? '#a3a3a3' : '#475569' }]}
            numberOfLines={1}
          >
            {inCharge}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={isDark ? '#737373' : '#94a3b8'} />
          <Text style={[styles.metaText, { color: isDark ? '#a3a3a3' : '#475569' }]}>
            Due {formatDate(memo.dueDate)}
          </Text>
        </View>

        <Text style={[styles.feeText, { color: isDark ? '#ffffff' : '#0f172a' }]}>
          {formatCurrency(memo.tentativeFees)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: Brand.orange,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  desc: {
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  feeText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
