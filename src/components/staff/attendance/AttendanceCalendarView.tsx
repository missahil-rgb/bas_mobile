// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceCalendarView.tsx

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Animated,
  PanResponder,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import {
  AttendanceRecord,
  formatLocalDateKey,
  formatTimeDisplay,
  calculateMinutesDuration,
  formatMinutesToHours,
} from './attendanceService';
import {
  leaveService,
  LeaveRequest,
  getDateOnlyString,
  isUserLeave,
} from '../leave/leaveService';

export interface AttendanceCalendarViewProps {
  history: AttendanceRecord[];
  activeDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate?: (date: Date) => void;
  employeeDisplayName: string;
  employeeDesignation: string;
  employeeId: string;
  employeeCode?: string;
  user?: any;
  onCardPress?: (record: AttendanceRecord) => void;
  apiUrl?: string;
  token?: string | null;
  refreshing?: boolean;
  onRefresh?: () => void;
}

interface HolidayItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
}

type DayStatus = 'PRESENT' | 'LEAVE' | 'ABSENT' | 'OFFICE_HOLIDAY' | 'UPCOMING';

interface DayDetail {
  dayNumber: number;
  dateKey: string;
  status: DayStatus;
  statusLabel: string;
  statusDetail?: string;
  record?: AttendanceRecord;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const AttendanceCalendarView: React.FC<AttendanceCalendarViewProps> = ({
  history,
  activeDate,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  employeeDisplayName,
  employeeDesignation,
  employeeId,
  employeeCode,
  user,
  onCardPress,
  apiUrl,
  token,
}) => {
  const { isDark } = useTheme();

  const year = activeDate.getFullYear();
  const month = activeDate.getMonth();
  const monthName = MONTH_NAMES[month];

  // Month Picker Modal State
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(year);

  // Keep pickerYear synced when activeDate year changes externally
  useEffect(() => {
    setPickerYear(year);
  }, [year]);

  const now = useMemo(() => new Date(), []);
  const realYear = now.getFullYear();
  const realMonth = now.getMonth();

  // Holidays and leaves state
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);

  // Selected date key (YYYY-MM-DD)
  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  // Synchronize selectedDateKey whenever month or year changes so day detail updates properly
  useEffect(() => {
    const currentMonthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    if (!selectedDateKey.startsWith(currentMonthPrefix)) {
      const realToday = new Date();
      if (realToday.getFullYear() === year && realToday.getMonth() === month) {
        setSelectedDateKey(todayKey);
      } else {
        setSelectedDateKey(`${currentMonthPrefix}-01`);
      }
    }
  }, [year, month, todayKey, selectedDateKey]);

  // Handle month picker selection
  const handleOpenMonthPicker = useCallback(() => {
    setPickerYear(year);
    setIsMonthPickerOpen(true);
  }, [year]);

  const handleSelectMonth = useCallback(
    (selectedMonthIndex: number) => {
      const newDate = new Date(pickerYear, selectedMonthIndex, 1);
      if (onSelectDate) {
        onSelectDate(newDate);
      }
      setIsMonthPickerOpen(false);
    },
    [pickerYear, onSelectDate]
  );

  const handleJumpToCurrentMonth = useCallback(() => {
    const today = new Date();
    setPickerYear(today.getFullYear());
    if (onSelectDate) {
      onSelectDate(today);
    }
    setIsMonthPickerOpen(false);
  }, [onSelectDate]);

