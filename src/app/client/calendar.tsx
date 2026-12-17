import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Modal,
  PanResponder,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';
import { Brand, primaryAlpha } from '../../constants/theme';
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import { clientPortalService, ClientCalendarEvent } from '../../client';
import {
  ClientCalendarLayers,
  ClientCalendarView,
  DEFAULT_CLIENT_LAYERS,
  ClientCalendarLayersModal,
  ClientEventDetailModal,
  formatDateKey,
  formatTimeLabel,
  getClientEventStyle,
  isClientEventVisible,
  isSameDay,
} from '../../components/client/calendar';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const VIEW_OPTIONS: { key: ClientCalendarView; label: string }[] = [
  { key: 'MONTH', label: 'Month' },
  { key: 'WEEK', label: 'Week' },
  { key: 'DAY', label: 'Day' },
];

export default function ClientCalendarScreen() {
  const router = useRouter();
  const { apiUrl } = useAuth();
  const { isDark } = useTheme();
  const { onScroll: onTabBarScroll } = useTabBarScroll();

  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [view, setView] = useState<ClientCalendarView>('MONTH');
  const [layers, setLayers] = useState<ClientCalendarLayers>(DEFAULT_CLIENT_LAYERS);

  const [events, setEvents] = useState<ClientCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals matching AdminCalendarScreen
  const [layersModalOpen, setLayersModalOpen] = useState(false);
  const [viewDropdownOpen, setViewDropdownOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() => new Date().getFullYear());
  const [showYearGrid, setShowYearGrid] = useState(false);
  const [yearPageStart, setYearPageStart] = useState<number>(
    () => Math.floor(new Date().getFullYear() / 12) * 12
  );
  const [selectedEvent, setSelectedEvent] = useState<ClientCalendarEvent | null>(null);

  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedEvent) {
        setSelectedEvent(null);
        return true;
      }
      if (monthPickerOpen) {
        setMonthPickerOpen(false);
        return true;
      }
      if (viewDropdownOpen) {
        setViewDropdownOpen(false);
        return true;
      }
      if (layersModalOpen) {
        setLayersModalOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedEvent, monthPickerOpen, viewDropdownOpen, layersModalOpen]);

  const dateRange = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    if (view === 'MONTH') {
      const start = new Date(y, m, 1);
      start.setDate(start.getDate() - start.getDay());
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(start.getDate() + 41);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    }
    if (view === 'WEEK') {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - start.getDay());
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    }
    const start = new Date(currentDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(currentDate);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [currentDate, view]);

  const fetchEvents = useCallback(async () => {
    if (!apiUrl) return;
    try {
      const list = await clientPortalService.getCalendarEvents(
        apiUrl,
        dateRange.start,
        dateRange.end
      );
      setEvents(list);
    } catch (e) {
      console.warn('Client calendar fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, dateRange]);

  useEffect(() => {
    setLoading(true);
    fetchEvents();
  }, [fetchEvents]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchEvents();
    } finally {
      setRefreshing(false);
    }
  }, [fetchEvents]);

  const animateShift = useCallback(
    (direction: -1 | 1) => {
      hapticFeedback.selection();
      translateX.setValue(direction * 24);
      opacity.setValue(0.35);
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 90,
          friction: 11,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [translateX, opacity]
  );

  const stepDate = useCallback(
    (direction: -1 | 1) => {
      animateShift(direction);
      setCurrentDate((prev) => {
        const next = new Date(prev);
        if (view === 'MONTH') next.setMonth(next.getMonth() + direction);
        else if (view === 'WEEK') next.setDate(next.getDate() + direction * 7);
        else next.setDate(next.getDate() + direction);
        return next;
      });
    },
    [view, animateShift]
  );

  const goToday = useCallback(() => {
    hapticFeedback.selection();
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  }, []);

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

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 28 && Math.abs(gs.dy) < 20,
        onPanResponderRelease: (_, gs) => {
          if (gs.dx < -45) stepDate(1);
          else if (gs.dx > 45) stepDate(-1);
        },
      }),
    [stepDate]
  );

  const visibleEvents = useMemo(
    () => events.filter((e) => isClientEventVisible(e, layers)),
    [events, layers]
  );

  const eventsByDay = useMemo(() => {
    const map: Record<string, ClientCalendarEvent[]> = {};
    for (const evt of visibleEvents) {
      const key = formatDateKey(evt.start);
      if (!map[key]) map[key] = [];
      map[key].push(evt);
    }
    return map;
  }, [visibleEvents]);

  const monthCells = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const first = new Date(y, m, 1);
    const gridStart = new Date(y, m, 1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const selectedDayEvents = useMemo(() => {
    const target = view === 'DAY' ? currentDate : selectedDate;
    return eventsByDay[formatDateKey(target)] || [];
  }, [eventsByDay, selectedDate, currentDate, view]);

  const holidaysAndWeeklyOffs = useMemo(() => {
    return visibleEvents
      .filter((e) => {
        const t = (e.type || '').toUpperCase();
        const title = (e.title || '').toUpperCase();
        return (
          t.includes('HOLIDAY') ||
          t.includes('OPTIONAL') ||
          t.includes('WEEKEND') ||
          t.includes('WEEKLY_OFF') ||
          title.includes('WEEKLY OFF')
        );
      })
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [visibleEvents]);

  const today = new Date();
  const headerDateTitle =
    view === 'DAY'
      ? currentDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
      : currentDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });

  const activeViewLabel =
    VIEW_OPTIONS.find((opt) => opt.key === view)?.label || 'Month';
  const activeLayerCount = Object.values(layers).filter(Boolean).length;

  const surfaceBg = isDark ? '#141414' : '#ffffff';
  const screenBg = isDark ? '#0a0a0a' : '#f8fafc';
  const borderColor = isDark ? '#262626' : '#e2e8f0';
  const textColor = isDark ? '#ffffff' : '#0f172a';
  const mutedColor = isDark ? '#a3a3a3' : '#64748b';

  const renderAgendaRow = (evt: ClientCalendarEvent) => {
    const vis = getClientEventStyle(evt, isDark);
    return (
      <TouchableOpacity
        key={evt.id}
        style={[
          styles.agendaEventRow,
          { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc', borderColor },
        ]}
        activeOpacity={0.8}
        onPress={() => {
          hapticFeedback.selection();
          setSelectedEvent(evt);
        }}
      >
        <View style={[styles.agendaAccentBar, { backgroundColor: vis.accent }]} />
        <View style={styles.agendaEventMain}>
          <Text style={[styles.agendaEventTitle, { color: textColor }]} numberOfLines={1}>
            {evt.title}
          </Text>
          <Text style={[styles.agendaEventMeta, { color: mutedColor }]}>
            {evt.allDay ? 'All Day' : formatTimeLabel(evt.start)}
          </Text>
        </View>
        <View style={[styles.agendaTypePill, { backgroundColor: vis.chipBg }]}>
          <Text style={[styles.agendaTypeText, { color: vis.chipText }]}>
            {vis.label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: screenBg }]} edges={['top']}>
      {/* Top Navbar matching AdminCalendarScreen */}
      <View
        style={[
          styles.topNavbar,
          {
            backgroundColor: isDark ? '#0a0a0a' : '#ffffff',
            borderBottomColor: borderColor,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => {
            hapticFeedback.selection();
            if (router.canGoBack()) router.back();
            else router.replace('/client' as any);
          }}
          style={[
            styles.backBtn,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.78}
        >
          <Feather name="arrow-left" size={18} color={textColor} />
        </TouchableOpacity>

        <View style={styles.navCenter}>
          <Text style={[styles.navTitle, { color: textColor }]}>Calendar</Text>
        </View>

        <TouchableOpacity
          style={styles.layersTrigger}
          onPress={() => {
            hapticFeedback.selection();
            setLayersModalOpen(true);
          }}
          activeOpacity={0.75}
        >
          <Feather
            name="sliders"
            size={15}
            color={activeLayerCount < 4 ? Brand.orange : mutedColor}
          />
          <Text
            style={[
              styles.layersTriggerText,
              { color: activeLayerCount < 4 ? Brand.orange : mutedColor },
            ]}
          >
            Layers ({activeLayerCount}/4)
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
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
        {loading && events.length === 0 ? (
          <SkeletonLoader type="calendar" />
        ) : (
          /* Single Unified Calendar Card matching AdminCalendarScreen */
          <View
            style={[
              styles.unifiedCard,
              { backgroundColor: surfaceBg, borderColor },
            ]}
          >
            {/* Unified Header: December 2026 ▾   <  >  Month ▾ */}
            <View style={[styles.unifiedHeaderRow, { borderBottomColor: borderColor }]}>
              <TouchableOpacity
                style={styles.monthYearBtn}
                onPress={openMonthYearPicker}
                activeOpacity={0.75}
              >
                <Text style={[styles.monthHeading, { color: textColor }]} numberOfLines={1}>
                  {headerDateTitle}
                </Text>
                <Feather name="chevron-down" size={15} color={mutedColor} />
              </TouchableOpacity>

              <View style={styles.navControlsRight}>
                <TouchableOpacity
                  onPress={() => stepDate(-1)}
                  style={styles.inlineNavBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <Feather name="chevron-left" size={16} color={mutedColor} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => stepDate(1)}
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
                  <Text style={[styles.viewDropdownText, { color: textColor }]}>
                    {activeViewLabel}
                  </Text>
                  <Feather name="chevron-down" size={15} color={textColor} />
                </TouchableOpacity>
              </View>
            </View>

            {/* VIEW 1: MONTH GRID INSIDE SAME CARD */}
            {view === 'MONTH' && (
              <Animated.View
                {...panResponder.panHandlers}
                style={[styles.monthInnerWrap, { transform: [{ translateX }], opacity }]}
              >
                <View style={styles.weekdayRow}>
                  {WEEKDAYS.map((wd) => (
                    <Text key={wd} style={[styles.weekdayText, { color: mutedColor }]}>
                      {wd}
                    </Text>
                  ))}
                </View>

                <View style={styles.gridWrap}>
                  {monthCells.map((cell, idx) => {
                    const inMonth = cell.getMonth() === currentDate.getMonth();
                    const isToday = isSameDay(cell, today);
                    const isSelected = isSameDay(cell, selectedDate);
                    const dayEvents = eventsByDay[formatDateKey(cell)] || [];

                    return (
                      <TouchableOpacity
                        key={`${formatDateKey(cell)}-${idx}`}
                        style={[
                          styles.dayCell,
                          isSelected && {
                            backgroundColor: isDark
                              ? primaryAlpha(0.12)
                              : Brand.orangeBg,
                            borderColor: Brand.orange,
                          },
                          !isSelected &&
                          isToday && {
                            borderColor: isDark
                              ? 'rgba(249,115,22,0.5)'
                              : '#fdba74',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedDate(cell);
                        }}
                        activeOpacity={0.75}
                      >
                        <View
                          style={[
                            styles.dayNumWrap,
                            isToday && { backgroundColor: Brand.orange },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNum,
                              {
                                color: isToday
                                  ? '#ffffff'
                                  : inMonth
                                    ? textColor
                                    : isDark
                                      ? '#52525b'
                                      : '#cbd5e1',
                              },
                            ]}
                          >
                            {cell.getDate()}
                          </Text>
                        </View>
                        <View style={styles.dotsRow}>
                          {dayEvents.slice(0, 3).map((ev) => {
                            const vis = getClientEventStyle(ev, isDark);
                            return (
                              <View
                                key={ev.id}
                                style={[styles.evtDot, { backgroundColor: vis.accent }]}
                              />
                            );
                          })}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {/* VIEW 2: WEEK VIEW INSIDE SAME CARD */}
            {view === 'WEEK' && (
              <Animated.View
                {...panResponder.panHandlers}
                style={[styles.weekInnerWrap, { transform: [{ translateX }], opacity }]}
              >
                {weekDays.map((dayDate) => {
                  const isToday = isSameDay(dayDate, today);
                  const dayEvents = eventsByDay[formatDateKey(dayDate)] || [];
                  return (
                    <View
                      key={dayDate.toISOString()}
                      style={[styles.weekDayRow, { borderBottomColor: borderColor }]}
                    >
                      <View style={styles.weekDayHead}>
                        <Text
                          style={[
                            styles.weekDayLabel,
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
                      {dayEvents.length === 0 ? (
                        <Text style={[styles.weekEmptyText, { color: mutedColor }]}>
                          No events scheduled
                        </Text>
                      ) : (
                        <View style={{ gap: 6 }}>{dayEvents.map(renderAgendaRow)}</View>
                      )}
                    </View>
                  );
                })}
              </Animated.View>
            )}

            {/* VIEW 3: DAY VIEW INSIDE SAME CARD */}
            {view === 'DAY' && (
              <Animated.View
                {...panResponder.panHandlers}
                style={[styles.dayInnerWrap, { transform: [{ translateX }], opacity }]}
              >
                {selectedDayEvents.length === 0 ? (
                  <View style={styles.emptyDayBox}>
                    <Feather name="calendar" size={20} color={mutedColor} />
                    <Text style={[styles.emptyDayText, { color: mutedColor }]}>
                      No events scheduled on this day.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>{selectedDayEvents.map(renderAgendaRow)}</View>
                )}
              </Animated.View>
            )}
          </View>
        )}

        {/* Holidays & Weekly Offs Section Below Calendar */}
        {(!loading || events.length > 0) && (
          <View style={[styles.agendaCard, { backgroundColor: surfaceBg, borderColor }]}>
            <View style={styles.agendaHeadRow}>
              <View>
                <Text style={[styles.agendaKicker, { color: mutedColor }]}>
                  THIS PERIOD
                </Text>
                <Text style={[styles.agendaHeading, { color: textColor }]}>
                  Holidays &amp; Weekly Offs
                </Text>
              </View>
              <Text style={[styles.layersTriggerText, { color: mutedColor }]}>
                {holidaysAndWeeklyOffs.length}
              </Text>
            </View>

            {holidaysAndWeeklyOffs.length === 0 ? (
              <View
                style={[
                  styles.emptyDayBox,
                  { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc', borderColor },
                ]}
              >
                <Feather name="sun" size={18} color={mutedColor} />
                <Text style={[styles.emptyDayText, { color: mutedColor }]}>
                  No holidays or weekly offs in this period.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {holidaysAndWeeklyOffs.map((evt) => {
                  const vis = getClientEventStyle(evt, isDark);
                  const dateText = evt.start.toLocaleDateString('en-US', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  });
                  return (
                    <TouchableOpacity
                      key={evt.id}
                      style={[
                        styles.agendaEventRow,
                        { backgroundColor: isDark ? '#1a1a1a' : '#f8fafc', borderColor },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => {
                        hapticFeedback.selection();
                        setSelectedEvent(evt);
                      }}
                    >
                      <View style={[styles.agendaAccentBar, { backgroundColor: vis.accent }]} />
                      <View style={styles.agendaEventMain}>
                        <Text style={[styles.agendaEventTitle, { color: textColor }]} numberOfLines={1}>
                          {evt.title}
                        </Text>
                        <Text style={[styles.agendaEventMeta, { color: mutedColor }]}>
                          {dateText}
                        </Text>
                      </View>
                      <View style={[styles.agendaTypePill, { backgroundColor: vis.chipBg }]}>
                        <Text style={[styles.agendaTypeText, { color: vis.chipText }]}>
                          {vis.label}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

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
          <View style={[styles.dropdownCard, { backgroundColor: surfaceBg, borderColor }]}>
            {VIEW_OPTIONS.map((opt) => {
              const active = view === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.dropdownItem,
                    active && {
                      backgroundColor: isDark ? primaryAlpha(0.14) : Brand.orangeBg,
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
                  {active && <Feather name="check" size={16} color={Brand.orange} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Month & Year Picker Modal matching AdminCalendarScreen */}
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
            style={[styles.monthPickerCard, { backgroundColor: surfaceBg, borderColor }]}
          >
            <View style={[styles.monthPickerHeader, { borderBottomColor: borderColor }]}>
              <Text style={[styles.monthPickerTitle, { color: textColor }]}>
                Select Month & Year
              </Text>
              <View style={styles.monthPickerActions}>
                <TouchableOpacity
                  style={[
                    styles.pickerTodayBtn,
                    { backgroundColor: isDark ? primaryAlpha(0.16) : Brand.orangeBg },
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

            <View style={styles.yearSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.yearStepBtn,
                  { backgroundColor: isDark ? '#1e1e1e' : '#f1f5f9' },
                ]}
                onPress={() => {
                  hapticFeedback.selection();
                  if (showYearGrid) setYearPageStart((y) => y - 12);
                  else setPickerYear((y) => y - 1);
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
                        ? primaryAlpha(0.14)
                        : Brand.orangeBg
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
                  if (showYearGrid) setYearPageStart((y) => y + 12);
                  else setPickerYear((y) => y + 1);
                }}
              >
                <Feather name="chevron-right" size={16} color={textColor} />
              </TouchableOpacity>
            </View>

            {showYearGrid ? (
              <View style={styles.monthsGrid}>
                {Array.from({ length: 12 }, (_, i) => yearPageStart + i).map((yr) => {
                  const active = yr === pickerYear;
                  return (
                    <TouchableOpacity
                      key={yr}
                      style={[
                        styles.monthCell,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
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
                          styles.monthCellText,
                          { color: active ? '#ffffff' : textColor },
                        ]}
                      >
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.monthsGrid}>
                {SHORT_MONTHS.map((mLabel, mIdx) => {
                  const active =
                    pickerYear === currentDate.getFullYear() &&
                    mIdx === currentDate.getMonth();
                  return (
                    <TouchableOpacity
                      key={mLabel}
                      style={[
                        styles.monthCell,
                        {
                          backgroundColor: active
                            ? Brand.orange
                            : isDark
                              ? '#1a1a1a'
                              : '#f8fafc',
                          borderColor: active ? Brand.orange : borderColor,
                        },
                      ]}
                      onPress={() => handleSelectMonthYear(pickerYear, mIdx)}
                    >
                      <Text
                        style={[
                          styles.monthCellText,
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

      <ClientCalendarLayersModal
        visible={layersModalOpen}
        onClose={() => setLayersModalOpen(false)}
        layers={layers}
        onToggleLayer={(key) =>
          setLayers((prev) => ({ ...prev, [key]: !prev[key] }))
        }
      />

      <ClientEventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navTitle: { fontSize: 17, fontWeight: '800' },
  liveDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#10b981' },
  layersTrigger: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  layersTriggerText: { fontSize: 12.5, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, paddingTop: 26, paddingBottom: 110, gap: 12 },
  unifiedCard: {
    borderRadius: 18,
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
  },
  monthYearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  monthHeading: { fontSize: 17, fontWeight: '800' },
  navControlsRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineNavBtn: { padding: 4 },
  viewDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 6,
    paddingVertical: 4,
  },
  viewDropdownText: { fontSize: 14, fontWeight: '700' },
  monthInnerWrap: { padding: 10 },
  weekdayRow: { flexDirection: 'row', marginBottom: 6 },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  dayNumWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: { fontSize: 12.5, fontWeight: '700' },
  dotsRow: { flexDirection: 'row', gap: 3, height: 6 },
  evtDot: { width: 5, height: 5, borderRadius: 2.5 },
  weekInnerWrap: { paddingHorizontal: 14 },
  weekDayRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  weekDayHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekDayLabel: { fontSize: 14, fontWeight: '700' },
  todaySmallBadge: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  todaySmallBadgeText: { color: '#ffffff', fontSize: 9.5, fontWeight: '800' },
  weekEmptyText: { fontSize: 12.5 },
  dayInnerWrap: { padding: 14 },
  agendaCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  agendaHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  agendaKicker: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 },
  agendaHeading: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  todayPillBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  todayPillText: { fontSize: 12, fontWeight: '700', color: Brand.orange },
  emptyDayBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 22,
    alignItems: 'center',
    gap: 6,
  },
  emptyDayText: { fontSize: 13, fontWeight: '500' },
  agendaEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 10,
  },
  agendaAccentBar: { width: 4, height: 32, borderRadius: 2 },
  agendaEventMain: { flex: 1 },
  agendaEventTitle: { fontSize: 14, fontWeight: '700' },
  agendaEventMeta: { fontSize: 12, marginTop: 2 },
  agendaTypePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  agendaTypeText: { fontSize: 10.5, fontWeight: '700' },
  dropdownBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 115,
    paddingRight: 18,
  },
  dropdownCard: {
    width: 150,
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  dropdownItemText: { fontSize: 14, fontWeight: '700' },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 22,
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
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  monthPickerTitle: { fontSize: 16, fontWeight: '800' },
  monthPickerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerTodayBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  pickerTodayText: { fontSize: 12, fontWeight: '700', color: Brand.orange },
  pickerCloseIcon: { padding: 2 },
  yearSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  yearLabelText: { fontSize: 16, fontWeight: '800' },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthCell: {
    width: '31.2%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  monthCellText: { fontSize: 13.5, fontWeight: '700' },
});
