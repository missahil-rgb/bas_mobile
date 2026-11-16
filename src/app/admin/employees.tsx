import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/admin';
import { AdminEmployeeItem } from '../../admin/types';

const INITIAL_EMPLOYEES: AdminEmployeeItem[] = [
  { id: '1', name: 'Rahul Verma', employeeId: 'EMP-0104', role: 'Senior Associate', department: 'GST Compliance', status: 'present', clockInTime: '09:05 AM' },
  { id: '2', name: 'Priya Sharma', employeeId: 'EMP-0128', role: 'Audit Lead', department: 'Audit & Accounts', status: 'present', clockInTime: '09:12 AM' },
  { id: '3', name: 'Manish Rawat', employeeId: 'EMP-0145', role: 'Executive', department: 'GST Compliance', status: 'late', clockInTime: '09:35 AM' },
  { id: '4', name: 'Amit Patel', employeeId: 'EMP-0092', role: 'Full Stack Dev', department: 'IT & Development', status: 'present', clockInTime: '08:58 AM' },
  { id: '5', name: 'Sonal Kapoor', employeeId: 'EMP-0160', role: 'Operations Lead', department: 'FMS Ops', status: 'leave' },
  { id: '6', name: 'Kavita Joshi', employeeId: 'EMP-0112', role: 'Tax Consultant', department: 'Direct Taxation', status: 'present', clockInTime: '09:10 AM' },
  { id: '7', name: 'Deepak Tyagi', employeeId: 'EMP-0133', role: 'Accountant', department: 'Audit & Accounts', status: 'present', clockInTime: '09:02 AM' },
  { id: '8', name: 'Anjali Saxena', employeeId: 'EMP-0172', role: 'CRM Manager', department: 'Sales & Growth', status: 'absent' },
];

export default function AdminEmployeesScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const [employees, setEmployees] = useState<AdminEmployeeItem[]>(INITIAL_EMPLOYEES);
  const [search, setSearch] = useState('');
  const [activeDept, setActiveDept] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const fetchEmployees = useCallback(async () => {
    if (!apiUrl || !token) return;
    try {
      const res = await fetch(`${apiUrl}/employees/list?_t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw?.data || [];
        if (list.length > 0) {
          const mapped: AdminEmployeeItem[] = list.map((e: any) => ({
            id: String(e.id || e.userId),
            name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.name || e.username || 'Employee',
            employeeId: e.employeeId || (e.id ? String(e.id).substring(0, 8).toUpperCase() : 'EMP'),
            role: e.designation || e.role || 'Staff',
            department: e.department?.name || 'General',
            status: (e.status ? String(e.status).toLowerCase() : 'present') as any,
            clockInTime: e.clockInTime || undefined,
          }));
          setEmployees(mapped);
        }
      }
    } catch (e) {
      console.warn('Employees fetch error:', e);
    }
  }, [apiUrl, token]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchEmployees();
    } finally {
      setRefreshing(false);
    }
  }, [fetchEmployees]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const departments = ['ALL', 'GST Compliance', 'Audit & Accounts', 'IT & Development', 'FMS Ops', 'Sales & Growth'];

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchSearch =
        emp.name.toLowerCase().includes(search.toLowerCase()) ||
        emp.employeeId.toLowerCase().includes(search.toLowerCase()) ||
        emp.role.toLowerCase().includes(search.toLowerCase());

      if (!matchSearch) return false;
      if (activeDept !== 'ALL' && emp.department !== activeDept) return false;
      return true;
    });
  }, [employees, search, activeDept]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Staff Directory</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {employees.length} Registered Team Members
          </Text>
        </View>

        <TouchableOpacity style={styles.addBtn} activeOpacity={0.8}>
          <Feather name="user-plus" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={[styles.searchWrapper, { backgroundColor: theme.headerBg }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search employee name, ID, or role..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Horizontal Department Filter */}
      <View style={[styles.deptStripWrapper, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.deptStrip}>
          {departments.map((dept) => {
            const isActive = activeDept === dept;
            return (
              <TouchableOpacity
                key={dept}
                onPress={() => setActiveDept(dept)}
                style={[
                  styles.deptChip,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  isActive && { backgroundColor: Brand.orange, borderColor: Brand.orange },
                ]}
              >
                <Text style={[styles.deptChipText, { color: theme.textSecondary }, isActive && { color: '#ffffff' }]}>
                  {dept}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Employee List */}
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
        <View style={styles.empCardsWrapper}>
          {filteredEmployees.map((emp) => (
            <View
              key={emp.id}
              style={[
                styles.empCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.avatarLeft}>
                  <View style={[styles.avatar, { backgroundColor: isDark ? theme.cardAlt : '#e2e8f0' }]}>
                    <Text style={[styles.avatarText, { color: theme.text }]}>
                      {emp.name.charAt(0)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.empName, { color: theme.text }]}>{emp.name}</Text>
                    <Text style={[styles.empRole, { color: theme.textSecondary }]}>
                      {emp.role} • {emp.department}
                    </Text>
                  </View>
                </View>

                <StatusBadge
                  label={emp.status === 'present' ? 'Present' : emp.status === 'late' ? 'Late' : emp.status === 'leave' ? 'On Leave' : 'Absent'}
                  variant={emp.status === 'present' ? 'success' : emp.status === 'late' ? 'warning' : 'danger'}
                  size="sm"
                />
              </View>

              <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
                <Text style={[styles.empId, { color: theme.textMuted }]}>ID: {emp.employeeId}</Text>
                {emp.clockInTime ? (
                  <View style={styles.timeRow}>
                    <Feather name="clock" size={12} color="#16a34a" />
                    <Text style={[styles.clockTime, { color: theme.textSecondary }]}>
                      Punch In: {emp.clockInTime}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.clockTime, { color: theme.textMuted }]}>No punch recorded</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    height: '100%',
  },
  deptStripWrapper: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  deptStrip: {
    paddingHorizontal: 20,
    gap: 8,
  },
  deptChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  deptChipText: {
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
  empCardsWrapper: {
    gap: 12,
  },
  empCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  avatarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  empName: {
    fontSize: 14,
    fontWeight: '800',
  },
  empRole: {
    fontSize: 11,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  empId: {
    fontSize: 11,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clockTime: {
    fontSize: 11,
    fontWeight: '600',
  },
});
