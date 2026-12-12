// Breadcrumb: bas_mobile/src/components/staff/attendance/AttendanceMonthSelector.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';

export type AttendanceFilterChip =
  | 'ALL'
  | 'PRESENT'
  | 'LATE'
  | 'HALF_DAY'
  | 'ABSENT';

export interface AttendanceMonthSelectorProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  selectedFilter: AttendanceFilterChip;
  onSelectFilter: (filter: AttendanceFilterChip) => void;
  counts: {
    all: number;
    present: number;
    late: number;
    halfDay: number;
    absent: number;
  };
  onOpenCalendar?: () => void;
  activeRange?: { startDate: string; endDate: string } | null;
  onClearRange?: () => void;
}

export const AttendanceMonthSelector: React.FC<AttendanceMonthSelectorProps> = ({
  currentDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  selectedFilter,
  onSelectFilter,
  counts,
  onOpenCalendar,
  activeRange,
  onClearRange,
}) => {
  const { theme, isDark } = useTheme();

  const monthLabel = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const now = new Date();
  const isCurrentMonth =
    currentDate.getFullYear() === now.getFullYear() &&
    currentDate.getMonth() === now.getMonth();

  const formatShortDate = (dStr: string) => {
    if (!dStr) return '';
    const [y, m, d] = dStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (isNaN(dateObj.getTime())) return dStr;
    return dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  };

  const rangeDisplayLabel = activeRange
    ? `${formatShortDate(activeRange.startDate)} - ${formatShortDate(activeRange.endDate)}`
    : '';

  const filterChips: {
    key: AttendanceFilterChip;
    label: string;
    count: number;
    activeColor: string;
  }[] = [
    { key: 'ALL', label: 'All', count: counts.all, activeColor: Brand.orange },
    {
      key: 'PRESENT',
      label: 'Present',
      count: counts.present,
      activeColor: '#10b981',
    },
    {
      key: 'LATE',
      label: 'Late',
      count: counts.late,
      activeColor: '#f59e0b',
    },
    {
      key: 'HALF_DAY',
      label: 'Half Day',
      count: counts.halfDay,
      activeColor: '#8b5cf6',
    },
    {
      key: 'ABSENT',
      label: 'Absent',
      count: counts.absent,
      activeColor: '#ef4444',
    },
  ];

  return (
    <View style={styles.container}>
      {/* Month Navigator or Active Range Bar */}
      {activeRange ? (
        <View
          style={[
            styles.monthRow,
            {
              backgroundColor: isDark ? primaryAlpha(0.12) : Brand.orangeBg,
              borderColor: isDark ? Brand.deepOrange : '#fed7aa',
            },
          ]}
        >
          <TouchableOpacity
            style={styles.rangeCenterTouch}
            onPress={onOpenCalendar}
            activeOpacity={0.7}
          >
            <Feather name="calendar" size={16} color={Brand.orange} />
            <Text style={[styles.rangeActiveText, { color: Brand.orange }]}>
              {rangeDisplayLabel}
            </Text>
          </TouchableOpacity>

          <View style={styles.rangeActions}>
            <TouchableOpacity
              onPress={onOpenCalendar}
              style={[
                styles.smallActionBtn,
                { backgroundColor: isDark ? '#262626' : '#ffffff' },
              ]}
              activeOpacity={0.7}
            >
              <Feather name="edit-2" size={12} color={Brand.orange} />
            </TouchableOpacity>

            {onClearRange && (
              <TouchableOpacity
                onPress={onClearRange}
                style={[
                  styles.smallActionBtn,
                  { backgroundColor: isDark ? '#262626' : '#ffffff' },
                ]}
                activeOpacity={0.7}
              >
                <Feather
                  name="x"
                  size={14}
                  color={isDark ? '#d4d4d4' : '#64748b'}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.monthRow,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.arrowBtn,
              { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
            ]}
            onPress={onPrevMonth}
            activeOpacity={0.7}
          >
            <Feather
              name="chevron-left"
              size={18}
              color={isDark ? '#d4d4d4' : '#475569'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.monthCenter}
            onPress={onOpenCalendar}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.monthTitle,
                { color: isDark ? '#ffffff' : '#0f172a' },
              ]}
            >
              {monthLabel}
            </Text>
            {!isCurrentMonth && (
              <TouchableOpacity
                onPress={onJumpToday}
                style={[
                  styles.todayTag,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.2)
                      : Brand.orangeBg,
                    borderColor: isDark ? Brand.deepOrange : '#fed7aa',
                  },
                ]}
              >
                <Text style={styles.todayTagText}>Today</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          <View style={styles.rightNavRow}>
            {onOpenCalendar && (
              <TouchableOpacity
                style={[
                  styles.arrowBtn,
                  {
                    backgroundColor: isDark ? '#222222' : '#f1f5f9',
                    marginRight: 6,
                  },
                ]}
                onPress={onOpenCalendar}
                activeOpacity={0.7}
              >
                <Feather
                  name="calendar"
                  size={15}
                  color={isDark ? '#d4d4d4' : '#475569'}
                />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.arrowBtn,
                isCurrentMonth && { opacity: 0.35 },
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={onNextMonth}
              disabled={isCurrentMonth}
              activeOpacity={0.7}
            >
              <Feather
                name="chevron-right"
                size={18}
                color={isDark ? '#d4d4d4' : '#475569'}
              />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Filter Tabs in Text Form with Continuous Baseline & Active Indicator Bar */}
      <View
        style={[
          styles.textTabsContainer,
          {
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.textTabsRow}>
          {filterChips.map((chip) => {
            const isSelected = selectedFilter === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                style={styles.textTabItem}
                onPress={() => onSelectFilter(chip.key)}
                activeOpacity={0.7}
              >
                <View style={styles.textTabContent}>
                  <Text
                    style={[
                      styles.textTabLabel,
                      {
                        color: isSelected
                          ? isDark
                            ? '#ffffff'
                            : chip.activeColor
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                        fontWeight: isSelected ? '800' : '600',
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {chip.label}
                    <Text
                      style={[
                        styles.textTabCount,
                        {
                          color: isSelected
                            ? chip.activeColor
                            : isDark
                            ? '#737373'
                            : '#94a3b8',
                          fontWeight: isSelected ? '800' : '500',
                        },
                      ]}
                    >
                      {' '}{chip.count}
                    </Text>
                  </Text>
                </View>

                {/* Active Indicator Bar right upon the bottom baseline */}
                {isSelected ? (
                  <View
                    style={[
                      styles.activeTabIndicator,
                      { backgroundColor: chip.activeColor },
                    ]}
                  />
                ) : (
                  <View style={styles.inactiveTabIndicator} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    gap: 10,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeCenterTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingVertical: 4,
  },
  rangeActiveText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  rangeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  todayTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  todayTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Brand.orange,
  },
  textTabsContainer: {
    borderBottomWidth: 1.5,
    marginTop: 2,
    marginBottom: 4,
  },
  textTabsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  textTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 8,
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  textTabLabel: {
    fontSize: 11.5,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  textTabCount: {
    fontSize: 10.5,
    letterSpacing: -0.1,
  },
  activeTabIndicator: {
    height: 3,
    width: '100%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  inactiveTabIndicator: {
    height: 3,
    width: '100%',
    backgroundColor: 'transparent',
  },
});

