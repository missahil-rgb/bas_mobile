import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/admin';
import { PendingApprovalItem } from '../../admin/types';

const INITIAL_REQUESTS: PendingApprovalItem[] = [
  {
    id: 'req-1',
    type: 'leave',
    employeeName: 'Rahul Verma',
    employeeId: 'EMP-0104',
    department: 'GST Compliance',
    title: 'Casual Leave Request (2 Days)',
    amountOrDays: 'Nov 04, 2026 - Nov 05, 2026',
    requestedAt: '2 hours ago',
    status: 'pending',
  },
  {
    id: 'req-2',
    type: 'reimbursement',
    employeeName: 'Priya Sharma',
    employeeId: 'EMP-0128',
    department: 'Audit & Accounts',
    title: 'Client Visit Travel & Meal Bill',
    amountOrDays: '₹2,450.00',
    requestedAt: '5 hours ago',
    status: 'pending',
  },
  {
    id: 'req-3',
    type: 'penalty_waiver',
    employeeName: 'Amit Patel',
    employeeId: 'EMP-0092',
    department: 'IT & Development',
    title: 'Late Punch Penalty Waiver (Metro Delay)',
    amountOrDays: '₹200.00 deduction',
    requestedAt: 'Yesterday',
    status: 'pending',
  },
  {
    id: 'req-4',
    type: 'fms_escalation',
    employeeName: 'Deepak Tyagi',
    employeeId: 'EMP-0133',
    department: 'Audit & Accounts',
    title: 'FMS Step SLA Extension (Bank Statement delay)',
    amountOrDays: '+2 Days Extension',
    requestedAt: 'Yesterday',
    status: 'pending',
  },
];

