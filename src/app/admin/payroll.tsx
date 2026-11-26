// Breadcrumb: bas_mobile/src/app/admin/payroll.tsx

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
  ScrollView,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  PayrollRun,
  SalaryMaster,
  adminPayrollService,
  AdminPayrollHeaderCard,
  AdminPayrollFilterBar,
  AdminPayrollRunCard,
  AdminSalaryStructureCard,
  AdminRunPayrollModal,
  AdminPayrollRunDetailModal,
  AdminSalaryStructureModal,
  AdminSalaryStructureDetailModal,
  AdminSalaryComponentsModal,
  AdminPayrollSettingsModal,
} from '../../components/admin/payroll';

type ActiveMainTab = 'runs' | 'structures';

export default function AdminPayrollScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Responsive viewport width for smooth dual-tab swipe
  const [screenWidth, setScreenWidth] = useState(
    Dimensions.get('window').width
  );
  useEffect(() => {
    const sub = Dimensions.addEventListener(
      'change',
      ({ window }: { window: { width: number; height: number } }) => {
        setScreenWidth(window.width);
      }
    );
    return () => sub?.remove();
  }, []);

  // Main Tabs: History ('runs') vs Structures ('structures')
  const [activeMainTab, setActiveMainTab] = useState<ActiveMainTab>('runs');
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Period State
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear()
  );
  const [selectedMonth, setSelectedMonth] = useState<number>(
    new Date().getMonth() + 1
  );

  // Data States
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [structures, setStructures] = useState<SalaryMaster[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [loadingStructures, setLoadingStructures] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Filters
  const [runsSearch, setRunsSearch] = useState('');
  const [runsStatusFilter, setRunsStatusFilter] = useState('ALL');
  const [structuresSearch, setStructuresSearch] = useState('');
  const [structuresStatusFilter, setStructuresStatusFilter] = useState('ALL');

  // Row-level busy action tracker
  const [busyRunAction, setBusyRunAction] = useState<{
    id: string;
    action: 'lock' | 'unlock' | 'confirm' | 'download';
  } | null>(null);
  const [downloadingStructureId, setDownloadingStructureId] = useState<
    string | null
  >(null);

  // Modals
  const [showRunModal, setShowRunModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showComponentsModal, setShowComponentsModal] = useState(false);

  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [showRunDetailModal, setShowRunDetailModal] = useState(false);

  const [showStructureFormModal, setShowStructureFormModal] = useState(false);
  const [structureToEdit, setStructureToEdit] = useState<SalaryMaster | null>(
    null
  );

  const [selectedStructure, setSelectedStructure] =
    useState<SalaryMaster | null>(null);
  const [showStructureDetailModal, setShowStructureDetailModal] =
    useState(false);

  // Tab Press
  const handleTabPress = useCallback(
    (target: ActiveMainTab) => {
      if (activeMainTab === target) return;
      hapticFeedback.selection();
      setActiveMainTab(target);
      scrollRef.current?.scrollTo({
        x: target === 'runs' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeMainTab, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const nextTab: ActiveMainTab = pageIndex === 0 ? 'runs' : 'structures';
      if (activeMainTab !== nextTab) {
        hapticFeedback.selection();
        setActiveMainTab(nextTab);
      }
    },
    [activeMainTab, screenWidth]
  );

  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  // Load Payroll Runs for (year, month)
  const loadRuns = useCallback(
    async (
      yr = selectedYear,
      mo = selectedMonth,
      isRefresh = false
    ) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingRuns(true);

      try {
        const list = await adminPayrollService.getAllRuns(apiUrl, token, yr, mo);
        setRuns(list);
        setPermissionDenied(false);
      } catch (err: any) {
        console.warn('Failed to fetch payroll runs:', err?.message || err);
        if (String(err?.message || '').includes('403')) {
          setPermissionDenied(true);
        }
      } finally {
        setLoadingRuns(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, selectedYear, selectedMonth]
  );

  // Load All Salary Structures
  const loadStructures = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoadingStructures(true);

      try {
        const list = await adminPayrollService.getAllSalaryMasters(apiUrl, token);
        setStructures(list);
      } catch (err: any) {
        console.warn('Failed to fetch salary structures:', err?.message || err);
        if (String(err?.message || '').includes('403')) {
          setPermissionDenied(true);
        }
      } finally {
        setLoadingStructures(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    loadRuns(selectedYear, selectedMonth, false);
  }, [selectedYear, selectedMonth, loadRuns]);

  useEffect(() => {
    loadStructures(false);
  }, [loadStructures]);

  const handleRefreshActive = useCallback(() => {
    hapticFeedback.selection();
    if (activeMainTab === 'runs') {
      loadRuns(selectedYear, selectedMonth, true);
    } else {
      loadStructures(true);
    }
  }, [activeMainTab, loadRuns, loadStructures, selectedYear, selectedMonth]);

  // Period Navigation (handles cross-year wrapping matching web)
  const handlePrevMonth = () => {
    hapticFeedback.selection();
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    hapticFeedback.selection();
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Back Handling matching AdminReferralsScreen
  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [handleBack]);

  // Stats Calculations
  const runsStats = useMemo(
    () => adminPayrollService.calculateRunsStats(runs),
    [runs]
  );
  const structuresStats = useMemo(
    () => adminPayrollService.calculateStructuresStats(structures),
    [structures]
  );

  // Filter Chip Counts
  const runStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: runs.length,
      DRAFT: 0,
      LOCKED: 0,
      PAYMENT_CONFIRMED: 0,
      RELEASED: 0,
      GENERATED: 0,
    };
    for (const r of runs) {
      const k = (r.status || 'DRAFT').toUpperCase();
      if (counts[k] !== undefined) counts[k]++;
    }
    return counts;
  }, [runs]);

  const structureStatusCounts = useMemo(() => {
    return {
      ALL: structures.length,
      ACTIVE: structuresStats.activeCount,
      INACTIVE: structuresStats.inactiveCount,
    };
  }, [structures.length, structuresStats]);

  // Filtered Data
  const filteredRuns = useMemo(() => {
    const q = runsSearch.trim().toLowerCase();
    return runs.filter((r) => {
      const fullName = `${r.employee?.firstName || ''} ${
        r.employee?.lastName || ''
      }`.toLowerCase();
      const dept = (r.employee?.departmentName || '').toLowerCase();
      const empId = (r.employeeId || '').toLowerCase();

      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        dept.includes(q) ||
        empId.includes(q);
      const matchesStatus =
        runsStatusFilter === 'ALL' ||
        (r.status || 'DRAFT').toUpperCase() === runsStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [runs, runsSearch, runsStatusFilter]);

  const filteredStructures = useMemo(() => {
    const q = structuresSearch.trim().toLowerCase();
    return structures.filter((s) => {
      const fullName = `${s.employee?.firstName || ''} ${
        s.employee?.lastName || ''
      }`.toLowerCase();
      const dept = (s.employee?.departmentName || '').toLowerCase();
      const empId = (s.employeeId || '').toLowerCase();

      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        dept.includes(q) ||
        empId.includes(q);

      const matchesStatus =
        structuresStatusFilter === 'ALL' ||
        (structuresStatusFilter === 'ACTIVE' && s.isActive) ||
        (structuresStatusFilter === 'INACTIVE' && !s.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [structures, structuresSearch, structuresStatusFilter]);

  // Payroll Lifecycle Actions
  const handleLockPayroll = async (run: PayrollRun) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setBusyRunAction({ id: run.id, action: 'lock' });
    try {
      await adminPayrollService.lockPayroll(apiUrl, token, run.id);
      setRuns((prev) =>
        prev.map((r) => (r.id === run.id ? { ...r, status: 'LOCKED' } : r))
      );
      Alert.alert(
        'Payroll Locked',
        `Payroll locked successfully for ${run.employee?.firstName || 'employee'}.`
      );
    } catch (err: any) {
      Alert.alert('Lock Failed', err?.message || 'Failed to lock payroll.');
    } finally {
      setBusyRunAction(null);
    }
  };

  const handleUnlockPayroll = async (run: PayrollRun) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setBusyRunAction({ id: run.id, action: 'unlock' });
    try {
      await adminPayrollService.unlockPayroll(apiUrl, token, run.id);
      setRuns((prev) =>
        prev.map((r) => (r.id === run.id ? { ...r, status: 'DRAFT' } : r))
      );
      Alert.alert(
        'Payroll Unlocked',
        `Payroll reverted to DRAFT for ${run.employee?.firstName || 'employee'}.`
      );
    } catch (err: any) {
      Alert.alert('Unlock Failed', err?.message || 'Failed to unlock payroll.');
    } finally {
      setBusyRunAction(null);
    }
  };

  const handleConfirmPayment = async (run: PayrollRun) => {
    if (!apiUrl || !token) return;
    hapticFeedback.selection();
    setBusyRunAction({ id: run.id, action: 'confirm' });
    try {
      await adminPayrollService.confirmPayrollPayment(apiUrl, token, run.id);
      setRuns((prev) =>
        prev.map((r) =>
          r.id === run.id ? { ...r, status: 'PAYMENT_CONFIRMED' } : r
        )
      );
      Alert.alert('Payment Confirmed', 'Payroll marked as PAID successfully.');
    } catch (err: any) {
      Alert.alert(
        'Confirm Failed',
        err?.message || 'Failed to confirm payment.'
      );
    } finally {
      setBusyRunAction(null);
    }
  };

  const handleDownloadPayslip = async (run: PayrollRun) => {
    if (!apiUrl || !token) return;
    setBusyRunAction({ id: run.id, action: 'download' });
    try {
      const empName = `${run.employee?.firstName || ''} ${
        run.employee?.lastName || ''
      }`.trim();
      await adminPayrollService.downloadPayslipPdf(
        apiUrl,
        token,
        run.id,
        empName,
        run.month,
        run.year
      );
    } catch (err: any) {
      Alert.alert(
        'Download Error',
        err?.message || 'Could not download payslip PDF.'
      );
    } finally {
      setBusyRunAction(null);
    }
  };

  const handleDownloadStructure = async (structure: SalaryMaster) => {
    if (!apiUrl || !token) return;
    setDownloadingStructureId(structure.id);
    try {
      const empName = `${structure.employee?.firstName || ''} ${
        structure.employee?.lastName || ''
      }`.trim();
      await adminPayrollService.downloadStructurePdf(
        apiUrl,
        token,
        structure.id,
        empName
      );
    } catch (err: any) {
      Alert.alert(
        'Download Error',
        err?.message || 'Could not download salary structure PDF.'
      );
    } finally {
      setDownloadingStructureId(null);
    }
  };

  const handleRunUpdated = (updated: PayrollRun) => {
    setRuns((prev) =>
      prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
    );
    if (selectedRun?.id === updated.id) {
      setSelectedRun((prev) => (prev ? { ...prev, ...updated } : updated));
    }
  };

  // Empty States
  const renderRunsEmpty = () => {
    if (loadingRuns) {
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
                ? 'rgba(249, 115, 22, 0.12)'
                : '#fff7ed',
            },
          ]}
        >
          <Feather name="credit-card" size={26} color={Brand.orange} />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {runsSearch || runsStatusFilter !== 'ALL'
            ? 'No Payroll Runs Found'
            : 'No Payroll Processed Yet'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {runsSearch || runsStatusFilter !== 'ALL'
            ? 'No payroll records match your search or status filter for this cycle.'
            : `Run monthly payroll for ${adminPayrollService.getMonthName(
                selectedMonth
              )} ${selectedYear} to generate employee statements.`}
        </Text>

        {runsSearch || runsStatusFilter !== 'ALL' ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              setRunsSearch('');
              setRunsStatusFilter('ALL');
            }}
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
            onPress={() => setShowRunModal(true)}
            activeOpacity={0.8}
          >
            <Feather
              name="play"
              size={13}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>Process Run</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderStructuresEmpty = () => {
    if (loadingStructures) {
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
                ? 'rgba(99, 102, 241, 0.12)'
                : '#eef2ff',
            },
          ]}
        >
          <Feather name="layers" size={26} color="#6366f1" />
        </View>

        <Text
          style={[
            styles.emptyTitle,
            { color: isDark ? '#ffffff' : '#0f172a' },
          ]}
        >
          {structuresSearch || structuresStatusFilter !== 'ALL'
            ? 'No Structures Found'
            : 'No Salary Structures Defined'}
        </Text>

        <Text
          style={[
            styles.emptySubtitle,
            { color: isDark ? '#8c8c8c' : '#64748b' },
          ]}
        >
          {structuresSearch || structuresStatusFilter !== 'ALL'
            ? 'No salary structures match your search or status filter.'
            : 'Define Annual CTC and component breakdowns for staff to enable payroll processing.'}
        </Text>

        {structuresSearch || structuresStatusFilter !== 'ALL' ? (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => {
              setStructuresSearch('');
              setStructuresStatusFilter('ALL');
            }}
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
              setStructureToEdit(null);
              setShowStructureFormModal(true);
            }}
            activeOpacity={0.8}
          >
            <Feather
              name="plus"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionBtnText}>New Structure</Text>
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

      {/* Screen Top Navbar matching AdminReferralsScreen */}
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
            numberOfLines={1}
          >
            Payroll Management
          </Text>
        </View>

        <View style={styles.navRightActions}>
          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              setShowSettingsModal(true);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          >
            <Feather
              name="settings"
              size={16}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={handleRefreshActive}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dual Tab Switcher: History vs Structures */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('runs')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="list"
              size={13}
              color={
                activeMainTab === 'runs'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'runs'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'runs' ? '800' : '600',
                },
              ]}
            >
              History
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'runs'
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
                      activeMainTab === 'runs'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {runs.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('structures')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="layers"
              size={13}
              color={
                activeMainTab === 'structures'
                  ? Brand.orange
                  : isDark
                  ? '#737373'
                  : '#94a3b8'
              }
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeMainTab === 'structures'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeMainTab === 'structures' ? '800' : '600',
                },
              ]}
            >
              Structures
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeMainTab === 'structures'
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
                      activeMainTab === 'structures'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {structures.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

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

      {permissionDenied ? (
        <View style={styles.restrictedContainer}>
          <View
            style={[
              styles.restrictedBox,
              {
                backgroundColor: isDark ? '#141414' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
          >
            <Feather
              name="lock"
              size={30}
              color="#ef4444"
              style={{ marginBottom: 10 }}
            />
            <Text
              style={[
                styles.restrictedTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              Payroll Access Restricted
            </Text>
            <Text
              style={[
                styles.restrictedText,
                { color: isDark ? '#8c8c8c' : '#64748b' },
              ]}
            >
              Your role lacks admin payroll capabilities. Contact a super
              administrator to enable payroll management access.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={outerScrollEnabled}
            nestedScrollEnabled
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
            {/* Page 0: Payroll Runs History */}
            <View style={[styles.tabPage, { width: screenWidth }]}>
              <FlatList
                data={filteredRuns}
                keyExtractor={(item) => item.id}
                nestedScrollEnabled
                renderItem={({ item }) => (
                  <AdminPayrollRunCard
                    run={item}
                    busyAction={
                      busyRunAction?.id === item.id ? busyRunAction.action : null
                    }
                    onPress={() => {
                      setSelectedRun(item);
                      setShowRunDetailModal(true);
                    }}
                    onLock={() => handleLockPayroll(item)}
                    onUnlock={() => handleUnlockPayroll(item)}
                    onConfirmPayment={() => handleConfirmPayment(item)}
                    onDownloadPayslip={() => handleDownloadPayslip(item)}
                  />
                )}
                ListHeaderComponent={
                  <>
                    <AdminPayrollHeaderCard
                      mode="runs"
                      runsStats={runsStats}
                      structuresStats={structuresStats}
                      month={selectedMonth}
                      year={selectedYear}
                    />
                    <AdminPayrollFilterBar
                      mode="runs"
                      searchTerm={runsSearch}
                      onSearchChange={setRunsSearch}
                      selectedStatus={runsStatusFilter}
                      onSelectStatus={setRunsStatusFilter}
                      statusCounts={runStatusCounts}
                      selectedMonth={selectedMonth}
                      selectedYear={selectedYear}
                      onChangeMonth={setSelectedMonth}
                      onChangeYear={setSelectedYear}
                      onPrevMonth={handlePrevMonth}
                      onNextMonth={handleNextMonth}
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                    />
                  </>
                }
                ListEmptyComponent={renderRunsEmpty}
                ListFooterComponent={<View style={{ height: 96 }} />}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => loadRuns(selectedYear, selectedMonth, true)}
                    colors={[Brand.orange]}
                    tintColor={Brand.orange}
                  />
                }
              />
            </View>

            {/* Page 1: Salary Structures */}
            <View style={[styles.tabPage, { width: screenWidth }]}>
              <FlatList
                data={filteredStructures}
                keyExtractor={(item) => item.id}
                nestedScrollEnabled
                renderItem={({ item }) => (
                  <AdminSalaryStructureCard
                    structure={item}
                    downloading={downloadingStructureId === item.id}
                    onPress={() => {
                      setSelectedStructure(item);
                      setShowStructureDetailModal(true);
                    }}
                    onEdit={() => {
                      setStructureToEdit(item);
                      setShowStructureFormModal(true);
                    }}
                    onDownload={() => handleDownloadStructure(item)}
                  />
                )}
                ListHeaderComponent={
                  <>
                    <AdminPayrollHeaderCard
                      mode="structures"
                      runsStats={runsStats}
                      structuresStats={structuresStats}
                      month={selectedMonth}
                      year={selectedYear}
                    />
                    <AdminPayrollFilterBar
                      mode="structures"
                      searchTerm={structuresSearch}
                      onSearchChange={setStructuresSearch}
                      selectedStatus={structuresStatusFilter}
                      onSelectStatus={setStructuresStatusFilter}
                      statusCounts={structureStatusCounts}
                      selectedMonth={selectedMonth}
                      selectedYear={selectedYear}
                      onChangeMonth={setSelectedMonth}
                      onChangeYear={setSelectedYear}
                      onPrevMonth={handlePrevMonth}
                      onNextMonth={handleNextMonth}
                      onOpenComponents={() => {
                        hapticFeedback.selection();
                        setShowComponentsModal(true);
                      }}
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                    />
                  </>
                }
                ListEmptyComponent={renderStructuresEmpty}
                ListFooterComponent={<View style={{ height: 96 }} />}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => loadStructures(true)}
                    colors={[Brand.orange]}
                    tintColor={Brand.orange}
                  />
                }
              />
            </View>
          </ScrollView>

          {/* Floating Action Button (FAB) */}
          <View style={styles.floatingActionContainer} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => {
                hapticFeedback.selection();
                if (activeMainTab === 'runs') {
                  setShowRunModal(true);
                } else {
                  setStructureToEdit(null);
                  setShowStructureFormModal(true);
                }
              }}
            >
              <Feather
                name={activeMainTab === 'runs' ? 'play' : 'plus'}
                size={16}
                color="#ffffff"
              />
              <Text style={styles.floatingActionBtnText}>
                {activeMainTab === 'runs' ? 'Process Run' : 'New Structure'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 1. Run Payroll Modal */}
      <AdminRunPayrollModal
        visible={showRunModal}
        onClose={() => setShowRunModal(false)}
        apiUrl={apiUrl || ''}
        token={token}
        initialYear={selectedYear}
        initialMonth={selectedMonth}
        onSuccess={(ranYear, ranMonth) => {
          setSelectedYear(ranYear);
          setSelectedMonth(ranMonth);
          loadRuns(ranYear, ranMonth, true);
        }}
      />

      {/* 2. Payroll Run Detail & Manual Adjustment Modal */}
      <AdminPayrollRunDetailModal
        visible={showRunDetailModal}
        run={selectedRun}
        onClose={() => {
          setShowRunDetailModal(false);
          setSelectedRun(null);
        }}
        apiUrl={apiUrl || ''}
        token={token}
        onRunUpdated={handleRunUpdated}
      />

      {/* 3. Define / Revise Salary Structure Modal */}
      <AdminSalaryStructureModal
        visible={showStructureFormModal}
        initialData={structureToEdit}
        onClose={() => {
          setShowStructureFormModal(false);
          setStructureToEdit(null);
        }}
        onSuccess={() => {
          Alert.alert('Saved', 'Salary structure saved successfully.');
          loadStructures(true);
        }}
        apiUrl={apiUrl || ''}
        token={token}
      />

      {/* 4. View Salary Structure Modal */}
      <AdminSalaryStructureDetailModal
        visible={showStructureDetailModal}
        structure={selectedStructure}
        onClose={() => {
          setShowStructureDetailModal(false);
          setSelectedStructure(null);
        }}
        onEdit={(struct) => {
          setStructureToEdit(struct);
          setShowStructureFormModal(true);
        }}
        apiUrl={apiUrl || ''}
        token={token}
      />

      {/* 5. Manage Salary Components Modal */}
      <AdminSalaryComponentsModal
        visible={showComponentsModal}
        onClose={() => setShowComponentsModal(false)}
        onSuccess={() => {
          loadStructures(true);
        }}
        apiUrl={apiUrl || ''}
        token={token}
      />

      {/* 6. Payroll Policy Configuration Modal */}
      <AdminPayrollSettingsModal
        visible={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        onSaved={() => {
          loadRuns(selectedYear, selectedMonth, true);
        }}
        apiUrl={apiUrl || ''}
        token={token}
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
    paddingBottom: 12,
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
    marginHorizontal: 6,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  navRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navRightBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabBarContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    position: 'relative',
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
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  tabCountPill: {
    marginLeft: 6,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  tabCountPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  animatedIndicatorBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    borderRadius: 2,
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
  restrictedContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  restrictedBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  restrictedTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  restrictedText: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
});

