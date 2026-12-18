import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientDelegation } from '../../../client';

export interface ClientDelegationCardProps {
  task: ClientDelegation;
  onPress: () => void;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'COMPLETED':
      return '#10b981';
    case 'SUBMITTED':
      return '#8b5cf6';
    case 'IN_PROGRESS':
      return '#3b82f6';
    case 'RETURNED':
      return '#ef4444';
    case 'CANCELLED':
      return '#6b7280';
    default:
      return Brand.orange;
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'CRITICAL':
    case 'URGENT':
    case 'HIGH':
      return '#ef4444';
    case 'MEDIUM':
      return '#f59e0b';
    default:
      return '#64748b';
  }
};

export const ClientDelegationCard: React.FC<ClientDelegationCardProps> = ({
  task,
  onPress,
}) => {
  const { isDark } = useTheme();
  const statusColor = getStatusColor(task.status);
  const priorityColor = getPriorityColor(task.priority);
  const initial = (task.title || 'T').charAt(0).toUpperCase();
  const assignor = task.assignor?.employee
    ? `${task.assignor.employee.firstName} ${task.assignor.employee.lastName}`.trim()
    : task.assignor?.username || 'Team';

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
              {task.title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              From {assignor}
            </Text>
          </View>
        </View>

        <View style={[styles.badge, { backgroundColor: `${statusColor}20` }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {task.status.replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      {task.description ? (
        <Text
          style={[styles.desc, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          numberOfLines={2}
        >
          {task.description}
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
            Due {formatDate(task.dueDate)}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${priorityColor}18` }]}>
          <Text style={[styles.badgeText, { color: priorityColor }]}>
            {task.priority}
          </Text>
        </View>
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
  avatarBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: Brand.orange },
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
});