export default function AdminApprovalsScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const [requests, setRequests] = useState<PendingApprovalItem[]>(INITIAL_REQUESTS);
  const [filter, setFilter] = useState<'ALL' | 'leave' | 'reimbursement' | 'penalty_waiver'>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const fetchApprovals = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const [leavesRes, reimbursementsRes] = await Promise.allSettled([
        fetch(`${apiUrl}/leave-requests?status=PENDING&_t=${Date.now()}`, {
          headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
        }),
        fetch(`${apiUrl}/reimbursements?status=PENDING&_t=${Date.now()}`, {
          headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
        }),
      ]);

      const fetchedItems: PendingApprovalItem[] = [];

      if (leavesRes.status === 'fulfilled' && leavesRes.value.ok) {
        const raw = await leavesRes.value.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        list.forEach((item: any) => {
          const emp = item.employee || item.user;
          const empName = emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name || emp.username : 'Employee';
          fetchedItems.push({
            id: `leave-${item.id}`,
            type: 'leave',
            employeeName: empName,
            employeeId: emp?.employeeId || (emp?.id ? String(emp?.id).substring(0, 8) : 'EMP'),
            department: item.department?.name || emp?.department?.name || 'Operations',
            title: `${item.leaveType?.name || 'Leave'} Request`,
            amountOrDays: `${item.startDate ? item.startDate.split('T')[0] : ''} - ${item.endDate ? item.endDate.split('T')[0] : ''} (${item.daysCount || 1} Days)`,
            requestedAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recently',
            status: 'pending',
          });
        });
      }

      if (reimbursementsRes.status === 'fulfilled' && reimbursementsRes.value.ok) {
        const raw = await reimbursementsRes.value.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        list.forEach((item: any) => {
          const emp = item.employee || item.user;
          const empName = emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name || emp.username : 'Employee';
          fetchedItems.push({
            id: `reimb-${item.id}`,
            type: 'reimbursement',
            employeeName: empName,
            employeeId: emp?.employeeId || (emp?.id ? String(emp?.id).substring(0, 8) : 'EMP'),
            department: item.department?.name || emp?.department?.name || 'Accounts',
            title: item.title || item.category || 'Reimbursement Claim',
            amountOrDays: `₹${Number(item.amount || 0).toLocaleString('en-IN')}`,
            requestedAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recently',
            status: 'pending',
          });
        });
      }

      if (fetchedItems.length > 0) {
        setRequests(fetchedItems);
      }
    } catch (e) {
      console.warn('Approvals fetch error:', e);
    }
  }, [apiUrl, token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchApprovals();
    } finally {
      setRefreshing(false);
    }
  }, [fetchApprovals]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  const handleAction = (id: string, action: 'approve' | 'reject') => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    const msg = action === 'approve' ? 'Request approved successfully.' : 'Request declined.';
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert(action === 'approve' ? 'Approved' : 'Declined', msg);
    }
  };

  const filtered = requests.filter((r) => filter === 'ALL' || r.type === filter);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right']}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Pending Approvals</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {requests.length} requests awaiting administrator decision
          </Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterBar, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        {(['ALL', 'leave', 'reimbursement', 'penalty_waiver'] as const).map((t) => {
          const isActive = filter === t;
          const label =
            t === 'ALL'
              ? 'All'
              : t === 'leave'
                ? 'Leaves'
                : t === 'reimbursement'
                  ? 'Claims'
                  : 'Waivers';
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setFilter(t)}
              style={[
                styles.filterChip,
                { backgroundColor: theme.card, borderColor: theme.border },
                isActive && { backgroundColor: Brand.orange, borderColor: Brand.orange },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: theme.textSecondary },
                  isActive && { color: '#ffffff' },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Approvals List */}
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.orange}
            colors={[Brand.orange]}
          />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.card }]}>
              <Feather name="check-circle" size={36} color="#16a34a" />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>All Caught Up!</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              There are no pending approval requests in this category.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.typeBadgeRow}>
                    <StatusBadge
                      label={
                        item.type === 'leave'
                          ? 'Leave Request'
                          : item.type === 'reimbursement'
                            ? 'Expense Claim'
                            : item.type === 'penalty_waiver'
                              ? 'Penalty Waiver'
                              : 'FMS Escalation'
                      }
                      variant={
                        item.type === 'leave'
                          ? 'info'
                          : item.type === 'reimbursement'
                            ? 'warning'
                            : 'purple'
                      }
                      size="sm"
                    />
                    <Text style={[styles.timeText, { color: theme.textMuted }]}>
                      {item.requestedAt}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.itemTitle, { color: theme.text }]}>{item.title}</Text>

                <View style={[styles.empInfoBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <View style={styles.empRow}>
                    <Feather name="user" size={13} color={theme.textMuted} />
                    <Text style={[styles.empName, { color: theme.text }]}>
                      {item.employeeName} ({item.employeeId})
                    </Text>
                  </View>
                  <View style={styles.empRow}>
                    <Feather name="briefcase" size={13} color={theme.textMuted} />
                    <Text style={[styles.empDept, { color: theme.textSecondary }]}>
                      {item.department}
                    </Text>
                  </View>
                  <View style={styles.empRow}>
                    <Feather name="tag" size={13} color="#ef4444" />
                    <Text style={[styles.amountText, { color: theme.text }]}>
                      {item.amountOrDays}
                    </Text>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.declineBtn, { backgroundColor: isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2' }]}
                    onPress={() => handleAction(item.id, 'reject')}
                  >
                    <Feather name="x" size={14} color="#ef4444" />
                    <Text style={styles.declineText}>Decline</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.approveBtn, { backgroundColor: '#16a34a' }]}
                    onPress={() => handleAction(item.id, 'approve')}
                  >
                    <Feather name="check" size={14} color="#ffffff" />
                    <Text style={styles.approveText}>Approve</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  list: {
    gap: 14,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  cardTop: {
    marginBottom: 8,
  },
  typeBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  empInfoBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 6,
    marginBottom: 14,
  },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  empName: {
    fontSize: 12,
    fontWeight: '700',
  },
  empDept: {
    fontSize: 11,
  },
  amountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  declineBtn: {},
  declineText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
  },
  approveBtn: {},
  approveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});
