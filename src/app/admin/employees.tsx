// Breadcrumb: bas_mobile/src/app/admin/employees.tsx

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
  Alert,
  Image,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { SkeletonLoader } from '../../components/common';
import { DateRangeCalendar, DateRange } from '../../components/common/DateRangeCalendar';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminEmployee,
  AdminDepartment,
  CreateEmployeePayload,
  UpdateEmployeePayload,
  EmployeeAttendanceConfigPayload,
  adminEmployeeService,
} from '../../services/adminEmployeeService';
import {
  ViewEmployeeSheet,
  EmployeeFormModal,
  DeactivationModal,
} from '../../components/admin/employees';
import {
  exportEmployeeDirectoryExcel,
  exportEmployeeDirectoryPdf,
} from '../../components/admin/employees/employeeDirectoryExportHelper';
import { buildFileUrl } from '../../utils/fileHelper';

const GENDER_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All Genders' },
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'UNDISCLOSED', label: 'Undisclosed' },
];

const getEmpDeptName = (dept: unknown): string => {
  if (!dept) return '';
  if (typeof dept === 'object' && dept !== null) {
    return String((dept as { name?: unknown }).name || '');
  }
  if (typeof dept === 'string') return dept;
  return '';
};

interface EmployeeDirectoryAvatarProps {
  profilePicture?: string | null;
  apiUrl?: string;
  isActive: boolean;
  isDark: boolean;
  initials: string;
  orangeIconColor: string;
}