  // Fetch holidays & leaves for the current year / month
  useEffect(() => {
    if (!apiUrl || !token) return;

    let isMounted = true;

    const fetchHolidays = async () => {
      try {
        const res = await fetch(`${apiUrl}/holidays?year=${year}`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json) ? json : json?.data || [];
          if (isMounted) {
            setHolidays(
              list.map((h: any) => ({
                id: String(h.id || ''),
                name: String(h.name || 'Office Holiday'),
                date: getDateOnlyString(h.date || '') || formatLocalDateKey(h.date || ''),
              }))
            );
          }
        }
      } catch {
        if (isMounted) setHolidays([]);
      }
    };

    const fetchLeaves = async () => {
      try {
        const requestsRes = await leaveService.getLeaveRequests(apiUrl, token);
        if (isMounted && Array.isArray(requestsRes)) {
          setLeaveRequests(requestsRes);
        }
      } catch {
        // Fallback gracefully
      }
    };

    fetchHolidays();
    fetchLeaves();

    return () => {
      isMounted = false;
    };
  }, [apiUrl, token, year]);

  // Strictly filter to the logged-in user and APPROVED leaves only
  const myApprovedLeaves = useMemo(() => {
    if (!leaveRequests.length) return [];
    return leaveRequests.filter((l) => {
      const st = (l.status || '').toUpperCase();
      if (st !== 'APPROVED') return false;
      if (l.isCancelled) return false;
      if (!user) return true;
      return isUserLeave(l, user);
    });
  }, [leaveRequests, user]);

  // Calendar geometry
  const daysInMonth = useMemo(() => {
    return new Date(year, month + 1, 0).getDate();
  }, [year, month]);

  const firstDayOfWeek = useMemo(() => {
    return new Date(year, month, 1).getDay(); // 0 is Sunday
  }, [year, month]);

  // Map each day in the month to its status
  const monthDaysMap = useMemo<Record<string, DayDetail>>(() => {
    const map: Record<string, DayDetail> = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(
        d
      ).padStart(2, '0')}`;
      const dateObj = new Date(year, month, d);
      const isSunday = dateObj.getDay() === 0;

      // 1. Direct attendance record
      const record = history.find(
        (item) => formatLocalDateKey(item.date) === dateKey
      );

      // 2. Official holiday
      const holiday = holidays.find((h) => h.date === dateKey);

      // 3. Approved leave request for the logged-in employee
      const approvedLeaveReq = myApprovedLeaves.find((l) => {
        const start = getDateOnlyString(l.startDate);
        const end = getDateOnlyString(l.endDate) || start;
        return dateKey >= start && dateKey <= end;
      });

      let status: DayStatus = 'UPCOMING';
      let statusLabel = 'Upcoming';
      let statusDetail = '';

      const recordStatus = (record?.status || '').toUpperCase();
      const hasPunchIn = !!record?.checkInTime;
      const isRecordPresent =
        hasPunchIn ||
        [
          'PRESENT',
          'COMPLETED',
          'ON_DUTY',
          'LATE',
          'HALF_DAY',
          'WFH',
          'EARLY_LEAVE',
        ].includes(recordStatus);

      const isRecordLeave =
        recordStatus === 'LEAVE' || recordStatus === 'ON_LEAVE';

      if (isRecordPresent) {
        status = 'PRESENT';
        statusLabel = 'Present';
      } else if (approvedLeaveReq || isRecordLeave) {
        status = 'LEAVE';
        statusLabel = 'Leave';
        statusDetail =
          approvedLeaveReq?.leaveType?.name ||
          approvedLeaveReq?.reason ||
          record?.remarks ||
          'Approved Leave';
      } else if (holiday) {
        status = 'OFFICE_HOLIDAY';
        statusLabel = 'Office Holiday';
        statusDetail = holiday.name;
      } else if (isSunday) {
        status = 'OFFICE_HOLIDAY';
        statusLabel = 'Office Holiday';
        statusDetail = 'Sunday Weekly Off';
      } else if (recordStatus === 'ABSENT') {
        status = 'ABSENT';
        statusLabel = 'Absent';
        statusDetail = record?.remarks || 'Marked Absent';
      } else {
        const isPast = dateKey < todayKey;
        if (isPast) {
          status = 'ABSENT';
          statusLabel = 'Absent';
          statusDetail = 'No punch recorded';
        } else {
          status = 'UPCOMING';
          statusLabel = 'Upcoming';
        }
      }

      map[dateKey] = {
        dayNumber: d,
        dateKey,
        status,
        statusLabel,
        statusDetail,
        record,
      };
    }

    return map;
  }, [
    year,
    month,
    daysInMonth,
    history,
    holidays,
    myApprovedLeaves,
    todayKey,
  ]);

  // Aggregate statistics for AVAILABLE BALANCES cards:
  // Shows exact counts of approved leaves, presents, absents, and holidays in the active month
  const stats = useMemo(() => {
    let presentCount = 0;
    let absentCount = 0;
    let holidayCount = 0;
    let leaveCount = 0;

    Object.values(monthDaysMap).forEach((day) => {
      if (day.status === 'PRESENT') presentCount++;
      else if (day.status === 'ABSENT') absentCount++;
      else if (day.status === 'OFFICE_HOLIDAY') holidayCount++;
      else if (day.status === 'LEAVE') leaveCount++;
    });

    return {
      leaveCount,
      presentCount,
      absentCount,
      holidayCount,
    };
  }, [monthDaysMap]);

  // Selected Day Details
  const selectedDayInfo = useMemo(() => {
    return (
      monthDaysMap[selectedDateKey] || {
        dayNumber: Number(selectedDateKey.split('-')[2]) || 1,
        dateKey: selectedDateKey,
        status: 'UPCOMING' as DayStatus,
        statusLabel: 'Upcoming',
        statusDetail: '',
      }
    );
  }, [monthDaysMap, selectedDateKey]);

  // Format readable title for selected date
  const selectedDateReadable = useMemo(() => {
    if (!selectedDateKey) return '--';
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (isNaN(dt.getTime())) return selectedDateKey;
    return dt.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDateKey]);

  // Slide Animation for Month Switching
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const isAnimatingRef = useRef(false);

  // Month change with animated horizontal slide transition
  const handleMonthChange = useCallback(
    (direction: 'next' | 'prev') => {
      if (isAnimatingRef.current) return;
      isAnimatingRef.current = true;

      const exitTo = direction === 'next' ? -50 : 50;
      const enterFrom = direction === 'next' ? 50 : -50;

      Animated.parallel([
        Animated.timing(translateX, {
          toValue: exitTo,
          duration: 90,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 90,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start(() => {
        if (direction === 'next') {
          onNextMonth();
        } else {
          onPrevMonth();
        }

        translateX.setValue(enterFrom);
        opacity.setValue(0.35);

        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,
            friction: 7,
            tension: 80,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 110,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]).start(() => {
          isAnimatingRef.current = false;
        });
      });
    },
    [onNextMonth, onPrevMonth, translateX, opacity]
  );

  // PanResponder to detect finger sliding left-to-right (prev month) or right-to-left (next month)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const isHorizontal =
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.3;
          return isHorizontal && Math.abs(gestureState.dx) > 12;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          const isHorizontal =
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.3;
          return isHorizontal && Math.abs(gestureState.dx) > 14;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          translateX.stopAnimation();
          opacity.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          translateX.setValue(gestureState.dx * 0.4);
        },
        onPanResponderRelease: (_, gestureState) => {
          const isFlickLeft = gestureState.vx < -0.2;
          const isFlickRight = gestureState.vx > 0.2;
          const isDragLeft = gestureState.dx < -30;
          const isDragRight = gestureState.dx > 30;

          if (isFlickLeft || isDragLeft) {
            // Swiped right-to-left -> Next Month
            handleMonthChange('next');
          } else if (isFlickRight || isDragRight) {
            // Swiped left-to-right -> Prev Month
            handleMonthChange('prev');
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
    [handleMonthChange, translateX, opacity]
  );

  // Color Definitions strictly adhering to user instructions:
  // 1. Leave: Light pale yellow background with dark orange/amber text and dot
  // 2. Present: Light mint green background with dark green text and dot
  // 3. Office Holiday: Light blue background with dark blue text and dot
  // 4. Absent: Light pink background with dark pink/red text and dot
  const colorPalette = {
    leave: {
      bg: isDark ? 'rgba(254, 249, 195, 0.16)' : '#FEF9C3',
      border: isDark ? 'rgba(253, 224, 71, 0.35)' : '#FDE047',
      text: isDark ? '#FBBF24' : '#D97706',
      dot: '#D97706',
    },
    present: {
      bg: isDark ? 'rgba(220, 252, 231, 0.18)' : '#DCFCE7',
      border: isDark ? 'rgba(167, 243, 208, 0.35)' : '#A7F3D0',
      text: isDark ? '#34D399' : '#047857',
      dot: '#10B981',
    },
    holiday: {
      bg: isDark ? 'rgba(219, 234, 254, 0.18)' : '#DBEAFE',
      border: isDark ? 'rgba(191, 219, 254, 0.35)' : '#BFDBFE',
      text: isDark ? '#60A5FA' : '#1D4ED8',
      dot: '#2563EB',
    },
    absent: {
      bg: isDark ? 'rgba(255, 228, 230, 0.18)' : '#FFE4E6',
      border: isDark ? 'rgba(254, 205, 211, 0.35)' : '#FECDD3',
      text: isDark ? '#FB7185' : '#E11D48',
      dot: '#E11D48',
    },
  };

  /**
   * Helper returning background, text color, border, and dot color for each date circle
   * based on its attendance status as requested.
   */
  const getCircleStyle = (
    status: DayStatus,
    isSelected: boolean,
    isToday: boolean
  ) => {
    switch (status) {
      case 'PRESENT':
        return {
          container: {
            backgroundColor: colorPalette.present.bg,
            borderWidth: isSelected ? 2 : 1,
            borderColor: isSelected
              ? isDark
                ? '#34D399'
                : '#047857'
              : colorPalette.present.border,
          },
          text: {
            color: colorPalette.present.text,
            fontWeight: '700' as const,
          },
          dotColor: colorPalette.present.dot,
        };
      case 'ABSENT':
        return {
          container: {
            backgroundColor: colorPalette.absent.bg,
            borderWidth: isSelected ? 2 : 1,
            borderColor: isSelected
              ? isDark
                ? '#FB7185'
                : '#E11D48'
              : colorPalette.absent.border,
          },
          text: {
            color: colorPalette.absent.text,
            fontWeight: '700' as const,
          },
          dotColor: colorPalette.absent.dot,
        };
      case 'LEAVE':
        return {
          container: {
            backgroundColor: colorPalette.leave.bg,
            borderWidth: isSelected ? 2 : 1,
            borderColor: isSelected
              ? isDark
                ? '#FBBF24'
                : '#D97706'
              : colorPalette.leave.border,
          },
          text: {
            color: colorPalette.leave.text,
            fontWeight: '700' as const,
          },
          dotColor: colorPalette.leave.dot,
        };
      case 'OFFICE_HOLIDAY':
        return {
          container: {
            backgroundColor: colorPalette.holiday.bg,
            borderWidth: isSelected ? 2 : 1,
            borderColor: isSelected
              ? isDark
                ? '#60A5FA'
                : '#1D4ED8'
              : colorPalette.holiday.border,
          },
          text: {
            color: colorPalette.holiday.text,
            fontWeight: '700' as const,
          },
          dotColor: colorPalette.holiday.dot,
        };
      default:
        // UPCOMING / Normal Day
        if (isSelected) {
          return {
            container: {
              backgroundColor: isDark ? '#334155' : '#1E293B',
              borderWidth: 0,
              borderColor: 'transparent',
            },
            text: {
              color: '#FFFFFF',
              fontWeight: '800' as const,
            },
            dotColor: null,
          };
        }
        if (isToday) {
          return {
            container: {
              backgroundColor: 'transparent',
              borderWidth: 1.5,
              borderColor: Brand.orange,
            },
            text: {
              color: Brand.orange,
              fontWeight: '700' as const,
            },
            dotColor: null,
          };
        }
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 0,
            borderColor: 'transparent',
          },
          text: {
            color: isDark ? '#F1F5F9' : '#1E293B',
            fontWeight: '500' as const,
          },
          dotColor: null,
        };
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Summary Metrics (Text Only) */}
      <View style={styles.summaryTextRow}>
        <View style={styles.summaryTextItem}>
          <View
            style={[
              styles.summaryTextDot,
              { backgroundColor: colorPalette.leave.dot },
            ]}
          />
          <Text
            style={[
              styles.summaryTextLabel,
              { color: colorPalette.leave.text },
            ]}
          >
            Leave: <Text style={styles.summaryTextValue}>{stats.leaveCount}</Text>
          </Text>
        </View>

        <View style={styles.summaryTextItem}>
          <View
            style={[
              styles.summaryTextDot,
              { backgroundColor: colorPalette.present.dot },
            ]}
          />
          <Text
            style={[
              styles.summaryTextLabel,
              { color: colorPalette.present.text },
            ]}
          >
            Present: <Text style={styles.summaryTextValue}>{stats.presentCount}</Text>
          </Text>
        </View>

        <View style={styles.summaryTextItem}>
          <View
            style={[
              styles.summaryTextDot,
              { backgroundColor: colorPalette.absent.dot },
            ]}
          />
          <Text
            style={[
              styles.summaryTextLabel,
              { color: colorPalette.absent.text },
            ]}
          >
            Absent: <Text style={styles.summaryTextValue}>{stats.absentCount}</Text>
          </Text>
        </View>

        <View style={styles.summaryTextItem}>
          <View
            style={[
              styles.summaryTextDot,
              { backgroundColor: colorPalette.holiday.dot },
            ]}
          />
          <Text
            style={[
              styles.summaryTextLabel,
              { color: colorPalette.holiday.text },
            ]}
          >
            Office Holiday: <Text style={styles.summaryTextValue}>{stats.holidayCount}</Text>
          </Text>
        </View>
      </View>

      {/* 2. Calendar Card View with Swipe Gesture & Animated Slide */}
      <View
        style={[
          styles.calendarContainerCard,
          {
            backgroundColor: isDark ? '#111827' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Animated.View
          style={{
            transform: [{ translateX }],
            opacity,
          }}
        >
          {/* Month Header & Controls */}
          <View style={styles.monthHeaderRow}>
            <TouchableOpacity
              onPress={handleOpenMonthPicker}
              style={styles.monthTitlePressable}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text
                style={[
                  styles.monthTitleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {monthName} {year}
              </Text>
              <View style={styles.monthChevronBadge}>
                <Feather
                  name="chevron-down"
                  size={14}
                  color={Brand.orange}
                />
              </View>
            </TouchableOpacity>

            <View style={styles.monthNavGroup}>
              <TouchableOpacity
                onPress={() => handleMonthChange('prev')}
                style={[
                  styles.monthNavBtn,
                  {
                    backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
                  },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-left"
                  size={16}
                  color={isDark ? '#ffffff' : '#334155'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleMonthChange('next')}
                style={[
                  styles.monthNavBtn,
                  {
                    backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
                  },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-right"
                  size={16}
                  color={isDark ? '#ffffff' : '#334155'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Days of Week Initial Header (S M T W T F S) */}
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((dayInitial, idx) => (
              <View key={`wd-${idx}`} style={styles.weekdayCol}>
                <Text
                  style={[
                    styles.weekdayText,
                    idx === 0 && { color: isDark ? '#f87171' : '#ef4444' },
                  ]}
                >
                  {dayInitial}
                </Text>
              </View>
            ))}
          </View>

          {/* Calendar Grid of Dates */}
          <View style={styles.gridContainer}>
            {/* Empty cells before day 1 */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <View key={`empty-${idx}`} style={styles.dayCellWrapper} />
            ))}

            {/* Days 1 to daysInMonth */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const d = idx + 1;
              const dateKey = `${year}-${String(month + 1).padStart(
                2,
                '0'
              )}-${String(d).padStart(2, '0')}`;
              const dayInfo = monthDaysMap[dateKey];
              const isSelected = dateKey === selectedDateKey;
              const isToday = dateKey === todayKey;
              const dayStatus = dayInfo ? dayInfo.status : 'UPCOMING';
              const circleStyle = getCircleStyle(dayStatus, isSelected, isToday);

              return (
                <View key={`day-${d}`} style={styles.dayCellWrapper}>
                  <TouchableOpacity
                    style={[
                      styles.dayCircle,
                      circleStyle.container,
                      isSelected && styles.selectedDayElevation,
                    ]}
                    onPress={() => setSelectedDateKey(dateKey)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.dayNumberText, circleStyle.text]}>
                      {d}
                    </Text>
                  </TouchableOpacity>

                  {/* Status Dot under date */}
                  <View style={styles.dotContainer}>
                    {circleStyle.dotColor ? (
                      <View
                        style={[
                          styles.calendarDot,
                          { backgroundColor: circleStyle.dotColor },
                        ]}
                      />
                    ) : (
                      <View style={styles.calendarDotEmpty} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          {/* Legend Row (Present, Leave, Absent, Office Holiday) */}
          <View style={styles.legendRow}>
            {/* Present */}
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colorPalette.present.dot },
                ]}
              />
              <Text style={styles.legendLabel}>PRESENT</Text>
            </View>

            {/* Leave */}
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colorPalette.leave.dot },
                ]}
              />
              <Text style={styles.legendLabel}>LEAVE</Text>
            </View>

            {/* Absent */}
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colorPalette.absent.dot },
                ]}
              />
              <Text style={styles.legendLabel}>ABSENT</Text>
            </View>

            {/* Office Holiday */}
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colorPalette.holiday.dot },
                ]}
              />
              <Text style={styles.legendLabel}>OFFICE HOLIDAY</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* 3. Selected Day Detail Overview Card */}
      <View
        style={[
          styles.dayDetailCard,
          {
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.dayDetailHeader}>
          <View style={styles.dayDetailTitleRow}>
            <Feather
              name="calendar"
              size={15}
              color={Brand.orange}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.dayDetailDateTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {selectedDateReadable}
            </Text>
          </View>

          {/* Status Badge */}
          <View
            style={[
              styles.statusPillBadge,
              selectedDayInfo.status === 'PRESENT' && {
                backgroundColor: colorPalette.present.bg,
                borderColor: colorPalette.present.border,
              },
              selectedDayInfo.status === 'LEAVE' && {
                backgroundColor: colorPalette.leave.bg,
                borderColor: colorPalette.leave.border,
              },
              selectedDayInfo.status === 'ABSENT' && {
                backgroundColor: colorPalette.absent.bg,
                borderColor: colorPalette.absent.border,
              },
              selectedDayInfo.status === 'OFFICE_HOLIDAY' && {
                backgroundColor: colorPalette.holiday.bg,
                borderColor: colorPalette.holiday.border,
              },
              selectedDayInfo.status === 'UPCOMING' && {
                backgroundColor: isDark ? '#334155' : '#f1f5f9',
                borderColor: isDark ? '#475569' : '#cbd5e1',
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                selectedDayInfo.status === 'PRESENT' && {
                  color: colorPalette.present.text,
                },
                selectedDayInfo.status === 'LEAVE' && {
                  color: colorPalette.leave.text,
                },
                selectedDayInfo.status === 'ABSENT' && {
                  color: colorPalette.absent.text,
                },
                selectedDayInfo.status === 'OFFICE_HOLIDAY' && {
                  color: colorPalette.holiday.text,
                },
                selectedDayInfo.status === 'UPCOMING' && {
                  color: isDark ? '#cbd5e1' : '#64748b',
                },
              ]}
            >
              {selectedDayInfo.statusLabel}
            </Text>
          </View>
        </View>

        {/* Content details depending on status */}
        {selectedDayInfo.status === 'PRESENT' && selectedDayInfo.record ? (
          <View style={styles.recordDetailContent}>
            <View style={styles.timeStatsRow}>
              <View style={styles.timeStatBox}>
                <Text style={styles.timeStatLabel}>CHECK-IN</Text>
                <Text
                  style={[
                    styles.timeStatVal,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {formatTimeDisplay(selectedDayInfo.record.checkInTime)}
                </Text>
              </View>

              <View style={styles.timeStatDivider} />

              <View style={styles.timeStatBox}>
                <Text style={styles.timeStatLabel}>CHECK-OUT</Text>
                <Text
                  style={[
                    styles.timeStatVal,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {formatTimeDisplay(selectedDayInfo.record.checkOutTime)}
                </Text>
              </View>

              <View style={styles.timeStatDivider} />

              <View style={styles.timeStatBox}>
                <Text style={styles.timeStatLabel}>WORKING HRS</Text>
                <Text
                  style={[
                    styles.timeStatVal,
                    { color: isDark ? '#34d399' : '#059669' },
                  ]}
                >
                  {formatMinutesToHours(
                    calculateMinutesDuration(
                      selectedDayInfo.record.checkInTime,
                      selectedDayInfo.record.checkOutTime,
                      selectedDayInfo.record.date
                    )
                  )}
                </Text>
              </View>
            </View>

            {onCardPress && (
              <TouchableOpacity
                style={[
                  styles.viewMoreDetailBtn,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.12)
                      : Brand.orangeBg,
                    borderColor: Brand.orange,
                  },
                ]}
                onPress={() => onCardPress(selectedDayInfo.record!)}
                activeOpacity={0.75}
              >
                <Text style={styles.viewMoreDetailBtnText}>
                  View Complete Punch Log & Telemetry
                </Text>
                <Feather name="arrow-right" size={13} color={Brand.orange} />
              </TouchableOpacity>
            )}
          </View>
        ) : selectedDayInfo.status === 'OFFICE_HOLIDAY' ? (
          <View style={styles.noticeDetailBox}>
            <Feather
              name="flag"
              size={16}
              color={colorPalette.holiday.text}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.noticeDetailText,
                { color: isDark ? '#cbd5e1' : '#334155' },
              ]}
            >
              {selectedDayInfo.statusDetail || 'Official Scheduled Holiday'}
            </Text>
          </View>
        ) : selectedDayInfo.status === 'LEAVE' ? (
          <View style={styles.noticeDetailBox}>
            <Feather
              name="calendar"
              size={16}
              color={colorPalette.leave.text}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.noticeDetailText,
                { color: isDark ? '#cbd5e1' : '#334155' },
              ]}
            >
              {selectedDayInfo.statusDetail || 'Leave Sanctioned'}
            </Text>
          </View>
        ) : selectedDayInfo.status === 'ABSENT' ? (
          <View style={styles.noticeDetailBox}>
            <Feather
              name="alert-circle"
              size={16}
              color={colorPalette.absent.text}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.noticeDetailText,
                { color: isDark ? '#cbd5e1' : '#334155' },
              ]}
            >
              {selectedDayInfo.statusDetail ||
                'No attendance punch was recorded on this business day.'}
            </Text>
          </View>
        ) : (
          <View style={styles.noticeDetailBox}>
            <Feather
              name="clock"
              size={16}
              color={isDark ? '#94a3b8' : '#64748b'}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.noticeDetailText,
                { color: isDark ? '#94a3b8' : '#64748b' },
              ]}
            >
              Upcoming scheduled workday.
            </Text>
          </View>
        )}
      </View>

      {/* 4. Month & Year Picker Modal */}
      <Modal
        visible={isMonthPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMonthPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setIsMonthPickerOpen(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.monthPickerCard,
              {
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
              },
            ]}
          >
            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <View>
                <Text
                  style={[
                    styles.modalTitleText,
                    { color: isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  Select Month & Year
                </Text>
                <Text
                  style={[
                    styles.modalSubtitleText,
                    { color: isDark ? '#94a3b8' : '#64748b' },
                  ]}
                >
                  View attendance and leave details
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setIsMonthPickerOpen(false)}
                style={[
                  styles.modalCloseBtn,
                  {
                    backgroundColor: isDark ? '#334155' : '#f1f5f9',
                  },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather
                  name="x"
                  size={18}
                  color={isDark ? '#cbd5e1' : '#475569'}
                />
              </TouchableOpacity>
            </View>

            {/* Year Selector */}
            <View
              style={[
                styles.yearSelectorRow,
                {
                  backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  borderColor: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0',
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => setPickerYear((y) => y - 1)}
                style={[
                  styles.yearNavBtn,
                  {
                    backgroundColor: isDark ? '#1e293b' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1',
                  },
                ]}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-left"
                  size={18}
                  color={isDark ? '#ffffff' : '#334155'}
                />
              </TouchableOpacity>

              <Text
                style={[
                  styles.yearDisplayText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {pickerYear}
              </Text>

              <TouchableOpacity
                onPress={() => setPickerYear((y) => y + 1)}
                style={[
                  styles.yearNavBtn,
                  {
                    backgroundColor: isDark ? '#1e293b' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#cbd5e1',
                  },
                ]}
                activeOpacity={0.7}
              >
                <Feather
                  name="chevron-right"
                  size={18}
                  color={isDark ? '#ffffff' : '#334155'}
                />
              </TouchableOpacity>
            </View>

            {/* 12 Months Grid */}
            <View style={styles.monthsGrid}>
              {SHORT_MONTHS.map((mShort, idx) => {
                const isSelected =
                  pickerYear === year && idx === month;
                const isRealCurrentMonth =
                  pickerYear === realYear && idx === realMonth;

                return (
                  <TouchableOpacity
                    key={`m-pick-${idx}`}
                    onPress={() => handleSelectMonth(idx)}
                    activeOpacity={0.7}
                    style={[
                      styles.monthGridItem,
                      {
                        backgroundColor: isSelected
                          ? Brand.orange
                          : isDark
                          ? '#0f172a'
                          : '#f8fafc',
                        borderColor: isSelected
                          ? Brand.orange
                          : isRealCurrentMonth
                          ? Brand.orange
                          : isDark
                          ? 'rgba(255,255,255,0.06)'
                          : '#e2e8f0',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.monthGridItemText,
                        {
                          color: isSelected
                            ? '#ffffff'
                            : isRealCurrentMonth
                            ? Brand.orange
                            : isDark
                            ? '#f1f5f9'
                            : '#1e293b',
                          fontWeight:
                            isSelected || isRealCurrentMonth ? '800' : '600',
                        },
                      ]}
                    >
                      {mShort}
                    </Text>
                    {isRealCurrentMonth && !isSelected && (
                      <View style={styles.currentMonthDot} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Modal Actions */}
            <View style={styles.modalFooterRow}>
              <TouchableOpacity
                onPress={handleJumpToCurrentMonth}
                style={[
                  styles.jumpTodayBtn,
                  {
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  },
                ]}
                activeOpacity={0.7}
              >
                <Feather name="rotate-ccw" size={14} color={Brand.orange} />
                <Text style={styles.jumpTodayBtnText}>Current Month</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsMonthPickerOpen(false)}
                style={styles.doneBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.doneBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 0,
    paddingTop: 4,
    paddingBottom: 32,
  },
  // Summary Metrics (Text Only)
  summaryTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 8,
    marginBottom: 10,
  },
  summaryTextItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  summaryTextDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  summaryTextLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  summaryTextValue: {
    fontSize: 13,
    fontWeight: '800',
  },

  // Calendar Container Card
  calendarContainerCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthTitlePressable: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 6,
  },
  monthTitleText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  monthChevronBadge: {
    marginLeft: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: primaryAlpha(0.12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekdaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  weekdayCol: {
    width: '14.285%',
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.285%',
    alignItems: 'center',
    marginBottom: 6,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedDayElevation: {
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  dayNumberText: {
    fontSize: 13,
  },
  dotContainer: {
    height: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  calendarDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  calendarDotEmpty: {
    width: 5,
    height: 5,
  },

  // Legend Row
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 14,
    paddingTop: 16,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.4,
  },

  // Day Detail Card
  dayDetailCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  dayDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dayDetailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  dayDetailDateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusPillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  recordDetailContent: {
    gap: 12,
  },
  timeStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  timeStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  timeStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  timeStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 4,
  },
  timeStatVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  viewMoreDetailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  viewMoreDetailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  noticeDetailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    borderRadius: 10,
  },
  noticeDetailText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },

  // Month & Year Picker Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  monthPickerCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 18,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitleText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  modalSubtitleText: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  yearNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearDisplayText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 18,
  },
  monthGridItem: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  monthGridItemText: {
    fontSize: 13,
  },
  currentMonthDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Brand.orange,
  },
  modalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  jumpTodayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  jumpTodayBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orange,
  },
  doneBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: Brand.orange,
  },
  doneBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
});
