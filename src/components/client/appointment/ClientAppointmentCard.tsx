import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import {
  ClientAppointmentRequest,
  ClientConfirmedAppointment,
} from '../../../client';

export interface ClientAppointmentCardProps {
  item: ClientAppointmentRequest | ClientConfirmedAppointment;
  kind: 'REQUEST' | 'SCHEDULED';
  onPress: () => void;
}

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getStatusStyle = (status: string) => {
  const s = (status || '').toUpperCase();
  if (['CONFIRMED', 'APPROVED', 'COMPLETED'].includes(s)) {
    return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' };
  }
  if (['REJECTED', 'CANCELLED'].includes(s)) {
    return { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' };
  }
  if (s === 'RETURNED') {
    return { color: '#eab308', bg: 'rgba(234, 179, 8, 0.14)' };
  }
  return { color: Brand.orange, bg: 'rgba(249, 115, 22, 0.14)' };
};

export const ClientAppointmentCard: React.FC<ClientAppointmentCardProps> = ({
  item,
  kind,
  onPress,
}) => {
  const { isDark } = useTheme();
  const statusTheme = getStatusStyle(item.status);
  const startStr =
    kind === 'REQUEST'
      ? (item as ClientAppointmentRequest).preferredStart
      : (item as ClientConfirmedAppointment).startTime;
  const staff =
    kind === 'REQUEST'
      ? (item as ClientAppointmentRequest).preferredEmployee
      : (item as ClientConfirmedAppointment).employee;
  const staffName = staff
    ? `${staff.firstName} ${staff.lastName}`.trim()
    : item.department?.name || 'Team';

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
            <Feather
              name={kind === 'REQUEST' ? 'clock' : 'calendar'}
              size={16}
              color={Brand.orange}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.title, { color: isDark ? '#ffffff' : '#0f172a' }]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text
              style={[styles.subText, { color: isDark ? '#737373' : '#94a3b8' }]}
              numberOfLines={1}
            >
              {staffName}
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg }]}>
          <Text style={[styles.statusText, { color: statusTheme.color }]}>
            {(item.status || 'PENDING').replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      {item.description ? (
        <Text
          style={[styles.desc, { color: isDark ? '#a3a3a3' : '#64748b' }]}
          numberOfLines={2}
        >
          {item.description}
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
            {formatDateTime(startStr)}
          </Text>
        </View>
        <Feather name="chevron-right" size={15} color={isDark ? '#737373' : '#94a3b8'} />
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
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800' },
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