const EmployeeDirectoryAvatar: React.FC<EmployeeDirectoryAvatarProps> = ({
  profilePicture,
  apiUrl,
  isActive,
  isDark,
  initials,
  orangeIconColor,
}) => {
  const [imageError, setImageError] = useState(false);

  const avatarUri = useMemo(() => {
    if (!profilePicture || imageError) return null;
    return buildFileUrl(profilePicture, apiUrl);
  }, [profilePicture, apiUrl, imageError]);

  return (
    <View
      style={[
        styles.avatarCircle,
        {
          backgroundColor: isActive
            ? isDark
              ? 'rgba(249, 115, 22, 0.12)'
              : '#fff7ed'
            : isDark
              ? 'rgba(239, 68, 68, 0.12)'
              : '#fef2f2',
          borderColor: isActive
            ? isDark
              ? 'rgba(249, 115, 22, 0.35)'
              : '#fed7aa'
            : '#fca5a5',
        },
      ]}
    >
      {avatarUri ? (
        <Image
          source={{ uri: avatarUri }}
          style={styles.avatarImg}
          onError={() => setImageError(true)}
          resizeMode="cover"
        />
      ) : (
        <Text
          style={[
            styles.avatarInitials,
            { color: isActive ? orangeIconColor : '#ef4444' },
          ]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
};

export default function AdminEmployeesScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl } = useAuth();
  const insets = useSafeAreaInsets();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  // Data States
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter States
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [search, setSearch] = useState('');
  const [activeDept, setActiveDept] = useState('ALL');
  const [activeGender, setActiveGender] = useState('ALL');
  const [dateRange, setDateRange] = useState<DateRange>({ startDate: '', endDate: '' });
  const [dateRangePickerOpen, setDateRangePickerOpen] = useState(false);
  const [deptSheetOpen, setDeptSheetOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState('');
  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'excel' | null>(null);

  // Modals
  const [selectedViewEmp, setSelectedViewEmp] = useState<AdminEmployee | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formModalEmp, setFormModalEmp] = useState<AdminEmployee | null>(null);
  const [deactivationEmp, setDeactivationEmp] = useState<AdminEmployee | null>(null);

  // Tokens matching Staff Portal
  const orangeAccent = Brand.orange;
  const orangeIconColor = isDark ? '#fb923c' : '#ea580c';
  const pillBg = isDark ? 'rgba(249, 115, 22, 0.10)' : '#fff7ed';
  const pillBorder = isDark ? 'rgba(249, 115, 22, 0.22)' : '#ffedd5';
  const pillText = isDark ? '#fb923c' : '#c2410c';
  const iconColor = isDark ? '#ffffff' : '#000000';

  // 1. Fetch Employees & Departments
  const fetchData = useCallback(async (isRefresh = false) => {
    if (!apiUrl || !token) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [empList, deptList] = await Promise.all([
        adminEmployeeService.getAll(apiUrl, token).catch(() => []),
        adminEmployeeService.getDepartments(apiUrl, token).catch(() => []),
      ]);
      setEmployees(empList);
      setDepartments(deptList);
    } catch (e: any) {
      console.warn('Employees fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(() => {
    fetchData(true);
  }, [fetchData]);

  // Summary Metrics
  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter((e) => e.status === 'ACTIVE').length;
    const inactive = total - active;
    const deptsCount = new Set(
      employees
        .map((e) => getEmpDeptName(e.department))
        .filter(Boolean)
    ).size;
    const activePercent = total > 0 ? Math.round((active / total) * 100) : 0;
    const inactivePercent = total > 0 ? 100 - activePercent : 0;

    return { total, active, inactive, deptsCount, activePercent, inactivePercent };
  }, [employees]);

  // Filtered Employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // 1. Active / Inactive Tab
      const status = emp.status || 'ACTIVE';
      if (status !== activeTab) return false;

      // 2. Search query (name, id, role, department, email, phone)
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const fullName = `${emp.firstName || ''} ${emp.lastName || ''} ${emp.name || ''}`.toLowerCase();
        const empId = String(emp.id || '').toLowerCase();
        const empCode = String((emp as any).employeeCode || '').toLowerCase();
        const role = String(emp.designation || '').toLowerCase();
        const dept = getEmpDeptName(emp.department).toLowerCase();
        const email = String(emp.email || emp.user?.email || '').toLowerCase();
        const phone = String(emp.phoneNumber || '').toLowerCase();

        const matches =
          fullName.includes(q) ||
          empId.includes(q) ||
          empCode.includes(q) ||
          role.includes(q) ||
          dept.includes(q) ||
          email.includes(q) ||
          phone.includes(q);

        if (!matches) return false;
      }

      // 3. Department Filter
      if (activeDept !== 'ALL') {
        const deptName = getEmpDeptName(emp.department);
        if (deptName.toLowerCase() !== activeDept.toLowerCase()) return false;
      }

      // 4. Gender Filter
      if (activeGender !== 'ALL') {
        const g = (emp.gender || '').toUpperCase();
        if (g !== activeGender) return false;
      }

      // 5. Date of Joining Range
      if (dateRange.startDate || dateRange.endDate) {
        if (!emp.dateOfJoining) return false;
        const joinDate = new Date(String(emp.dateOfJoining).split('T')[0]).getTime();
        if (dateRange.startDate) {
          const start = new Date(`${dateRange.startDate}T00:00:00`).getTime();
          if (joinDate < start) return false;
        }
        if (dateRange.endDate) {
          const end = new Date(`${dateRange.endDate}T23:59:59.999`).getTime();
          if (joinDate > end) return false;
        }
      }

      return true;
    });
  }, [employees, activeTab, search, activeDept, activeGender, dateRange]);

  const filteredDepartmentOptions = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    const list = departments.map((d) => ({
      id: d.id,
      name: String(d?.name || 'Department'),
    }));
    if (!q) return list;
    return list.filter((d) => d.name.toLowerCase().includes(q));
  }, [departments, deptSearch]);

  const activeGenderLabel = useMemo(() => {
    const found = GENDER_FILTER_OPTIONS.find((g) => g.value === activeGender);
    return found && found.value !== 'ALL' ? found.label : 'Gender';
  }, [activeGender]);

  const hasActiveFilters =
    search.trim() !== '' ||
    activeDept !== 'ALL' ||
    activeGender !== 'ALL' ||
    dateRange.startDate !== '' ||
    dateRange.endDate !== '';

  const handleResetFilters = () => {
    setSearch('');
    setActiveDept('ALL');
    setActiveGender('ALL');
    setDateRange({ startDate: '', endDate: '' });
  };

  // Directory Export (PDF or Excel)
  const handleRunExport = async (format: 'pdf' | 'excel') => {
    if (exportingFormat) return;
    setExportingFormat(format);
    setExportModalOpen(false);

    if (Platform.OS === 'ios') {
      await new Promise((resolve) => setTimeout(resolve, 320));
    }

    try {
      const meta = {
        tabLabel: activeTab === 'ACTIVE' ? 'Active Staff' : 'Inactive Staff',
        departmentLabel: activeDept === 'ALL' ? 'All Departments' : activeDept,
        genderLabel: activeGender === 'ALL' ? 'All Genders' : activeGenderLabel,
        dateLabel: dateRange.startDate
          ? `${dateRange.startDate} to ${dateRange.endDate || dateRange.startDate}`
          : 'All Join Dates',
        activeCount: stats.active,
        inactiveCount: stats.inactive,
      };

      if (format === 'pdf') {
        await exportEmployeeDirectoryPdf(filteredEmployees, meta);
      } else {
        await exportEmployeeDirectoryExcel(filteredEmployees, meta);
      }
    } catch (e: any) {
      Alert.alert('Export Failed', e.message || 'Unable to export employee directory.');
    } finally {
      setExportingFormat(null);
    }
  };

  // Status Toggle
  const handleToggleStatus = (emp: AdminEmployee) => {
    if (emp.status === 'ACTIVE') {
      if (selectedViewEmp) {
        setSelectedViewEmp(null);
        setTimeout(() => {
          setDeactivationEmp(emp);
        }, Platform.OS === 'ios' ? 250 : 80);
      } else {
        setDeactivationEmp(emp);
      }
    } else {
      Alert.alert(
        'Activate Employee',
        `Are you sure you want to activate ${emp.firstName} ${emp.lastName}? They will regain system access immediately.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Yes, Activate',
            onPress: async () => {
              try {
                if (!apiUrl || !token) return;
                await adminEmployeeService.updateEmployee(apiUrl, token, emp.id, {
                  status: 'ACTIVE',
                });
                setEmployees((prev) =>
                  prev.map((e) => (e.id === emp.id ? { ...e, status: 'ACTIVE' } : e))
                );
                if (selectedViewEmp?.id === emp.id) {
                  setSelectedViewEmp({ ...selectedViewEmp, status: 'ACTIVE' });
                }
                Alert.alert('Success', `${emp.firstName} ${emp.lastName} has been activated.`);
              } catch (err: any) {
                Alert.alert('Activation Failed', err.message || 'Could not update employee status.');
              }
            },
          },
        ]
      );
    }
  };

  // Confirm Deactivation from DeactivationModal
  const handleConfirmDeactivation = async (emp: AdminEmployee, reason?: string) => {
    if (!apiUrl || !token) return;
    try {
      await adminEmployeeService
        .processDeactivation(apiUrl, token, emp.id, {
          isForced: true,
          forceReason: reason || 'Admin portal deactivation',
        })
        .catch(async () => {
          await adminEmployeeService.updateEmployee(apiUrl, token, emp.id, {
            status: 'INACTIVE',
          });
        });

      setEmployees((prev) =>
        prev.map((e) => (e.id === emp.id ? { ...e, status: 'INACTIVE' } : e))
      );
      if (selectedViewEmp?.id === emp.id) {
        setSelectedViewEmp({ ...selectedViewEmp, status: 'INACTIVE' });
      }
      setDeactivationEmp(null);
      Alert.alert('Deactivated', `${emp.firstName} ${emp.lastName} has been deactivated.`);
    } catch (err: any) {
      throw err;
    }
  };

  // Submit Add or Edit Employee
  const handleFormSubmit = async (
    payload: CreateEmployeePayload | UpdateEmployeePayload,
    isEditMode: boolean,
    attendanceConfig?: EmployeeAttendanceConfigPayload | null
  ) => {
    if (!apiUrl || !token) return;
    if (isEditMode && formModalEmp) {
      const updated = await adminEmployeeService.updateEmployee(apiUrl, token, formModalEmp.id, payload);
      if (attendanceConfig) {
        await adminEmployeeService
          .updateEmployeeAttendanceConfig(apiUrl, token, formModalEmp.id, attendanceConfig)
          .catch((err) => console.warn('Attendance config update warning:', err));
      }
      setEmployees((prev) =>
        prev.map((e) => (e.id === formModalEmp.id ? { ...e, ...updated } : e))
      );
      if (selectedViewEmp?.id === formModalEmp.id) {
        setSelectedViewEmp({ ...selectedViewEmp, ...updated });
      }
      Alert.alert('Success', 'Employee record updated successfully.');
    } else {
      const created = await adminEmployeeService.createEmployee(apiUrl, token, payload as CreateEmployeePayload);
      if (attendanceConfig && created?.id) {
        await adminEmployeeService
          .updateEmployeeAttendanceConfig(apiUrl, token, created.id, attendanceConfig)
          .catch((err) => console.warn('Attendance config create warning:', err));
      }
      setEmployees((prev) => [created, ...prev]);
      Alert.alert('Success', 'New employee created successfully.');
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      edges={['top', 'left', 'right']}
    >
      {/* Top Header (Matching Staff Header style) */}
      <View style={[styles.topHeader, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        <View style={styles.topHeaderLeft}>
          <View
            style={[
              styles.headerIconBox,
              { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.15)' : '#fff7ed' },
            ]}
          >
            <Feather name="users" size={18} color={orangeIconColor} />
          </View>
          <View style={styles.headerTitleWrap}>
            <View style={styles.headerTitleRow}>
              <Text style={[styles.pageTitle, { color: theme.text }]} numberOfLines={1}>
                Employee Directory
              </Text>
              <View
                style={[
                  styles.adminBadge,
                  { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.18)' : '#fff7ed' },
                ]}
              >
                <Text style={[styles.adminBadgeText, { color: orangeAccent }]}>ADMIN</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.topHeaderActions}>
          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9', borderColor: theme.border }]}
            onPress={() => {
              hapticFeedback.selection();
              setExportModalOpen(true);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Download Employee Directory"
          >
            {exportingFormat ? (
              <ActivityIndicator size="small" color={orangeAccent} />
            ) : (
              <Feather name="download" size={15} color={theme.text} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Body ScrollView */}
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={orangeAccent}
            colors={[orangeAccent]}
          />
        }
      >
        {/* BorderCard Top Executive Summary (Matching Staff Overall Score & Month Attendance Bordercard) */}
        <View
          style={[
            styles.splitBorderCard,
            {
              backgroundColor: isDark ? '#1a1614' : '#fff7ed',
              borderColor: isDark ? 'rgba(249, 115, 22, 0.28)' : '#fed7aa',
            },
          ]}
        >
          {/* Card Header Row */}
          <View style={styles.borderCardHeader}>
            <View
              style={[
                styles.titleIconWrap,
                { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.16)' : '#ffedd5' },
              ]}
            >
              <Feather name="grid" size={12} color={orangeAccent} />
            </View>
            <Text style={[styles.borderCardTitle, { color: isDark ? '#e2e8f0' : '#431407' }]}>
              ORGANIZATION STAFF OVERVIEW
            </Text>
          </View>

          {/* Split 2-Column Row */}
          <View style={styles.splitRow}>
            {/* Left Column: Total Registered Staff */}
            <View style={styles.splitColLeft}>
              <View style={styles.metricHeaderRow}>
                <View
                  style={[
                    styles.metricIconWrap,
                    { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.12)' : '#ffedd5' },
                  ]}
                >
                  <Feather name="users" size={14} color={iconColor} />
                </View>
                <View
                  style={[
                    styles.dateRangeBox,
                    {
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                    },
                  ]}
                >
                  <Text style={[styles.dateRangeText, { color: isDark ? '#cbd5e1' : '#475569' }]}>
                    All Active Depts
                  </Text>
                </View>
              </View>

              <Text style={[styles.colSubLabel, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                TOTAL REGISTERED
              </Text>

              <View style={styles.bigScoreRow}>
                <Text style={[styles.bigScoreNumber, { color: isDark ? '#ffffff' : '#0f172a' }]}>
                  {stats.total}
                </Text>
                <Text style={[styles.bigScoreUnit, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                  Staff Members
                </Text>
              </View>

              <Text style={[styles.colFootnote, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                {stats.deptsCount} Operational Units
              </Text>
            </View>

            {/* Straight Orange Line Divider (Signature Staff Home pattern) */}
            <View
              style={[
                styles.orangeStraightDivider,
                { backgroundColor: isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa' },
              ]}
            />

            {/* Right Column: Active vs Inactive Ratio & Segmented Track */}
            <View style={styles.splitColRight}>
              <View style={styles.metricHeaderRow}>
                <View
                  style={[
                    styles.metricIconWrap,
                    { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ecfdf5' },
                  ]}
                >
                  <Feather name="activity" size={14} color={iconColor} />
                </View>
                <View
                  style={[
                    styles.monthBadge,
                    { backgroundColor: isDark ? '#1e2430' : '#f1f5f9' },
                  ]}
                >
                  <Text style={[styles.monthBadgeText, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                    {stats.activePercent}% Active
                  </Text>
                </View>
              </View>

              <Text style={[styles.colSubLabel, { color: isDark ? '#94a3b8' : '#64748b' }]}>
                STAFF DISTRIBUTION
              </Text>

              <View style={styles.ratioRow}>
                <Text style={[styles.activeCountText, { color: '#10b981' }]}>
                  {stats.active} <Text style={styles.ratioUnit}>Active</Text>
                </Text>
                <Text style={[styles.inactiveCountText, { color: '#ef4444' }]}>
                  {stats.inactive} <Text style={styles.ratioUnit}>Inactive</Text>
                </Text>
              </View>

              {/* Segmented Progress Track */}
              <View style={[styles.chartTrack, { backgroundColor: isDark ? '#232938' : '#e2e8f0' }]}>
                {stats.activePercent > 0 && (
                  <View
                    style={[
                      styles.chartSegment,
                      { width: `${stats.activePercent}%`, backgroundColor: '#10b981' },
                    ]}
                  />
                )}
                {stats.inactivePercent > 0 && (
                  <View
                    style={[
                      styles.chartSegment,
                      { width: `${stats.inactivePercent}%`, backgroundColor: '#ef4444' },
                    ]}
                  />
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Tab Segmented Control (Matching Staff tasks.tsx mainTabBar) */}
        <View style={[styles.mainTabBar, { backgroundColor: isDark ? '#000000' : '#ffffff', borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={[
              styles.tabItem,
              activeTab === 'ACTIVE' && styles.tabItemActive,
              activeTab === 'ACTIVE' && { borderBottomColor: orangeAccent },
            ]}
            onPress={() => setActiveTab('ACTIVE')}
            activeOpacity={0.7}
          >
            <View style={styles.tabContent}>
              <Feather
                name="user-check"
                size={14}
                color={activeTab === 'ACTIVE' ? orangeAccent : theme.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'ACTIVE' ? theme.text : theme.textSecondary },
                  activeTab === 'ACTIVE' && styles.tabTextActive,
                ]}
              >
                Active Staff
              </Text>
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: activeTab === 'ACTIVE'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.20)'
                        : '#fff7ed'
                      : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    borderColor: activeTab === 'ACTIVE'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.40)'
                        : '#fed7aa'
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countPillText,
                    { color: activeTab === 'ACTIVE' ? orangeAccent : theme.textMuted },
                  ]}
                >
                  {stats.active}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabItem,
              activeTab === 'INACTIVE' && styles.tabItemActive,
              activeTab === 'INACTIVE' && { borderBottomColor: '#ef4444' },
            ]}
            onPress={() => setActiveTab('INACTIVE')}
            activeOpacity={0.7}
          >
            <View style={styles.tabContent}>
              <Feather
                name="user-x"
                size={14}
                color={activeTab === 'INACTIVE' ? '#ef4444' : theme.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === 'INACTIVE' ? theme.text : theme.textSecondary },
                  activeTab === 'INACTIVE' && styles.tabTextActive,
                ]}
              >
                Inactive Staff
              </Text>
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: activeTab === 'INACTIVE'
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.20)'
                        : '#fee2e2'
                      : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    borderColor: activeTab === 'INACTIVE'
                      ? isDark
                        ? 'rgba(239, 68, 68, 0.40)'
                        : '#fca5a5'
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countPillText,
                    { color: activeTab === 'INACTIVE' ? '#ef4444' : theme.textMuted },
                  ]}
                >
                  {stats.inactive}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Search Bar (Matching Staff ChecklistTab) */}
        <View style={styles.searchSection}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: isDark ? '#141414' : '#f8fafc', borderColor: theme.border },
            ]}
          >
            <Feather name="search" size={15} color={orangeIconColor} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search by name, ID, role, department..."
              placeholderTextColor={theme.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Feather name="x" size={15} color={theme.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Filter Strips Section: All Departments Sheet Trigger + Gender Dropdown + Join Date */}
        <View style={styles.filterStripSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsScroll}
          >
            {/* 1. Department Full-Sheet Trigger */}
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                setDeptSearch('');
                setDeptSheetOpen(true);
              }}
              style={[
                styles.filterDropdownBtn,
                {
                  backgroundColor: activeDept !== 'ALL' ? pillBg : isDark ? '#141414' : '#ffffff',
                  borderColor: activeDept !== 'ALL' ? orangeAccent : theme.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Feather
                name="layers"
                size={12}
                color={activeDept !== 'ALL' ? orangeAccent : theme.textMuted}
              />
              <Text
                style={[
                  styles.filterDropdownText,
                  { color: activeDept !== 'ALL' ? orangeAccent : theme.textSecondary },
                  activeDept !== 'ALL' && { fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {activeDept === 'ALL' ? 'All Departments' : activeDept}
              </Text>
              <Feather
                name="chevron-down"
                size={13}
                color={activeDept !== 'ALL' ? orangeAccent : theme.textMuted}
              />
            </TouchableOpacity>

            {/* 2. Gender Dropdown Trigger */}
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                setGenderSheetOpen(true);
              }}
              style={[
                styles.filterDropdownBtn,
                {
                  backgroundColor: activeGender !== 'ALL' ? pillBg : isDark ? '#141414' : '#ffffff',
                  borderColor: activeGender !== 'ALL' ? orangeAccent : theme.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Feather
                name="users"
                size={12}
                color={activeGender !== 'ALL' ? orangeAccent : theme.textMuted}
              />
              <Text
                style={[
                  styles.filterDropdownText,
                  { color: activeGender !== 'ALL' ? orangeAccent : theme.textSecondary },
                  activeGender !== 'ALL' && { fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {activeGenderLabel}
              </Text>
              <Feather
                name="chevron-down"
                size={13}
                color={activeGender !== 'ALL' ? orangeAccent : theme.textMuted}
              />
            </TouchableOpacity>

            {/* 3. Join Date Picker Trigger */}
            <TouchableOpacity
              style={[
                styles.filterDropdownBtn,
                {
                  backgroundColor: dateRange.startDate ? pillBg : isDark ? '#141414' : '#ffffff',
                  borderColor: dateRange.startDate ? orangeAccent : theme.border,
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setDateRangePickerOpen(true);
              }}
              activeOpacity={0.75}
            >
              <Feather
                name="calendar"
                size={12}
                color={dateRange.startDate ? orangeAccent : theme.textMuted}
              />
              <Text
                style={[
                  styles.filterDropdownText,
                  { color: dateRange.startDate ? orangeAccent : theme.textSecondary },
                  dateRange.startDate && { fontWeight: '800' },
                ]}
              >
                {dateRange.startDate
                  ? dateRange.endDate && dateRange.endDate !== dateRange.startDate
                    ? `${dateRange.startDate.substring(5)} - ${dateRange.endDate.substring(5)}`
                    : dateRange.startDate.substring(5)
                  : 'Join Date'}
              </Text>
            </TouchableOpacity>

            {/* 4. Reset Filters Button */}
            {hasActiveFilters && (
              <TouchableOpacity
                style={[styles.resetBtn, { backgroundColor: isDark ? '#262626' : '#fee2e2' }]}
                onPress={handleResetFilters}
                activeOpacity={0.75}
              >
                <Feather name="refresh-cw" size={11} color="#ef4444" />
                <Text style={styles.resetBtnText}>Clear</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* Employee Cards List (Matching Staff cardGroup and itemRow pattern) */}
        <View style={styles.listSection}>
          {loading ? (
            <SkeletonLoader type="list" count={4} />
          ) : filteredEmployees.length === 0 ? (
            <View style={styles.emptyStateBox}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: isDark ? '#141414' : '#f8fafc' },
                ]}
              >
                <Feather name="users" size={28} color={theme.textMuted} />
              </View>

              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No Employees Found
              </Text>

              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                {hasActiveFilters
                  ? 'No staff members match your active filters or search terms.'
                  : `There are currently no ${activeTab.toLowerCase()} employees registered.`}
              </Text>

              {hasActiveFilters ? (
                <TouchableOpacity
                  style={[styles.emptyResetBtn, { backgroundColor: orangeAccent }]}
                  onPress={handleResetFilters}
                  activeOpacity={0.8}
                >
                  <Feather name="refresh-cw" size={14} color="#ffffff" />
                  <Text style={styles.emptyResetBtnText}>Reset All Filters</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.emptyResetBtn, { backgroundColor: orangeAccent }]}
                  onPress={() => {
                    setFormModalEmp(null);
                    setFormModalOpen(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="plus" size={14} color="#ffffff" />
                  <Text style={styles.emptyResetBtnText}>Add First Employee</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.cardsWrapper}>
              {filteredEmployees.map((emp) => {
                const fullName =
                  `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name || 'Employee';
                const deptName = getEmpDeptName(emp.department) || 'General';
                const isActive = emp.status === 'ACTIVE';
                const empId = emp.id ? String(emp.id).substring(0, 8).toUpperCase() : 'EMP';
                const initials = (
                  String(emp.firstName?.[0] || emp.name?.[0] || 'E') +
                  String(emp.lastName?.[0] || '')
                ).toUpperCase();

                return (
                  <View
                    key={emp.id}
                    style={[
                      styles.employeeCard,
                      {
                        backgroundColor: isDark ? '#121212' : '#ffffff',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                      },
                    ]}
                  >
                    {/* Entire Card Body is Clickable to View Employee Details */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => {
                        hapticFeedback.selection();
                        setSelectedViewEmp(emp);
                      }}
                      style={styles.cardMainTouch}
                    >
                      {/* Card Top Row */}
                      <View style={styles.cardHeader}>
                        <View style={styles.cardHeaderLeft}>
                          {/* Avatar with subtle warm accent ring / Profile Picture */}
                          <EmployeeDirectoryAvatar
                            profilePicture={emp.profilePicture || (emp as any).avatar || (emp as any).avatarUrl}
                            apiUrl={apiUrl || undefined}
                            isActive={isActive}
                            isDark={isDark}
                            initials={initials}
                            orangeIconColor={orangeIconColor}
                          />

                          {/* Name & Role (Clickable with inline chevron indicator) */}
                          <View style={styles.nameBox}>
                            <View style={styles.nameRow}>
                              <Text style={[styles.cardName, { color: theme.text }]} numberOfLines={1}>
                                {fullName}
                              </Text>
                              <Feather
                                name="chevron-right"
                                size={14}
                                color={isDark ? '#6b7280' : '#94a3b8'}
                                style={{ marginLeft: 3, marginTop: 2 }}
                              />
                            </View>
                            <Text style={[styles.cardRole, { color: theme.textSecondary }]} numberOfLines={1}>
                              {emp.designation || 'Staff'} • {deptName}
                            </Text>
                          </View>
                        </View>

                        <Feather name="chevron-right" size={18} color={theme.textMuted} />
                      </View>

                      {/* Metadata Row: ID Pill & Gender Tag */}
                      <View style={[styles.cardMetaRow, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
                        <View style={styles.metaLeft}>
                          {/* Soft Warm Tag Pill */}
                          <View
                            style={[
                              styles.tagPill,
                              { backgroundColor: pillBg, borderColor: pillBorder },
                            ]}
                          >
                            <Text style={[styles.tagText, { color: pillText }]}>
                              ID: #{empId}
                            </Text>
                          </View>
                        </View>

                        {emp.gender && (
                          <View
                            style={[
                              styles.genderTag,
                              {
                                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                                borderColor: theme.border,
                              },
                            ]}
                          >
                            <Text style={[styles.genderTagText, { color: theme.textMuted }]}>
                              {emp.gender}
                            </Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>

                    {/* Card Actions Footer: Edit Button (replaces ACTIVE badge) & Deactivate/Activate */}
                    <View style={[styles.cardFooter, { borderTopColor: isDark ? '#1f1f1f' : '#f1f5f9' }]}>
                      <TouchableOpacity
                        style={[
                          styles.cardEditPillBtn,
                          {
                            backgroundColor: pillBg,
                            borderColor: pillBorder,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setFormModalEmp(emp);
                          setFormModalOpen(true);
                        }}
                        activeOpacity={0.7}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      >
                        <Feather name="edit-2" size={12} color={orangeAccent} />
                        <Text style={[styles.cardEditCleanText, { color: orangeAccent }]}>Edit</Text>
                      </TouchableOpacity>

                      {/* Deactivate / Status Action Button */}
                      <View style={styles.cardFooterRight}>
                        <TouchableOpacity
                          style={[
                            styles.cardDeactivateBtn,
                            {
                              borderColor: isActive ? 'rgba(239, 68, 68, 0.4)' : '#10b981',
                              backgroundColor: isActive
                                ? isDark
                                  ? 'rgba(239, 68, 68, 0.12)'
                                  : '#fef2f2'
                                : isDark
                                  ? 'rgba(16, 185, 129, 0.12)'
                                  : '#ecfdf5',
                            },
                          ]}
                          onPress={() => handleToggleStatus(emp)}
                          activeOpacity={0.7}
                        >
                          <Feather
                            name={isActive ? 'user-x' : 'user-check'}
                            size={12}
                            color={isActive ? '#ef4444' : '#10b981'}
                            style={{ marginRight: 4 }}
                          />
                          <Text
                            style={[
                              styles.cardDeactivateText,
                              { color: isActive ? '#ef4444' : '#10b981' },
                            ]}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom-center Floating Action Button matching Departments */}
      <View style={styles.floatingActionContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.floatingActionBtn}
          activeOpacity={0.88}
          onPress={() => {
            hapticFeedback.selection();
            setFormModalEmp(null);
            setFormModalOpen(true);
          }}
          accessibilityLabel="Add Employee"
        >
          <Feather name="plus" size={17} color="#ffffff" />
          <Text style={styles.floatingActionBtnText}>New Employee</Text>
        </TouchableOpacity>
      </View>

      {/* Date Range Calendar Modal */}
      <DateRangeCalendar
        visible={dateRangePickerOpen}
        onClose={() => setDateRangePickerOpen(false)}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        onApply={(range) => {
          setDateRange(range);
          setDateRangePickerOpen(false);
        }}
        title="Filter by Joining Date"
      />

      {/* Full Department Selector Sheet */}
      <Modal
        visible={deptSheetOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setDeptSheetOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setDeptSheetOpen(false)}
          />
          <View
            style={[
              styles.fullSheetContainer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.sheetHandleZone}>
              <View
                style={[
                  styles.sheetHandleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            <View
              style={[
                styles.sheetHeader,
                { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  Select Department
                </Text>
                <Text style={[styles.sheetSubtitle, { color: theme.textMuted }]}>
                  Filter staff directory by organizational unit
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDeptSheetOpen(false)}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather name="x" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetSearchWrap}>
              <View
                style={[
                  styles.sheetSearchBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather name="search" size={15} color={theme.textMuted} />
                <TextInput
                  style={[styles.sheetSearchInput, { color: theme.text }]}
                  placeholder="Search departments..."
                  placeholderTextColor={theme.textMuted}
                  value={deptSearch}
                  onChangeText={setDeptSearch}
                  autoCapitalize="none"
                />
                {deptSearch ? (
                  <TouchableOpacity onPress={() => setDeptSearch('')}>
                    <Feather name="x" size={15} color={theme.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <FlatList
              data={[{ id: 'ALL', name: 'All Departments' }, ...filteredDepartmentOptions]}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isSelected =
                  item.id === 'ALL'
                    ? activeDept === 'ALL'
                    : activeDept.toLowerCase() === item.name.toLowerCase();
                return (
                  <TouchableOpacity
                    style={[
                      styles.sheetRow,
                      {
                        borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                        backgroundColor: isSelected ? pillBg : 'transparent',
                      },
                    ]}
                    onPress={() => {
                      hapticFeedback.selection();
                      setActiveDept(item.id === 'ALL' ? 'ALL' : item.name);
                      setDeptSheetOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.sheetRowText,
                        {
                          color: isSelected ? orangeAccent : theme.text,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {isSelected && (
                      <Feather name="check" size={16} color={orangeAccent} />
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.sheetEmptyBox}>
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                    No departments match "{deptSearch}"
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Gender Dropdown Sheet */}
      <Modal
        visible={genderSheetOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setGenderSheetOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setGenderSheetOpen(false)}
          />
          <View
            style={[
              styles.compactSheetContainer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.sheetHandleZone}>
              <View
                style={[
                  styles.sheetHandleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            <View
              style={[
                styles.sheetHeader,
                { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                Filter by Gender
              </Text>
              <TouchableOpacity
                onPress={() => setGenderSheetOpen(false)}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather name="x" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            {GENDER_FILTER_OPTIONS.map((opt) => {
              const isSelected = activeGender === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.sheetRow,
                    {
                      borderBottomColor: isDark ? '#1f1f1f' : '#f1f5f9',
                      backgroundColor: isSelected ? pillBg : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setActiveGender(opt.value);
                    setGenderSheetOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.sheetRowText,
                      {
                        color: isSelected ? orangeAccent : theme.text,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {isSelected && (
                    <Feather name="check" size={16} color={orangeAccent} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Download Format Sheet (PDF or Excel) */}
      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setExportModalOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setExportModalOpen(false)}
          />
          <View
            style={[
              styles.compactSheetContainer,
              {
                backgroundColor: isDark ? '#0f0f0f' : '#ffffff',
                paddingBottom: Math.max(insets.bottom, 18),
              },
            ]}
          >
            <View style={styles.sheetHandleZone}>
              <View
                style={[
                  styles.sheetHandleBar,
                  { backgroundColor: isDark ? '#333333' : '#cbd5e1' },
                ]}
              />
            </View>

            <View
              style={[
                styles.sheetHeader,
                { borderBottomColor: isDark ? '#262626' : '#e2e8f0' },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  Download Directory
                </Text>
                <Text style={[styles.sheetSubtitle, { color: theme.textMuted }]}>
                  {filteredEmployees.length} staff record{filteredEmployees.length === 1 ? '' : 's'} matching current filters
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setExportModalOpen(false)}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
                ]}
              >
                <Feather name="x" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.exportOptionsWrap}>
              <TouchableOpacity
                style={[
                  styles.exportOptionRow,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => handleRunExport('pdf')}
              >
                <View style={[styles.exportIconCircle, { backgroundColor: '#ef4444' }]}>
                  <Feather name="file-text" size={18} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exportOptionTitle, { color: theme.text }]}>
                    Download as PDF
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: theme.textMuted }]}>
                    Formatted A4 directory report (.pdf)
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={theme.textMuted} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.exportOptionRow,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => handleRunExport('excel')}
              >
                <View style={[styles.exportIconCircle, { backgroundColor: '#10b981' }]}>
                  <Feather name="grid" size={18} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exportOptionTitle, { color: theme.text }]}>
                    Download as Excel
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: theme.textMuted }]}>
                    Spreadsheet compatible workbook (.csv)
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Comprehensive View / Details Sheet Modal */}
      <ViewEmployeeSheet
        visible={!!selectedViewEmp}
        onClose={() => setSelectedViewEmp(null)}
        employee={selectedViewEmp}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onEdit={(emp) => {
          setSelectedViewEmp(null);
          setTimeout(() => {
            setFormModalEmp(emp);
            setFormModalOpen(true);
          }, Platform.OS === 'ios' ? 250 : 80);
        }}
        onToggleStatus={(emp) => {
          handleToggleStatus(emp);
        }}
      />

      {/* Add / Edit Employee Sheet Modal */}
      <EmployeeFormModal
        visible={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setFormModalEmp(null);
        }}
        onSubmit={handleFormSubmit}
        employee={formModalEmp}
        departments={departments}
        apiUrl={apiUrl || ''}
        token={token || ''}
      />

      {/* Smart Deactivation Modal */}
      <DeactivationModal
        visible={!!deactivationEmp}
        onClose={() => setDeactivationEmp(null)}
        onConfirm={handleConfirmDeactivation}
        employee={deactivationEmp}
        apiUrl={apiUrl || ''}
        token={token || ''}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTitleWrap: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'nowrap',
  },
  pageTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  adminBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    flexShrink: 0,
  },
  adminBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  pageSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  topHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  exportBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPlusBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 110,
  },
  splitBorderCard: {
    marginHorizontal: 16,
    marginTop: 9,
    borderRadius: 18,
    borderWidth: 1,
    padding: 9,
  },
  borderCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 7,
  },
  titleIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  borderCardTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  splitColLeft: {
    flex: 1,
  },
  splitColRight: {
    flex: 1,
  },
  orangeStraightDivider: {
    width: 1,
    height: 80,
    marginHorizontal: 12,
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metricIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateRangeBox: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateRangeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  monthBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  monthBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  colSubLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginTop: 4,
  },
  bigScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 2,
  },
  bigScoreNumber: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  bigScoreUnit: {
    fontSize: 10,
    fontWeight: '600',
  },
  colFootnote: {
    fontSize: 9,
    fontWeight: '500',
    marginTop: 2,
  },
  ratioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  activeCountText: {
    fontSize: 14,
    fontWeight: '800',
  },
  inactiveCountText: {
    fontSize: 14,
    fontWeight: '800',
  },
  ratioUnit: {
    fontSize: 10,
    fontWeight: '600',
  },
  chartTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    flexDirection: 'row',
    marginTop: 8,
  },
  chartSegment: {
    height: '100%',
  },
  mainTabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: Brand.orange,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextActive: {
    fontWeight: '800',
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    borderWidth: 1,
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  searchSection: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    height: '100%',
  },
  filterStripSection: {
    marginTop: 10,
  },
  filterChipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  filterDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 185,
  },
  filterDropdownText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
  },
  resetBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ef4444',
  },
  listSection: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  cardsWrapper: {
    gap: 10,
  },
  employeeCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardMainTouch: {
    padding: 12,
    paddingBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  avatarInitials: {
    fontSize: 15,
    fontWeight: '900',
  },
  nameBox: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardRole: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  cardStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  cardStatusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    paddingTop: 6,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  genderTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  genderTagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cardFooterRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardEditPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  cardEditCleanText: {
    fontSize: 11,
    fontWeight: '700',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  primaryActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
  cardDeactivateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  cardDeactivateText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyStateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
    maxWidth: 240,
  },
  emptyResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    marginTop: 14,
  },
  emptyResetBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fullSheetContainer: {
    height: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  compactSheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  sheetHandleZone: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  sheetHandleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  sheetTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  sheetSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sheetSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 11,
    height: 42,
    paddingHorizontal: 12,
  },
  sheetSearchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  sheetRowText: {
    fontSize: 14,
  },
  sheetEmptyBox: {
    padding: 28,
    alignItems: 'center',
  },
  exportOptionsWrap: {
    padding: 16,
    gap: 12,
  },
  exportOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  exportIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  exportOptionSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
