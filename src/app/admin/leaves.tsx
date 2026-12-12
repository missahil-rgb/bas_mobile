// Breadcrumb: bas_mobile/src/app/admin/leaves.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  ScrollView,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import {
  LeaveRequest,
  LeaveType,
  LeaveBalance,
  leaveService,
} from '../../components/staff/leave/leaveService';
import {
  AdminLeaveHeaderCard,
  AdminLeaveCard,
  AdminLeaveFilterBar,
  AdminLeaveFiltersModal,
  AdminLeaveStatusModal,
  AdminLeaveDetailModal,
  AdminLeavePolicyHeaderCard,
  AdminLeavePolicyCard,
  AdminLeavePolicyModal,
} from '../../components/admin/leave';
import { LeaveApplyModal } from '../../components/staff/leave/LeaveApplyModal';
import { downloadFileToDevice } from '../../utils/fileDownloadHelper';
import { hapticFeedback } from '../../utils/haptics';

export default function AdminLeavesScreen() {
  const router = useRouter();
  const {status: homeStatus} = useLocalSearchParams<{status?:string}>();
  const { onScroll: onTabBarScroll, resetTabBar } = useTabBarScroll();
  const insets = useSafeAreaInsets();
  const fabBottomOffset = Math.max(insets.bottom + 14, 22);
  const { apiUrl, token, user } = useAuth();
  const { theme, isDark } = useTheme();

  // Screen Width for swiping animations
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);
  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }: { window: { width: number; height: number } }) => {
      setScreenWidth(window.width);
    });
    return () => sub?.remove();
  }, []);

  // Top Tab Switcher: 'requests' vs 'policies'
  const [activeMainTab, setActiveMainTab] = useState<'requests' | 'policies'>('requests');

  // Horizontal ScrollView ref and native animated scrollX
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalLeavesCount, setTotalLeavesCount] = useState(0);
  const loadingMoreRef = useRef(false);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);

  // Request filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(homeStatus && ['OPEN','PENDING','APPROVED'].includes(homeStatus) ? homeStatus : 'ALL');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  // Policy filter states
  const [policySearchTerm, setPolicySearchTerm] = useState('');
  const [policyFilter, setPolicyFilter] = useState<'ALL' | 'PAID' | 'UNPAID' | 'ACTIVE'>('ALL');
  const [policyEmployeeFilter, setPolicyEmployeeFilter] = useState('');
  const [policyStartDate, setPolicyStartDate] = useState('');
  const [policyEndDate, setPolicyEndDate] = useState('');
  const [showPolicyFiltersModal, setShowPolicyFiltersModal] = useState(false);

  // Modal states
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [statusModalAction, setStatusModalAction] = useState<'APPROVE' | 'REJECT'>('REJECT');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);

  // Policy modal states
  const [selectedPolicy, setSelectedPolicy] = useState<LeaveType | null>(null);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  // Tab press handler
  const handleTabPress = useCallback(
    (targetTab: 'requests' | 'policies') => {
      if (activeMainTab === targetTab) return;
      hapticFeedback.selection();
      resetTabBar();
      setActiveMainTab(targetTab);
      scrollRef.current?.scrollTo({
        x: targetTab === 'requests' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeMainTab, screenWidth]
  );

  // Native momentum scroll end handler (prevents any hanging)
  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const newTab = pageIndex === 0 ? 'requests' : 'policies';
      if (activeMainTab !== newTab) {
        hapticFeedback.selection();
        setActiveMainTab(newTab);
      }
    },
    [activeMainTab, screenWidth]
  );

  // Animated sliding indicator bar under the text
  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  // Load all leaves and policies
  const loadLeaves = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [paginatedRequests, typesList, balancesList] = await Promise.all([
          leaveService.getLeaveRequestsPaginated(apiUrl, token, {
            page: 1,
            limit: 20,
            status: statusFilter !== 'ALL' ? statusFilter : undefined,
            employeeId: employeeFilter || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
          }),
          leaveService.getLeaveTypes(apiUrl, token, true).catch(() => []),
          leaveService.getLeaveBalances(apiUrl, token, undefined, true).catch(() => []),
        ]);

        setLeaves(paginatedRequests.items || []);
        setPage(paginatedRequests.page || 1);
        setHasMore(Boolean(paginatedRequests.hasMore));
        setTotalLeavesCount(paginatedRequests.total || 0);
        setLeaveTypes(typesList || []);
        setBalances(balancesList || []);
      } catch (err: any) {
        console.warn('Failed to load leave records:', err?.message || err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, statusFilter, employeeFilter, startDate, endDate]
  );

  const loadMoreLeaves = useCallback(async () => {
    if (
      !apiUrl ||
      !token ||
      loading ||
      refreshing ||
      loadingMoreRef.current ||
      !hasMore
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);
    const nextPage = page + 1;

    try {
      const res = await leaveService.getLeaveRequestsPaginated(apiUrl, token, {
        page: nextPage,
        limit: 20,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        employeeId: employeeFilter || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });

      setLeaves((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const uniqueNew = (res.items || []).filter((item) => !existingIds.has(item.id));
        return [...prev, ...uniqueNew];
      });
      setPage(res.page || nextPage);
      setHasMore(Boolean(res.hasMore));
      setTotalLeavesCount(res.total || 0);
    } catch (err: any) {
      console.warn('Failed to load more leave records:', err?.message || err);
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [apiUrl, token, loading, refreshing, hasMore, page, statusFilter, employeeFilter, startDate, endDate]);

  useEffect(() => {
    loadLeaves(false);
  }, [loadLeaves]);

  // Calculated stats for requests
  const stats = useMemo(() => {
    return leaveService.calculateAdminLeaveStats(leaves);
  }, [leaves]);

  // Calculated stats for policies
  const policyStats = useMemo(() => {
    return {
      totalCount: leaveTypes.length,
      paidCount: leaveTypes.filter((t) => t.isPaid).length,
      unpaidCount: leaveTypes.filter((t) => !t.isPaid).length,
      activeCount: leaveTypes.filter((t) => t.isActive).length,
    };
  }, [leaveTypes]);

  // Status counts for requests filter chips
  const statusCounts = useMemo(() => {
    const counts = {
      ALL: leaves.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };

    for (const l of leaves) {
      const s = (l.status || '').toUpperCase();
      if (s === 'APPROVED') {
        counts.APPROVED++;
      } else if (s === 'REJECTED') {
        counts.REJECTED++;
      } else {
        counts.PENDING++;
      }
    }

    return counts;
  }, [leaves]);

  // Unique employees derived from loaded leave requests
  const employeeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of leaves) {
      if (!l.employeeId) continue;
      const fullName = l.employee
        ? `${l.employee.firstName || ''} ${l.employee.lastName || ''}`.trim()
        : '';
      if (!map.has(l.employeeId)) {
        map.set(l.employeeId, fullName || l.employee?.username || 'Employee');
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [leaves]);

  // Filtered leaves list
  const filteredLeaves = useMemo(() => {
    const toYMD = (raw?: string) => {
      if (!raw) return '';
      const dt = new Date(raw);
      if (isNaN(dt.getTime())) return '';
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    };

    return leaves.filter((item) => {
      const q = searchTerm.toLowerCase().trim();

      const employeeFullName = item.employee
        ? `${item.employee.firstName || ''} ${item.employee.lastName || ''}`.toLowerCase()
        : '';
      const username = (item.employee?.username || '').toLowerCase();
      const department = (item.employee?.department || '').toLowerCase();
      const leaveTypeName = (item.leaveType?.name || '').toLowerCase();
      const reason = (item.reason || '').toLowerCase();

      const matchesSearch =
        !q ||
        employeeFullName.includes(q) ||
        username.includes(q) ||
        department.includes(q) ||
        leaveTypeName.includes(q) ||
        reason.includes(q);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (item.status || '').toUpperCase() === statusFilter;

      const matchesEmployee =
        !employeeFilter || item.employeeId === employeeFilter;

      let matchesDate = true;
      if (startDate || endDate) {
        const leaveStart = toYMD(item.startDate || item.createdAt);
        const leaveEnd = toYMD(item.endDate || item.startDate || item.createdAt);
        if (!leaveStart) {
          matchesDate = false;
        } else {
          if (startDate && leaveEnd < startDate) matchesDate = false;
          if (endDate && leaveStart > endDate) matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesEmployee && matchesDate;
    });
  }, [leaves, searchTerm, statusFilter, employeeFilter, startDate, endDate]);

  const activeFilterCount =
    (employeeFilter ? 1 : 0) + (startDate || endDate ? 1 : 0);

  // Filtered policies list
  const filteredPolicies = useMemo(() => {
    const toYMD = (raw?: string) => {
      if (!raw) return '';
      const dt = new Date(raw);
      if (isNaN(dt.getTime())) return '';
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    };

    return leaveTypes.filter((type) => {
      const q = policySearchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (type.name || '').toLowerCase().includes(q) ||
        (type.code || '').toLowerCase().includes(q) ||
        (type.description || '').toLowerCase().includes(q);

      const matchesFilter =
        policyFilter === 'ALL' ||
        (policyFilter === 'PAID' && type.isPaid) ||
        (policyFilter === 'UNPAID' && !type.isPaid) ||
        (policyFilter === 'ACTIVE' && type.isActive);

      const matchesEmployee =
        !policyEmployeeFilter ||
        balances.some(
          (b) => b.employeeId === policyEmployeeFilter && b.leaveTypeId === type.id
        );

      let matchesDate = true;
      if (policyStartDate || policyEndDate) {
        const rawDate = (type as any).createdAt || (type as any).updatedAt;
        const itemDate = toYMD(rawDate);
        if (!itemDate) {
          matchesDate = false;
        } else {
          if (policyStartDate && itemDate < policyStartDate) matchesDate = false;
          if (policyEndDate && itemDate > policyEndDate) matchesDate = false;
        }
      }

      return matchesSearch && matchesFilter && matchesEmployee && matchesDate;
    });
  }, [
    leaveTypes,
    balances,
    policySearchTerm,
    policyFilter,
    policyEmployeeFilter,
    policyStartDate,
    policyEndDate,
  ]);

  const activePolicyFilterCount =
    (policyEmployeeFilter ? 1 : 0) +
    (policyStartDate || policyEndDate ? 1 : 0);

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setEmployeeFilter('');
    setStartDate('');
    setEndDate('');
  };

  const handleResetPolicyFilters = () => {
    setPolicySearchTerm('');
    setPolicyFilter('ALL');
    setPolicyEmployeeFilter('');
    setPolicyStartDate('');
    setPolicyEndDate('');
  };

  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  // Android hardware back handler (active only while Leave tab is focused)
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        handleBack();
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [handleBack])
  );

  const handleDownloadDoc = async (item: LeaveRequest) => {
    if (!item.documentUrl || !apiUrl) return;
    try {
      const filename =
        item.documentUrl.split('/').pop()?.split('?')[0] ||
        `leave_${item.id}.pdf`;

      await downloadFileToDevice({
        urlOrPath: item.documentUrl,
        fileName: filename,
        apiUrl,
        token: token || undefined,
      });
    } catch (err: any) {
      Alert.alert('Download Error', err?.message || 'Could not download document.');
    }
  };

  const handleStatusUpdated = (updatedLeave: LeaveRequest) => {
    setLeaves((prev) =>
      prev.map((l) => (l.id === updatedLeave.id ? updatedLeave : l))
    );
    if (selectedLeave && selectedLeave.id === updatedLeave.id) {
      setSelectedLeave(updatedLeave);
    }
  };

  const handleQuickApprove = async (leave: LeaveRequest) => {
    if (!apiUrl || !token) return;
    try {
      hapticFeedback.selection();
      const res = await leaveService.updateLeaveStatus(apiUrl, token, leave.id, 'APPROVE');
      const updated = res.data || { ...leave, status: 'APPROVED' };
      handleStatusUpdated(updated);
    } catch (err: any) {
      Alert.alert('Approval Error', err?.message || 'Could not approve leave.');
    }
  };

  const handleQuickReject = (leave: LeaveRequest) => {
    hapticFeedback.selection();
    setSelectedLeave(leave);
    setStatusModalAction('REJECT');
    setShowStatusModal(true);
  };

  // Policy actions
  const handleEditPolicy = (policy: LeaveType) => {
    hapticFeedback.selection();
    setSelectedPolicy(policy);
    setShowPolicyModal(true);
  };

  const handleDeletePolicy = (policy: LeaveType) => {
    hapticFeedback.selection();
    Alert.alert(
      'Archive Leave Policy',
      `Are you sure you want to archive "${policy.name}" (${policy.code})? Staff will no longer be able to submit requests under this policy.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: async () => {
            if (!apiUrl || !token) return;
            try {
              await leaveService.deleteLeaveType(apiUrl, token, policy.id);
              setLeaveTypes((prev) => prev.filter((t) => t.id !== policy.id));
              Alert.alert('Policy Archived', `"${policy.name}" has been archived.`);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not archive leave policy.');
            }
          },
        },
      ]
    );
  };

  const handleSavePolicy = async (data: Partial<LeaveType>) => {
    if (!apiUrl || !token) return;
    if (selectedPolicy) {
      const res = await leaveService.updateLeaveType(apiUrl, token, selectedPolicy.id, data);
      const updated = res.data || ({ ...selectedPolicy, ...data } as LeaveType);
      setLeaveTypes((prev) =>
        prev.map((t) => (t.id === selectedPolicy.id ? updated : t))
      );
    } else {
      const res = await leaveService.createLeaveType(apiUrl, token, data);
      if (res.data) {
        setLeaveTypes((prev) => [...prev, res.data]);
      } else {
        loadLeaves(true);
      }
    }
  };

  // Render Requests Empty State
  const renderRequestsEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? 'rgba(249, 115, 22, 0.15)'
                : '#fff7ed',
            },
          ]}
        >
          <Feather name="calendar" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || employeeFilter || startDate || endDate
            ? 'No Leave Requests Found'
            : 'No Leave Requests Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {searchTerm || statusFilter !== 'ALL' || employeeFilter || startDate || endDate
            ? 'No leave requests match your search query or filter criteria.'
            : 'Staff leave submissions and day-off requests will appear here.'}
        </Text>

        {searchTerm || statusFilter !== 'ALL' || employeeFilter || startDate || endDate ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetFilters}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => setShowApplyModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Submit Leave Request</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // Render Policies Empty State
  const renderPoliciesEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={4} />
        </View>
      );
    }

    return (
      <View
        style={[
          styles.emptyBox,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? 'rgba(16, 185, 129, 0.15)'
                : '#ecfdf5',
            },
          ]}
        >
          <Feather name="layers" size={26} color="#10b981" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {policySearchTerm || policyFilter !== 'ALL'
            ? 'No Leave Policies Found'
            : 'No Leave Policies Configured'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {policySearchTerm || policyFilter !== 'ALL'
            ? 'No leave policies match your search term or filter.'
            : 'Create company time-off rules, paid entitlements, and quota parameters.'}
        </Text>

        {policySearchTerm || policyFilter !== 'ALL' ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleResetPolicyFilters}
            activeOpacity={0.8}
          >
            <Feather
              name="rotate-ccw"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              setSelectedPolicy(null);
              setShowPolicyModal(true);
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Create New Policy</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Screen Header Bar */}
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
          <Feather
            name="chevron-left"
            size={20}
            color={theme.text}
          />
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
            Leave Management
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* Text Tabs Bar with Animated Sliding Indicator Bar */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Tab 1: Requests */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('requests')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="clock"
              size={13}
              color={activeMainTab === 'requests' ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'requests'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: activeMainTab === 'requests' ? '800' : '600',
                },
              ]}
            >
              Requests
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'requests'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
                      : isDark
                        ? '#222222'
                        : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'requests'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {leaves.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tab 2: Leave Policies */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('policies')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="layers"
              size={13}
              color={activeMainTab === 'policies' ? Brand.orange : isDark ? '#737373' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'policies'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: activeMainTab === 'policies' ? '800' : '600',
                },
              ]}
            >
              Leave Policies
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'policies'
                      ? isDark
                        ? 'rgba(249, 115, 22, 0.18)'
                        : '#fff7ed'
                      : isDark
                        ? '#222222'
                        : '#f1f5f9',
                },
              ]}
            >
              <Text
                style={[
                  styles.tabCountPillText,
                  {
                    color:
                      activeMainTab === 'policies'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {leaveTypes.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Animated Bar Below the Text */}
        <Animated.View
          style={[
            styles.animatedIndicatorBar,
            {
              width: screenWidth / 2,
              backgroundColor: Brand.orange,
              transform: [{ translateX: indicatorTranslateX }],
            },
          ]}
        />
      </View>

      {/* Content Body with Left & Right Swiping via Horizontal ScrollView (Zero Hanging) */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          scrollEnabled={outerScrollEnabled}
          nestedScrollEnabled={true}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          style={styles.horizontalScrollView}
          contentContainerStyle={{ width: screenWidth * 2, flexGrow: 1 }}
        >
          {/* Page 0: Requests */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <FlatList
              data={filteredLeaves}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled={true}
              onScroll={onTabBarScroll}
              scrollEventThrottle={16}
              renderItem={({ item }) => (
                <AdminLeaveCard
                  leave={item}
                  onPress={() => {
                    setSelectedLeave(item);
                    setShowDetailModal(true);
                  }}
                  onApprove={() => handleQuickApprove(item)}
                  onReject={() => handleQuickReject(item)}
                  onDownloadDocument={() => handleDownloadDoc(item)}
                />
              )}
              ListHeaderComponent={
                <>
                  {/* Executive Stats Card */}
                  <AdminLeaveHeaderCard
                    stats={stats}
                    totalCount={totalLeavesCount || leaves.length}
                  />

                  {/* Filter & Search Bar */}
                  <AdminLeaveFilterBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    selectedStatus={statusFilter}
                    onSelectStatus={setStatusFilter}
                    statusCounts={statusCounts}
                    activeFilterCount={activeFilterCount}
                    onOpenFilters={() => setShowFiltersModal(true)}
                    onResetFilters={handleResetFilters}
                    isFiltered={
                      Boolean(searchTerm.trim()) ||
                      statusFilter !== 'ALL' ||
                      activeFilterCount > 0
                    }
                    onInteractionStart={() => setOuterScrollEnabled(false)}
                    onInteractionEnd={() => setOuterScrollEnabled(true)}
                  />
                </>
              }
              ListEmptyComponent={renderRequestsEmpty}
              onEndReached={loadMoreLeaves}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                <View style={{ paddingBottom: fabBottomOffset + 68 }}>
                  {loadingMore ? (
                    <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                      <ActivityIndicator size="small" color={Brand.orange} />
                    </View>
                  ) : null}
                </View>
              }
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadLeaves(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>

          {/* Page 1: Leave Policies */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <FlatList
              data={filteredPolicies}
              keyExtractor={(item) => item.id}
              nestedScrollEnabled={true}
              onScroll={onTabBarScroll}
              scrollEventThrottle={16}
              renderItem={({ item }) => (
                <AdminLeavePolicyCard
                  policy={item}
                  onEdit={handleEditPolicy}
                  onDelete={handleDeletePolicy}
                />
              )}
              ListHeaderComponent={
                <>
                  {/* Policy KPI Header Card */}
                  <AdminLeavePolicyHeaderCard
                    totalCount={policyStats.totalCount}
                    paidCount={policyStats.paidCount}
                    unpaidCount={policyStats.unpaidCount}
                    activeCount={policyStats.activeCount}
                  />

                  {/* Policy Search & Filter Bar */}
                  <View style={styles.policyFilterContainer}>
                    <View style={styles.policySearchRow}>
                      <View
                        style={[
                          styles.policySearchWrapper,
                          {
                            backgroundColor: isDark ? '#141414' : '#ffffff',
                            borderColor: isDark ? '#262626' : '#e2e8f0',
                          },
                        ]}
                      >
                        <Feather
                          name="search"
                          size={14}
                          color={isDark ? '#737373' : '#94a3b8'}
                          style={{ marginRight: 8 }}
                        />
                        <TextInput
                          style={[
                            styles.policySearchInput,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          placeholder="Search policy name or code..."
                          placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
                          value={policySearchTerm}
                          onChangeText={setPolicySearchTerm}
                          returnKeyType="search"
                        />
                        {policySearchTerm.length > 0 && (
                          <TouchableOpacity
                            onPress={() => setPolicySearchTerm('')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Feather
                              name="x"
                              size={14}
                              color={isDark ? '#a3a3a3' : '#64748b'}
                            />
                          </TouchableOpacity>
                        )}
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.policyFilterBtn,
                          {
                            backgroundColor:
                              activePolicyFilterCount > 0
                                ? isDark
                                  ? 'rgba(249, 115, 22, 0.16)'
                                  : '#fff7ed'
                                : isDark
                                ? '#141414'
                                : '#ffffff',
                            borderColor:
                              activePolicyFilterCount > 0
                                ? Brand.orange
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setShowPolicyFiltersModal(true);
                        }}
                        activeOpacity={0.78}
                      >
                        <Feather
                          name="sliders"
                          size={15}
                          color={
                            activePolicyFilterCount > 0
                              ? Brand.orange
                              : isDark
                              ? '#d4d4d4'
                              : '#475569'
                          }
                        />
                        {activePolicyFilterCount > 0 && (
                          <View style={styles.policyFilterBadge}>
                            <Text style={styles.policyFilterBadgeText}>
                              {activePolicyFilterCount}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>

                      {Boolean(
                        policySearchTerm.trim() ||
                          policyFilter !== 'ALL' ||
                          activePolicyFilterCount > 0
                      ) ? (
                        <TouchableOpacity
                          style={[
                            styles.policyResetBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(249, 115, 22, 0.16)'
                                : '#fff7ed',
                              borderColor: Brand.orange,
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.medium();
                            handleResetPolicyFilters();
                          }}
                          activeOpacity={0.75}
                          accessibilityLabel="Reset policy filters"
                        >
                          <Feather
                            name="rotate-ccw"
                            size={14}
                            color={Brand.orange}
                          />
                        </TouchableOpacity>
                      ) : null}
                    </View>

                    <View
                      onStartShouldSetResponder={() => true}
                      onMoveShouldSetResponder={() => true}
                      onResponderTerminationRequest={() => false}
                      onTouchStart={() => setOuterScrollEnabled(false)}
                      onTouchEnd={() => setOuterScrollEnabled(true)}
                      onTouchCancel={() => setOuterScrollEnabled(true)}
                    >
                      <ScrollView
                        horizontal
                        nestedScrollEnabled={true}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.policyChipsRow}
                        onScrollBeginDrag={() => setOuterScrollEnabled(false)}
                        onScrollEndDrag={() => setOuterScrollEnabled(true)}
                        onMomentumScrollEnd={() => setOuterScrollEnabled(true)}
                      >
                        {(['ALL', 'PAID', 'UNPAID', 'ACTIVE'] as const).map((chip) => {
                          const isSelected = policyFilter === chip;
                          const count =
                            chip === 'ALL'
                              ? leaveTypes.length
                              : chip === 'PAID'
                                ? policyStats.paidCount
                                : chip === 'UNPAID'
                                  ? policyStats.unpaidCount
                                  : policyStats.activeCount;

                          return (
                            <TouchableOpacity
                              key={chip}
                              style={[
                                styles.policyChip,
                                {
                                  backgroundColor: isSelected
                                    ? '#10b981'
                                    : isDark
                                      ? '#141414'
                                      : '#ffffff',
                                  borderColor: isSelected
                                    ? '#10b981'
                                    : isDark
                                      ? '#262626'
                                      : '#e2e8f0',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                setPolicyFilter(chip);
                              }}
                            >
                              <Text
                                style={[
                                  styles.policyChipText,
                                  {
                                    color: isSelected
                                      ? '#ffffff'
                                      : isDark
                                        ? '#a3a3a3'
                                        : '#64748b',
                                  },
                                ]}
                              >
                                {chip === 'ALL'
                                  ? 'All Policies'
                                  : chip === 'PAID'
                                    ? 'Paid'
                                    : chip === 'UNPAID'
                                      ? 'Unpaid'
                                      : 'Active'}
                              </Text>
                              <View
                                style={[
                                  styles.policyChipBadge,
                                  {
                                    backgroundColor: isSelected
                                      ? 'rgba(255, 255, 255, 0.25)'
                                      : isDark
                                        ? '#262626'
                                        : '#f1f5f9',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.policyChipBadgeText,
                                    {
                                      color: isSelected
                                        ? '#ffffff'
                                        : isDark
                                          ? '#d4d4d4'
                                          : '#475569',
                                    },
                                  ]}
                                >
                                  {count}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  </View>
                </>
              }
              ListEmptyComponent={renderPoliciesEmpty}
              ListFooterComponent={<View style={{ height: fabBottomOffset + 68 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadLeaves(true)}
                  colors={['#10b981']}
                  tintColor="#10b981"
                />
              }
            />
          </View>
        </ScrollView>

        {/* Floating Action Button (FAB) */}
        <View
          style={[styles.floatingActionContainer, { bottom: fabBottomOffset }]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={[
              styles.floatingActionBtn,
              activeMainTab === 'policies' && {
                backgroundColor: '#10b981',
                shadowColor: '#10b981',
              },
            ]}
            activeOpacity={0.88}
            onPress={() => {
              hapticFeedback.selection();
              if (activeMainTab === 'requests') {
                setShowApplyModal(true);
              } else {
                setSelectedPolicy(null);
                setShowPolicyModal(true);
              }
            }}
          >
            <Feather name="plus" size={17} color="#ffffff" />
            <Text style={styles.floatingActionBtnText}>
              {activeMainTab === 'requests' ? 'New Leave' : 'New Policy'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Leave Detail Modal */}
      <AdminLeaveDetailModal
        visible={showDetailModal}
        leave={selectedLeave}
        leaveTypes={leaveTypes}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedLeave(null);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onApprove={(leave) => handleQuickApprove(leave)}
        onReject={(leave) => {
          setShowDetailModal(false);
          handleQuickReject(leave);
        }}
      />

      {/* Leave Status Change Modal */}
      <AdminLeaveStatusModal
        visible={showStatusModal}
        leave={selectedLeave}
        initialAction={statusModalAction}
        onClose={() => {
          setShowStatusModal(false);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onStatusUpdated={handleStatusUpdated}
      />

      {/* Apply Leave Modal */}
      <LeaveApplyModal
        visible={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        apiUrl={apiUrl || ''}
        token={token}
        leaveTypes={leaveTypes}
        balances={balances}
        onSuccess={() => loadLeaves(true)}
      />

      {/* Leave Policy Create / Edit Modal */}
      <AdminLeavePolicyModal
        visible={showPolicyModal}
        policy={selectedPolicy}
        onClose={() => setShowPolicyModal(false)}
        onSave={handleSavePolicy}
      />

      {/* Advanced Filters Modal (All Employee + Date Range) */}
      <AdminLeaveFiltersModal
        visible={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        employeeFilter={employeeFilter}
        setEmployeeFilter={setEmployeeFilter}
        employees={employeeOptions}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        onResetAll={() => {
          setEmployeeFilter('');
          setStartDate('');
          setEndDate('');
        }}
      />

      {/* Policy Advanced Filters Modal (Select Employee + Date Range) */}
      <AdminLeaveFiltersModal
        visible={showPolicyFiltersModal}
        onClose={() => setShowPolicyFiltersModal(false)}
        employeeFilter={policyEmployeeFilter}
        setEmployeeFilter={setPolicyEmployeeFilter}
        employees={employeeOptions}
        startDate={policyStartDate}
        setStartDate={setPolicyStartDate}
        endDate={policyEndDate}
        setEndDate={setPolicyEndDate}
        onResetAll={() => {
          setPolicyEmployeeFilter('');
          setPolicyStartDate('');
          setPolicyEndDate('');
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
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  navTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 54,
    height: 32,
  },
  textTabBarContainer: {
    flexDirection: 'row',
    position: 'relative',
    borderBottomWidth: 1,
  },
  textTabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabLabel: {
    fontSize: 13,
    letterSpacing: 0.1,
  },
  tabCountPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    marginLeft: 6,
  },
  tabCountPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  animatedIndicatorBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  body: {
    flex: 1,
    position: 'relative',
  },
  horizontalScrollView: {
    flex: 1,
  },
  tabPage: {
    flex: 1,
  },
  policyFilterContainer: {
    marginHorizontal: 16,
    marginBottom: 6,
  },
  policySearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  policySearchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  policyFilterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  policyFilterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  policyFilterBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  policyResetBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policySearchInput: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  policyChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
  },
  policyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  policyChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  policyChipBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  policyChipBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 260,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  emptyActionBtnText: {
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
    shadowRadius: 10,
    elevation: 6,
    gap: 8,
  },
  floatingActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
