// Breadcrumb: bas_mobile/src/app/admin/appointments.tsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  DateRangeCalendar,
  DateRange,
} from '../../components/common/DateRangeCalendar';
import { connectSocket } from '../../utils/socketClient';
import { hapticFeedback } from '../../utils/haptics';
import { AdminEmployee, AdminDepartment } from '../../services/adminEmployeeService';
import {
  Appointment,
  AppointmentStatusFilter,
  AppointmentSortKey,
  AppointmentClientRef,
  AppointmentRequest,
  AppointmentViewTab,
  adminAppointmentService,
  calculateAppointmentStats,
  isTodayAppointment,
  AdminAppointmentHeaderCard,
  AdminAppointmentFilterBar,
  AdminAppointmentFiltersModal,
  AdminAppointmentCard,
  AdminAppointmentDetailModal,
  AdminAppointmentFormModal,
  AdminAppointmentTabSwitcher,
  AdminAppointmentRequestCard,
  AdminAppointmentRequestModal,
} from '../../components/admin/appointment';

const PAGE_SIZE = 20;

const SORT_CYCLE: {
  key: AppointmentSortKey;
  dir: 'asc' | 'desc';
  label: string;
}[] = [
  { key: 'date', dir: 'asc', label: 'Earliest' },
  { key: 'date', dir: 'desc', label: 'Latest' },
  { key: 'title', dir: 'asc', label: 'Title (A-Z)' },
  { key: 'title', dir: 'desc', label: 'Title (Z-A)' },
  { key: 'priority', dir: 'desc', label: 'Priority' },
  { key: 'status', dir: 'asc', label: 'Status' },
];

