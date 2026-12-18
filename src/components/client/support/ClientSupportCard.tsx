import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientGrievance } from '../../../client';

export interface ClientSupportCardProps {
  ticket: ClientGrievance;
  onPress: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getStatusColor = (status: string) => {
  const s = (status || '').toUpperCase();
  if (s === 'RESOLVED' || s === 'CLOSED') return '#10b981';
  if (s === 'IN_PROGRESS') return '#3b82f6';
  if (s === 'REJECTED') return '#ef4444';
  return Brand.orange;
};

export const ClientSupportCard: React.FC<ClientSupportCardProps> = ({
  ticket,
  onPress,
}) => {
  const { isDark } = useTheme();
  const statusColor = getStatusColor(ticket.status);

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
              styles.iconBox,
              { backgroundColor: isDark ? primaryAlpha(0.15) : Brand.orangeBg },
            ]}
          >
            <Feather name="headphones" size={16} color={Brand.orange} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {ticket.title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              #{ticket.referenceId || ticket.id.slice(0, 8).toUpperCase()} • {ticket.category}
            </Text>
          </View>
        </View>

        <View style={[styles.badge, { backgroundColor: `${statusColor}20` }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {(ticket.status || 'OPEN').replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      {ticket.cleanDescription || ticket.description ? (
        <Text
          style={[styles.desc, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          numberOfLines={2}
        >
          {ticket.cleanDescription || ticket.description}
        </Text>
      ) : null}

      <View
        style={[
          styles.metaRow,
          { borderTopColor: isDark ? '#262626' : '#f1f5f9' },
        ]}
      >
        <View style={styles.metaItem}>
          <Feather name="calendar" size={12} color={isDark ? '#737373' : '#94a3b8'} />
          <Text style={[styles.metaText, { color: isDark ? '#a3a3a3' : '#475569' }]}>
            {formatDate(ticket.createdAt)}
          </Text>
        </View>
        {ticket.priority ? (
          <Text style={[styles.priorityText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
            {ticket.priority}
          </Text>
        ) : null}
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
  leftRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700' },
  subText: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  desc: { fontSize: 13, lineHeight: 18 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '500' },
  priorityText: { fontSize: 11, fontWeight: '800' },
});
