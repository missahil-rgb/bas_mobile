import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { COMPANY_NAME } from '../../../config/api';
import { useTheme } from '../../../hooks/useTheme';

export const RecentActivity: React.FC = () => {
  const { theme, isDark } = useTheme();

  const activities = [
    {
      id: '1',
      title: 'GST Compliance Filing Review',
      dept: 'Finance & Tax',
      time: '15 mins ago',
      status: 'PENDING',
      statusColor: Brand.orange,
      statusBg: isDark ? primaryAlpha(0.18) : Brand.orangeBg,
    },
    {
      id: '2',
      title: `Tally Data Sync - ${COMPANY_NAME} Books`,
      dept: 'Operations',
      time: '1 hour ago',
      status: 'COMPLETED',
      statusColor: '#22c55e',
      statusBg: isDark ? 'rgba(34,197,94,0.18)' : '#dcfce7',
    },
    {
      id: '3',
      title: 'Employee Leave Request (Prakhar)',
      dept: 'Human Resources',
      time: '3 hours ago',
      status: 'APPROVAL',
      statusColor: '#6366f1',
      statusBg: isDark ? 'rgba(99,102,241,0.18)' : '#e0e7ff',
    },
    {
      id: '4',
      title: 'Client Proposal - Agarwal Associates',
      dept: 'CRM & Sales',
      time: 'Yesterday',
      status: 'ACTIVE',
      statusColor: '#0ea5e9',
      statusBg: isDark ? 'rgba(14,165,233,0.18)' : '#e0f2fe',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Activity & Approvals</Text>
        <TouchableOpacity>
          <Text style={styles.viewAllText}>View All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.list}>
        {activities.map((item) => (
          <View
            key={item.id}
            style={[
              styles.itemCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
          >
            <View style={styles.itemLeft}>
              <View style={styles.dot} />
              <View style={styles.textCol}>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={[styles.itemDept, { color: theme.textSecondary }]}>{item.dept}</Text>
                  <Text style={[styles.bullet, { color: theme.border }]}>•</Text>
                  <Text style={[styles.itemTime, { color: theme.textMuted }]}>{item.time}</Text>
                </View>
              </View>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: item.statusBg }]}>
              <Text style={[styles.statusText, { color: item.statusColor }]}>
                {item.status}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 22,
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  list: {
    gap: 10,
  },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
      },
    }),
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Brand.orange,
  },
  textCol: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  itemDept: {
    fontSize: 11,
    color: Brand.slate,
    fontWeight: '600',
  },
  bullet: {
    fontSize: 10,
    color: '#cbd5e1',
  },
  itemTime: {
    fontSize: 11,
    color: Brand.slateLight,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