export default function AdminAppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { inbox } = useLocalSearchParams<{ inbox?: string }>();
  const { apiUrl, token, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const hasCap = useCallback(
    (cap: string) => {
      if (!user?.capabilities || user.capabilities.length === 0) return true;
      return hasCapability ? hasCapability(cap) : true;
    },
    [user, hasCapability]
  );

  const canCreate = hasCap('create_appointment');
  const canEdit = hasCap('edit_appointment');

  // Tab State matching Website: Confirmed Appointments vs Client Requests
  const [activeTab, setActiveTab] = useState<AppointmentViewTab>(inbox === 'requests' ? 'REQUESTS' : 'SCHEDULED');
  const [requests, setRequests] = useState<AppointmentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<AppointmentRequest | null>(null);
  const [requestModalVisible, setRequestModalVisible] = useState(false);

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [clients, setClients] = useState<AppointmentClientRef[]>([]);
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter & Sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatusFilter>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [todayOnly, setTodayOnly] = useState(false);
  const [sortKey, setSortKey] = useState<AppointmentSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Modal states
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [filtersModalVisible, setFiltersModalVisible] = useState(false);
  const [dateCalendarVisible, setDateCalendarVisible] = useState(false);

  // Back Navigation Handler matching Users, Office Docs & Department
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Hardware Back Button Handler
  useFocusEffect(
    useCallback(() => {
    const onBackPress = () => {
      if (dateCalendarVisible) {
        setDateCalendarVisible(false);
        return true;
      }
      if (filtersModalVisible) {
        setFiltersModalVisible(false);
        return true;
      }
      if (requestModalVisible) {
        setRequestModalVisible(false);
        setSelectedRequest(null);
        return true;
      }
      if (detailModalVisible) {
        setDetailModalVisible(false);
        setSelectedAppointment(null);
        return true;
      }
      if (formModalVisible) {
        setFormModalVisible(false);
        setEditingAppointment(null);
        return true;
      }
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    dateCalendarVisible,
    filtersModalVisible,
    requestModalVisible,
    detailModalVisible,
    formModalVisible,
    handleBack,
  ])
  );

  const currentSortIndex = Math.max(
    0,
    SORT_CYCLE.findIndex((item) => item.key === sortKey && item.dir === sortDir)
  );
  const currentSortLabel = SORT_CYCLE[currentSortIndex]?.label ?? 'Earliest';

  const handleCycleSort = () => {
    hapticFeedback.selection();
    const next = SORT_CYCLE[(currentSortIndex + 1) % SORT_CYCLE.length];
    setSortKey(next.key);
    setSortDir(next.dir);
    setVisibleCount(PAGE_SIZE);
  };

  const loadData = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) return;
      if (opts?.refresh) setRefreshing(true);
      else if (!opts?.silent) setLoading(true);

      try {
        const [apptsList, reqList, empList, clientList, deptList] = await Promise.all([
          adminAppointmentService.getAll(apiUrl, token),
          adminAppointmentService.getAllRequests(apiUrl, token).catch(() => []),
          adminAppointmentService.getEmployees(apiUrl, token).catch(() => []),
          adminAppointmentService.getClients(apiUrl, token).catch(() => []),
          adminAppointmentService.getDepartments(apiUrl, token).catch(() => []),
        ]);

        setAppointments(apptsList || []);
        setRequests(reqList || []);
        if (empList && empList.length > 0) {
          setEmployees(empList);
        }
        if (clientList && clientList.length > 0) {
          setClients(clientList);
        }
        if (deptList && deptList.length > 0) {
          setDepartments(deptList);
        }
      } catch (err: any) {
        if (!opts?.silent) {
          Alert.alert(
            'Error',
            err?.message || 'Unable to load appointment records.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time refresh on notification events or appointment updates
  useEffect(() => {
    if (!token || !apiUrl) return;
    const socket = connectSocket(token, apiUrl);
    const onRealtime = () => {
      loadData({ silent: true });
    };
    socket.on('new_notification', onRealtime);
    socket.on('appointment:created', onRealtime);
    socket.on('appointment:updated', onRealtime);
    socket.on('appointment:deleted', onRealtime);

    return () => {
      socket.off('new_notification', onRealtime);
      socket.off('appointment:created', onRealtime);
      socket.off('appointment:updated', onRealtime);
      socket.off('appointment:deleted', onRealtime);
    };
  }, [token, apiUrl, loadData]);

  // Reset pagination window when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    searchTerm,
    statusFilter,
    employeeFilter,
    startDate,
    endDate,
    todayOnly,
    sortKey,
    sortDir,
    activeTab,
  ]);

  // Overall Stats calculation
  const stats = useMemo(
    () => calculateAppointmentStats(appointments),
    [appointments]
  );

  // Pending client requests count for the badge
  const pendingRequestsCount = useMemo(() => {
    return requests.filter(
      (r) => (r.status || '').toUpperCase() === 'PENDING'
    ).length;
  }, [requests]);

  // Status count map for filter tabs
  const statusCounts: Record<string, number> = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: appointments.length,
      SCHEDULED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    for (const a of appointments) {
      const s = (a.status || '').toUpperCase();
      if (s === 'SCHEDULED' || s === 'CONFIRMED' || s === 'RESCHEDULED') {
        counts.SCHEDULED = (counts.SCHEDULED || 0) + 1;
      } else if (s === 'IN_PROGRESS') {
        counts.IN_PROGRESS = (counts.IN_PROGRESS || 0) + 1;
      } else if (s === 'COMPLETED') {
        counts.COMPLETED = (counts.COMPLETED || 0) + 1;
      } else if (s === 'CANCELLED' || s === 'NO_SHOW') {
        counts.CANCELLED = (counts.CANCELLED || 0) + 1;
      }
    }

    return counts;
  }, [appointments]);

  // Filter & Sort for Confirmed Appointments
  const processedAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const filtered = appointments.filter((a) => {
      // Status Filter
      if (statusFilter !== 'ALL') {
        const s = (a.status || '').toUpperCase();
        if (statusFilter === 'SCHEDULED') {
          if (s !== 'SCHEDULED' && s !== 'CONFIRMED' && s !== 'RESCHEDULED') {
            return false;
          }
        } else if (statusFilter === 'CANCELLED') {
          if (s !== 'CANCELLED' && s !== 'NO_SHOW') {
            return false;
          }
        } else if (s !== statusFilter) {
          return false;
        }
      }

      // Employee Filter (Portal parity)
      if (employeeFilter && employeeFilter !== 'ALL') {
        if (
          a.employeeId !== employeeFilter &&
          a.employee?.id !== employeeFilter
        ) {
          return false;
        }
      }

      // Date Range Filter (Portal parity, local calendar bounds)
      if (startDate || endDate) {
        const aptDate = a.startTime ? new Date(a.startTime) : null;
        if (!aptDate || isNaN(aptDate.getTime())) return false;
        if (startDate) {
          const [sy, sm, sd] = startDate.split('-').map(Number);
          const from = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
          if (aptDate < from) return false;
        }
        if (endDate) {
          const [ey, em, ed] = endDate.split('-').map(Number);
          const to = new Date(ey, em - 1, ed, 23, 59, 59, 999);
          if (aptDate > to) return false;
        }
      }

      // Today Only Filter
      if (todayOnly && !isTodayAppointment(a.startTime)) {
        return false;
      }

      // Search Query
      if (q) {
        const title = (a.title || '').toLowerCase();
        const refNo = (a.appointmentNo || '').toLowerCase();
        const client = (a.client?.companyName || '').toLowerCase();
        const guest = (a.guestName || '').toLowerCase();
        const loc = (a.location || '').toLowerCase();
        const staffName = a.employee
          ? `${a.employee.firstName || ''} ${a.employee.lastName || ''}`.toLowerCase()
          : '';

        const matches =
          title.includes(q) ||
          refNo.includes(q) ||
          client.includes(q) ||
          guest.includes(q) ||
          loc.includes(q) ||
          staffName.includes(q);

        if (!matches) return false;
      }

      return true;
    });

    // Sorting
    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') {
        const timeA = new Date(a.startTime || 0).getTime();
        const timeB = new Date(b.startTime || 0).getTime();
        cmp = timeA - timeB;
      } else if (sortKey === 'title') {
        cmp = (a.title || '').localeCompare(b.title || '');
      } else if (sortKey === 'priority') {
        const priorityOrder: Record<string, number> = {
          CRITICAL: 4,
          HIGH: 3,
          MEDIUM: 2,
          LOW: 1,
        };
        const orderA = priorityOrder[(a.priority || '').toUpperCase()] || 0;
        const orderB = priorityOrder[(b.priority || '').toUpperCase()] || 0;
        cmp = orderA - orderB;
      } else if (sortKey === 'status') {
        cmp = (a.status || '').localeCompare(b.status || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [
    appointments,
    searchTerm,
    statusFilter,
    employeeFilter,
    startDate,
    endDate,
    todayOnly,
    sortKey,
    sortDir,
  ]);

  // Filtered requests for Client Requests tab
  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) => {
      const title = (r.title || '').toLowerCase();
      const client = (
        r.client?.companyName ||
        r.client?.clientName ||
        `${r.client?.firstName || ''} ${r.client?.lastName || ''}`
      ).toLowerCase();
      const desc = (r.description || '').toLowerCase();
      const status = (r.status || '').toLowerCase();
      return (
        title.includes(q) ||
        client.includes(q) ||
        desc.includes(q) ||
        status.includes(q)
      );
    });
  }, [requests, searchTerm]);

  const pagedAppointments = useMemo(
    () => processedAppointments.slice(0, visibleCount),
    [processedAppointments, visibleCount]
  );

  const handleEndReached = () => {
    if (activeTab === 'SCHEDULED' && visibleCount < processedAppointments.length) {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, processedAppointments.length)
      );
    }
  };

  const handleCreateNew = () => {
    hapticFeedback.selection();
    setEditingAppointment(null);
    setFormModalVisible(true);
  };

  const handleEditAppointment = (appointment: Appointment) => {
    hapticFeedback.selection();
    setDetailModalVisible(false);
    setEditingAppointment(appointment);
    setFormModalVisible(true);
  };

  const handleAppointmentSaved = (saved: Appointment, isEdit: boolean) => {
    setAppointments((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
    if (selectedAppointment && selectedAppointment.id === saved.id) {
      setSelectedAppointment(saved);
    }
  };

  const handleCardPress = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setDetailModalVisible(true);
  };

  const handleResetFilters = () => {
    hapticFeedback.selection();
    setSearchTerm('');
    setStatusFilter('ALL');
    setEmployeeFilter('ALL');
    setStartDate('');
    setEndDate('');
    setTodayOnly(false);
  };

  const activeAdvancedCount =
    (statusFilter !== 'ALL' ? 1 : 0) +
    (employeeFilter !== 'ALL' ? 1 : 0) +
    (startDate || endDate ? 1 : 0);

  const hasFilters =
    searchTerm.trim().length > 0 ||
    statusFilter !== 'ALL' ||
    employeeFilter !== 'ALL' ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    todayOnly;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Header Bar - Clean Navbar with No Top-Right Icons */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>
            Back
          </Text>
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Appointments
          </Text>
        </View>

        {/* Removed both icons from top right corner as requested */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <SkeletonLoader count={4} />
        </View>
      ) : (
        <FlatList
          data={activeTab === 'SCHEDULED' ? (pagedAppointments as any[]) : (filteredRequests as any[])}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            if (activeTab === 'SCHEDULED') {
              const appointment = item as Appointment;
              return (
                <View style={styles.cardItemWrapper}>
                  <AdminAppointmentCard
                    appointment={appointment}
                    canEdit={canEdit}
                    onPress={() => handleCardPress(appointment)}
                    onEdit={() => handleEditAppointment(appointment)}
                  />
                </View>
              );
            } else {
              const request = item as AppointmentRequest;
              return (
                <View style={styles.cardItemWrapper}>
                  <AdminAppointmentRequestCard
                    request={request}
                    onManage={() => {
                      hapticFeedback.selection();
                      setSelectedRequest(request);
                      setRequestModalVisible(true);
                    }}
                  />
                </View>
              );
            }
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData({ refresh: true })}
              tintColor={Brand.orange}
              colors={[Brand.orange]}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeaderContainer}>
              {/* Header Summary Statistics Card */}
              <AdminAppointmentHeaderCard stats={stats} />

              {/* View Mode Toggle: Confirmed Appointments vs Client Requests - Text Only */}
              <AdminAppointmentTabSwitcher
                activeTab={activeTab}
                onTabChange={(tab) => {
                  hapticFeedback.selection();
                  setActiveTab(tab);
                  setSearchTerm('');
                }}
                confirmedCount={appointments.length}
                pendingRequestsCount={pendingRequestsCount}
              />

              {/* One Bar Line Between Search Bar and Text Tabs */}
              <View
                style={[
                  styles.tabDividerBar,
                  { backgroundColor: isDark ? '#262626' : '#e2e8f0' },
                ]}
              />

              {/* Search & Filter Bar: Just downside from Tab Switcher */}
              {activeTab === 'SCHEDULED' ? (
                <AdminAppointmentFilterBar
                  count={processedAppointments.length}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  statusFilter={statusFilter}
                  onStatusChange={setStatusFilter}
                  statusCounts={statusCounts}
                  todayOnly={todayOnly}
                  onToggleToday={() => setTodayOnly((prev) => !prev)}
                  todayCount={stats.today}
                  startDate={startDate}
                  endDate={endDate}
                  onOpenDateFilter={() => setDateCalendarVisible(true)}
                  onClearDateFilter={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  activeAdvancedCount={activeAdvancedCount}
                  onOpenAdvancedFilters={() => setFiltersModalVisible(true)}
                  onResetFilters={handleResetFilters}
                  isFiltered={hasFilters}
                  sortLabel={currentSortLabel}
                  onCycleSort={handleCycleSort}
                />
              ) : (
                <View style={styles.requestSearchWrapper}>
                  <View
                    style={[
                      styles.requestSearchBox,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    <Feather
                      name="search"
                      size={16}
                      color={isDark ? '#737373' : '#94a3b8'}
                      style={styles.requestSearchIcon}
                    />
                    <TextInput
                      style={[
                        styles.requestSearchInput,
                        { color: isDark ? '#ffffff' : '#0f172a' },
                      ]}
                      placeholder="Search requests by title, client, status..."
                      placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
                      value={searchTerm}
                      onChangeText={setSearchTerm}
                      autoCapitalize="none"
                      clearButtonMode="while-editing"
                    />
                    {searchTerm ? (
                      <TouchableOpacity
                        onPress={() => setSearchTerm('')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.requestSearchClear}
                      >
                        <Feather
                          name="x-circle"
                          size={15}
                          color={isDark ? '#737373' : '#94a3b8'}
                        />
                      </TouchableOpacity>
                    ) : null}

                    <View
                      style={[
                        styles.requestCountPill,
                        {
                          backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.requestCountPillText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        {filteredRequests.length} Requests
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: isDark ? '#141414' : '#f1f5f9',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name={activeTab === 'SCHEDULED' ? 'calendar' : 'inbox'}
                  size={32}
                  color={isDark ? '#525252' : '#94a3b8'}
                />
              </View>

              <Text
                style={[
                  styles.emptyTitle,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {activeTab === 'SCHEDULED'
                  ? hasFilters
                    ? 'No matching appointments'
                    : 'No appointments scheduled'
                  : searchTerm.trim().length > 0
                  ? 'No matching requests'
                  : 'No client requests'}
              </Text>

              <Text
                style={[
                  styles.emptySubtitle,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                {activeTab === 'SCHEDULED'
                  ? hasFilters
                    ? 'Try adjusting your search keywords or filter options'
                    : 'Schedule consultations, client meetings, or training sessions'
                  : searchTerm.trim().length > 0
                  ? 'Try adjusting your search keywords'
                  : 'Client appointment requests submitted online will appear here for review.'}
              </Text>

              {activeTab === 'SCHEDULED' ? (
                hasFilters ? (
                  <TouchableOpacity
                    style={[
                      styles.resetBtn,
                      {
                        backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                        borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                      },
                    ]}
                    onPress={handleResetFilters}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="rotate-ccw"
                      size={14}
                      color={Brand.orange}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.resetBtnText, { color: Brand.orange }]}>
                      Reset Filters
                    </Text>
                  </TouchableOpacity>
                ) : canCreate ? (
                  <TouchableOpacity
                    style={[styles.emptyCreateBtn, { backgroundColor: Brand.orange }]}
                    onPress={handleCreateNew}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color="#ffffff"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.emptyCreateBtnText}>
                      Schedule Appointment
                    </Text>
                  </TouchableOpacity>
                ) : null
              ) : searchTerm.trim().length > 0 ? (
                <TouchableOpacity
                  style={[
                    styles.resetBtn,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9',
                      borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => setSearchTerm('')}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="rotate-ccw"
                    size={14}
                    color={Brand.orange}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.resetBtnText, { color: Brand.orange }]}>
                    Reset Search
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}

      {/* Floating Action Button (FAB) + New Appointment for Confirmed Appointments tab */}
      {canCreate && !loading && activeTab === 'SCHEDULED' && (
        <View style={[styles.fabContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
          <TouchableOpacity
            style={[styles.fabBtn, { backgroundColor: Brand.orange }]}
            onPress={handleCreateNew}
            activeOpacity={0.85}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.fabBtnText}>New Appointment</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Appointment Detail Bottom Sheet Modal */}
      <AdminAppointmentDetailModal
        visible={detailModalVisible}
        appointment={selectedAppointment}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedAppointment(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        canEdit={canEdit}
        onEdit={handleEditAppointment}
      />

      {/* Appointment Form (Create / Edit) Modal */}
      <AdminAppointmentFormModal
        visible={formModalVisible}
        onClose={() => {
          setFormModalVisible(false);
          setEditingAppointment(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        initialData={editingAppointment}
        employees={employees}
        clients={clients}
        departments={departments}
        onSaved={handleAppointmentSaved}
      />

      {/* Advanced Filters Bottom Sheet (Date Range, Status & Staff) */}
      <AdminAppointmentFiltersModal
        visible={filtersModalVisible}
        onClose={() => setFiltersModalVisible(false)}
        employees={employees}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        employeeFilter={employeeFilter}
        setEmployeeFilter={setEmployeeFilter}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={handleResetFilters}
      />

      {/* Date Range Calendar Modal */}
      <DateRangeCalendar
        visible={dateCalendarVisible}
        onClose={() => setDateCalendarVisible(false)}
        startDate={startDate}
        endDate={endDate}
        onApply={(range: DateRange) => {
          setStartDate(range.startDate);
          setEndDate(range.endDate);
        }}
        title="Filter Appointments by Date Range"
      />

      {/* Client Request Management Modal */}
      <AdminAppointmentRequestModal
        visible={requestModalVisible}
        request={selectedRequest}
        employees={employees}
        onClose={() => {
          setRequestModalVisible(false);
          setSelectedRequest(null);
        }}
        apiUrl={apiUrl || ''}
        token={token || ''}
        onSuccess={() => {
          loadData({ silent: true });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 48,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 2,
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  loadingContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  listContent: {
    paddingBottom: 90,
  },
  listHeaderContainer: {
    paddingBottom: 4,
  },
  tabDividerBar: {
    height: 1,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 2,
  },
  cardItemWrapper: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  requestSearchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  requestSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  requestSearchIcon: {
    marginRight: 8,
  },
  requestSearchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  requestSearchClear: {
    padding: 4,
    marginRight: 4,
  },
  requestCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 6,
  },
  requestCountPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyCreateBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99,
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  fabBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
