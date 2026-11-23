import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';

export const EmployeeManagementCard: React.FC = () => {
  const { theme, isDark } = useTheme();
  const router = useRouter();

  const recentPunches = [
    { id: '1', name: 'Kavita Joshi', dept: 'Audit', time: '09:12 AM', status: 'present' as const },
    { id: '2', name: 'Manish Rawat', dept: 'GST', time: '09:35 AM', status: 'late' as const },
    { id: '3', name: 'Deepak Tyagi', dept: 'Accounts', time: '09:05 AM', status: 'present' as const },
    { id: '4', name: 'Sonal Kapoor', dept: 'FMS Ops', time: 'On Leave', status: 'warning' as const },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#eff6ff' },
            ]}
          >
            <Feather name="users" size={16} color="#3b82f6" />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Staff Attendance Monitor</Text>
        </View>
        <Text style={[styles.dateText, { color: theme.textMuted }]}>Today</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
          <Text style={[styles.statNum, { color: '#16a34a' }]}>42</Text>
          <Text style={[styles.statLbl, { color: theme.textMuted }]}>Present</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
          <Text style={[styles.statNum, { color: '#eab308' }]}>4</Text>
          <Text style={[styles.statLbl, { color: theme.textMuted }]}>Late</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
          <Text style={[styles.statNum, { color: '#ef4444' }]}>2</Text>
          <Text style={[styles.statLbl, { color: theme.textMuted }]}>Leave</Text>
        </View>
      </View>

      <View style={styles.list}>
        {recentPunches.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.punchRow,
              idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
            ]}
          >
            <View style={styles.punchLeft}>
              <View
                style={[
                  styles.punchAvatar,
                  { backgroundColor: isDark ? theme.cardAlt : '#e2e8f0' },
                ]}
              >
                <Text style={[styles.punchAvatarText, { color: theme.text }]}>
                  {item.name.charAt(0)}
                </Text>
              </View>
              <View>
                <Text style={[styles.punchName, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.punchDept, { color: theme.textMuted }]}>{item.dept}</Text>
              </View>
            </View>

            <View style={styles.punchRight}>
              <Text style={[styles.punchTime, { color: theme.textSecondary }]}>{item.time}</Text>
              <StatusBadge
                label={item.status === 'present' ? 'On Time' : item.status === 'late' ? 'Late' : 'Leave'}
                variant={item.status === 'present' ? 'success' : item.status === 'late' ? 'warning' : 'danger'}
                size="sm"
              />
            </View>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.footerBtn, { borderTopColor: theme.border }]}
        onPress={() => router.push('/admin/employees')}
        activeOpacity={0.7}
      >
        <Text style={[styles.footerBtnText, { color: Brand.orange }]}>View Full Staff Directory</Text>
        <Feather name="arrow-right" size={13} color={Brand.orange} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 18,
    fontWeight: '900',
  },
  statLbl: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  list: {
    gap: 10,
  },
  punchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  punchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  punchAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  punchAvatarText: {
    fontSize: 12,
    fontWeight: '800',
  },
  punchName: {
    fontSize: 13,
    fontWeight: '700',
  },
  punchDept: {
    fontSize: 11,
    marginTop: 1,
  },
  punchRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  punchTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
