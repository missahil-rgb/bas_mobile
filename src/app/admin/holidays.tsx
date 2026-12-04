// Breadcrumb: bas_mobile/src/app/admin/holidays.tsx

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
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
  TextInput,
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
import { SkeletonLoader } from '../../components/common';
import { hapticFeedback } from '../../utils/haptics';
import {
  HolidayItem,
  MONTH_NAMES,
  MONTH_SHORT,
  WEEKDAY_SHORT,
  WEEKDAY_NAMES,
  adminHolidayService,
  AdminHolidayHeaderCard,
  AdminHolidayCard,
  AdminHolidayFormModal,
  AdminWeekendPolicyModal,
} from '../../components/admin/holidays';

type ActiveView = 'list' | 'calendar';
type TypeFilter = 'ALL' | 'HOLIDAY' | 'OPTIONAL';

const HorizontalChipStrip: React.FC<{
  children: React.ReactNode;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
  contentContainerStyle?: any;
}> = ({
  children,
  onInteractionStart,
  onInteractionEnd,
  contentContainerStyle,
}) => (
  <View
    onStartShouldSetResponder={() => true}
    onMoveShouldSetResponder={() => true}
    onResponderTerminationRequest={() => false}
    onTouchStart={onInteractionStart}
    onTouchEnd={onInteractionEnd}
    onTouchCancel={onInteractionEnd}
  >
    <ScrollView
      horizontal
      nestedScrollEnabled={true}
      directionalLockEnabled={true}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={onInteractionStart}
      onScrollEndDrag={onInteractionEnd}
      onMomentumScrollEnd={onInteractionEnd}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </ScrollView>
  </View>
);

