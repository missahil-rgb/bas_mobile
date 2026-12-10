// Breadcrumb: bas_mobile/src/app/admin/attendance.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  BackHandler,
  Alert,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import {
  AttendanceRecord,
  AttendanceEmployee,
  adminAttendanceService,
  AdminAttendanceHeaderCard,
  AdminAttendanceTable,
  AdminAttendanceConfigTab,
  AdminAttendancePieChart,
  AdminAttendanceDetailModal,
  AdminMarkAttendanceModal,
  AdminEditAttendanceModal,
} from '../../components/admin/attendance';
import { DateRangeCalendar, DateRange } from '../../components/common/DateRangeCalendar';
import {
  exportAdminAttendanceCsv,
  exportAdminAttendancePdf,
} from '../../components/admin/attendance/adminAttendanceExportHelper';
import { hapticFeedback } from '../../utils/haptics';

type AttendanceMainTab = 'today' | 'records' | 'config';

const formatReadable = (dateStr: string): string => {
  if (!dateStr) return '--';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  if (isNaN(dateObj.getTime())) return dateStr;
  return dateObj.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function AdminAttendanceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { isDark } = useTheme();

  // Swiping dimensions & animations
  const screenWidth = Dimensions.get('window').width;
  const tabWidth = screenWidth / 3;
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Active Main Tab: 'today' | 'records' | 'config'
  const [activeTab, setActiveTab] = useState<AttendanceMainTab>('today');

  // Animated indicator bar position
  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth, screenWidth * 2],
    outputRange: [0, tabWidth, tabWidth * 2],
    extrapolate: 'clamp',
  });

  // Search Queries
  const [todaySearch, setTodaySearch] = useState('');
  const [recordsSearch, setRecordsSearch] = useState('');

  // Date Range Filter State for Records Tab (Default: All Time - no date restriction)
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [dateRangeLabel, setDateRangeLabel] = useState('All Time');
  const [activePreset, setActivePreset] = useState<'ALL' | 'THIS_WEEK' | 'THIS_MONTH' | 'TODAY' | 'YESTERDAY' | 'CUSTOM'>('ALL');

  // Common data & Employee state
  const [employees, setEmployees] = useState<AttendanceEmployee[]>([]);

  // Tab 0 (Today) State
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayRefreshing, setTodayRefreshing] = useState(false);
  const [todayRecords, setTodayRecords] = useState<AttendanceRecord[]>([]);

  // Tab 1 (Records) State with 20-record infinite scroll pagination
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [recordsPage, setRecordsPage] = useState(1);
  const [recordsTotal, setRecordsTotal] = useState(0);
  const [recordsHasMore, setRecordsHasMore] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsLoadingMore, setRecordsLoadingMore] = useState(false);
  const [recordsRefreshing, setRecordsRefreshing] = useState(false);
  const [recordsLoadMoreError, setRecordsLoadMoreError] = useState(false);

  // Synchronous lock refs to prevent rapid duplicate pagination requests on fast scrolls
  const isFetchingMoreRef = useRef(false);
  const isInitialLoadingRef = useRef(false);

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [exportingRecords, setExportingRecords] = useState<'csv' | 'pdf' | null>(null);

  // Back Navigation
  const handleBack = useCallback(() => {
    hapticFeedback.selection();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/settings' as any);
    }
  }, [router]);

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

  // Tab click handler
  const handleTabPress = useCallback(
    (targetTab: AttendanceMainTab) => {
      if (activeTab === targetTab) return;
      hapticFeedback.selection();
      setActiveTab(targetTab);
      const targetX = targetTab === 'today' ? 0 : targetTab === 'records' ? screenWidth : screenWidth * 2;
      scrollRef.current?.scrollTo({ x: targetX, animated: true });
    },
    [activeTab, screenWidth]
  );

  // Native momentum scroll end handler for horizontal swipe
  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const targetTab: AttendanceMainTab =
        pageIndex === 0 ? 'today' : pageIndex === 1 ? 'records' : 'config';
      if (activeTab !== targetTab) {
        hapticFeedback.selection();
        setActiveTab(targetTab);
      }
    },
    [activeTab, screenWidth]
  );

  // Today's date string YYYY-MM-DD
  const todayDateStr = useMemo(() => {
    return adminAttendanceService.formatDateInput(new Date());
  }, []);

  // Fetch Today's attendance records
  const fetchTodayData = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) {
        setTodayRefreshing(true);
      } else {
        setTodayLoading(true);
      }

      try {
        const [todayData, empList] = await Promise.all([
          adminAttendanceService.getAttendanceList(apiUrl, token, {
            date: todayDateStr,
            limit: 500,
          }),
          adminAttendanceService.getActiveEmployees(apiUrl, token).catch(() => []),
        ]);

        setTodayRecords(todayData);
        if (empList && empList.length > 0) {
          setEmployees(empList);
        }
      } catch (err: any) {
        console.error('Fetch Today Attendance Error:', err);
      } finally {
        setTodayLoading(false);
        setTodayRefreshing(false);
      }
    },
    [apiUrl, token, todayDateStr]
  );

  // Fetch Records with pagination (20 records per page)
  const fetchRecordsData = useCallback(
    async (pageToLoad: number, startD?: string, endD?: string, isRefresh = false) => {
      if (!apiUrl || !token) {
        isFetchingMoreRef.current = false;
        return;
      }

      if (pageToLoad === 1) {
        setRecordsLoadMoreError(false);
        isInitialLoadingRef.current = true;
        if (isRefresh) {
          setRecordsRefreshing(true);
        } else {
          setRecordsLoading(true);
        }
      } else {
        setRecordsLoadMoreError(false);
        isFetchingMoreRef.current = true;
        setRecordsLoadingMore(true);
      }

      try {
        const res = await adminAttendanceService.getPaginatedAttendanceList(apiUrl, token, {
          page: pageToLoad,
          limit: 20,
          startDate: startD || undefined,
          endDate: endD || undefined,
        });

        if (pageToLoad === 1) {
          setRecords(res.records);
        } else {
          setRecords((prev) => {
            const existingIds = new Set(prev.map((r) => r.id));
            const newUnique = res.records.filter((r) => !existingIds.has(r.id));
            return [...prev, ...newUnique];
          });
        }

        setRecordsPage(res.page);
        setRecordsTotal(res.total);
        setRecordsHasMore(res.hasMore);
        setRecordsLoadMoreError(false);
      } catch (err: any) {
        console.warn('Fetch Records Error:', err);
        // Only show blocking Alert on initial page 1 load error; never disrupt user with popup alert while scrolling
        if (pageToLoad === 1) {
          Alert.alert('Error', err.message || 'Failed to load attendance records.');
        } else {
          setRecordsLoadMoreError(true);
        }
      } finally {
        isInitialLoadingRef.current = false;
        isFetchingMoreRef.current = false;
        setRecordsLoading(false);
        setRecordsLoadingMore(false);
        setRecordsRefreshing(false);
      }
    },
    [apiUrl, token]
  );

  // Initial load
  useEffect(() => {
    fetchTodayData();
    fetchRecordsData(1, filterStartDate, filterEndDate);
  }, [fetchTodayData, fetchRecordsData]);

  // Pull-to-refresh for Today
  const onRefreshToday = useCallback(() => {
    hapticFeedback.selection();
    fetchTodayData(true);
  }, [fetchTodayData]);

  // Pull-to-refresh for Records
  const onRefreshRecords = useCallback(() => {
    hapticFeedback.selection();
    fetchRecordsData(1, filterStartDate, filterEndDate, true);
  }, [fetchRecordsData, filterStartDate, filterEndDate]);

  // Infinite scroll trigger on Records tab with debounce and ref guard
  const handleRecordsScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      if (contentSize.height <= 0 || contentOffset.y <= 30) return;

      const paddingToBottom = 120;
      const isCloseToBottom =
        layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;

      if (
        isCloseToBottom &&
        recordsHasMore &&
        !isFetchingMoreRef.current &&
        !isInitialLoadingRef.current
      ) {
        isFetchingMoreRef.current = true;
        fetchRecordsData(recordsPage + 1, filterStartDate, filterEndDate);
      }
    },
    [recordsHasMore, recordsPage, filterStartDate, filterEndDate, fetchRecordsData]
  );

  // Common DateRangeCalendar Apply
  const handleApplyDateRange = useCallback(
    (range: DateRange) => {
      setCalendarVisible(false);
      hapticFeedback.selection();

      if (range.startDate && range.endDate) {
        setFilterStartDate(range.startDate);
        setFilterEndDate(range.endDate);
        const label = `${formatReadable(range.startDate)} - ${formatReadable(range.endDate)}`;
        setDateRangeLabel(label);
        setActivePreset('CUSTOM');
        fetchRecordsData(1, range.startDate, range.endDate);
      } else if (range.startDate) {
        setFilterStartDate(range.startDate);
        setFilterEndDate(range.startDate);
        const label = formatReadable(range.startDate);
        setDateRangeLabel(label);
        setActivePreset('CUSTOM');
        fetchRecordsData(1, range.startDate, range.startDate);
      }
    },
    [fetchRecordsData]
  );

  // Clear date range filter
  const handleClearDateRange = useCallback(() => {
    hapticFeedback.selection();
    setFilterStartDate('');
    setFilterEndDate('');
    setDateRangeLabel('All Time');
    setActivePreset('ALL');
    fetchRecordsData(1, '', '');
  }, [fetchRecordsData]);

  // Apply Quick Date Range Preset
  const handlePresetSelect = useCallback(
    (preset: 'ALL' | 'THIS_WEEK' | 'THIS_MONTH' | 'TODAY' | 'YESTERDAY') => {
      hapticFeedback.selection();
      setActivePreset(preset);

      const now = new Date();
      if (preset === 'ALL') {
        setFilterStartDate('');
        setFilterEndDate('');
        setDateRangeLabel('All Time');
        fetchRecordsData(1, '', '');
        return;
      }

      if (preset === 'TODAY') {
        const todayStr = adminAttendanceService.formatDateInput(now);
        setFilterStartDate(todayStr);
        setFilterEndDate(todayStr);
        setDateRangeLabel('Today');
        fetchRecordsData(1, todayStr, todayStr);
        return;
      }

      if (preset === 'YESTERDAY') {
        const yest = new Date(now);
        yest.setDate(yest.getDate() - 1);
        const yestStr = adminAttendanceService.formatDateInput(yest);
        setFilterStartDate(yestStr);
        setFilterEndDate(yestStr);
        setDateRangeLabel('Yesterday');
        fetchRecordsData(1, yestStr, yestStr);
        return;
      }

      if (preset === 'THIS_WEEK') {
        const startOfWeek = new Date(now);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        const startStr = adminAttendanceService.formatDateInput(startOfWeek);
        const endStr = adminAttendanceService.formatDateInput(now);
        setFilterStartDate(startStr);
        setFilterEndDate(endStr);
        setDateRangeLabel('This Week');
        fetchRecordsData(1, startStr, endStr);
        return;
      }

      if (preset === 'THIS_MONTH') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startStr = adminAttendanceService.formatDateInput(startOfMonth);
        const endStr = adminAttendanceService.formatDateInput(now);
        setFilterStartDate(startStr);
        setFilterEndDate(endStr);
        setDateRangeLabel('This Month');
        fetchRecordsData(1, startStr, endStr);
        return;
      }
    },
    [fetchRecordsData]
  );

  // Filtered Today's Records (by search)
  const filteredTodayRecords = useMemo(() => {
    if (!todaySearch.trim()) return todayRecords;
    const q = todaySearch.trim().toLowerCase();
    return todayRecords.filter((rec) => {
      const name = (rec.employee?.name || '').toLowerCase();
      const code = (rec.employee?.employeeId || '').toLowerCase();
      const dept = (rec.employee?.department || '').toLowerCase();
      return name.includes(q) || code.includes(q) || dept.includes(q);
    });
  }, [todayRecords, todaySearch]);

  // Filtered Records (by search)
  const filteredRecords = useMemo(() => {
    if (!recordsSearch.trim()) return records;
    const q = recordsSearch.trim().toLowerCase();
    return records.filter((rec) => {
      const name = (rec.employee?.name || '').toLowerCase();
      const code = (rec.employee?.employeeId || '').toLowerCase();
      const dept = (rec.employee?.department || '').toLowerCase();
      return name.includes(q) || code.includes(q) || dept.includes(q);
    });
  }, [records, recordsSearch]);

  // Stats for Today (used by Header Card & Pie Chart)
  const todayStats = useMemo(() => {
    return adminAttendanceService.calculateStats(todayRecords);
  }, [todayRecords]);

  // Stats for Records tab
  const recordsStats = useMemo(() => {
    return adminAttendanceService.calculateStats(records);
  }, [records]);

  // Record action handlers
  const handleCardPress = (record: AttendanceRecord) => {
    hapticFeedback.selection();
    setSelectedRecord(record);
    setDetailModalOpen(true);
  };

  const handleCardEdit = (record: AttendanceRecord) => {
    hapticFeedback.selection();
    setEditingRecord(record);
    setEditModalOpen(true);
  };

  const handleCardDelete = async (record: AttendanceRecord) => {
    try {
      await adminAttendanceService.deleteAttendance(apiUrl, token || '', record.id);
      hapticFeedback.success();
      fetchTodayData();
      fetchRecordsData(1, filterStartDate, filterEndDate);
    } catch (err: any) {
      hapticFeedback.error();
      Alert.alert('Error', err.message || 'Failed to delete attendance record.');
    }
  };

  const handleExportRecords = async (format: 'csv' | 'pdf') => {
    if (exportingRecords || !apiUrl || !token) return;
    hapticFeedback.selection();
    setExportingRecords(format);
    try {
      let sourceRecords = filteredRecords;
      if (recordsTotal > records.length) {
        const res = await adminAttendanceService.getPaginatedAttendanceList(
          apiUrl,
          token,
          {
            page: 1,
            limit: Math.max(recordsTotal, 1000),
            startDate: filterStartDate || undefined,
            endDate: filterEndDate || undefined,
          }
        );
        const q = recordsSearch.trim().toLowerCase();
        sourceRecords = q
          ? res.records.filter((rec) => {
              const name = (rec.employee?.name || '').toLowerCase();
              const code = (rec.employee?.employeeId || '').toLowerCase();
              const dept = (rec.employee?.department || '').toLowerCase();
              return name.includes(q) || code.includes(q) || dept.includes(q);
            })
          : res.records;
      }

      if (sourceRecords.length === 0) {
        Alert.alert('Export', 'No attendance records found to export.');
        return;
      }

      if (format === 'csv') {
        await exportAdminAttendanceCsv(sourceRecords, dateRangeLabel);
      } else {
        await exportAdminAttendancePdf(sourceRecords, dateRangeLabel);
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message || 'Unable to export attendance records.');
    } finally {
      setExportingRecords(null);
    }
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

      {/* Top Navbar */}
      <View
        style={[
          styles.navbar,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={[
            styles.backBtn,
            { backgroundColor: isDark ? '#202020' : '#f1f5f9' },
          ]}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather
            name="arrow-left"
            size={18}
            color={isDark ? '#e2e8f0' : '#334155'}
          />
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text
            style={[
              styles.navTitle,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
          >
            Attendance
          </Text>
        </View>

        {/* Clean right spacer to keep title centered */}
        <View style={styles.topRightSpacer} />
      </View>

      {/* 3 Main Tabs: Today, Records, Config with Sliding Indicator */}
      <View
        style={[
          styles.textTabBarContainer,
          {
            backgroundColor: isDark ? '#141414' : '#ffffff',
            borderBottomColor: isDark ? '#262626' : '#e2e8f0',
          },
        ]}
      >
        {/* Tab 1: Today */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('today')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="sun"
              size={13}
              color={
                activeTab === 'today'
                  ? Brand.orange
                  : isDark
                    ? '#737373'
                    : '#94a3b8'
              }
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'today'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: activeTab === 'today' ? '800' : '600',
                },
              ]}
            >
              Today
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'today'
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
                      activeTab === 'today'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {todayRecords.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tab 2: Records */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('records')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="file-text"
              size={13}
              color={
                activeTab === 'records'
                  ? Brand.orange
                  : isDark
                    ? '#737373'
                    : '#94a3b8'
              }
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'records'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: activeTab === 'records' ? '800' : '600',
                },
              ]}
            >
              Records
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeTab === 'records'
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
                      activeTab === 'records'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                  },
                ]}
              >
                {recordsTotal}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Tab 3: Config */}
        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('config')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="sliders"
              size={13}
              color={
                activeTab === 'config'
                  ? Brand.orange
                  : isDark
                    ? '#737373'
                    : '#94a3b8'
              }
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.textTabLabel,
                {
                  color:
                    activeTab === 'config'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                        ? '#737373'
                        : '#94a3b8',
                  fontWeight: activeTab === 'config' ? '800' : '600',
                },
              ]}
            >
              Config
            </Text>
          </View>
        </TouchableOpacity>

        {/* Animated Sliding Indicator Bar */}
        <Animated.View
          style={[
            styles.animatedIndicatorBar,
            {
              width: tabWidth,
              backgroundColor: Brand.orange,
              transform: [{ translateX: indicatorTranslateX }],
            },
          ]}
        />
      </View>

      {/* Swiping Body via Horizontal ScrollView (Zero Hanging) */}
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
          contentContainerStyle={{ width: screenWidth * 3, flexGrow: 1 }}
        >
          {/* ================================= PAGE 0: TODAY ================================= */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={true}
              refreshControl={
                <RefreshControl
                  refreshing={todayRefreshing}
                  onRefresh={onRefreshToday}
                  tintColor={Brand.orange}
                  colors={[Brand.orange]}
                />
              }
            >
              {/* Today Live Punch Register Banner */}
              <View
                style={[
                  styles.todayBanner,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View style={styles.todayBannerLeft}>
                  <View style={styles.todayLiveDot} />
                  <Text
                    style={[
                      styles.todayBannerText,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    Today, {adminAttendanceService.formatDisplayDate(new Date())}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.todaySubText,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  Live Punch Register
                </Text>
              </View>

              {/* Today Executive Header Card */}
              <AdminAttendanceHeaderCard
                stats={todayStats}
                totalCount={todayRecords.length}
              />

              {/* Present vs Absent Pie Chart in Today Section */}
              <AdminAttendancePieChart
                stats={todayStats}
                totalPunches={todayRecords.length}
              />

              {/* Search Bar for Today */}
              <View
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <TextInput
                  value={todaySearch}
                  onChangeText={setTodaySearch}
                  placeholder="Search today's staff by name, ID or dept..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  style={[
                    styles.searchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {todaySearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setTodaySearch('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name="x"
                      size={15}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Tabular Form: Today's Records */}
              {todayLoading ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="large" color={Brand.orange} />
                  <Text
                    style={[
                      styles.loadingText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Loading today's attendance logs...
                  </Text>
                </View>
              ) : filteredTodayRecords.length > 0 ? (
                <AdminAttendanceTable
                  records={filteredTodayRecords}
                  onRowPress={handleCardPress}
                  onEditPress={handleCardEdit}
                  showDateColumn={false}
                />
              ) : (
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
                    <Feather name="clock" size={26} color={Brand.orange} />
                  </View>

                  <Text
                    style={[
                      styles.emptyTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {todaySearch
                      ? 'No Matching Staff Today'
                      : 'No Attendance Punches Today'}
                  </Text>

                  <Text
                    style={[
                      styles.emptySubtitle,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    {todaySearch
                      ? 'No staff members match your search for today.'
                      : 'Staff attendance punches for today will show up here.'}
                  </Text>

                  <TouchableOpacity
                    style={styles.emptyActionBtn}
                    onPress={() => {
                      hapticFeedback.medium();
                      setMarkModalOpen(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="plus-circle" size={15} color="#ffffff" />
                    <Text style={styles.emptyActionText}>
                      Mark Today's Attendance
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>

          {/* ================================= PAGE 1: RECORDS ================================= */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={true}
              onScroll={handleRecordsScroll}
              scrollEventThrottle={16}
              refreshControl={
                <RefreshControl
                  refreshing={recordsRefreshing}
                  onRefresh={onRefreshRecords}
                  tintColor={Brand.orange}
                  colors={[Brand.orange]}
                />
              }
            >
              {/* Header Card for Records */}
              <AdminAttendanceHeaderCard
                stats={recordsStats}
                totalCount={recordsTotal}
              />

              {/* Date Range Filter Bar (Opens user's common DateRangeCalendar) */}
              <View style={styles.dateRangeBar}>
                <TouchableOpacity
                  style={[
                    styles.dateRangeFilterBtn,
                    {
                      backgroundColor:
                        activePreset !== 'ALL'
                          ? isDark
                            ? 'rgba(249, 115, 22, 0.18)'
                            : '#fff7ed'
                          : isDark
                            ? '#141414'
                            : '#ffffff',
                      borderColor:
                        activePreset !== 'ALL'
                          ? Brand.orange
                          : isDark
                            ? '#262626'
                            : '#e2e8f0',
                    },
                  ]}
                  onPress={() => {
                    hapticFeedback.selection();
                    setCalendarVisible(true);
                  }}
                  activeOpacity={0.75}
                >
                  <Feather
                    name="calendar"
                    size={14}
                    color={
                      activePreset !== 'ALL'
                        ? Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b'
                    }
                  />
                  <Text
                    style={[
                      styles.dateRangeBtnText,
                      {
                        color:
                          activePreset !== 'ALL'
                            ? Brand.orange
                            : isDark
                              ? '#ffffff'
                              : '#0f172a',
                        fontWeight: activePreset !== 'ALL' ? '700' : '600',
                      },
                    ]}
                  >
                    Date: {dateRangeLabel}
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={14}
                    color={
                      activePreset !== 'ALL'
                        ? Brand.orange
                        : isDark
                          ? '#737373'
                          : '#94a3b8'
                    }
                  />
                </TouchableOpacity>

                {activePreset !== 'ALL' && (
                  <TouchableOpacity
                    style={[
                      styles.clearFilterBtn,
                      {
                        backgroundColor: isDark ? '#202020' : '#f1f5f9',
                        borderColor: isDark ? '#333333' : '#e2e8f0',
                      },
                    ]}
                    onPress={handleClearDateRange}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name="x"
                      size={13}
                      color={isDark ? '#e2e8f0' : '#334155'}
                    />
                    <Text
                      style={[
                        styles.clearFilterText,
                        { color: isDark ? '#e2e8f0' : '#334155' },
                      ]}
                    >
                      Clear
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.exportBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => handleExportRecords('csv')}
                  disabled={Boolean(exportingRecords)}
                  activeOpacity={0.75}
                >
                  {exportingRecords === 'csv' ? (
                    <ActivityIndicator size="small" color="#10b981" />
                  ) : (
                    <>
                      <Feather name="download" size={13} color="#10b981" />
                      <Text
                        style={[
                          styles.exportBtnText,
                          { color: isDark ? '#e5e5e5' : '#0f172a' },
                        ]}
                      >
                        CSV
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.exportBtn,
                    {
                      backgroundColor: isDark ? '#141414' : '#ffffff',
                      borderColor: isDark ? '#262626' : '#e2e8f0',
                    },
                  ]}
                  onPress={() => handleExportRecords('pdf')}
                  disabled={Boolean(exportingRecords)}
                  activeOpacity={0.75}
                >
                  {exportingRecords === 'pdf' ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <>
                      <Feather name="file-text" size={13} color="#ef4444" />
                      <Text
                        style={[
                          styles.exportBtnText,
                          { color: isDark ? '#e5e5e5' : '#0f172a' },
                        ]}
                      >
                        PDF
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Quick Preset Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                nestedScrollEnabled={true}
                contentContainerStyle={styles.quickChipsContent}
              >
                {(
                  [
                    { key: 'ALL', label: 'All Time' },
                    { key: 'THIS_WEEK', label: 'This Week' },
                    { key: 'THIS_MONTH', label: 'This Month' },
                    { key: 'TODAY', label: 'Today' },
                    { key: 'YESTERDAY', label: 'Yesterday' },
                  ] as const
                ).map((chip) => {
                  const isSelected = activePreset === chip.key;
                  return (
                    <TouchableOpacity
                      key={chip.key}
                      onPress={() => handlePresetSelect(chip.key)}
                      style={[
                        styles.quickChip,
                        {
                          backgroundColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#141414'
                              : '#ffffff',
                          borderColor: isSelected
                            ? Brand.orange
                            : isDark
                              ? '#262626'
                              : '#e2e8f0',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isDark
                                ? '#a3a3a3'
                                : '#64748b',
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Search Bar for Records */}
              <View
                style={[
                  styles.searchBar,
                  {
                    backgroundColor: isDark ? '#141414' : '#ffffff',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <Feather
                  name="search"
                  size={15}
                  color={isDark ? '#737373' : '#94a3b8'}
                />
                <TextInput
                  value={recordsSearch}
                  onChangeText={setRecordsSearch}
                  placeholder="Search records by staff, ID or dept..."
                  placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
                  style={[
                    styles.searchInput,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {recordsSearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setRecordsSearch('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name="x"
                      size={15}
                      color={isDark ? '#a3a3a3' : '#64748b'}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Tabular Form: Records */}
              {recordsLoading ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="large" color={Brand.orange} />
                  <Text
                    style={[
                      styles.loadingText,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    Loading attendance records...
                  </Text>
                </View>
              ) : filteredRecords.length > 0 ? (
                <>
                  <AdminAttendanceTable
                    records={filteredRecords}
                    onRowPress={handleCardPress}
                    onEditPress={handleCardEdit}
                    showDateColumn={true}
                  />

                  {/* Infinite scroll loading more indicator */}
                  {recordsLoadingMore && (
                    <View style={styles.loadingMoreBox}>
                      <ActivityIndicator size="small" color={Brand.orange} />
                      <Text
                        style={[
                          styles.loadingMoreText,
                          { color: isDark ? '#a3a3a3' : '#64748b' },
                        ]}
                      >
                        Loading next 20 records...
                      </Text>
                    </View>
                  )}

                  {/* Load more error retry button */}
                  {recordsLoadMoreError && !recordsLoadingMore && (
                    <TouchableOpacity
                      style={styles.retryBox}
                      onPress={() => fetchRecordsData(recordsPage + 1, filterStartDate, filterEndDate)}
                      activeOpacity={0.7}
                    >
                      <Feather name="refresh-cw" size={13} color={Brand.orange} />
                      <Text style={[styles.retryText, { color: Brand.orange }]}>
                        Failed to load next records. Tap to retry
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* End of pagination message */}
                  {!recordsHasMore && records.length > 0 && (
                    <View style={styles.paginationEndBox}>
                      <Text
                        style={[
                          styles.paginationEndText,
                          { color: isDark ? '#737373' : '#94a3b8' },
                        ]}
                      >
                        Showing all {recordsTotal} attendance logs
                      </Text>
                    </View>
                  )}
                </>
              ) : (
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
                    <Feather name="file-text" size={26} color={Brand.orange} />
                  </View>

                  <Text
                    style={[
                      styles.emptyTitle,
                      { color: isDark ? '#ffffff' : '#0f172a' },
                    ]}
                  >
                    {recordsSearch ? 'No Staff Found' : 'No Records Found'}
                  </Text>

                  <Text
                    style={[
                      styles.emptySubtitle,
                      { color: isDark ? '#8c8c8c' : '#64748b' },
                    ]}
                  >
                    {recordsSearch
                      ? 'No attendance records match your search query.'
                      : activePreset !== 'ALL'
                        ? `No attendance logs found for ${dateRangeLabel}. Try changing the date range.`
                        : 'No attendance records logged in the system yet.'}
                  </Text>

                  <TouchableOpacity
                    style={styles.emptyActionBtn}
                    onPress={() => {
                      hapticFeedback.medium();
                      setMarkModalOpen(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="plus-circle" size={15} color="#ffffff" />
                    <Text style={styles.emptyActionText}>
                      Mark Attendance
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>

          {/* ================================= PAGE 2: CONFIG ================================= */}
          <View style={[styles.tabPage, { width: screenWidth }]}>
            <AdminAttendanceConfigTab apiUrl={apiUrl} token={token || ''} />
          </View>
        </ScrollView>
      </View>

      {/* Floating Action Button (+ Mark Attendance) */}
      <View style={styles.floatingActionContainer} pointerEvents="box-none">
        <TouchableOpacity
          onPress={() => {
            hapticFeedback.medium();
            setMarkModalOpen(true);
          }}
          style={[styles.fab, { backgroundColor: Brand.orange }]}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={18} color="#ffffff" />
          <Text style={styles.fabText}>Mark Attendance</Text>
        </TouchableOpacity>
      </View>

      {/* User's Common DateRangeCalendar Component */}
      <DateRangeCalendar
        visible={calendarVisible}
        onClose={() => setCalendarVisible(false)}
        startDate={filterStartDate}
        endDate={filterEndDate}
        onApply={handleApplyDateRange}
        title="Filter Attendance by Date"
      />

      {/* Attendance Detail Dossier Modal */}
      <AdminAttendanceDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        record={selectedRecord}
        onEdit={(rec) => {
          setEditingRecord(rec);
          setEditModalOpen(true);
        }}
        onDelete={handleCardDelete}
      />

      {/* Mark Attendance Modal */}
      <AdminMarkAttendanceModal
        isOpen={markModalOpen}
        onClose={() => setMarkModalOpen(false)}
        employees={employees}
        onSuccess={() => {
          fetchTodayData();
          fetchRecordsData(1, filterStartDate, filterEndDate);
        }}
        defaultDate={new Date()}
      />

      {/* Edit Attendance Modal */}
      <AdminEditAttendanceModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        record={editingRecord}
        onSuccess={() => {
          fetchTodayData();
          fetchRecordsData(1, filterStartDate, filterEndDate);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 10,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  navSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightSpacer: {
    width: 38,
    height: 38,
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
  },
  textTabLabel: {
    fontSize: 13,
  },
  tabCountPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 5,
  },
  tabCountPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  animatedIndicatorBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    borderRadius: 1.5,
  },
  body: {
    flex: 1,
  },
  horizontalScrollView: {
    flex: 1,
  },
  tabPage: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  todayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  todayBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  todayBannerText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  todaySubText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateRangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  dateRangeFilterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  dateRangeBtnText: {
    fontSize: 12.5,
    flex: 1,
    marginHorizontal: 8,
  },
  clearFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearFilterText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 54,
  },
  exportBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  quickChipsContent: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 11.5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  loaderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  loadingMoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 12,
    fontWeight: '600',
  },
  retryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  paginationEndBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  paginationEndText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  emptyBox: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Brand.orange,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyActionText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  floatingActionContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    gap: 6,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
