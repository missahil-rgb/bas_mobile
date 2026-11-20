// Breadcrumb: bas_mobile/src/app/staff/attendance.tsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  useWindowDimensions,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { getCurrentLocation, LocationResult, getDistanceInMeters } from '../../utils/locationHelper';
import { hapticFeedback } from '../../utils/haptics';
import { SkeletonLoader } from '../../components/common';
import {
  AttendanceRecord,
  AttendanceMode,
  EmployeeAttendanceConfig,
  PayrollPolicy,
  attendanceService,
  formatLocalDateKey,
  AttendancePunchHero,
  AttendanceCircleChart,
  AttendanceMonthSelector,
  AttendanceTable,
  AttendanceDetailModal,
  AttendanceFilterChip,
  AttendanceCalendarView,
  generateAttendanceCsv,
  generateAttendancePdf,
  downloadOrSaveFile,
} from '../../components/staff/attendance';
import {
  DateRangeCalendar,
  DateRange,
} from '../../components/common/DateRangeCalendar';

export type AttendanceTab = 'punch' | 'calendar' | 'records';

export default function StaffAttendanceScreen() {
  const router = useRouter();
  const { token, apiUrl, user, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  // Top Tabs: 'punch' (Mark & Today) vs 'records' (Attendance Records & Ledger)
  const [activeTab, setActiveTab] = useState<AttendanceTab>('punch');

  // Swipe & Scroll animation refs
  const horizontalScrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  // Capability checks according to backend & frontend rules
  const canMarkAttendance = hasCapability('mark_attendance');
  const canListAttendance = hasCapability('list_attendance');
  const canViewPolicies = hasCapability('view_attendance_policies');

  const employeeId =
    (user as any)?.employee?.id || (user as any)?.employeeId || '';

  // Core state
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [isGpsLocating, setIsGpsLocating] = useState<boolean>(false);
  const [gpsLocation, setGpsLocation] = useState<LocationResult | null>(null);

  // Configuration & policies
  const [employeeConfig, setEmployeeConfig] = useState<EmployeeAttendanceConfig>({
    attendanceRequired: true,
    allowedModes: ['IP_BASED', 'GEO_FENCE', 'FIELD_LOCATION'],
    defaultMode: 'IP_BASED',
    useEmployeeShift: false,
  });
  const [payrollPolicy, setPayrollPolicy] = useState<PayrollPolicy | null>(null);

  // Device telemetry
  const [currentIp, setCurrentIp] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<AttendanceMode>('IP_BASED');

  // Month navigation (Defaults to current month)
  const [activeDate, setActiveDate] = useState<Date>(new Date());
  const [selectedFilter, setSelectedFilter] = useState<AttendanceFilterChip>('ALL');

  // Custom date range state (from DateRangeCalendar)
  const [showDateRangeModal, setShowDateRangeModal] = useState<boolean>(false);
  const [customRange, setCustomRange] = useState<DateRange | null>(null);

  // Selected record for details modal
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState<boolean>(false);

  // Load public IP
  useEffect(() => {
    attendanceService
      .fetchPublicIp(apiUrl)
      .then((ip) => setCurrentIp(ip))
      .catch(() => setCurrentIp('Offline'));
  }, [apiUrl]);

  // Fetch all attendance data
  const loadData = useCallback(
    async (isPullRefresh = false) => {
      if (!token || !apiUrl) return;
      if (!isPullRefresh) setLoading(true);

      try {
        const [historyData, configData, policyData] = await Promise.allSettled([
          attendanceService.fetchHistory(apiUrl, token, employeeId),
          employeeId
            ? attendanceService.fetchEmployeeConfig(apiUrl, token, employeeId)
            : Promise.reject(),
          attendanceService.fetchPayrollPolicy(apiUrl, token),
        ]);

        if (historyData.status === 'fulfilled') {
          setHistory(historyData.value);
        }

        if (configData.status === 'fulfilled') {
          setEmployeeConfig(configData.value);
          if (
            configData.value.defaultMode &&
            configData.value.allowedModes.includes(configData.value.defaultMode)
          ) {
            setSelectedMode(configData.value.defaultMode);
          } else if (configData.value.allowedModes.length > 0) {
            setSelectedMode(configData.value.allowedModes[0]);
          }
        }

        if (policyData.status === 'fulfilled') {
          setPayrollPolicy(policyData.value);
        }
      } catch (err: any) {
        console.warn('Failed to load attendance:', err);
      } finally {
        setLoading(false);
        if (isPullRefresh) setRefreshing(false);
      }
    },
    [token, apiUrl, employeeId]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Pre-calibrate GPS coordinates whenever GEO_FENCE or FIELD_LOCATION is selected
  useEffect(() => {
    if (selectedMode === 'GEO_FENCE' || selectedMode === 'FIELD_LOCATION') {
      getCurrentLocation()
        .then((loc) => setGpsLocation(loc))
        .catch(() => {});
    }
  }, [selectedMode]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData(true);
  }, [loadData]);

  // Today's attendance record
  const todayRecord = useMemo(() => {
    const todayKey = formatLocalDateKey(new Date());
    return (
      history.find((item) => formatLocalDateKey(item.date) === todayKey) || null
    );
  }, [history]);

  // Clock In Action
  const handleClockIn = async () => {
    if (actionLoading) return;
    if (!token || !apiUrl) return;
    if (!canMarkAttendance) {
      hapticFeedback.error();
      Alert.alert(
        'Permission Denied',
        'You do not have permission to mark attendance.'
      );
      return;
    }

    // Immediate Press: Medium for Punch In before API call starts
    hapticFeedback.punchIn();
    setActionLoading(true);
    try {
      let liveIp = currentIp;
      if (selectedMode === 'IP_BASED' || !liveIp || liveIp === 'Offline') {
        try {
          const fresh = await attendanceService.fetchPublicIp(apiUrl);
          if (fresh && fresh !== 'Offline') {
            liveIp = fresh;
            setCurrentIp(fresh);
          }
        } catch {}
      }

      let locationPayload: any = {};
      if (selectedMode === 'GEO_FENCE' || selectedMode === 'FIELD_LOCATION') {
        setIsGpsLocating(true);
        const loc = await getCurrentLocation();
        setGpsLocation(loc);
        setIsGpsLocating(false);
        locationPayload = {
          latitude: Number(loc.latitude),
          longitude: Number(loc.longitude),
          accuracy: loc.accuracy !== null ? Number(loc.accuracy) : null,
          address: loc.address?.trim() || '',
        };
      }

      await attendanceService.clockIn(apiUrl, token, {
        markMode: selectedMode,
        clientIp: liveIp,
        deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
        ...locationPayload,
      });

      // Confirmation Result: Success
      hapticFeedback.success();
      Alert.alert('Success', 'Punch in recorded successfully!');
      loadData(true);
    } catch (err: any) {
      // Confirmation Result: Error
      hapticFeedback.error();
      Alert.alert('Check-In Failed', err.message || 'Unable to record punch in.');
    } finally {
      setIsGpsLocating(false);
      setActionLoading(false);
    }
  };

  // Clock Out Action
  const handleClockOut = async () => {
    if (actionLoading) return;
    if (!token || !apiUrl || !todayRecord) return;
    if (!canMarkAttendance) {
      hapticFeedback.error();
      Alert.alert(
        'Permission Denied',
        'You do not have permission to mark attendance.'
      );
      return;
    }

    // Immediate Press: Heavy for Punch Out before API call starts
    hapticFeedback.punchOut();
    setActionLoading(true);
    try {
      let liveIp = currentIp;
      if (selectedMode === 'IP_BASED' || !liveIp || liveIp === 'Offline') {
        try {
          const fresh = await attendanceService.fetchPublicIp(apiUrl);
          if (fresh && fresh !== 'Offline') {
            liveIp = fresh;
            setCurrentIp(fresh);
          }
        } catch {}
      }

      let locationPayload: any = {};
      if (selectedMode === 'GEO_FENCE' || selectedMode === 'FIELD_LOCATION') {
        setIsGpsLocating(true);
        const loc = await getCurrentLocation();
        setGpsLocation(loc);
        setIsGpsLocating(false);
        locationPayload = {
          latitude: Number(loc.latitude),
          longitude: Number(loc.longitude),
          accuracy: loc.accuracy !== null ? Number(loc.accuracy) : null,
          address: loc.address?.trim() || '',
        };
      }

      await attendanceService.clockOut(apiUrl, token, todayRecord.id, {
        markMode: selectedMode,
        clientIp: liveIp,
        deviceInfo: Platform.OS === 'ios' ? 'iOS BAS App' : 'Android BAS App',
        ...locationPayload,
      });

      // Confirmation Result: Success
      hapticFeedback.success();
      Alert.alert('Success', 'Punch out recorded successfully!');
      loadData(true);
    } catch (err: any) {
      // Confirmation Result: Error
      hapticFeedback.error();
      Alert.alert('Check-Out Failed', err.message || 'Unable to record punch out.');
    } finally {
      setIsGpsLocating(false);
      setActionLoading(false);
    }
  };

  // Refresh GPS location
  const handleRefreshGps = async () => {
    setIsGpsLocating(true);
    try {
      const loc = await getCurrentLocation();
      setGpsLocation(loc);
      let details = `Lat: ${loc.latitude.toFixed(5)}, Lon: ${loc.longitude.toFixed(
        5
      )}\nAccuracy: ±${Math.round(loc.accuracy || 10)}m\n${loc.address ? `Address: ${loc.address}` : ''}`;
      
      if (selectedMode === 'GEO_FENCE' && employeeConfig?.assignedOfficeLocation) {
        const off = employeeConfig.assignedOfficeLocation;
        const dist = getDistanceInMeters(loc.latitude, loc.longitude, off.latitude, off.longitude);
        const radius = off.radius || 50;
        const inside = dist <= radius;
        details += `\n\nOffice: ${off.name}\nDistance: ${dist}m (Allowed Radius: ${radius}m)\nStatus: ${inside ? '✅ INSIDE ZONE' : '❌ OUTSIDE RADIUS'}`;
      }

      Alert.alert(
        selectedMode === 'FIELD_LOCATION' ? 'Field Location Verified' : 'Office GPS Verified',
        details
      );
    } catch (err: any) {
      Alert.alert('GPS Notice', err.message || 'Could not verify GPS coordinates.');
    } finally {
      setIsGpsLocating(false);
    }
  };

  // Month navigation handlers
  const handlePrevMonth = () => {
    setActiveDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() - 1);
      return next;
    });
  };

  const handleNextMonth = () => {
    setActiveDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() + 1);
      return next;
    });
  };

  const handleJumpToday = () => {
    setActiveDate(new Date());
  };

  // Filtered records in period (month or custom range) sorted descending (newest first)
  const recordsInPeriod = useMemo(() => {
    let matched: AttendanceRecord[] = [];
    if (customRange && customRange.startDate && customRange.endDate) {
      matched = history.filter((item) => {
        const itemKey = formatLocalDateKey(item.date);
        return (
          itemKey >= customRange.startDate && itemKey <= customRange.endDate
        );
      });
    } else {
      const targetYear = activeDate.getFullYear();
      const targetMonth = activeDate.getMonth();
      matched = history.filter((item) => {
        const d = new Date(item.date);
        return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
      });
    }

    return [...matched].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [history, customRange, activeDate]);

  // Current stats for the active period
  const periodStats = useMemo(() => {
    return attendanceService.calculateStats(recordsInPeriod);
  }, [recordsInPeriod]);

  // Filtered records for selected filter chip
  const filteredRecords = useMemo(() => {
    if (selectedFilter === 'ALL') return recordsInPeriod;
    return recordsInPeriod.filter((item) => {
      const st = (item.status || '').toUpperCase();
      if (selectedFilter === 'PRESENT') {
        return st === 'PRESENT' || st === 'COMPLETED' || st === 'ON_DUTY';
      }
      if (selectedFilter === 'LATE') return st === 'LATE';
      if (selectedFilter === 'HALF_DAY') return st === 'HALF_DAY';
      if (selectedFilter === 'ABSENT') return st === 'ABSENT';

      return true;
    });
  }, [recordsInPeriod, selectedFilter]);

  const activeMonthName = activeDate.toLocaleDateString('en-US', {
    month: 'long',
  });

  const periodDisplayName = customRange
    ? `${customRange.startDate} - ${customRange.endDate}`
    : activeMonthName;

  const employeeDisplayName = (user as any)?.firstName
    ? `${(user as any).firstName} ${(user as any)?.lastName || ''}`.trim()
    : (user as any)?.username || 'Staff Employee';
  const employeeDesignation =
    (user as any)?.employee?.designation || (user as any)?.designation || '';
  const employeeCode =
    (user as any)?.employee?.employeeCode ||
    (user as any)?.employeeCode ||
    (user as any)?.employee?.code ||
    (employeeId ? `EMP-${String(employeeId).slice(-4)}` : '');

  // Export state & handlers
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportType, setExportType] = useState<'excel' | 'pdf' | null>(null);

  const handleDownloadExcel = async () => {
    if (filteredRecords.length === 0) {
      Alert.alert(
        'No Records to Download',
        'There are no attendance records in the current date filter.'
      );
      return;
    }

    setIsExporting(true);
    setExportType('excel');

    try {
      const sanitizedRange = periodDisplayName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Attendance_${sanitizedRange}.csv`;
      const csvContent = generateAttendanceCsv(filteredRecords, periodStats, {
        employeeName: employeeDisplayName,
        employeeDesignation,
        periodLabel: periodDisplayName,
      });

      await downloadOrSaveFile(fileName, csvContent, 'text/csv');
    } catch (err: any) {
      Alert.alert('Export Failed', err.message || 'Could not export Excel file.');
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (filteredRecords.length === 0) {
      Alert.alert(
        'No Records to Download',
        'There are no attendance records in the current date filter.'
      );
      return;
    }

    setIsExporting(true);
    setExportType('pdf');

    try {
      const sanitizedRange = periodDisplayName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Attendance_${sanitizedRange}.pdf`;
      const pdfContent = generateAttendancePdf(filteredRecords, periodStats, {
        employeeName: employeeDisplayName,
        employeeDesignation,
        periodLabel: periodDisplayName,
      });

      await downloadOrSaveFile(fileName, pdfContent, 'application/pdf');
    } catch (err: any) {
      Alert.alert('Export Failed', err.message || 'Could not export PDF file.');
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  const handleCardPress = (item: AttendanceRecord) => {
    setSelectedRecord(item);
    setShowDetailModal(true);
  };

  // Tab switching via tap with animated slide
  const handleSelectTab = (tab: AttendanceTab) => {
    setActiveTab(tab);
    const targetX =
      tab === 'punch' ? 0 : tab === 'calendar' ? screenWidth : screenWidth * 2;
    horizontalScrollRef.current?.scrollTo({ x: targetX, animated: true });
  };

  // Tab switching via swipe gesture completion
  const handleSwipeEnd = (e: any) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const pageIndex = Math.round(offsetX / screenWidth);
    const tabs: AttendanceTab[] = ['punch', 'calendar', 'records'];
    const nextTab = tabs[pageIndex] || 'punch';
    if (nextTab !== activeTab) {
      setActiveTab(nextTab);
    }
  };

  // Tab indicator layout geometry (3 tabs)
  const tabsPaddingHorizontal = 16;
  const tabsAreaWidth = Math.max(0, screenWidth - tabsPaddingHorizontal * 2);
  const tabWidth = tabsAreaWidth / 3;

  // Real-time animated indicator bar translation synchronized with finger drag/swipe
  const tabIndicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth, screenWidth * 2],
    outputRange: [0, tabWidth, tabWidth * 2],
    extrapolate: 'clamp',
  });

  // Android hardware back button handler
  useEffect(() => {
    const onBackPress = () => {
      router.replace('/staff/settings' as any);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [router]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* 1. Minimal Top Navigation Header */}
      <View style={styles.topNavRow}>
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/staff/settings' as any);
            }
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={20} color={theme.text} />
          <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
        </TouchableOpacity>

        <View style={styles.topNavActions}>
          {activeTab === 'records' && (
            <TouchableOpacity
              onPress={() => setShowDateRangeModal(true)}
              style={[
                styles.navActionBtn,
                {
                  backgroundColor: customRange
                    ? isDark
                      ? 'rgba(249, 115, 22, 0.16)'
                      : '#fff7ed'
                    : isDark
                      ? 'rgba(255,255,255,0.06)'
                      : '#f1f5f9',
                  borderColor: customRange
                    ? Brand.orange
                    : isDark
                      ? 'rgba(255,255,255,0.1)'
                      : '#e2e8f0',
                },
              ]}
              activeOpacity={0.7}
            >
              <Feather
                name="calendar"
                size={14}
                color={
                  customRange ? Brand.orange : isDark ? '#d4d4d4' : '#475569'
                }
              />
              {customRange ? (
                <Text style={[styles.navActionText, { color: Brand.orange }]}>
                  Range Active
                </Text>
              ) : null}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => loadData(true)}
            style={[
              styles.navActionBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
              },
            ]}
            activeOpacity={0.7}
          >
            <Feather name="refresh-cw" size={14} color={Brand.orange} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Top Navigation Tabs with Continuous Sliding Indicator */}
      <View
        style={[
          styles.textTabsContainer,
          {
            borderBottomColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(0,0,0,0.06)',
          },
        ]}
      >
        <View style={styles.textTabsRow}>
          <TouchableOpacity
            style={styles.textTabItem}
            onPress={() => handleSelectTab('punch')}
            activeOpacity={0.75}
          >
            <View style={styles.tabContentRow}>
              <Feather
                name="clock"
                size={14}
                color={
                  activeTab === 'punch'
                    ? Brand.orange
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                }
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.textTabLabel,
                  {
                    color:
                      activeTab === 'punch'
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    fontWeight: activeTab === 'punch' ? '800' : '600',
                  },
                ]}
              >
                Mark Attendance
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textTabItem}
            onPress={() => handleSelectTab('calendar')}
            activeOpacity={0.75}
          >
            <View style={styles.tabContentRow}>
              <Feather
                name="calendar"
                size={14}
                color={
                  activeTab === 'calendar'
                    ? Brand.orange
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                }
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.textTabLabel,
                  {
                    color:
                      activeTab === 'calendar'
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    fontWeight: activeTab === 'calendar' ? '800' : '600',
                  },
                ]}
              >
                Calendar
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textTabItem}
            onPress={() => handleSelectTab('records')}
            activeOpacity={0.75}
          >
            <View style={styles.tabContentRow}>
              <Feather
                name="file-text"
                size={14}
                color={
                  activeTab === 'records'
                    ? Brand.orange
                    : isDark
                      ? '#a3a3a3'
                      : '#64748b'
                }
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.textTabLabel,
                  {
                    color:
                      activeTab === 'records'
                        ? isDark
                          ? '#ffffff'
                          : Brand.orange
                        : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                    fontWeight: activeTab === 'records' ? '800' : '600',
                  },
                ]}
              >
                Records
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Dynamic Sliding Bar Indicator */}
        <View style={[styles.indicatorTrack, { width: tabsAreaWidth }]}>
          <Animated.View
            style={[
              styles.animatedIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: tabIndicatorTranslateX }],
                backgroundColor: Brand.orange,
              },
            ]}
          />
        </View>
      </View>

      {/* 3. Main Horizontal Paging Swipe Container (Right to Left & Left to Right Smooth Animation) */}
      <Animated.ScrollView
        ref={horizontalScrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        directionalLockEnabled
        bounces={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onMomentumScrollEnd={handleSwipeEnd}
        onScrollEndDrag={handleSwipeEnd}
        style={styles.horizontalPagingScroll}
      >
        {/* PAGE 1:  Mark Attendance(Live digital clock, executive circular punch dial, shift timing, today's record) */}
        <View style={[styles.pageWrapper, { width: screenWidth }]}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Brand.orange}
                colors={[Brand.orange]}
              />
            }
          >
            <AttendancePunchHero
              todayRecord={todayRecord}
              config={employeeConfig}
              payrollPolicy={payrollPolicy}
              selectedMode={selectedMode}
              onSelectMode={setSelectedMode}
              onClockIn={handleClockIn}
              onClockOut={handleClockOut}
              actionLoading={actionLoading}
              canMarkAttendance={canMarkAttendance}
              currentIp={currentIp}
              isGpsLocating={isGpsLocating}
              onRefreshGps={handleRefreshGps}
              currentLocation={gpsLocation}
            />
          </ScrollView>
        </View>

        {/* PAGE 2: Calendar View (Mockup layout with Available Balances, Calendar grid with status circles, and day details) */}
        <View style={[styles.pageWrapper, { width: screenWidth }]}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Brand.orange}
                colors={[Brand.orange]}
              />
            }
          >
            <AttendanceCalendarView
              history={history}
              activeDate={activeDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onSelectDate={(newDate: Date) => setActiveDate(newDate)}
              employeeDisplayName={employeeDisplayName}
              employeeDesignation={employeeDesignation}
              employeeId={employeeId}
              employeeCode={employeeCode}
              user={user}
              onCardPress={handleCardPress}
              apiUrl={apiUrl}
              token={token}
              refreshing={refreshing}
              onRefresh={onRefresh}
            />
          </ScrollView>
        </View>

        {/* PAGE 3: Attendance Records (Month selector, export buttons, circle chart, table of records) */}
        <View style={[styles.pageWrapper, { width: screenWidth }]}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Brand.orange}
                colors={[Brand.orange]}
              />
            }
          >
            {/* Date Filter: Month Navigator & Range Calendar Picker */}
            <AttendanceMonthSelector
              currentDate={activeDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onJumpToday={handleJumpToday}
              selectedFilter={selectedFilter}
              onSelectFilter={setSelectedFilter}
              counts={{
                all: periodStats.totalRecords,
                present: periodStats.presentCount,
                late: periodStats.lateCount,
                halfDay: periodStats.halfDayCount,
                absent: periodStats.absentCount,
              }}
              onOpenCalendar={() => setShowDateRangeModal(true)}
              activeRange={customRange}
              onClearRange={() => setCustomRange(null)}
            />

            {/* Download Excel & PDF Action Bar */}
            <View style={styles.exportSectionRow}>
              <Text
                style={[
                  styles.recordsCountLabel,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                LOGS ({filteredRecords.length})
              </Text>

              <View style={styles.exportButtonsGroup}>
                <TouchableOpacity
                  style={[
                    styles.exportButton,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                      borderColor: isDark ? '#059669' : '#a7f3d0',
                    },
                  ]}
                  onPress={handleDownloadExcel}
                  disabled={isExporting}
                  activeOpacity={0.7}
                >
                  {isExporting && exportType === 'excel' ? (
                    <ActivityIndicator size="small" color="#10b981" />
                  ) : (
                    <>
                      <Feather name="file-text" size={13} color="#10b981" />
                      <Text
                        style={[styles.exportBtnText, { color: '#10b981' }]}
                      >
                        Excel
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.exportButton,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fef2f2',
                      borderColor: isDark ? '#dc2626' : '#fecaca',
                    },
                  ]}
                  onPress={handleDownloadPdf}
                  disabled={isExporting}
                  activeOpacity={0.7}
                >
                  {isExporting && exportType === 'pdf' ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <>
                      <Feather name="download" size={13} color="#ef4444" />
                      <Text
                        style={[styles.exportBtnText, { color: '#ef4444' }]}
                      >
                        PDF
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Circle Chart for Attendance Performance */}
            <AttendanceCircleChart
              stats={periodStats}
              monthOrRangeLabel={periodDisplayName}
            />

            {/* Attendance Records Table */}
            {loading && !refreshing ? (
              <SkeletonLoader type="attendance" />
            ) : filteredRecords.length === 0 ? (
              <View
                style={[
                  styles.emptyState,
                  {
                    backgroundColor: isDark ? '#141414' : '#f8fafc',
                    borderColor: isDark ? '#262626' : '#e2e8f0',
                  },
                ]}
              >
                <View
                  style={[
                    styles.emptyIconWrap,
                    {
                      backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9',
                      borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
                    },
                  ]}
                >
                  <Feather
                    name="calendar"
                    size={34}
                    color={isDark ? '#737373' : '#94a3b8'}
                  />
                </View>
                <Text
                  style={[
                    styles.emptyTitle,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  No Attendance Logs Found
                </Text>
                <Text
                  style={[
                    styles.emptySubtitle,
                    { color: isDark ? '#a3a3a3' : '#64748b' },
                  ]}
                >
                  There are no recorded attendance events for{' '}
                  {periodDisplayName} with filter "{selectedFilter}".
                </Text>
              </View>
            ) : (
              <AttendanceTable
                records={filteredRecords}
                onRowPress={handleCardPress}
              />
            )}
          </ScrollView>
        </View>
      </Animated.ScrollView>

      {/* 4. Detail Bottom Sheet Modal */}
      <AttendanceDetailModal
        visible={showDetailModal}
        record={selectedRecord}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedRecord(null);
        }}
      />

      {/* 5. Date Range Calendar Modal */}
      <DateRangeCalendar
        visible={showDateRangeModal}
        onClose={() => setShowDateRangeModal(false)}
        startDate={customRange?.startDate || ''}
        endDate={customRange?.endDate || ''}
        onApply={(range) => {
          setCustomRange(range);
          setShowDateRangeModal(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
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
  topNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  navActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  textTabsContainer: {
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    marginTop: 2,
  },
  textTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 10,
  },
  tabContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 10,
  },
  textTabLabel: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  indicatorTrack: {
    height: 3,
    position: 'relative',
  },
  animatedIndicator: {
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  horizontalPagingScroll: {
    flex: 1,
  },
  pageWrapper: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  exportSectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 2,
  },
  recordsCountLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  exportButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  exportBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingVertical: 46,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: 260,
  },
});
