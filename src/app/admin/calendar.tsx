// Breadcrumb: bas_mobile/src/app/admin/calendar.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Modal,
  PanResponder,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { Brand } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  AdminCalendarEvent,
  AdminCalendarFilters,
  AdminCalendarView,
  CalendarClientOption,
  CalendarEmployeeOption,
  DEFAULT_CALENDAR_FILTERS,
  adminCalendarService,
  formatDateKey,
  formatHourLabel,
  formatTimeLabel,
  getClientDisplayName,
  getEmployeeDisplayName,
  getEventVisuals,
  isAllowedByFilters,
  isSameDay,
} from '../../components/admin/calendar';
import { AdminCalendarTargetModal } from '../../components/admin/calendar/AdminCalendarTargetModal';
import { AdminCalendarFiltersModal } from '../../components/admin/calendar/AdminCalendarFiltersModal';
import { AdminEventModal } from '../../components/admin/calendar/AdminEventModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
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
const VIEW_OPTIONS: { key: AdminCalendarView; label: string }[] = [
  { key: 'MONTH', label: 'Month' },
  { key: 'WEEK', label: 'Week' },
  { key: 'DAY', label: 'Day' },
];

export default function AdminCalendarScreen() {
  const router = useRouter();
  const { apiUrl, token } = useAuth();
  const { theme, isDark } = useTheme();

  // Calendar Navigation & View
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [view, setView] = useState<AdminCalendarView>('MONTH');

  // Target Selector ("Viewing Calendar For")
  const [selectorTab, setSelectorTab] = useState<'EMPLOYEE' | 'CLIENT'>('EMPLOYEE');
  const [targetUserId, setTargetUserId] = useState<string | null>(null);
  const [targetClientId, setTargetClientId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<CalendarEmployeeOption[]>([]);
  const [clients, setClients] = useState<CalendarClientOption[]>([]);

  // Filters & Data
  const [filters, setFilters] = useState<AdminCalendarFilters>(
    DEFAULT_CALENDAR_FILTERS
  );
  const [events, setEvents] = useState<AdminCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [viewDropdownOpen, setViewDropdownOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() =>
    new Date().getFullYear()
  );
  const [showYearGrid, setShowYearGrid] = useState(false);
  const [yearPageStart, setYearPageStart] = useState<number>(
    () => Math.floor(new Date().getFullYear() / 12) * 12
  );
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState<Date | null>(null);
  const [modalForceCreate, setModalForceCreate] = useState(false);
  const [modalInitialMode, setModalInitialMode] = useState<
    'DECISION' | 'VIEW' | 'CREATE' | undefined
  >(undefined);

  // Month swipe feedback animation
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const isFirstFetchRef = useRef(true);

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
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        handleBack();
        return true;
      });
      return () => sub.remove();
    }, [handleBack])
  );

  // Load employees & clients once on mount
  useEffect(() => {
    if (!apiUrl || !token) return;
    let active = true;

    Promise.all([
      adminCalendarService.getEmployees(apiUrl),
      adminCalendarService.getClients(apiUrl),
    ])
      .then(([empList, clientList]) => {
        if (!active) return;
        setEmployees(empList);
        setClients(clientList);
      })
      .catch((err) => {
        console.warn('AdminCalendar load targets error:', err);
      });

    return () => {
      active = false;
    };
  }, [apiUrl, token]);

  // Fetch calendar events for active month (±7 day buffer covers Month, Week across borders, and Day)
  const fetchEvents = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!apiUrl || !token) {
        setLoading(false);
        return;
      }

      if (opts?.refresh) setRefreshing(true);
      else if (opts?.silent) setSyncing(true);
      else setLoading(true);

      setErrorMsg(null);

      try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const start = new Date(year, month, 1, 0, 0, 0, 0);
        start.setDate(start.getDate() - 7);

        const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
        end.setDate(end.getDate() + 7);

        const list = await adminCalendarService.getCalendarEvents(
          apiUrl,
          start.toISOString(),
          end.toISOString(),
          targetUserId,
          targetClientId
        );

        setEvents(list);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to load calendar events.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSyncing(false);
      }
    },
    [apiUrl, token, currentDate, targetUserId, targetClientId]
  );

  useEffect(() => {
    const first = isFirstFetchRef.current;
    isFirstFetchRef.current = false;
    fetchEvents({ silent: !first });
  }, [fetchEvents]);

  // Selected target display name (matching AdminCalendarPage.tsx getSelectedName)
  const selectedTargetName = useMemo(() => {
    if (!targetUserId && !targetClientId) return 'My Calendar (Admin)';

    if (targetClientId) {
      const cli = clients.find((c) => c.id === targetClientId);
      if (cli) return getClientDisplayName(cli);
    }

    if (targetUserId) {
      const emp = employees.find(
        (e) => (e.userId || e.user?.id || e.id) === targetUserId
      );
      if (emp) return getEmployeeDisplayName(emp);
    }

    return 'Selected User';
  }, [targetUserId, targetClientId, clients, employees]);

  const disabledFilterCount = useMemo(() => {
    return Object.values(filters).filter((v) => v === false).length;
  }, [filters]);

  // Filtered events
  const visibleEvents = useMemo(
    () => events.filter((evt) => isAllowedByFilters(evt, filters)),
    [events, filters]
  );

  // Events indexed by YYYY-MM-DD
  const eventsByDateMap = useMemo(() => {
    const map = new Map<string, AdminCalendarEvent[]>();

    for (const evt of visibleEvents) {
      const cur = new Date(
        evt.start.getFullYear(),
        evt.start.getMonth(),
        evt.start.getDate()
      );
      const endLimit = new Date(
        evt.end.getFullYear(),
        evt.end.getMonth(),
        evt.end.getDate()
      );
      const limit = endLimit.getTime() >= cur.getTime() ? endLimit : cur;

      while (cur.getTime() <= limit.getTime()) {
        const key = formatDateKey(cur);
        const arr = map.get(key) || [];
        arr.push(evt);
        map.set(key, arr);
        cur.setDate(cur.getDate() + 1);
      }
    }

    return map;
  }, [visibleEvents]);

  const getDayEvents = useCallback(
    (d: Date) => eventsByDateMap.get(formatDateKey(d)) || [],
    [eventsByDateMap]
  );

  // Navigation matching CalendarHeader.tsx
  const handleNavigate = useCallback(
    (direction: 'next' | 'prev') => {
      hapticFeedback.selection();
      const step = direction === 'next' ? 1 : -1;

      setCurrentDate((prev) => {
        const next = new Date(prev);
        if (view === 'DAY') {
          next.setDate(next.getDate() + step);
          setSelectedDate(next);
        } else if (view === 'WEEK') {
          next.setDate(next.getDate() + step * 7);
          setSelectedDate(next);
        } else {
          next.setMonth(next.getMonth() + step);
          next.setDate(1);
          setSelectedDate(next);
        }
        return next;
      });
    },
    [view]
  );

  const switchMonthAnimated = useCallback(
    (direction: 'next' | 'prev') => {
      handleNavigate(direction);
      translateX.stopAnimation();
      opacity.stopAnimation();
      translateX.setValue(direction === 'next' ? 36 : -36);
      opacity.setValue(0.75);

      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          friction: 8,
          tension: 100,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 110,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    },
    [handleNavigate, translateX, opacity]
  );

  const monthPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          (Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3) ||
          (Math.abs(g.vx) > 0.25 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          translateX.setValue(g.dx * 0.3);
        },
        onPanResponderRelease: (_, g) => {
          if (g.vx < -0.25 || g.dx < -30) {
            switchMonthAnimated('next');
          } else if (g.vx > 0.25 || g.dx > 30) {
            switchMonthAnimated('prev');
          } else {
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
    [switchMonthAnimated, translateX]
  );

  const goToday = () => {
    hapticFeedback.selection();
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  // Month grid cells (Sun - Sat)
  const monthGridDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const startWeekday = firstDayOfMonth.getDay();

    const list: { date: Date; inMonth: boolean }[] = [];
    const prevLast = new Date(year, month, 0).getDate();

    for (let i = startWeekday - 1; i >= 0; i--) {
      list.push({
        date: new Date(year, month - 1, prevLast - i),
        inMonth: false,
      });
    }
    for (let d = 1; d <= totalDays; d++) {
      list.push({ date: new Date(year, month, d), inMonth: true });
    }
    const rem = (7 - (list.length % 7)) % 7;
    for (let i = 1; i <= rem; i++) {
      list.push({ date: new Date(year, month + 1, i), inMonth: false });
    }
    return list;
  }, [currentDate]);

  // Week days (Sun - Sat around currentDate)
  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const headerDateTitle = useMemo(() => {
    if (view === 'DAY') {
      return currentDate.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    return currentDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [currentDate, view]);

  const selectedDayEvents = useMemo(
    () => getDayEvents(selectedDate),
    [selectedDate, getDayEvents]
  );

  // DayView buckets
  const { dayAllDayEvents, dayTimedEvents } = useMemo(() => {
    const list = getDayEvents(currentDate);
    return {
      dayAllDayEvents: list.filter((e) => e.allDay),
      dayTimedEvents: list.filter((e) => !e.allDay),
    };
  }, [currentDate, getDayEvents]);

  // Modal Launchers matching AdminCalendarPage + AdminEventModal
  const openModalForDate = (
    d: Date,
    opts?: {
      forceCreate?: boolean;
      initialMode?: 'DECISION' | 'VIEW' | 'CREATE';
    }
  ) => {
    hapticFeedback.selection();
    setModalDate(new Date(d));
    setModalForceCreate(Boolean(opts?.forceCreate));
    setModalInitialMode(opts?.initialMode);
    setEventModalOpen(true);
  };

  const activeViewLabel = useMemo(
    () => VIEW_OPTIONS.find((opt) => opt.key === view)?.label || 'Month',
    [view]
  );

  const openMonthYearPicker = () => {
    hapticFeedback.selection();
    const y = currentDate.getFullYear();
    setPickerYear(y);
    setYearPageStart(Math.floor(y / 12) * 12);
    setShowYearGrid(false);
    setMonthPickerOpen(true);
  };

  const handleSelectMonthYear = (year: number, monthIndex: number) => {
    hapticFeedback.selection();
    const next = new Date(year, monthIndex, 1);
    setCurrentDate(next);
    setSelectedDate(next);
    setMonthPickerOpen(false);
  };

  const surfaceBg = isDark ? '#141414' : '#ffffff';
  const screenBg = isDark ? '#0a0a0a' : '#f8fafc';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';
  const isViewingCustomTarget = Boolean(targetUserId || targetClientId);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: screenBg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Navigation Bar */}
      <View
        style={[
          styles.topNavbar,
          { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderBottomColor: borderColor },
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

        <View style={styles.navCenter}>
          <Text style={[styles.navTitle, { color: textColor }]}>Calendar</Text>
          {syncing ? (
            <ActivityIndicator size="small" color={Brand.orange} />
          ) : null}
        </View>

        <View style={styles.navRightSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchEvents({ refresh: true })}
            colors={[Brand.orange]}
            tintColor={Brand.orange}
          />
        }
      >
        {/* Target Calendar Switcher (Clean Card) + Filter Action */}
        <View
          style={[
            styles.viewingCard,
            {
              backgroundColor: surfaceBg,
              borderColor: isViewingCustomTarget ? Brand.orange : borderColor,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.viewingTextTrigger}
            activeOpacity={0.75}
            onPress={() => {
              hapticFeedback.selection();
              setTargetModalOpen(true);
            }}
          >
            <Text style={[styles.viewingPrefix, { color: mutedColor }]}>
              Viewing:
            </Text>
            <Text
              style={[
                styles.viewingName,
                { color: isViewingCustomTarget ? Brand.orange : textColor },
              ]}
              numberOfLines={1}
            >
              {selectedTargetName}
            </Text>
            <Feather
              name="chevron-down"
              size={14}
              color={isViewingCustomTarget ? Brand.orange : mutedColor}
            />
          </TouchableOpacity>

          <View style={styles.viewingRightActions}>
            {isViewingCustomTarget && (
              <TouchableOpacity
                style={styles.clearInlineBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  hapticFeedback.selection();
                  setTargetUserId(null);
                  setTargetClientId(null);
                }}
              >
                <Feather name="x" size={14} color={Brand.orange} />
              </TouchableOpacity>
            )}

            <View
              style={[styles.viewingDivider, { backgroundColor: borderColor }]}
            />

            <TouchableOpacity
              style={styles.filterInlineBtn}
              onPress={() => {
                hapticFeedback.selection();
                setFiltersModalOpen(true);
              }}
              activeOpacity={0.75}
            >
              <Feather
                name="sliders"
                size={14}
                color={disabledFilterCount > 0 ? Brand.orange : mutedColor}
              />
              <Text
                style={[
                  styles.filterInlineText,
                  {
                    color: disabledFilterCount > 0 ? Brand.orange : mutedColor,
                  },
                ]}
              >
                Filters{disabledFilterCount > 0 ? ` (${disabledFilterCount})` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Error State Banner */}
        {errorMsg ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#fecaca',
              },
            ]}
          >
            <Feather name="alert-circle" size={16} color="#ef4444" />
            <Text style={[styles.errorText, { color: '#ef4444' }]}>
              {errorMsg}
            </Text>
            <TouchableOpacity onPress={() => fetchEvents()}>
              <Text style={styles.retryLink}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Initial Skeleton */}
        {loading && events.length === 0 ? (
          <View style={styles.skeletonWrap}>
            <SkeletonLoader type="calendar" />
          </View>
        ) : null}

        {/* Single Unified Calendar Card (Month/Year Selector + View Dropdown + Active View Grid) */}
        {(!loading || events.length > 0) && (
          <View
            style={[
              styles.unifiedCard,
              { backgroundColor: surfaceBg, borderColor },
            ]}
          >
            {/* Unified Card Header (December 2026 clickable + arrows + Month/Week/Day Dropdown) */}
            <View
              style={[
                styles.unifiedHeaderRow,
                { borderBottomColor: borderColor },
              ]}
            >
              <TouchableOpacity
                style={styles.monthYearBtn}
                onPress={openMonthYearPicker}
                activeOpacity={0.75}
              >
                <Text
                  style={[styles.monthHeading, { color: textColor }]}
                  numberOfLines={1}
                >
                  {headerDateTitle}
                </Text>
                <Feather name="chevron-down" size={15} color={mutedColor} />
              </TouchableOpacity>

              <View style={styles.navControlsRight}>
                <TouchableOpacity
                  onPress={() => handleNavigate('prev')}
                  style={styles.inlineNavBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <Feather name="chevron-left" size={16} color={mutedColor} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleNavigate('next')}
                  style={styles.inlineNavBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <Feather name="chevron-right" size={16} color={mutedColor} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.viewDropdownTrigger}
                  onPress={() => {
                    hapticFeedback.selection();
                    setViewDropdownOpen(true);
                  }}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[styles.viewDropdownText, { color: textColor }]}
                  >
                    {activeViewLabel}
                  </Text>
                  <Feather name="chevron-down" size={15} color={textColor} />
                </TouchableOpacity>
              </View>
            </View>

            {/* VIEW 1: MONTH GRID INSIDE SAME CARD */}
            {view === 'MONTH' && (
              <Animated.View
                {...monthPanResponder.panHandlers}
                style={[
                  styles.monthInnerWrap,
                  {
                    transform: [{ translateX }],
                    opacity,
                  },
                ]}
              >
                {/* Weekday Header */}
                <View style={styles.weekdayRow}>
                  {WEEKDAYS.map((wd) => (
                    <Text
                      key={wd}
                      style={[styles.weekdayText, { color: mutedColor }]}
                    >
                      {wd}
                    </Text>
                  ))}
                </View>

                {/* 7-column Grid */}
                <View style={styles.gridWrap}>
                  {monthGridDays.map((cell, idx) => {
                    const isToday = isSameDay(cell.date, new Date());
                    const isSelected = isSameDay(cell.date, selectedDate);
                    const dayEvents = getDayEvents(cell.date);

                    return (
                      <TouchableOpacity
                        key={`${formatDateKey(cell.date)}-${idx}`}
                        style={[
                          styles.dayCell,
                          isSelected && {
                            backgroundColor: isDark
                              ? 'rgba(249,115,22,0.12)'
                              : '#fff7ed',
                            borderColor: Brand.orange,
                          },
                        ]}
                        activeOpacity={0.75}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedDate(cell.date);
                          if (!cell.inMonth) {
                            setCurrentDate(
                              new Date(
                                cell.date.getFullYear(),
                                cell.date.getMonth(),
                                1
                              )
                            );
                          }
                        }}
                      >
                        <View
                          style={[
                            styles.dayNumCircle,
                            isSelected && { backgroundColor: Brand.orange },
                            !isSelected &&
                              isToday && {
                                borderWidth: 1.5,
                                borderColor: Brand.orange,
                              },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNumText,
                              {
                                color: isSelected
                                  ? '#ffffff'
                                  : isToday
                                    ? Brand.orange
                                    : cell.inMonth
                                      ? textColor
                                      : mutedColor,
                                opacity: cell.inMonth || isSelected ? 1 : 0.45,
                              },
                            ]}
                          >
                            {cell.date.getDate()}
                          </Text>
                        </View>

                        <View style={styles.dotsRow}>
                          {dayEvents.slice(0, 3).map((evt) => {
                            const visuals = getEventVisuals(evt, isDark);
                            return (
                              <View
                                key={evt.id}
                                style={[
                                  styles.eventDot,
                                  { backgroundColor: visuals.accent },
                                ]}
                              />
                            );
                          })}
                          {dayEvents.length > 3 && (
                            <Text style={styles.moreDotsText}>+</Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {/* VIEW 2: WEEK STRIP INSIDE SAME CARD */}
            {view === 'WEEK' && (
              <View style={styles.weekStripInner}>
                {weekDays.map((d) => {
                  const isToday = isSameDay(d, new Date());
                  const isSelected = isSameDay(d, selectedDate);
                  const count = getDayEvents(d).length;

                  return (
                    <TouchableOpacity
                      key={formatDateKey(d)}
                      style={[
                        styles.weekDayPill,
                        isSelected && { backgroundColor: Brand.orange },
                        !isSelected &&
                          isToday && {
                            borderColor: Brand.orange,
                            borderWidth: 1,
                          },
                      ]}
                      onPress={() => {
                        hapticFeedback.selection();
                        setSelectedDate(d);
                        setCurrentDate(d);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.weekDayName,
                          { color: isSelected ? '#ffffff' : mutedColor },
                        ]}
                      >
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </Text>
                      <Text
                        style={[
                          styles.weekDayNum,
                          {
                            color: isSelected
                              ? '#ffffff'
                              : isToday
                                ? Brand.orange
                                : textColor,
                          },
                        ]}
                      >
                        {d.getDate()}
                      </Text>
                      <View
                        style={[
                          styles.weekDayCountDot,
                          {
                            backgroundColor:
                              count > 0
                                ? isSelected
                                  ? '#ffffff'
                                  : Brand.orange
                                : 'transparent',
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* VIEW 3: DAY BANNER & TIMELINE INSIDE SAME CARD */}
            {view === 'DAY' && (
              <View>
                <View
                  style={[
                    styles.dayBanner,
                    {
                      borderBottomColor: borderColor,
                      backgroundColor: isDark ? '#191919' : '#f8fafc',
                    },
                  ]}
                >
                  <Text style={[styles.dayBannerWeekday, { color: textColor }]}>
                    {currentDate.toLocaleDateString('en-US', { weekday: 'long' })}
                  </Text>
                  <Text style={[styles.dayBannerFullDate, { color: mutedColor }]}>
                    {currentDate.toLocaleDateString('en-US', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </Text>
                </View>

                {dayAllDayEvents.length > 0 && (
                  <View
                    style={[
                      styles.allDayWrap,
                      { borderBottomColor: borderColor },
                    ]}
                  >
                    <View style={styles.allDayHead}>
                      <Text style={[styles.allDayKicker, { color: mutedColor }]}>
                        ALL DAY
                      </Text>
                      <Text style={[styles.allDayKicker, { color: mutedColor }]}>
                        {dayAllDayEvents.length}
                      </Text>
                    </View>
                    <View style={styles.allDayStack}>
                      {dayAllDayEvents.map((evt) => {
                        const visuals = getEventVisuals(evt, isDark);
                        return (
                          <TouchableOpacity
                            key={evt.id}
                            style={[
                              styles.allDayItem,
                              {
                                backgroundColor: visuals.chipBg,
                                borderColor: visuals.accent,
                              },
                            ]}
                            onPress={() =>
                              openModalForDate(currentDate, {
                                initialMode: 'VIEW',
                              })
                            }
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.allDayTitle,
                                { color: visuals.chipText },
                              ]}
                              numberOfLines={1}
                            >
                              {evt.title}
                            </Text>
                            <View
                              style={[
                                styles.allDayBadge,
                                { backgroundColor: visuals.badgeBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.allDayBadgeText,
                                  { color: visuals.chipText },
                                ]}
                              >
                                {visuals.label}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                <View style={styles.hoursContainer}>
                  {HOURS_24.map((hour) => {
                    const hourEvents = dayTimedEvents.filter(
                      (e) => e.start.getHours() === hour
                    );
                    const slotDate = new Date(currentDate);
                    slotDate.setHours(hour, 0, 0, 0);

                    return (
                      <View key={hour} style={styles.hourRow}>
                        <TouchableOpacity
                          style={styles.hourLabelCol}
                          activeOpacity={0.7}
                          onPress={() =>
                            openModalForDate(slotDate, { forceCreate: true })
                          }
                        >
                          <Text style={[styles.hourLabel, { color: mutedColor }]}>
                            {formatHourLabel(hour)}
                          </Text>
                        </TouchableOpacity>

                        <View
                          style={[
                            styles.hourSlotCol,
                            { borderTopColor: borderColor },
                          ]}
                        >
                          {hourEvents.length > 0 ? (
                            <View style={styles.hourEventsStack}>
                              {hourEvents.map((evt) => {
                                const visuals = getEventVisuals(evt, isDark);
                                return (
                                  <TouchableOpacity
                                    key={evt.id}
                                    style={[
                                      styles.hourEventCard,
                                      {
                                        backgroundColor: visuals.chipBg,
                                        borderLeftColor: visuals.accent,
                                      },
                                    ]}
                                    onPress={() =>
                                      openModalForDate(currentDate, {
                                        initialMode: 'VIEW',
                                      })
                                    }
                                    activeOpacity={0.85}
                                  >
                                    <View style={styles.hourEventInfo}>
                                      <Text
                                        style={[
                                          styles.hourEventTitle,
                                          { color: visuals.chipText },
                                        ]}
                                        numberOfLines={1}
                                      >
                                        {evt.title}
                                      </Text>
                                      <Text
                                        style={[
                                          styles.hourEventTime,
                                          { color: visuals.chipText },
                                        ]}
                                      >
                                        {formatTimeLabel(evt.start)}
                                      </Text>
                                    </View>
                                    <View
                                      style={[
                                        styles.hourTypeBadge,
                                        { backgroundColor: visuals.badgeBg },
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.hourTypeBadgeText,
                                          { color: visuals.chipText },
                                        ]}
                                      >
                                        {visuals.label}
                                      </Text>
                                    </View>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.emptySlotTouch}
                              activeOpacity={0.7}
                              onPress={() =>
                                openModalForDate(slotDate, { forceCreate: true })
                              }
                            >
                              <Text
                                style={[
                                  styles.tapSlotHint,
                                  { color: isDark ? '#333333' : '#cbd5e1' },
                                ]}
                              >
                                Tap to add event
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        )}

        {/* Selected Day Agenda Card (Month View) */}
        {(!loading || events.length > 0) && view === 'MONTH' && (
          <View
            style={[
              styles.agendaCard,
              { backgroundColor: surfaceBg, borderColor },
            ]}
          >
            <View style={styles.agendaHeadRow}>
              <View>
                <Text style={[styles.agendaKicker, { color: mutedColor }]}>
                  SELECTED DAY
                </Text>
                <Text style={[styles.agendaHeading, { color: textColor }]}>
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.manageDayBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(249,115,22,0.16)'
                      : '#fff7ed',
                  },
                ]}
                onPress={() => openModalForDate(selectedDate)}
                activeOpacity={0.8}
              >
                <Feather
                  name={selectedDayEvents.length > 0 ? 'layers' : 'plus'}
                  size={13}
                  color={Brand.orange}
                />
                <Text style={styles.manageDayText}>
                  {selectedDayEvents.length > 0 ? 'Manage' : 'Add Event'}
                </Text>
              </TouchableOpacity>
            </View>

            {selectedDayEvents.length === 0 ? (
              <TouchableOpacity
                style={[
                  styles.emptyDayBox,
                  {
                    backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                    borderColor,
                  },
                ]}
                onPress={() =>
                  openModalForDate(selectedDate, { forceCreate: true })
                }
                activeOpacity={0.8}
              >
                <Feather name="calendar" size={18} color={mutedColor} />
                <Text style={[styles.emptyDayText, { color: mutedColor }]}>
                  No events on this day. Tap to create one.
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.dayEventsList}>
                {selectedDayEvents.map((evt) => {
                  const visuals = getEventVisuals(evt, isDark);
                  return (
                    <TouchableOpacity
                      key={evt.id}
                      style={[
                        styles.agendaEventRow,
                        {
                          backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                          borderColor,
                        },
                      ]}
                      activeOpacity={0.8}
                      onPress={() =>
                        openModalForDate(selectedDate, { initialMode: 'VIEW' })
                      }
                    >
                      <View
                        style={[
                          styles.agendaAccentBar,
                          { backgroundColor: visuals.accent },
                        ]}
                      />
                      <View style={styles.agendaEventMain}>
                        <Text
                          style={[styles.agendaEventTitle, { color: textColor }]}
                          numberOfLines={1}
                        >
                          {evt.title}
                        </Text>
                        <Text
                          style={[styles.agendaEventMeta, { color: mutedColor }]}
                        >
                          {evt.allDay
                            ? 'All Day'
                            : formatTimeLabel(evt.start)}
                          {evt.meta?.memoNo ? ` • Memo ${evt.meta.memoNo}` : ''}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.agendaTypePill,
                          { backgroundColor: visuals.chipBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.agendaTypeText,
                            { color: visuals.chipText },
                          ]}
                        >
                          {visuals.label}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Week Days Agenda List (Week View) */}
        {(!loading || events.length > 0) && view === 'WEEK' && (
          <View style={styles.weekWrap}>
            {weekDays.map((dayDate) => {
              const dayEvents = getDayEvents(dayDate);
              const isToday = isSameDay(dayDate, new Date());
              const isSelected = isSameDay(dayDate, selectedDate);

              return (
                <View
                  key={formatDateKey(dayDate)}
                  style={[
                    styles.weekDayCard,
                    {
                      backgroundColor: surfaceBg,
                      borderColor: isSelected ? Brand.orange : borderColor,
                    },
                  ]}
                >
                  <View style={styles.weekCardHead}>
                    <View style={styles.weekCardTitleRow}>
                      <Text
                        style={[
                          styles.weekCardTitle,
                          { color: isToday ? Brand.orange : textColor },
                        ]}
                      >
                        {dayDate.toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </Text>
                      {isToday && (
                        <View style={styles.todaySmallBadge}>
                          <Text style={styles.todaySmallBadgeText}>TODAY</Text>
                        </View>
                      )}
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.weekAddBtn,
                        { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                      ]}
                      onPress={() => openModalForDate(dayDate)}
                    >
                      <Feather name="plus" size={14} color={Brand.orange} />
                    </TouchableOpacity>
                  </View>

                  {dayEvents.length === 0 ? (
                    <Text style={[styles.weekEmptyText, { color: mutedColor }]}>
                      No events scheduled
                    </Text>
                  ) : (
                    <View style={styles.weekEventsStack}>
                      {dayEvents.map((evt) => {
                        const visuals = getEventVisuals(evt, isDark);
                        return (
                          <TouchableOpacity
                            key={evt.id}
                            style={[
                              styles.weekEventChip,
                              {
                                backgroundColor: visuals.chipBg,
                                borderLeftColor: visuals.accent,
                              },
                            ]}
                            onPress={() =>
                              openModalForDate(dayDate, { initialMode: 'VIEW' })
                            }
                            activeOpacity={0.8}
                          >
                            <View style={styles.weekEventMain}>
                              <Text
                                style={[
                                  styles.weekEventTitle,
                                  { color: visuals.chipText },
                                ]}
                                numberOfLines={1}
                              >
                                {evt.title}
                              </Text>
                              <Text
                                style={[
                                  styles.weekEventSub,
                                  { color: visuals.chipText },
                                ]}
                              >
                                {evt.allDay
                                  ? 'All Day'
                                  : formatTimeLabel(evt.start)}{' '}
                                • {visuals.label}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom-center Create Event CTA matching portal CalendarSidebar & mobile Admin FAB pattern */}
      <View style={styles.fabContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.fabBtn}
          activeOpacity={0.88}
          onPress={() =>
            openModalForDate(selectedDate, { forceCreate: true })
          }
        >
          <Feather name="plus" size={17} color="#ffffff" />
          <Text style={styles.fabText}>Create Event</Text>
        </TouchableOpacity>
      </View>

      {/* Target Calendar Selector Modal */}
      <AdminCalendarTargetModal
        visible={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        selectorTab={selectorTab}
        onChangeSelectorTab={(nextTab) => {
          setSelectorTab(nextTab);
          setTargetUserId(null);
          setTargetClientId(null);
        }}
        targetUserId={targetUserId}
        targetClientId={targetClientId}
        employees={employees}
        clients={clients}
        onSelectSelf={() => {
          setTargetUserId(null);
          setTargetClientId(null);
        }}
        onSelectEmployee={(emp) => {
          setTargetUserId(emp.userId || emp.user?.id || emp.id);
          setTargetClientId(null);
        }}
        onSelectClient={(cli) => {
          setTargetUserId(cli.userId || cli.user?.id || cli.id);
          setTargetClientId(cli.id);
        }}
      />

      {/* Filter & Upcoming Modal */}
      <AdminCalendarFiltersModal
        visible={filtersModalOpen}
        onClose={() => setFiltersModalOpen(false)}
        filters={filters}
        onChangeFilters={setFilters}
        events={events}
        onSelectUpcomingEvent={(evt) => {
          setCurrentDate(new Date(evt.start));
          setSelectedDate(new Date(evt.start));
          openModalForDate(evt.start, { initialMode: 'VIEW' });
        }}
      />

      {/* Admin Event Modal (Decision / View / Create) */}
      <AdminEventModal
        visible={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        date={modalDate || selectedDate}
        events={visibleEvents}
        employees={employees}
        clients={clients}
        apiUrl={apiUrl || ''}
        forceCreateMode={modalForceCreate}
        initialViewMode={modalInitialMode}
        onSaved={() => fetchEvents({ silent: true })}
        onDeleted={(id) =>
          setEvents((prev) => prev.filter((item) => item.id !== id))
        }
      />

      {/* View Mode Dropdown Modal (Month / Week / Day) */}
      <Modal
        visible={viewDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setViewDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.dropdownBackdrop}
          activeOpacity={1}
          onPress={() => setViewDropdownOpen(false)}
        >
          <View
            style={[
              styles.dropdownCard,
              { backgroundColor: surfaceBg, borderColor },
            ]}
          >
            {VIEW_OPTIONS.map((opt) => {
              const active = view === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.dropdownItem,
                    active && {
                      backgroundColor: isDark
                        ? 'rgba(249,115,22,0.14)'
                        : '#fff7ed',
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hapticFeedback.selection();
                    setView(opt.key);
                    setViewDropdownOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      { color: active ? Brand.orange : textColor },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {active && (
                    <Feather name="check" size={16} color={Brand.orange} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Month & Year Picker Modal */}
      <Modal
        visible={monthPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.pickerBackdrop}
          activeOpacity={1}
          onPress={() => setMonthPickerOpen(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.monthPickerCard,
              { backgroundColor: surfaceBg, borderColor },
            ]}
          >
            {/* Header Row */}
            <View
              style={[
                styles.monthPickerHeader,
                { borderBottomColor: borderColor },
              ]}
            >
              <Text style={[styles.monthPickerTitle, { color: textColor }]}>
                Select Month & Year
              </Text>

              <View style={styles.monthPickerActions}>
                <TouchableOpacity
                  style={[
                    styles.pickerTodayBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(249,115,22,0.16)'
                        : '#fff7ed',
                    },
                  ]}
                  onPress={() => {
                    goToday();
                    setMonthPickerOpen(false);
                  }}
                >
                  <Text style={styles.pickerTodayText}>Today</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setMonthPickerOpen(false)}
                  style={styles.pickerCloseIcon}
                >
                  <Feather name="x" size={18} color={mutedColor} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Year Switcher Row */}
            <View style={styles.yearSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.yearStepBtn,
                  { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  if (showYearGrid) {
                    setYearPageStart((y) => y - 12);
                  } else {
                    setPickerYear((y) => y - 1);
                  }
                }}
              >
                <Feather name="chevron-left" size={16} color={textColor} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.yearLabelPill,
                  {
                    backgroundColor: showYearGrid
                      ? isDark
                        ? 'rgba(249,115,22,0.14)'
                        : '#fff7ed'
                      : 'transparent',
                  },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  setShowYearGrid((prev) => !prev);
                }}
              >
                <Text
                  style={[
                    styles.yearLabelText,
                    { color: showYearGrid ? Brand.orange : textColor },
                  ]}
                >
                  {showYearGrid
                    ? `${yearPageStart} – ${yearPageStart + 11}`
                    : pickerYear}
                </Text>
                <Feather
                  name={showYearGrid ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={showYearGrid ? Brand.orange : mutedColor}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.yearStepBtn,
                  { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  if (showYearGrid) {
                    setYearPageStart((y) => y + 12);
                  } else {
                    setPickerYear((y) => y + 1);
                  }
                }}
              >
                <Feather name="chevron-right" size={16} color={textColor} />
              </TouchableOpacity>
            </View>

            {/* Year Grid OR 12-Month Grid */}
            {showYearGrid ? (
              <View style={styles.monthGrid}>
                {Array.from({ length: 12 }, (_, i) => yearPageStart + i).map(
                  (yr) => {
                    const active = yr === pickerYear;
                    return (
                      <TouchableOpacity
                        key={yr}
                        style={[
                          styles.monthGridCell,
                          {
                            backgroundColor: active
                              ? Brand.orange
                              : isDark
                                ? '#1c1c1c'
                                : '#f8fafc',
                            borderColor: active ? Brand.orange : borderColor,
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setPickerYear(yr);
                          setShowYearGrid(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.monthGridText,
                            { color: active ? '#ffffff' : textColor },
                          ]}
                        >
                          {yr}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>
            ) : (
              <View style={styles.monthGrid}>
                {SHORT_MONTHS.map((mLabel, mIdx) => {
                  const active =
                    currentDate.getFullYear() === pickerYear &&
                    currentDate.getMonth() === mIdx;
                  return (
                    <TouchableOpacity
                      key={mLabel}
                      style={[
                        styles.monthGridCell,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1c1c1c'
                              : '#f8fafc',
                          borderColor: active ? Brand.orange : borderColor,
                        },
                      ]}
                      onPress={() => handleSelectMonthYear(pickerYear, mIdx)}
                    >
                      <Text
                        style={[
                          styles.monthGridText,
                          { color: active ? '#ffffff' : textColor },
                        ]}
                      >
                        {mLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topNavbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backBtnText: { fontSize: 13.5, fontWeight: '600' },
  navCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navTitle: { fontSize: 16.5, fontWeight: '800', letterSpacing: -0.2 },
  navRightSpacer: { width: 56 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 96,
    gap: 12,
  },
  viewingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  viewingTextTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  viewingPrefix: {
    fontSize: 13,
    fontWeight: '600',
  },
  viewingName: {
    fontSize: 13.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  viewingRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  viewingDivider: {
    width: 1,
    height: 16,
  },
  clearInlineBtn: {
    padding: 2,
  },
  filterInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  filterInlineText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  unifiedCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  unifiedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  monthYearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  monthHeading: {
    fontSize: 16,
    fontWeight: '800',
  },
  navControlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 6,
    paddingVertical: 4,
  },
  viewDropdownText: {
    fontSize: 14,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  retryLink: { fontSize: 12.5, fontWeight: '800', color: Brand.orange },
  skeletonWrap: { paddingVertical: 8 },
  monthInnerWrap: {
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    minHeight: 52,
  },
  dayNumCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumText: { fontSize: 13, fontWeight: '700' },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    marginTop: 4,
    height: 8,
  },
  eventDot: { width: 5, height: 5, borderRadius: 2.5 },
  moreDotsText: { fontSize: 8, fontWeight: '800', color: Brand.orange },
  agendaCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  agendaHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  agendaKicker: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.9 },
  agendaHeading: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  manageDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  manageDayText: { fontSize: 12, fontWeight: '800', color: Brand.orange },
  emptyDayBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyDayText: { fontSize: 12.5, fontWeight: '600' },
  dayEventsList: { gap: 8 },
  agendaEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  agendaAccentBar: { width: 4, height: 30, borderRadius: 2 },
  agendaEventMain: { flex: 1 },
  agendaEventTitle: { fontSize: 13.5, fontWeight: '700' },
  agendaEventMeta: { fontSize: 11.5, fontWeight: '500', marginTop: 2 },
  agendaTypePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  agendaTypeText: { fontSize: 10, fontWeight: '800' },
  weekWrap: { gap: 10 },
  weekStripInner: {
    flexDirection: 'row',
    padding: 8,
    gap: 4,
  },
  weekDayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 11,
    gap: 3,
  },
  weekDayName: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  weekDayNum: { fontSize: 14, fontWeight: '800' },
  weekDayCountDot: { width: 5, height: 5, borderRadius: 2.5 },
  weekDayCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  weekCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekCardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekCardTitle: { fontSize: 13.5, fontWeight: '800' },
  todaySmallBadge: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  todaySmallBadgeText: { color: '#ffffff', fontSize: 9, fontWeight: '900' },
  weekAddBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekEmptyText: { fontSize: 12, fontStyle: 'italic' },
  weekEventsStack: { gap: 6 },
  weekEventChip: {
    borderLeftWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  weekEventMain: { gap: 2 },
  weekEventTitle: { fontSize: 12.5, fontWeight: '800' },
  weekEventSub: { fontSize: 11, fontWeight: '600', opacity: 0.9 },
  dayBanner: {
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  dayBannerWeekday: { fontSize: 18, fontWeight: '800' },
  dayBannerFullDate: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  allDayWrap: {
    padding: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  allDayHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  allDayKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  allDayStack: { gap: 6 },
  allDayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    gap: 8,
  },
  allDayTitle: { flex: 1, fontSize: 13, fontWeight: '800' },
  allDayBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  allDayBadgeText: { fontSize: 10, fontWeight: '800' },
  hoursContainer: { paddingHorizontal: 10, paddingVertical: 8 },
  hourRow: {
    flexDirection: 'row',
    minHeight: 56,
  },
  hourLabelCol: {
    width: 52,
    paddingRight: 8,
    paddingTop: 6,
    alignItems: 'flex-end',
  },
  hourLabel: { fontSize: 10.5, fontWeight: '700' },
  hourSlotCol: {
    flex: 1,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingLeft: 10,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  hourEventsStack: { gap: 6 },
  hourEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  hourEventInfo: { flex: 1 },
  hourEventTitle: { fontSize: 12.5, fontWeight: '800' },
  hourEventTime: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  hourTypeBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7 },
  hourTypeBadgeText: { fontSize: 10, fontWeight: '800' },
  emptySlotTouch: { flex: 1, justifyContent: 'center', minHeight: 40 },
  tapSlotHint: { fontSize: 10.5, fontWeight: '500' },
  fabContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 22,
    alignItems: 'center',
  },
  fabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Brand.orange,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 28,
    shadowColor: Brand.orange,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 6,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  dropdownBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
    alignItems: 'flex-end',
    paddingTop: 158,
    paddingRight: 20,
  },
  dropdownCard: {
    width: 155,
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  dropdownItemText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  monthPickerCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  monthPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  monthPickerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  monthPickerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerTodayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pickerTodayText: {
    fontSize: 12,
    fontWeight: '800',
    color: Brand.orange,
  },
  pickerCloseIcon: {
    padding: 4,
  },
  yearSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  yearStepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  yearLabelText: {
    fontSize: 16,
    fontWeight: '800',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthGridCell: {
    width: '31.4%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGridText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
