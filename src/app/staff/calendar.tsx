// Breadcrumb: bas_mobile/src/app/staff/calendar.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Platform,
  ActivityIndicator,
  Animated,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../context/AuthContext';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import {
  CalendarEventItem,
  AttendanceDayRecord,
  DayAttendanceCircleType,
  calendarTabService,
  formatEventTimeSpan,
  getEventTypeInfo,
  isSameDay,
  formatDateKey,
  parseAsLocal,
} from '../../components/staff/calendar/calendarTabService';
import { EventDetailModal } from '../../components/staff/calendar/EventDetailModal';
import { CreatePersonalEventModal } from '../../components/staff/calendar/CreatePersonalEventModal';

type FilterCategory =
  | 'ALL'
  | 'TASKS'
  | 'LEAVES_OFFS'
  | 'PERSONAL'
  | 'BIRTHDAYS'
  | 'APPOINTMENTS';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StaffCalendarScreen() {
  const { theme, isDark } = useTheme();
  const { token, apiUrl, user } = useAuth();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const employeeId =
    (user as any)?.employee?.id || (user as any)?.employeeId;

  // Navigation states - Default opened to 'MONTH' view as requested
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'MONTH' | 'STRIP'>('MONTH');
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('ALL');

  // Events & Attendance data
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceDayRecord[]
  >([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Modals
  const [selectedEventForDetail, setSelectedEventForDetail] =
    useState<CalendarEventItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Load events and attendance
  const loadCalendarData = useCallback(
    async (targetDate: Date, showLoader = true) => {
      if (!apiUrl || !token) {
        setLoading(false);
        return;
      }

      if (showLoader) setLoading(true);

      try {
        const year = targetDate.getFullYear();
        const month = targetDate.getMonth();

        // 7 days before start of month to 7 days after end of month
        const start = new Date(year, month, 1, 0, 0, 0, 0);
        start.setDate(start.getDate() - 7);

        const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
        end.setDate(end.getDate() + 7);

        // Fetch calendar events and attendance in parallel
        const [fetchedEvents, fetchedAttendance] = await Promise.all([
          calendarTabService.getCalendarEvents(
            apiUrl,
            token,
            start.toISOString(),
            end.toISOString()
          ),
          calendarTabService.getAttendanceRecords(
            apiUrl,
            token,
            employeeId
          ),
        ]);

        setEvents(fetchedEvents);
        setAttendanceRecords(fetchedAttendance);
      } catch (err) {
        console.warn('Failed to fetch calendar/attendance data:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, employeeId]
  );

  const isFirstLoadRef = useRef(true);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isDataSyncing, setIsDataSyncing] = useState<boolean>(false);

  // Debounced Calendar Data Loading:
  // When swiping fast, the month name and days update immediately,
  // and calendar data loads ONLY after the user stops swiping!
  useEffect(() => {
    if (isFirstLoadRef.current) {
      isFirstLoadRef.current = false;
      loadCalendarData(currentMonthDate, true);
      return;
    }

    setIsDataSyncing(true);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      await loadCalendarData(currentMonthDate, false);
      setIsDataSyncing(false);
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [currentMonthDate, loadCalendarData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCalendarData(currentMonthDate, false);
  }, [currentMonthDate, loadCalendarData]);

  // Navigate months
  const handlePrevMonth = useCallback(() => {
    setCurrentMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  }, []);

  // Animation and swipe gesture for calendar month
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // Ultra-responsive, non-blocking month switcher for fast swiping
  const switchMonth = useCallback(
    (direction: 'next' | 'prev') => {
      // 1. Instantly update month state so header and dates change on every flick!
      if (direction === 'next') {
        handleNextMonth();
      } else {
        handlePrevMonth();
      }

      // 2. Snappy visual slide transition (non-blocking)
      translateX.stopAnimation();
      opacity.stopAnimation();

      const startX = direction === 'next' ? 40 : -40;
      translateX.setValue(startX);
      opacity.setValue(0.7);

      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          friction: 8,
          tension: 100,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 90,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    },
    [handleNextMonth, handlePrevMonth, translateX, opacity]
  );

  const monthPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          // Detect horizontal swipe with sensitive threshold so rapid flicks register instantly
          const isHorizontal =
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.3;
          const isMoved = Math.abs(gestureState.dx) > 12;
          const isFastFlick = Math.abs(gestureState.vx) > 0.2;
          return (isMoved && isHorizontal) || (isFastFlick && isHorizontal);
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gestureState) => {
          translateX.setValue(gestureState.dx * 0.35);
        },
        onPanResponderRelease: (_, gestureState) => {
          const isFastFlickLeft = gestureState.vx < -0.2;
          const isFastFlickRight = gestureState.vx > 0.2;
          const isDragLeft = gestureState.dx < -25;
          const isDragRight = gestureState.dx > 25;

          if (isFastFlickLeft || isDragLeft) {
            // Swiped Left -> Instant Next Month
            switchMonth('next');
          } else if (isFastFlickRight || isDragRight) {
            // Swiped Right -> Instant Prev Month
            switchMonth('prev');
          } else {
            // Snap back
            Animated.spring(translateX, {
              toValue: 0,
              friction: 8,
              tension: 100,
              useNativeDriver: Platform.OS !== 'web',
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: 0,
            friction: 8,
            tension: 100,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        },
      }),
    [switchMonth, translateX]
  );

  const handleGoToday = () => {
    const today = new Date();
    setCurrentMonthDate(today);
    setSelectedDate(today);
  };

  // Build map of attendance records indexed by YYYY-MM-DD
  const attendanceByDateMap = useMemo(() => {
    const map = new Map<string, AttendanceDayRecord>();
    attendanceRecords.forEach((rec) => {
      if (rec.date) {
        const localD = parseAsLocal(rec.date);
        const key = formatDateKey(localD);
        map.set(key, rec);
      }
    });
    return map;
  }, [attendanceRecords]);

  // Set of all dates that have an approved LEAVE in the calendar
  const approvedLeaveDatesSet = useMemo(() => {
    const set = new Set<string>();
    events.forEach((evt) => {
      if (evt.type === 'LEAVE') {
        const start =
          evt.start instanceof Date ? evt.start : new Date(evt.start);
        const end = evt.end
          ? evt.end instanceof Date
            ? evt.end
            : new Date(evt.end)
          : start;
        const cur = new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate()
        );
        const endLimit = new Date(
          end.getFullYear(),
          end.getMonth(),
          end.getDate()
        );
        while (cur.getTime() <= endLimit.getTime()) {
          set.add(formatDateKey(cur));
          cur.setDate(cur.getDate() + 1);
        }
      }
    });
    return set;
  }, [events]);

  // Resolve attendance circle type for any date: 'PRESENT' | 'ABSENT' | 'LEAVE' | null
  const getDayAttendanceCircle = useCallback(
    (d: Date): DayAttendanceCircleType => {
      const key = formatDateKey(d);

      // 1. Approved leave -> Blue circle
      if (approvedLeaveDatesSet.has(key)) {
        return 'LEAVE';
      }

      // 2. Attendance record from /attendance
      const att = attendanceByDateMap.get(key);
      if (att) {
        const s = (att.status || '').toUpperCase();
        if (
          ['PRESENT', 'LATE', 'HALF_DAY', 'EARLY_LEAVE', 'WFH'].includes(s)
        ) {
          return 'PRESENT'; // Green circle
        }
        if (s === 'ABSENT') {
          return 'ABSENT'; // Red circle
        }
        if (s === 'ON_LEAVE') {
          return 'LEAVE'; // Blue circle
        }
      }

      return null;
    },
    [approvedLeaveDatesSet, attendanceByDateMap]
  );

  // Month Grid Calculation
  const monthCalendarDays = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const totalDays = lastDayOfMonth.getDate();

    // Day of week for 1st of month: 0=Sun, 1=Mon, ..., 6=Sat
    // Sunday is start of week (Sun to Sat)
    const startDayOfWeek = firstDayOfMonth.getDay();

    const days: Array<{
      date: Date;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      circleType: DayAttendanceCircleType;
    }> = [];

    // Previous month filler days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      days.push({
        date: d,
        isCurrentMonth: false,
        isToday: isSameDay(d, new Date()),
        isSelected: isSameDay(d, selectedDate),
        circleType: getDayAttendanceCircle(d),
      });
    }

    // Current month days
    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      days.push({
        date: d,
        isCurrentMonth: true,
        isToday: isSameDay(d, new Date()),
        isSelected: isSameDay(d, selectedDate),
        circleType: getDayAttendanceCircle(d),
      });
    }

    // Next month filler days to complete grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let nextDay = 1; nextDay <= remaining; nextDay++) {
      const d = new Date(year, month + 1, nextDay);
      days.push({
        date: d,
        isCurrentMonth: false,
        isToday: isSameDay(d, new Date()),
        isSelected: isSameDay(d, selectedDate),
        circleType: getDayAttendanceCircle(d),
      });
    }

    return days;
  }, [currentMonthDate, selectedDate, getDayAttendanceCircle]);

  // Strip Days (14 days centered around selected date)
  const stripDays = useMemo(() => {
    const list: Array<{
      date: Date;
      isToday: boolean;
      isSelected: boolean;
      circleType: DayAttendanceCircleType;
    }> = [];

    for (let i = -6; i <= 7; i++) {
      const d = new Date(selectedDate);
      d.setDate(selectedDate.getDate() + i);
      list.push({
        date: d,
        isToday: isSameDay(d, new Date()),
        isSelected: isSameDay(d, selectedDate),
        circleType: getDayAttendanceCircle(d),
      });
    }
    return list;
  }, [selectedDate, getDayAttendanceCircle]);

  // Map events to date strings for quick day-dots lookup
  const eventsByDateMap = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();

    events.forEach((evt) => {
      const start =
        evt.start instanceof Date ? evt.start : new Date(evt.start);
      const end = evt.end
        ? evt.end instanceof Date
          ? evt.end
          : new Date(evt.end)
        : start;

      const cur = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      );
      const endLimit = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate()
      );

      while (cur.getTime() <= endLimit.getTime()) {
        const key = formatDateKey(cur);
        const existing = map.get(key) || [];
        existing.push(evt);
        map.set(key, existing);

        cur.setDate(cur.getDate() + 1);
      }
    });

    return map;
  }, [events]);

  const getEventsForDay = useCallback(
    (d: Date): CalendarEventItem[] => {
      const key = formatDateKey(d);
      return eventsByDateMap.get(key) || [];
    },
    [eventsByDateMap]
  );

  // Events for selected date
  const selectedDayAllEvents = useMemo(() => {
    return getEventsForDay(selectedDate);
  }, [selectedDate, getEventsForDay]);

  // Selected date attendance info
  const selectedDayCircle = useMemo(() => {
    return getDayAttendanceCircle(selectedDate);
  }, [selectedDate, getDayAttendanceCircle]);

  const selectedDayAttendanceRecord = useMemo(() => {
    return attendanceByDateMap.get(formatDateKey(selectedDate));
  }, [selectedDate, attendanceByDateMap]);

  // Filter events according to active tab
  const filteredEvents = useMemo(() => {
    return selectedDayAllEvents.filter((item) => {
      const t = (item.type || '').toUpperCase();
      switch (activeFilter) {
        case 'TASKS':
          return [
            'DELEGATION',
            'FMS_TASK',
            'FMS',
            'CHECKLIST_TASK',
            'CHECKLIST',
            'WORK_MEMO',
            'MEMO',
          ].includes(t);
        case 'LEAVES_OFFS':
          return ['LEAVE', 'HOLIDAY', 'WEEKEND', 'OPTIONAL'].includes(t);
        case 'PERSONAL':
          return ['PERSONAL', 'RESOURCE_BOOKING', 'BOOKING'].includes(t);
        case 'BIRTHDAYS':
          return t === 'BIRTHDAY';
        case 'APPOINTMENTS':
          return t === 'APPOINTMENT';
        case 'ALL':
        default:
          return true;
      }
    });
  }, [selectedDayAllEvents, activeFilter]);

  // Counts for filter pills
  const filterCounts = useMemo(() => {
    let tasks = 0;
    let leavesOffs = 0;
    let personal = 0;
    let birthdays = 0;
    let appointments = 0;

    selectedDayAllEvents.forEach((item) => {
      const t = (item.type || '').toUpperCase();
      if (
        [
          'DELEGATION',
          'FMS_TASK',
          'FMS',
          'CHECKLIST_TASK',
          'CHECKLIST',
          'WORK_MEMO',
          'MEMO',
        ].includes(t)
      ) {
        tasks++;
      } else if (['LEAVE', 'HOLIDAY', 'WEEKEND', 'OPTIONAL'].includes(t)) {
        leavesOffs++;
      } else if (['PERSONAL', 'RESOURCE_BOOKING', 'BOOKING'].includes(t)) {
        personal++;
      } else if (t === 'BIRTHDAY') {
        birthdays++;
      } else if (t === 'APPOINTMENT') {
        appointments++;
      }
    });

    return {
      all: selectedDayAllEvents.length,
      tasks,
      leavesOffs,
      personal,
      birthdays,
      appointments,
    };
  }, [selectedDayAllEvents]);

  // Format month and year title
  const monthYearTitle = currentMonthDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedDayHeading = useMemo(() => {
    const isToday = isSameDay(selectedDate, new Date());
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = isSameDay(selectedDate, tomorrow);

    const dateStr = selectedDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    if (isToday) return `Today • ${dateStr}`;
    if (isTomorrow) return `Tomorrow • ${dateStr}`;
    return dateStr;
  }, [selectedDate]);

  const handleCardPress = (event: CalendarEventItem) => {
    setSelectedEventForDetail(event);
    setIsDetailModalOpen(true);
  };

  const handleEventDeleted = (deletedId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== deletedId));
  };

  const handleEventCreated = () => {
    loadCalendarData(currentMonthDate, false);
  };

  /**
   * Helper to return circle styling for Present (Green), Absent (Red), Approved Leave (Blue)
   */
  const getDateCircleStyles = (
    circleType: DayAttendanceCircleType,
    isSelected: boolean,
    isToday: boolean,
    isCurrentMonth: boolean = true
  ) => {
    if (isSelected) {
      if (circleType === 'PRESENT') {
        return {
          box: {
            backgroundColor: '#10b981',
            borderColor: '#059669',
            borderWidth: 2,
          },
          text: { color: '#ffffff', fontWeight: '900' as const },
        };
      }
      if (circleType === 'ABSENT') {
        return {
          box: {
            backgroundColor: '#ef4444',
            borderColor: '#dc2626',
            borderWidth: 2,
          },
          text: { color: '#ffffff', fontWeight: '900' as const },
        };
      }
      if (circleType === 'LEAVE') {
        return {
          box: {
            backgroundColor: '#3b82f6',
            borderColor: '#2563eb',
            borderWidth: 2,
          },
          text: { color: '#ffffff', fontWeight: '900' as const },
        };
      }
      return {
        box: {
          backgroundColor: Brand.orange,
          borderColor: Brand.orange,
          borderWidth: 1.5,
        },
        text: { color: '#ffffff', fontWeight: '900' as const },
      };
    }

    // Unselected with Attendance / Leave status
    if (circleType === 'PRESENT') {
      return {
        box: {
          backgroundColor: isDark ? 'rgba(16,185,129,0.2)' : '#dcfce7',
          borderColor: '#10b981',
          borderWidth: 2,
        },
        text: {
          color: isDark ? '#34d399' : '#047857',
          fontWeight: '800' as const,
        },
      };
    }
    if (circleType === 'ABSENT') {
      return {
        box: {
          backgroundColor: isDark ? 'rgba(239,68,68,0.2)' : '#fee2e2',
          borderColor: '#ef4444',
          borderWidth: 2,
        },
        text: {
          color: isDark ? '#f87171' : '#b91c1c',
          fontWeight: '800' as const,
        },
      };
    }
    if (circleType === 'LEAVE') {
      return {
        box: {
          backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : '#dbeafe',
          borderColor: '#3b82f6',
          borderWidth: 2,
        },
        text: {
          color: isDark ? '#60a5fa' : '#1d4ed8',
          fontWeight: '800' as const,
        },
      };
    }

    // Normal Day (neither present, absent, nor leave)
    if (isToday) {
      return {
        box: {
          borderColor: Brand.orange,
          borderWidth: 1.5,
          backgroundColor: 'transparent',
        },
        text: { color: Brand.orange, fontWeight: '800' as const },
      };
    }

    return {
      box: { backgroundColor: 'transparent', borderWidth: 0 },
      text: {
        color: isCurrentMonth ? theme.text : theme.textMuted,
        fontWeight: '500' as const,
      },
    };
  };

  if (loading && !refreshing && events.length === 0) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
      >
        <SkeletonLoader type="calendar" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.headerBg }]}
    >
      {/* Screen Header */}
      <View
        style={[
          styles.headerContainer,
          {
            backgroundColor: theme.headerBg,
            borderBottomColor: theme.headerBorder,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={[styles.screenTitle, { color: theme.text }]}>
            Calendar
          </Text>
          <View style={styles.monthSelectorRow}>
            <TouchableOpacity
              onPress={() => switchMonth('prev')}
              style={[styles.monthNavBtn, { backgroundColor: theme.card }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-left" size={16} color={theme.text} />
            </TouchableOpacity>

            <View style={styles.monthTitleWrapper}>
              <Text style={[styles.monthTitleText, { color: theme.text }]}>
                {monthYearTitle}
              </Text>
              {isDataSyncing && (
                <ActivityIndicator
                  size="small"
                  color={Brand.orange}
                  style={styles.syncIndicator}
                />
              )}
            </View>

            <TouchableOpacity
              onPress={() => switchMonth('next')}
              style={[styles.monthNavBtn, { backgroundColor: theme.card }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-right" size={16} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[
              styles.todayBtn,
              {
                backgroundColor: isSameDay(selectedDate, new Date())
                  ? isDark
                    ? primaryAlpha(0.2)
                    : Brand.orangeBg
                  : theme.card,
                borderColor: isSameDay(selectedDate, new Date())
                  ? Brand.orange
                  : theme.border,
              },
            ]}
            onPress={handleGoToday}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.todayBtnText,
                {
                  color: isSameDay(selectedDate, new Date())
                    ? Brand.orange
                    : theme.text,
                },
              ]}
            >
              Today
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.scheduleBtn,
              { backgroundColor: Brand.orange },
            ]}
            activeOpacity={0.8}
            onPress={() => setIsCreateModalOpen(true)}
          >
            <Feather name="plus" size={16} color="#ffffff" />
            <Text style={styles.scheduleBtnText}>New</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Container */}
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={onTabBarScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Brand.orange]}
            tintColor={Brand.orange}
          />
        }
      >
        {/* Calendar View Toggle & Status Legend Bar */}
        <View style={styles.calendarControlBar}>
          <TouchableOpacity
            style={[
              styles.viewToggleBtn,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
            activeOpacity={0.7}
            onPress={() =>
              setViewMode((prev) => (prev === 'MONTH' ? 'STRIP' : 'MONTH'))
            }
          >
            <Feather
              name={viewMode === 'MONTH' ? 'grid' : 'calendar'}
              size={13}
              color={Brand.orange}
            />
            <Text style={[styles.viewToggleText, { color: theme.text }]}>
              {viewMode === 'MONTH' ? 'Month View' : 'Strip View'}
            </Text>
            <Feather
              name={viewMode === 'MONTH' ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={theme.textSecondary}
            />
          </TouchableOpacity>

          {/* Color Legend (Green = Present, Red = Absent, Blue = Leave) */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendCircle,
                  { backgroundColor: '#10b981', borderColor: '#059669' },
                ]}
              />
              <Text
                style={[styles.legendText, { color: theme.textSecondary }]}
              >
                Present
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendCircle,
                  { backgroundColor: '#ef4444', borderColor: '#dc2626' },
                ]}
              />
              <Text
                style={[styles.legendText, { color: theme.textSecondary }]}
              >
                Absent
              </Text>
            </View>

            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendCircle,
                  { backgroundColor: '#3b82f6', borderColor: '#2563eb' },
                ]}
              />
              <Text
                style={[styles.legendText, { color: theme.textSecondary }]}
              >
                Leave
              </Text>
            </View>
          </View>
        </View>

        {/* 1. Month Calendar Grid (Default View with Swipe Support) */}
        {viewMode === 'MONTH' ? (
          <Animated.View
            {...monthPanResponder.panHandlers}
            style={[
              styles.monthGridCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
                transform: [{ translateX }],
                opacity,
              },
            ]}
          >
            {/* Weekday Labels Header */}
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((wd) => (
                <Text
                  key={wd}
                  style={[styles.weekdayLabel, { color: theme.textSecondary }]}
                >
                  {wd}
                </Text>
              ))}
            </View>

            {/* Days Grid */}
            <View style={styles.gridDaysWrapper}>
              {monthCalendarDays.map((item, idx) => {
                const dayEvents = getEventsForDay(item.date);
                const hasEvents = dayEvents.length > 0;
                const circleStyle = getDateCircleStyles(
                  item.circleType,
                  item.isSelected,
                  item.isToday,
                  item.isCurrentMonth
                );

                return (
                  <TouchableOpacity
                    key={idx}
                    style={styles.dayCell}
                    activeOpacity={0.7}
                    onPress={() => {
                      setSelectedDate(item.date);
                      if (!item.isCurrentMonth) {
                        setCurrentMonthDate(
                          new Date(
                            item.date.getFullYear(),
                            item.date.getMonth(),
                            1
                          )
                        );
                      }
                    }}
                  >
                    {/* Date Number with Attendance/Leave Circle */}
                    <View
                      style={[
                        styles.dateNumberCircle,
                        circleStyle.box,
                        item.isSelected && styles.dateCircleSelectedShadow,
                      ]}
                    >
                      <Text
                        style={[styles.dayNumberText, circleStyle.text]}
                      >
                        {item.date.getDate()}
                      </Text>
                    </View>

                    {/* Indicator Dots for Events */}
                    <View style={styles.dotsRow}>
                      {hasEvents &&
                        dayEvents.slice(0, 3).map((e, dotIdx) => {
                          const info = getEventTypeInfo(e.type, isDark);
                          return (
                            <View
                              key={dotIdx}
                              style={[
                                styles.dayDot,
                                { backgroundColor: info.color },
                              ]}
                            />
                          );
                        })}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        ) : (
          /* 2. Horizontal Date Strip */
          <View style={styles.stripWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stripScroll}
            >
              {stripDays.map((item, idx) => {
                const dayEvents = getEventsForDay(item.date);
                const hasEvents = dayEvents.length > 0;
                const weekdayShort = item.date.toLocaleDateString('en-US', {
                  weekday: 'narrow',
                });
                const circleStyle = getDateCircleStyles(
                  item.circleType,
                  item.isSelected,
                  item.isToday,
                  true
                );

                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.stripDayBox,
                      {
                        backgroundColor: theme.card,
                        borderColor: item.isSelected
                          ? Brand.orange
                          : theme.border,
                      },
                      item.isSelected && styles.stripDayBoxSelected,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setSelectedDate(item.date);
                      if (
                        item.date.getMonth() !== currentMonthDate.getMonth()
                      ) {
                        setCurrentMonthDate(
                          new Date(
                            item.date.getFullYear(),
                            item.date.getMonth(),
                            1
                          )
                        );
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.stripDayName,
                        {
                          color: item.isSelected
                            ? Brand.orange
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {weekdayShort}
                    </Text>

                    {/* Circle on Date Number */}
                    <View
                      style={[
                        styles.stripDateNumberCircle,
                        circleStyle.box,
                      ]}
                    >
                      <Text
                        style={[styles.stripDateNum, circleStyle.text]}
                      >
                        {item.date.getDate()}
                      </Text>
                    </View>

                    {/* Dots indicator */}
                    <View style={styles.stripDotsRow}>
                      {hasEvents ? (
                        dayEvents.slice(0, 3).map((e, dotIdx) => {
                          const info = getEventTypeInfo(e.type, isDark);
                          return (
                            <View
                              key={dotIdx}
                              style={[
                                styles.stripDot,
                                { backgroundColor: info.color },
                              ]}
                            />
                          );
                        })
                      ) : (
                        <View style={styles.stripDotPlaceholder} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Filter Chips Bar */}
        <View style={styles.filterBarContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    activeFilter === 'ALL'
                      ? isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBg
                      : theme.card,
                  borderColor:
                    activeFilter === 'ALL' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => setActiveFilter('ALL')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color:
                      activeFilter === 'ALL' ? Brand.orange : theme.text,
                    fontWeight: activeFilter === 'ALL' ? '700' : '500',
                  },
                ]}
              >
                All ({filterCounts.all})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    activeFilter === 'TASKS'
                      ? isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBg
                      : theme.card,
                  borderColor:
                    activeFilter === 'TASKS' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => setActiveFilter('TASKS')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color:
                      activeFilter === 'TASKS' ? Brand.orange : theme.text,
                    fontWeight: activeFilter === 'TASKS' ? '700' : '500',
                  },
                ]}
              >
                Tasks ({filterCounts.tasks})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    activeFilter === 'LEAVES_OFFS'
                      ? isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBg
                      : theme.card,
                  borderColor:
                    activeFilter === 'LEAVES_OFFS' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => setActiveFilter('LEAVES_OFFS')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color:
                      activeFilter === 'LEAVES_OFFS'
                        ? Brand.orange
                        : theme.text,
                    fontWeight: activeFilter === 'LEAVES_OFFS' ? '700' : '500',
                  },
                ]}
              >
                Leaves & Offs ({filterCounts.leavesOffs})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    activeFilter === 'PERSONAL'
                      ? isDark
                        ? primaryAlpha(0.2)
                        : Brand.orangeBg
                      : theme.card,
                  borderColor:
                    activeFilter === 'PERSONAL' ? Brand.orange : theme.border,
                },
              ]}
              onPress={() => setActiveFilter('PERSONAL')}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color:
                      activeFilter === 'PERSONAL' ? Brand.orange : theme.text,
                    fontWeight: activeFilter === 'PERSONAL' ? '700' : '500',
                  },
                ]}
              >
                Personal ({filterCounts.personal})
              </Text>
            </TouchableOpacity>

            {filterCounts.birthdays > 0 && (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      activeFilter === 'BIRTHDAYS'
                        ? isDark
                          ? 'rgba(236,72,153,0.2)'
                          : '#fdf2f8'
                        : theme.card,
                    borderColor:
                      activeFilter === 'BIRTHDAYS' ? '#ec4899' : theme.border,
                  },
                ]}
                onPress={() => setActiveFilter('BIRTHDAYS')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color:
                        activeFilter === 'BIRTHDAYS' ? '#ec4899' : theme.text,
                      fontWeight:
                        activeFilter === 'BIRTHDAYS' ? '700' : '500',
                    },
                  ]}
                >
                  Birthdays 🎂 ({filterCounts.birthdays})
                </Text>
              </TouchableOpacity>
            )}

            {filterCounts.appointments > 0 && (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      activeFilter === 'APPOINTMENTS'
                        ? isDark
                          ? 'rgba(59,130,246,0.2)'
                          : '#eff6ff'
                        : theme.card,
                    borderColor:
                      activeFilter === 'APPOINTMENTS' ? '#3b82f6' : theme.border,
                  },
                ]}
                onPress={() => setActiveFilter('APPOINTMENTS')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color:
                        activeFilter === 'APPOINTMENTS' ? '#3b82f6' : theme.text,
                      fontWeight:
                        activeFilter === 'APPOINTMENTS' ? '700' : '500',
                    },
                  ]}
                >
                  Appointments ({filterCounts.appointments})
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* Selected Day Agenda Header with Attendance Status Badge */}
        <View style={styles.agendaSectionHeader}>
          <View style={styles.agendaHeaderLeft}>
            <View style={styles.agendaTitleRow}>
              <Text style={[styles.agendaHeadingText, { color: theme.text }]}>
                {selectedDayHeading}
              </Text>

              {/* Day Attendance / Leave Pill Badge */}
              {selectedDayCircle === 'PRESENT' && (
                <View
                  style={[
                    styles.dayStatusPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16,185,129,0.18)'
                        : '#ecfdf5',
                      borderColor: '#10b981',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDotSmall,
                      { backgroundColor: '#10b981' },
                    ]}
                  />
                  <Text style={[styles.dayStatusPillText, { color: '#059669' }]}>
                    Present
                    {selectedDayAttendanceRecord?.checkInTime
                      ? ` (${new Date(
                        selectedDayAttendanceRecord.checkInTime
                      ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })})`
                      : ''}
                  </Text>
                </View>
              )}

              {selectedDayCircle === 'ABSENT' && (
                <View
                  style={[
                    styles.dayStatusPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239,68,68,0.18)'
                        : '#fee2e2',
                      borderColor: '#ef4444',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDotSmall,
                      { backgroundColor: '#ef4444' },
                    ]}
                  />
                  <Text style={[styles.dayStatusPillText, { color: '#dc2626' }]}>
                    Absent
                  </Text>
                </View>
              )}

              {selectedDayCircle === 'LEAVE' && (
                <View
                  style={[
                    styles.dayStatusPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(59,130,246,0.18)'
                        : '#eff6ff',
                      borderColor: '#3b82f6',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDotSmall,
                      { backgroundColor: '#3b82f6' },
                    ]}
                  />
                  <Text style={[styles.dayStatusPillText, { color: '#2563eb' }]}>
                    Approved Leave
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.agendaSubtitle, { color: theme.textSecondary }]}>
              {filteredEvents.length}{' '}
              {filteredEvents.length === 1 ? 'event' : 'events'} scheduled
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.addDayEventBtn,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.15)
                  : Brand.orangeBg,
                borderColor: isDark ? primaryAlpha(0.3) : '#fed7aa',
              },
            ]}
            activeOpacity={0.7}
            onPress={() => setIsCreateModalOpen(true)}
          >
            <Feather name="plus" size={14} color={Brand.orange} />
            <Text style={[styles.addDayEventText, { color: Brand.orange }]}>
              Add
            </Text>
          </TouchableOpacity>
        </View>

        {/* Agenda Events List or Empty State */}
        {filteredEvents.length === 0 ? (
          <View
            style={[
              styles.emptyStateContainer,
              {
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: theme.headerBg },
              ]}
            >
              <Feather name="calendar" size={32} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No events scheduled
            </Text>
            <Text
              style={[styles.emptySubtitle, { color: theme.textSecondary }]}
            >
              You have a clear schedule for this day.
            </Text>
            <TouchableOpacity
              style={[
                styles.emptyActionBtn,
                {
                  borderColor: Brand.orange,
                  backgroundColor: isDark
                    ? primaryAlpha(0.12)
                    : Brand.orangeBg,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => setIsCreateModalOpen(true)}
            >
              <Feather name="plus" size={16} color={Brand.orange} />
              <Text style={[styles.emptyActionText, { color: Brand.orange }]}>
                Schedule Personal Event
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.eventsList}>
            {filteredEvents.map((evt) => {
              const start =
                evt.start instanceof Date ? evt.start : new Date(evt.start);
              const end = evt.end
                ? evt.end instanceof Date
                  ? evt.end
                  : new Date(evt.end)
                : start;
              const timeDisplay = formatEventTimeSpan(start, end, evt.allDay);
              const typeInfo = getEventTypeInfo(evt.type, isDark);

              return (
                <TouchableOpacity
                  key={evt.id}
                  style={[
                    styles.eventCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                    },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleCardPress(evt)}
                >
                  {/* Left Color Stripe */}
                  <View
                    style={[
                      styles.cardAccentStripe,
                      { backgroundColor: typeInfo.color },
                    ]}
                  />

                  {/* Time Column */}
                  <View style={styles.timeColumn}>
                    {timeDisplay.isAllDay ? (
                      <View
                        style={[
                          styles.allDayPill,
                          {
                            backgroundColor: isDark
                              ? primaryAlpha(0.15)
                              : Brand.orangeBg,
                          },
                        ]}
                      >
                        <Text style={styles.allDayText}>ALL DAY</Text>
                      </View>
                    ) : (
                      <>
                        <Text
                          style={[styles.timeMainText, { color: theme.text }]}
                        >
                          {timeDisplay.timeDisplay.split('–')[0]?.trim()}
                        </Text>
                        {timeDisplay.timeDisplay.includes('–') && (
                          <Text
                            style={[
                              styles.timeEndText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {timeDisplay.timeDisplay.split('–')[1]?.trim()}
                          </Text>
                        )}
                      </>
                    )}
                  </View>

                  {/* Divider */}
                  <View
                    style={[
                      styles.cardDivider,
                      { backgroundColor: theme.border },
                    ]}
                  />

                  {/* Main Event Details */}
                  <View style={styles.cardDetailsCol}>
                    <View style={styles.badgeRow}>
                      <View
                        style={[
                          styles.typeBadge,
                          { backgroundColor: typeInfo.bg },
                        ]}
                      >
                        <Feather
                          name={typeInfo.icon as any}
                          size={11}
                          color={typeInfo.color}
                        />
                        <Text
                          style={[
                            styles.typeBadgeText,
                            { color: typeInfo.color },
                          ]}
                        >
                          {typeInfo.label}
                        </Text>
                      </View>

                      {evt.meta?.priority && (
                        <View
                          style={[
                            styles.priorityPill,
                            {
                              backgroundColor: isDark
                                ? primaryAlpha(0.15)
                                : Brand.orangeBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.priorityText,
                              { color: Brand.orange },
                            ]}
                          >
                            {evt.meta.priority}
                          </Text>
                        </View>
                      )}

                      {evt.meta?.status && (
                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: isDark
                                ? 'rgba(59,130,246,0.15)'
                                : '#eff6ff',
                            },
                          ]}
                        >
                          <Text style={styles.statusPillText}>
                            {evt.meta.status}
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text
                      style={[styles.cardTitle, { color: theme.text }]}
                      numberOfLines={2}
                    >
                      {evt.title}
                    </Text>

                    {(evt.description || evt.meta?.clientName) && (
                      <Text
                        style={[
                          styles.cardSubtitle,
                          { color: theme.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {evt.meta?.clientName
                          ? `Client: ${evt.meta.clientName}`
                          : evt.description}
                      </Text>
                    )}
                  </View>

                  <Feather
                    name="chevron-right"
                    size={16}
                    color={theme.textMuted}
                    style={styles.cardChevron}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Event Detail Modal */}
      <EventDetailModal
        visible={isDetailModalOpen}
        event={selectedEventForDetail}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedEventForDetail(null);
        }}
        apiUrl={apiUrl}
        token={token}
        onEventDeleted={handleEventDeleted}
      />

      {/* Create Personal Event Modal */}
      <CreatePersonalEventModal
        visible={isCreateModalOpen}
        initialDate={selectedDate}
        onClose={() => setIsCreateModalOpen(false)}
        apiUrl={apiUrl}
        token={token}
        onCreated={handleEventCreated}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    gap: 4,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  monthSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthNavBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  monthTitleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  syncIndicator: {
    transform: [{ scale: 0.7 }],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  todayBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: Brand.orange,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  scheduleBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 14,
  },
  calendarControlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  viewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  viewToggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
  },
  monthGridCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150,150,150,0.1)',
    marginBottom: 4,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  gridDaysWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 1,
  },
  dateNumberCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircleSelectedShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  dayNumberText: {
    fontSize: 13,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 4,
    marginTop: 2,
    alignItems: 'center',
  },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  stripWrapper: {
    marginHorizontal: -16,
  },
  stripScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  stripDayBox: {
    width: 50,
    height: 72,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  stripDayBoxSelected: {
    borderWidth: 1.5,
  },
  stripDayName: {
    fontSize: 11,
    fontWeight: '700',
  },
  stripDateNumberCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripDateNum: {
    fontSize: 14,
  },
  stripDotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 4,
    alignItems: 'center',
  },
  stripDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  stripDotPlaceholder: {
    height: 4,
  },
  filterBarContainer: {
    marginHorizontal: -16,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
  },
  agendaSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  agendaHeaderLeft: {
    gap: 4,
  },
  agendaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  agendaHeadingText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  dayStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dayStatusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  agendaSubtitle: {
    fontSize: 12,
  },
  addDayEventBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  addDayEventText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  eventsList: {
    gap: 10,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingRight: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  cardAccentStripe: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
    marginRight: 10,
  },
  timeColumn: {
    width: 68,
    alignItems: 'flex-start',
    paddingLeft: 4,
  },
  timeMainText: {
    fontSize: 12,
    fontWeight: '800',
  },
  timeEndText: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  allDayPill: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  allDayText: {
    fontSize: 9,
    fontWeight: '800',
    color: Brand.orange,
  },
  cardDivider: {
    width: 1,
    height: 34,
    marginHorizontal: 8,
  },
  cardDetailsCol: {
    flex: 1,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#2563eb',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  cardSubtitle: {
    fontSize: 12,
  },
  cardChevron: {
    marginLeft: 6,
  },
});
