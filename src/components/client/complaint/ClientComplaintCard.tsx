import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { ClientComplaint } from '../../../client';

export interface ClientComplaintCardProps {
  complaint: ClientComplaint;
  onPress: () => void;
}

const getStatusStyle = (status: string, isDark: boolean) => {
  switch ((status || '').toUpperCase()) {
    case 'RESOLVED':
      return {
        color: '#10b981',
        bg: isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
        border: isDark ? 'rgba(16,185,129,0.35)' : '#a7f3d0',
      };
    case 'IN_PROGRESS':
      return {
        color: '#3b82f6',
        bg: isDark ? 'rgba(59,130,246,0.16)' : '#eff6ff',
        border: isDark ? 'rgba(59,130,246,0.35)' : '#bfdbfe',
      };
    case 'CLOSED':
      return {
        color: isDark ? '#94a3b8' : '#64748b',
        bg: isDark ? 'rgba(148,163,184,0.16)' : '#f1f5f9',
        border: isDark ? 'rgba(148,163,184,0.3)' : '#cbd5e1',
      };
    default:
      return {
        color: Brand.orange,
        bg: isDark ? primaryAlpha(0.16) : Brand.orangeBg,
        border: isDark ? primaryAlpha(0.35) : '#fed7aa',
      };
  }
};

export const ClientComplaintCard: React.FC<ClientComplaintCardProps> = ({
  complaint,
  onPress,
}) => {
  const { isDark } = useTheme();
  const st = getStatusStyle(complaint.status, isDark);

  const assignee = complaint.targetEmp
    ? `${complaint.targetEmp.firstName} ${complaint.targetEmp.lastName}`
    : complaint.targetDept?.name || 'Support Team';

  const formattedDate = (() => {
    const d = new Date(complaint.createdAt);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  })();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => {
        hapticFeedback.selection();
        onPress();
      }}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.ticketPill}>
          <Feather name="hash" size={11} color={Brand.orange} />
          <Text style={styles.ticketNo}>
            {complaint.ticketNo || complaint.id.slice(0, 8)}
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: st.bg, borderColor: st.border },
          ]}
        >
          <Text style={[styles.statusText, { color: st.color }]}>
            {(complaint.status || 'OPEN').replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      <Text
        style={[styles.desc, { color: isDark ? '#f1f5f9' : '#0f172a' }]}
        numberOfLines={2}
      >
        {complaint.description}
      </Text>

      <View
        style={[
          styles.footerRow,
          { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
        ]}
      >
        <View style={styles.metaItem}>
          <Feather
            name="user"
            size={12}
            color={isDark ? '#94a3b8' : '#64748b'}
          />
          <Text
            style={[styles.metaText, { color: isDark ? '#94a3b8' : '#64748b' }]}
            numberOfLines={1}
          >
            {assignee}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <Feather
            name="calendar"
            size={12}
            color={isDark ? '#94a3b8' : '#64748b'}
          />
          <Text
            style={[styles.metaText, { color: isDark ? '#94a3b8' : '#64748b' }]}
          >
            {formattedDate}
          </Text>
          <Feather
            name="chevron-right"
            size={14}
            color={isDark ? '#64748b' : '#94a3b8'}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ticketNo: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Brand.orange,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  desc: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
