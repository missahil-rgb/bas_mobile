import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { StatusBadge } from '../../common/ui/StatusBadge';
import { PendingApprovalItem } from '../../admin/types';
import { Brand, primaryAlpha } from '@/constants/theme';

export const PendingApprovalsCard: React.FC = () => {
  const { theme, isDark } = useTheme();

  const [items, setItems] = useState<PendingApprovalItem[]>([
    {
      id: 'appr-1',
      type: 'leave',
      employeeName: 'Rahul Verma',
      employeeId: 'EMP-0104',
      department: 'GST Compliance',
      title: 'Casual Leave Request (2 Days)',
      amountOrDays: 'Nov 04 - Nov 05',
      requestedAt: '2 hours ago',
      status: 'pending',
    },
    {
      id: 'appr-2',
      type: 'reimbursement',
      employeeName: 'Priya Sharma',
      employeeId: 'EMP-0128',
      department: 'Audit & Accounts',
      title: 'Client Visit Travel Expense',
      amountOrDays: '₹2,450.00',
      requestedAt: '5 hours ago',
      status: 'pending',
    },
    {
      id: 'appr-3',
      type: 'penalty_waiver',
      employeeName: 'Amit Patel',
      employeeId: 'EMP-0092',
      department: 'IT & Development',
      title: 'Late Punch Penalty Waiver (Metro Delay)',
      amountOrDays: '₹200.00 deduction',
      requestedAt: 'Yesterday',
      status: 'pending',
    },
  ]);

  const handleAction = (id: string, action: 'approve' | 'reject') => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    const msg = action === 'approve' ? 'Request approved successfully.' : 'Request declined.';
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert(action === 'approve' ? 'Approved' : 'Declined', msg);
    }
  };

  if (items.length === 0) {
    return null;
  }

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
              { backgroundColor: isDark ? primaryAlpha(0.18) : Brand.orangeBg },
            ]}
          >
            <Feather name="check-circle" size={16} color={Brand.orange} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Pending Approvals</Text>
        </View>
        <StatusBadge label={`${items.length} Pending`} variant="warning" size="sm" />
      </View>

      <View style={styles.list}>
        {items.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.itemRow,
              idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
            ]}
          >
            <View style={styles.itemInfo}>
              <View style={styles.itemMetaRow}>
                <Text style={[styles.empName, { color: theme.text }]}>
                  {item.employeeName}
                </Text>
                <Text style={[styles.empDept, { color: theme.textMuted }]}>
                  • {item.department}
                </Text>
              </View>

              <Text style={[styles.itemTitle, { color: theme.textSecondary }]}>
                {item.title}
              </Text>

              <View style={styles.itemValueRow}>
                <Feather
                  name={item.type === 'leave' ? 'calendar' : 'dollar-sign'}
                  size={12}
                  color={Brand.orange}
                />
                <Text style={[styles.itemValue, { color: theme.text }]}>
                  {item.amountOrDays}
                </Text>
                <Text style={[styles.requestedAt, { color: theme.textMuted }]}>
                  ({item.requestedAt})
                </Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.rejectBtn,
                  { backgroundColor: isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2' },
                ]}
                onPress={() => handleAction(item.id, 'reject')}
              >
                <Feather name="x" size={14} color="#ef4444" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.approveBtn,
                  { backgroundColor: isDark ? 'rgba(34,197,94,0.18)' : '#dcfce7' },
                ]}
                onPress={() => handleAction(item.id, 'approve')}
              >
                <Feather name="check" size={14} color="#16a34a" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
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
  list: {
    gap: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  itemInfo: {
    flex: 1,
    paddingRight: 10,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  empName: {
    fontSize: 13,
    fontWeight: '700',
  },
  empDept: {
    fontSize: 11,
    fontWeight: '500',
  },
  itemTitle: {
    fontSize: 12,
    marginTop: 2,
  },
  itemValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  itemValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  requestedAt: {
    fontSize: 10,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtn: {},
  approveBtn: {},
});