export default function AdminHolidaysScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { apiUrl, token, hasCapability } = useAuth();
  const { theme, isDark } = useTheme();

  const canCreate = hasCapability('create_holidays');
  const canEdit = hasCapability('edit_holidays');
  const canDelete = hasCapability('delete_holidays');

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

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const [year, setYear] = useState<number>(currentYear);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [weekendDays, setWeekendDays] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dual Swipeable Views: List vs Calendar
  const [activeView, setActiveView] = useState<ActiveView>('list');
  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);

  // Filters (List View)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<TypeFilter>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [selectedWeekday, setSelectedWeekday] = useState<number | 'all'>('all');
  const [showDayFilter, setShowDayFilter] = useState(false);

  // Calendar View State
  const [calendarMonth, setCalendarMonth] = useState<number>(currentMonth);

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<HolidayItem | null>(null);
  const [formInitialDateYMD, setFormInitialDateYMD] = useState<
    string | undefined
  >(undefined);
  const [showWeekendModal, setShowWeekendModal] = useState(false);

  const loadHolidays = useCallback(
    async (isRefresh = false) => {
      if (!apiUrl || !token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const list = await adminHolidayService.getHolidays(
          apiUrl,
          token,
          year
        );
        setHolidays(list);
        setWeekendDays(adminHolidayService.detectWeekendDays(list));
      } catch (err: any) {
        setError(err?.message || 'Failed to load holiday calendar.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, token, year]
  );

  useEffect(() => {
    loadHolidays(false);
  }, [loadHolidays]);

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

  const handleTabPress = useCallback(
    (target: ActiveView) => {
      if (activeView === target) return;
      hapticFeedback.selection();
      setActiveView(target);
      scrollRef.current?.scrollTo({
        x: target === 'list' ? 0 : screenWidth,
        animated: true,
      });
    },
    [activeView, screenWidth]
  );

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.round(offsetX / screenWidth);
      const next: ActiveView = pageIndex === 0 ? 'list' : 'calendar';
      if (activeView !== next) {
        hapticFeedback.selection();
        setActiveView(next);
      }
    },
    [activeView, screenWidth]
  );

  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, screenWidth],
    outputRange: [0, screenWidth / 2],
    extrapolate: 'clamp',
  });

  const stats = useMemo(
    () => adminHolidayService.calculateStats(holidays),
    [holidays]
  );

  const nextHoliday = useMemo(
    () => adminHolidayService.getNextHoliday(holidays),
    [holidays]
  );

  const filteredHolidays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return holidays
      .filter((h) => {
        // Never show recurring week-off entries inside the holiday list cards
        if (h.type === 'WEEKEND') return false;

        if (q && !h.name.toLowerCase().includes(q)) return false;

        if (selectedType === 'HOLIDAY' && !h.isMandatory) {
          return false;
        }
        if (selectedType === 'OPTIONAL' && h.isMandatory) {
          return false;
        }

        const d = adminHolidayService.parseDateSafe(h.date);
        if (!d) return false;
        if (selectedMonth !== 'all' && d.getMonth() !== selectedMonth) {
          return false;
        }
        if (selectedWeekday !== 'all' && d.getDay() !== selectedWeekday) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
  }, [holidays, searchQuery, selectedType, selectedMonth, selectedWeekday]);

  // Calendar grid computation
  const calendarData = useMemo(() => {
    const firstDay = new Date(year, calendarMonth, 1).getDay();
    const daysInMonth = new Date(year, calendarMonth + 1, 0).getDate();

    const byDay: Record<number, HolidayItem[]> = {};
    const monthList: HolidayItem[] = [];

    holidays.forEach((h) => {
      const d = adminHolidayService.parseDateSafe(h.date);
      if (!d) return;
      if (d.getFullYear() === year && d.getMonth() === calendarMonth) {
        const dayNum = d.getDate();
        if (!byDay[dayNum]) byDay[dayNum] = [];
        byDay[dayNum].push(h);
        if (h.type !== 'WEEKEND') {
          monthList.push(h);
        }
      }
    });

    monthList.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const cells: ({ day: number; weekday: number } | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const wd = (firstDay + day - 1) % 7;
      cells.push({ day, weekday: wd });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    return { cells, byDay, monthList };
  }, [holidays, year, calendarMonth]);

  const openAddModal = useCallback((initialYMD?: string) => {
    hapticFeedback.selection();
    setEditingHoliday(null);
    setFormInitialDateYMD(initialYMD);
    setShowFormModal(true);
  }, []);

  const openEditModal = useCallback((holiday: HolidayItem) => {
    hapticFeedback.selection();
    setEditingHoliday(holiday);
    setFormInitialDateYMD(undefined);
    setShowFormModal(true);
  }, []);

  const handleDeleteHoliday = useCallback(
    (holiday: HolidayItem) => {
      hapticFeedback.selection();
      Alert.alert(
        'Delete Holiday?',
        `Are you sure you want to remove "${holiday.name}" from the calendar?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              if (!apiUrl || !token) return;
              try {
                await adminHolidayService.deleteHoliday(
                  apiUrl,
                  token,
                  holiday.id
                );
                hapticFeedback.success();
                setHolidays((prev) => prev.filter((x) => x.id !== holiday.id));
              } catch (err: any) {
                hapticFeedback.error();
                Alert.alert(
                  'Delete Failed',
                  err?.message || 'Could not remove holiday.'
                );
              }
            },
          },
        ]
      );
    },
    [apiUrl, token]
  );

  const handleCalendarDayPress = useCallback(
    (dayNum: number) => {
      const monthStr = String(calendarMonth + 1).padStart(2, '0');
      const dayStr = String(dayNum).padStart(2, '0');
      const dateYMD = `${year}-${monthStr}-${dayStr}`;
      const existing = calendarData.byDay[dayNum] || [];

      if (existing.length === 0) {
        if (canCreate) {
          openAddModal(dateYMD);
        }
        return;
      }

      hapticFeedback.selection();
      const first = existing[0];
      const buttons: {
        text: string;
        style?: 'default' | 'cancel' | 'destructive';
        onPress?: () => void;
      }[] = [];

      if (canCreate) {
        buttons.push({
          text: 'Add Holiday Here',
          onPress: () => openAddModal(dateYMD),
        });
      }
      if (canEdit) {
        buttons.push({
          text: `Edit "${first.name}"`,
          onPress: () => openEditModal(first),
        });
      }
      if (canDelete) {
        buttons.push({
          text: `Delete "${first.name}"`,
          style: 'destructive',
          onPress: () => handleDeleteHoliday(first),
        });
      }
      buttons.push({ text: 'Close', style: 'cancel' });

      const summary = existing
        .map((h) => {
          const tag =
            h.type === 'WEEKEND'
              ? 'Weekly Off'
              : h.isMandatory
              ? 'Mandatory'
              : 'Optional';
          return `• ${h.name} (${tag})`;
        })
        .join('\n');

      Alert.alert(
        `${dayNum} ${MONTH_NAMES[calendarMonth]} ${year}`,
        summary,
        buttons
      );
    },
    [
      calendarMonth,
      year,
      calendarData.byDay,
      canCreate,
      canEdit,
      canDelete,
      openAddModal,
      openEditModal,
      handleDeleteHoliday,
    ]
  );

  const handlePrevCalendarMonth = () => {
    hapticFeedback.selection();
    if (calendarMonth === 0) {
      setYear((y) => y - 1);
      setCalendarMonth(11);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextCalendarMonth = () => {
    hapticFeedback.selection();
    if (calendarMonth === 11) {
      setYear((y) => y + 1);
      setCalendarMonth(0);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedType !== 'ALL' ||
    selectedMonth !== 'all' ||
    selectedWeekday !== 'all';

  const clearFilters = () => {
    hapticFeedback.selection();
    setSearchQuery('');
    setSelectedType('ALL');
    setSelectedMonth('all');
    setSelectedWeekday('all');
  };

  const typeChips: { key: TypeFilter; label: string }[] = [
    { key: 'ALL', label: 'All Holidays' },
    { key: 'HOLIDAY', label: 'Mandatory' },
    { key: 'OPTIONAL', label: 'Optional' },
  ];

  const renderStatusCard = ({
    icon,
    color,
    bg,
    title,
    subtitle,
    btnLabel,
    btnIcon,
    onPress,
  }: {
    icon: keyof typeof Feather.glyphMap;
    color: string;
    bg: string;
    title: string;
    subtitle: string;
    btnLabel?: string;
    btnIcon?: keyof typeof Feather.glyphMap;
    onPress?: () => void;
  }) => (
    <View
      style={[
        styles.emptyBox,
        {
          backgroundColor: isDark ? '#141414' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e2e8f0',
        },
      ]}
    >
      <View style={[styles.emptyIconCircle, { backgroundColor: bg }]}>
        <Feather name={icon} size={24} color={color} />
      </View>
      <Text
        style={[
          styles.emptyTitle,
          { color: isDark ? '#ffffff' : '#0f172a' },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.emptySubtitle,
          { color: isDark ? '#a3a3a3' : '#64748b' },
        ]}
      >
        {subtitle}
      </Text>
      {btnLabel && onPress ? (
        <TouchableOpacity
          style={styles.emptyActionBtn}
          onPress={() => {
            hapticFeedback.selection();
            onPress();
          }}
        >
          {btnIcon ? (
            <Feather
              name={btnIcon}
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text style={styles.emptyActionBtnText}>{btnLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderListEmpty = () => {
    if (loading) {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <SkeletonLoader type="list" count={5} />
        </View>
      );
    }
    if (error) {
      return renderStatusCard({
        icon: 'alert-triangle',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        title: 'Failed to Load Calendar',
        subtitle: error,
        btnLabel: 'Retry',
        btnIcon: 'refresh-cw',
        onPress: () => loadHolidays(true),
      });
    }
    return renderStatusCard({
      icon: 'sun',
      color: Brand.orange,
      bg: isDark ? 'rgba(249, 115, 22, 0.12)' : '#fff7ed',
      title: hasActiveFilters
        ? 'No Matching Holidays'
        : `No Holidays Scheduled in ${year}`,
      subtitle: hasActiveFilters
        ? 'Try clearing your month, weekday, or type filters to view all entries.'
        : 'Add public holidays or configure recurring weekly off days for your workforce.',
      btnLabel: hasActiveFilters
        ? 'Clear Filters'
        : canCreate
        ? 'Add Holiday'
        : undefined,
      btnIcon: hasActiveFilters ? 'rotate-ccw' : 'plus',
      onPress: hasActiveFilters
        ? clearFilters
        : canCreate
        ? () => openAddModal()
        : undefined,
    });
  };

  const todayObj = new Date();
  const isCurrentYear = todayObj.getFullYear() === year;
  const isCurrentCalendarMonth =
    isCurrentYear && todayObj.getMonth() === calendarMonth;
  const todayDayNum = todayObj.getDate();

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
            Holidays
          </Text>
        </View>

        <View style={styles.navRightGroup}>
          {canCreate ? (
            <TouchableOpacity
              style={[
                styles.navRightBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.16)'
                    : '#eef2ff',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                setShowWeekendModal(true);
              }}
              accessibilityLabel="Configure Weekly Off Policy"
            >
              <Feather name="sliders" size={15} color="#6366f1" />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[
              styles.navRightBtn,
              { backgroundColor: isDark ? '#1a1a1a' : '#f1f5f9' },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              loadHolidays(true);
            }}
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dual View Tabs: List View | Calendar */}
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
          onPress={() => handleTabPress('list')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="list"
              size={13}
              color={
                activeView === 'list'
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
                    activeView === 'list'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeView === 'list' ? '800' : '600',
                },
              ]}
            >
              List View
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeView === 'list'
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
                      activeView === 'list'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {filteredHolidays.length}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.textTabBtn}
          activeOpacity={0.75}
          onPress={() => handleTabPress('calendar')}
        >
          <View style={styles.textTabContent}>
            <Feather
              name="calendar"
              size={13}
              color={
                activeView === 'calendar'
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
                    activeView === 'calendar'
                      ? isDark
                        ? '#ffffff'
                        : '#0f172a'
                      : isDark
                      ? '#737373'
                      : '#94a3b8',
                  fontWeight: activeView === 'calendar' ? '800' : '600',
                },
              ]}
            >
              Calendar
            </Text>
            <View
              style={[
                styles.tabCountPill,
                {
                  backgroundColor:
                    activeView === 'calendar'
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
                      activeView === 'calendar'
                        ? Brand.orange
                        : isDark
                        ? '#a3a3a3'
                        : '#64748b',
                  },
                ]}
              >
                {MONTH_SHORT[calendarMonth]}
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

      {/* Main Content */}
      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          nestedScrollEnabled={true}
          scrollEnabled={outerScrollEnabled}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onScrollEndDrag={handleScrollEnd}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          contentContainerStyle={{ width: screenWidth * 2 }}
        >
          {/* PAGE 1: LIST VIEW */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              nestedScrollEnabled={true}
              data={loading || error ? [] : filteredHolidays}
              keyExtractor={(item, idx) => item.id || `${item.date}-${idx}`}
              renderItem={({ item }) => (
                <AdminHolidayCard
                  holiday={item}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onEdit={() => openEditModal(item)}
                  onDelete={() => handleDeleteHoliday(item)}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminHolidayHeaderCard
                    year={year}
                    stats={stats}
                    nextHoliday={nextHoliday}
                    onPrevYear={() => setYear((y) => y - 1)}
                    onNextYear={() => setYear((y) => y + 1)}
                  />

                  <View style={styles.filterBlock}>
                    {/* Search + Day Filter Toggle */}
                    <View style={styles.searchRow}>
                      <View
                        style={[
                          styles.searchBar,
                          {
                            flex: 1,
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
                            styles.searchInput,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                          placeholder="Search holiday name..."
                          placeholderTextColor={
                            isDark ? '#525252' : '#94a3b8'
                          }
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          autoCapitalize="none"
                        />
                        {searchQuery ? (
                          <TouchableOpacity
                            onPress={() => setSearchQuery('')}
                          >
                            <Feather
                              name="x-circle"
                              size={14}
                              color={isDark ? '#737373' : '#94a3b8'}
                            />
                          </TouchableOpacity>
                        ) : null}
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.dayToggleBtn,
                          {
                            backgroundColor:
                              showDayFilter || selectedWeekday !== 'all'
                                ? isDark
                                  ? 'rgba(249, 115, 22, 0.16)'
                                  : '#fff7ed'
                                : isDark
                                ? '#141414'
                                : '#ffffff',
                            borderColor:
                              showDayFilter || selectedWeekday !== 'all'
                                ? Brand.orange
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setShowDayFilter((v) => !v);
                        }}
                      >
                        <Feather
                          name="filter"
                          size={14}
                          color={
                            showDayFilter || selectedWeekday !== 'all'
                              ? Brand.orange
                              : isDark
                              ? '#a3a3a3'
                              : '#64748b'
                          }
                        />
                        {selectedWeekday !== 'all' ? (
                          <Text style={styles.dayToggleActiveText}>
                            {WEEKDAY_SHORT[selectedWeekday]}
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    </View>

                    {/* Type Chips */}
                    <HorizontalChipStrip
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                      contentContainerStyle={styles.chipsScrollContent}
                    >
                      {typeChips.map((chip) => {
                        const active = selectedType === chip.key;
                        return (
                          <TouchableOpacity
                            key={chip.key}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: active
                                  ? isDark
                                    ? 'rgba(249, 115, 22, 0.16)'
                                    : '#fff7ed'
                                  : isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: active
                                  ? Brand.orange
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setSelectedType(chip.key);
                            }}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                {
                                  color: active
                                    ? Brand.orange
                                    : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                                },
                              ]}
                            >
                              {chip.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </HorizontalChipStrip>

                    {/* Month Filter Chips */}
                    <HorizontalChipStrip
                      onInteractionStart={() => setOuterScrollEnabled(false)}
                      onInteractionEnd={() => setOuterScrollEnabled(true)}
                      contentContainerStyle={styles.chipsScrollContent}
                    >
                      <TouchableOpacity
                        style={[
                          styles.monthChip,
                          {
                            backgroundColor:
                              selectedMonth === 'all'
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#141414'
                                : '#ffffff',
                            borderColor:
                              selectedMonth === 'all'
                                ? isDark
                                  ? '#ffffff'
                                  : '#0f172a'
                                : isDark
                                ? '#262626'
                                : '#e2e8f0',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setSelectedMonth('all');
                        }}
                      >
                        <Text
                          style={[
                            styles.monthChipText,
                            {
                              color:
                                selectedMonth === 'all'
                                  ? isDark
                                    ? '#0f172a'
                                    : '#ffffff'
                                  : isDark
                                  ? '#a3a3a3'
                                  : '#64748b',
                            },
                          ]}
                        >
                          All Months
                        </Text>
                      </TouchableOpacity>

                      {MONTH_SHORT.map((mLabel, idx) => {
                        const active = selectedMonth === idx;
                        return (
                          <TouchableOpacity
                            key={mLabel}
                            style={[
                              styles.monthChip,
                              {
                                backgroundColor: active
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                  ? '#141414'
                                  : '#ffffff',
                                borderColor: active
                                  ? isDark
                                    ? '#ffffff'
                                    : '#0f172a'
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                              },
                            ]}
                            onPress={() => {
                              hapticFeedback.selection();
                              setSelectedMonth(active ? 'all' : idx);
                            }}
                          >
                            <Text
                              style={[
                                styles.monthChipText,
                                {
                                  color: active
                                    ? isDark
                                      ? '#0f172a'
                                      : '#ffffff'
                                    : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                                },
                              ]}
                            >
                              {mLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </HorizontalChipStrip>

                    {/* Optional Weekday Chips Row */}
                    {showDayFilter ? (
                      <HorizontalChipStrip
                        onInteractionStart={() => setOuterScrollEnabled(false)}
                        onInteractionEnd={() => setOuterScrollEnabled(true)}
                        contentContainerStyle={styles.chipsScrollContent}
                      >
                        <TouchableOpacity
                          style={[
                            styles.monthChip,
                            {
                              backgroundColor:
                                selectedWeekday === 'all'
                                  ? isDark
                                    ? 'rgba(99, 102, 241, 0.16)'
                                    : '#eef2ff'
                                  : isDark
                                  ? '#141414'
                                  : '#ffffff',
                              borderColor:
                                selectedWeekday === 'all'
                                  ? '#6366f1'
                                  : isDark
                                  ? '#262626'
                                  : '#e2e8f0',
                            },
                          ]}
                          onPress={() => {
                            hapticFeedback.selection();
                            setSelectedWeekday('all');
                          }}
                        >
                          <Text
                            style={[
                              styles.monthChipText,
                              {
                                color:
                                  selectedWeekday === 'all'
                                    ? '#6366f1'
                                    : isDark
                                    ? '#a3a3a3'
                                    : '#64748b',
                              },
                            ]}
                          >
                            All Days
                          </Text>
                        </TouchableOpacity>
                        {WEEKDAY_NAMES.map((dayName, idx) => {
                          const active = selectedWeekday === idx;
                          return (
                            <TouchableOpacity
                              key={dayName}
                              style={[
                                styles.monthChip,
                                {
                                  backgroundColor: active
                                    ? isDark
                                      ? 'rgba(99, 102, 241, 0.16)'
                                      : '#eef2ff'
                                    : isDark
                                    ? '#141414'
                                    : '#ffffff',
                                  borderColor: active
                                    ? '#6366f1'
                                    : isDark
                                    ? '#262626'
                                    : '#e2e8f0',
                                },
                              ]}
                              onPress={() => {
                                hapticFeedback.selection();
                                setSelectedWeekday(active ? 'all' : idx);
                              }}
                            >
                              <Text
                                style={[
                                  styles.monthChipText,
                                  {
                                    color: active
                                      ? '#6366f1'
                                      : isDark
                                      ? '#a3a3a3'
                                      : '#64748b',
                                  },
                                ]}
                              >
                                {dayName.slice(0, 3)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </HorizontalChipStrip>
                    ) : null}
                  </View>
                </>
              }
              ListEmptyComponent={renderListEmpty}
              ListFooterComponent={<View style={{ height: 96 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadHolidays(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>

          {/* PAGE 2: CALENDAR VIEW */}
          <View style={{ width: screenWidth, flex: 1 }}>
            <FlatList
              nestedScrollEnabled={true}
              data={loading || error ? [] : calendarData.monthList}
              keyExtractor={(item, idx) =>
                item.id || `cal-${item.date}-${idx}`
              }
              renderItem={({ item }) => (
                <AdminHolidayCard
                  holiday={item}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onEdit={() => openEditModal(item)}
                  onDelete={() => handleDeleteHoliday(item)}
                />
              )}
              ListHeaderComponent={
                <>
                  <AdminHolidayHeaderCard
                    year={year}
                    stats={stats}
                    nextHoliday={nextHoliday}
                    onPrevYear={() => setYear((y) => y - 1)}
                    onNextYear={() => setYear((y) => y + 1)}
                  />

                  {/* Monthly Calendar Card */}
                  <View
                    style={[
                      styles.calendarCard,
                      {
                        backgroundColor: isDark ? '#141414' : '#ffffff',
                        borderColor: isDark ? '#262626' : '#e2e8f0',
                      },
                    ]}
                  >
                    {/* Month Switcher Row */}
                    <View style={styles.calHeaderRow}>
                      <View style={styles.calMonthControls}>
                        <TouchableOpacity
                          style={[
                            styles.calArrowBtn,
                            {
                              backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                            },
                          ]}
                          onPress={handlePrevCalendarMonth}
                        >
                          <Feather
                            name="chevron-left"
                            size={16}
                            color={isDark ? '#d4d4d4' : '#475569'}
                          />
                        </TouchableOpacity>
                        <Text
                          style={[
                            styles.calMonthTitle,
                            { color: isDark ? '#ffffff' : '#0f172a' },
                          ]}
                        >
                          {MONTH_NAMES[calendarMonth]} {year}
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.calArrowBtn,
                            {
                              backgroundColor: isDark ? '#1e1e1e' : '#f8fafc',
                              borderColor: isDark ? '#2e2e2e' : '#e2e8f0',
                            },
                          ]}
                          onPress={handleNextCalendarMonth}
                        >
                          <Feather
                            name="chevron-right"
                            size={16}
                            color={isDark ? '#d4d4d4' : '#475569'}
                          />
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.todayPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(249, 115, 22, 0.14)'
                              : '#fff7ed',
                            borderColor: isDark
                              ? 'rgba(249, 115, 22, 0.35)'
                              : '#fed7aa',
                          },
                        ]}
                        onPress={() => {
                          hapticFeedback.selection();
                          setYear(currentYear);
                          setCalendarMonth(currentMonth);
                        }}
                      >
                        <Text style={styles.todayPillText}>Today</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Weekday Header */}
                    <View style={styles.calWeekdayRow}>
                      {WEEKDAY_SHORT.map((wd, idx) => (
                        <View key={wd} style={styles.calWeekdayCell}>
                          <Text
                            style={[
                              styles.calWeekdayText,
                              {
                                color: weekendDays.includes(idx)
                                  ? '#6366f1'
                                  : isDark
                                  ? '#737373'
                                  : '#94a3b8',
                              },
                            ]}
                          >
                            {wd}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {/* Grid Cells */}
                    <View style={styles.calGrid}>
                      {calendarData.cells.map((cell, idx) => {
                        if (!cell) {
                          return (
                            <View
                              key={`empty-${idx}`}
                              style={styles.calDayCellWrapper}
                            />
                          );
                        }
                        const items = calendarData.byDay[cell.day] || [];
                        const isWeekendPolicy = weekendDays.includes(
                          cell.weekday
                        );
                        const hasMandatory = items.some(
                          (x) => x.type !== 'WEEKEND' && x.isMandatory
                        );
                        const hasOptional = items.some(
                          (x) => x.type !== 'WEEKEND' && !x.isMandatory
                        );
                        const hasWeekendRecord = items.some(
                          (x) => x.type === 'WEEKEND'
                        );
                        const isToday =
                          isCurrentCalendarMonth && cell.day === todayDayNum;

                        return (
                          <View
                            key={`day-${cell.day}`}
                            style={styles.calDayCellWrapper}
                          >
                            <TouchableOpacity
                              activeOpacity={0.75}
                              onPress={() => handleCalendarDayPress(cell.day)}
                              style={[
                                styles.calDayCell,
                                {
                                  backgroundColor: hasMandatory
                                    ? isDark
                                      ? 'rgba(244, 63, 94, 0.14)'
                                      : '#fff1f2'
                                    : hasOptional
                                    ? isDark
                                      ? 'rgba(16, 185, 129, 0.14)'
                                      : '#ecfdf5'
                                    : isWeekendPolicy || hasWeekendRecord
                                    ? isDark
                                      ? 'rgba(99, 102, 241, 0.12)'
                                      : '#eef2ff'
                                    : isDark
                                    ? '#1a1a1a'
                                    : '#f8fafc',
                                  borderColor: isToday
                                    ? Brand.orange
                                    : hasMandatory
                                    ? isDark
                                      ? 'rgba(244, 63, 94, 0.35)'
                                      : '#fecdd3'
                                    : hasOptional
                                    ? isDark
                                      ? 'rgba(16, 185, 129, 0.35)'
                                      : '#a7f3d0'
                                    : isDark
                                    ? '#262626'
                                    : '#e2e8f0',
                                  borderWidth: isToday ? 1.8 : 1,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.calDayNum,
                                  {
                                    color: isToday
                                      ? Brand.orange
                                      : hasMandatory
                                      ? isDark
                                        ? '#fda4af'
                                        : '#be123c'
                                      : hasOptional
                                      ? isDark
                                        ? '#6ee7b7'
                                        : '#047857'
                                      : isDark
                                      ? '#e5e5e5'
                                      : '#1e293b',
                                  },
                                ]}
                              >
                                {cell.day}
                              </Text>

                              <View style={styles.calDotsRow}>
                                {hasMandatory ? (
                                  <View
                                    style={[
                                      styles.calDot,
                                      { backgroundColor: '#f43f5e' },
                                    ]}
                                  />
                                ) : null}
                                {hasOptional ? (
                                  <View
                                    style={[
                                      styles.calDot,
                                      { backgroundColor: '#10b981' },
                                    ]}
                                  />
                                ) : null}
                                {hasWeekendRecord ||
                                (isWeekendPolicy && items.length === 0) ? (
                                  <View
                                    style={[
                                      styles.calDot,
                                      { backgroundColor: '#6366f1' },
                                    ]}
                                  />
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>

                    {/* Legend */}
                    <View
                      style={[
                        styles.calLegendRow,
                        { borderTopColor: isDark ? '#222222' : '#f1f5f9' },
                      ]}
                    >
                      <View style={styles.legendItem}>
                        <View
                          style={[
                            styles.calDot,
                            { backgroundColor: '#f43f5e' },
                          ]}
                        />
                        <Text
                          style={[
                            styles.legendText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Mandatory
                        </Text>
                      </View>
                      <View style={styles.legendItem}>
                        <View
                          style={[
                            styles.calDot,
                            { backgroundColor: '#10b981' },
                          ]}
                        />
                        <Text
                          style={[
                            styles.legendText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Optional
                        </Text>
                      </View>
                      <View style={styles.legendItem}>
                        <View
                          style={[
                            styles.calDot,
                            { backgroundColor: '#6366f1' },
                          ]}
                        />
                        <Text
                          style={[
                            styles.legendText,
                            { color: isDark ? '#a3a3a3' : '#64748b' },
                          ]}
                        >
                          Weekly Off
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.monthSectionHeading,
                      { color: isDark ? '#a3a3a3' : '#64748b' },
                    ]}
                  >
                    {MONTH_NAMES[calendarMonth].toUpperCase()} SCHEDULE (
                    {calendarData.monthList.length})
                  </Text>
                </>
              }
              ListEmptyComponent={
                loading
                  ? () => (
                      <View style={{ paddingHorizontal: 16 }}>
                        <SkeletonLoader type="list" count={3} />
                      </View>
                    )
                  : () =>
                      renderStatusCard({
                        icon: 'calendar',
                        color: '#6366f1',
                        bg: isDark
                          ? 'rgba(99, 102, 241, 0.14)'
                          : '#eef2ff',
                        title: `No Entries in ${MONTH_NAMES[calendarMonth]}`,
                        subtitle: canCreate
                          ? 'Tap any calendar date above to schedule a holiday for that day.'
                          : 'No holidays scheduled in this month.',
                      })
              }
              ListFooterComponent={<View style={{ height: 96 }} />}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadHolidays(true)}
                  colors={[Brand.orange]}
                  tintColor={Brand.orange}
                />
              }
            />
          </View>
        </ScrollView>

        {/* Bottom-Center Orange Pill FAB */}
        {canCreate ? (
          <View style={[styles.floatingActionContainer, { bottom: Math.max(insets.bottom + 14, 22) }]} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.floatingActionBtn}
              activeOpacity={0.88}
              onPress={() => openAddModal()}
            >
              <Feather name="plus" size={16} color="#ffffff" />
              <Text style={styles.floatingActionBtnText}>Add Holiday</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Modals */}
      <AdminHolidayFormModal
        visible={showFormModal}
        editingHoliday={editingHoliday}
        initialDateYMD={formInitialDateYMD}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowFormModal(false)}
        onSuccess={() => loadHolidays(true)}
      />

      <AdminWeekendPolicyModal
        visible={showWeekendModal}
        year={year}
        initialWeekendDays={weekendDays}
        apiUrl={apiUrl}
        token={token}
        onClose={() => setShowWeekendModal(false)}
        onApplied={async () => {
          await loadHolidays(true);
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
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  navRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  filterBlock: {
    marginTop: 4,
    marginBottom: 8,
    gap: 9,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    gap: 8,
  },
  searchBar: {
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  dayToggleBtn: {
    height: 42,
    minWidth: 42,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayToggleActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  chipsScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  monthChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  monthChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  calendarCard: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  calHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calMonthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  calArrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  todayPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
  },
  todayPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.orange,
  },
  calWeekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
  },
  calWeekdayText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calDayCellWrapper: {
    width: '14.2857%',
    padding: 2.5,
  },
  calDayCell: {
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  calDayNum: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  calDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    minHeight: 5,
  },
  calDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  calLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 10,
    marginTop: 8,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  monthSectionHeading: {
    marginHorizontal: 18,
    marginBottom: 8,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  emptyBox: {
    marginHorizontal: 16,
    marginTop: 8,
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
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 270,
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

