import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export interface CalendarProps {
  selectedDate: string; // 'YYYY-MM-DD'
  onSelectDate: (dateStr: string) => void;
  minDate?: string;     // 'YYYY-MM-DD'
  maxDate?: string;     // 'YYYY-MM-DD'
  disabledDates?: string[]; // 'YYYY-MM-DD'[]
  disableWeekends?: boolean;
  onClose?: () => void;
  title?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const formatDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const Calendar: React.FC<CalendarProps> = ({
  selectedDate,
  onSelectDate,
  minDate,
  maxDate,
  disabledDates,
  disableWeekends,
  onClose,
  title,
}) => {
  const { theme, isDark } = useTheme();

  // Mode: 'days' | 'months' | 'years'
  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');

  const [calYear, setCalYear] = useState<number>(() => {
    if (selectedDate) {
      const [y] = selectedDate.split('-').map(Number);
      if (!isNaN(y)) return y;
    }
    return new Date().getFullYear();
  });

  const [calMonth, setCalMonth] = useState<number>(() => {
    if (selectedDate) {
      const [, m] = selectedDate.split('-').map(Number);
      if (!isNaN(m)) return m - 1;
    }
    return new Date().getMonth();
  });

  // Base year for year selection pagination (blocks of 12 years)
  const [yearPageStart, setYearPageStart] = useState<number>(() => {
    const curYear = new Date().getFullYear();
    return Math.floor(curYear / 12) * 12;
  });

  // Keep view aligned when selectedDate changes
  useEffect(() => {
    if (selectedDate) {
      const [y, m] = selectedDate.split('-').map(Number);
      if (!isNaN(y) && !isNaN(m)) {
        setCalYear(y);
        setCalMonth(m - 1);
        setYearPageStart(Math.floor(y / 12) * 12);
      }
    }
  }, [selectedDate]);

  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDayIndex = new Date(calYear, calMonth, 1).getDay(); // 0 is Sunday
    const days: (number | null)[] = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }
    return days;
  }, [calYear, calMonth]);

  // List of 12 years for year selection view
  const yearsList = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => yearPageStart + i);
  }, [yearPageStart]);

  const handlePrev = () => {
    if (viewMode === 'days') {
      if (calMonth === 0) {
        setCalMonth(11);
        setCalYear((y) => y - 1);
      } else {
        setCalMonth((m) => m - 1);
      }
    } else if (viewMode === 'months') {
      setCalYear((y) => y - 1);
    } else if (viewMode === 'years') {
      setYearPageStart((y) => y - 12);
    }
  };

  const handleNext = () => {
    if (viewMode === 'days') {
      if (calMonth === 11) {
        setCalMonth(0);
        setCalYear((y) => y + 1);
      } else {
        setCalMonth((m) => m + 1);
      }
    } else if (viewMode === 'months') {
      setCalYear((y) => y + 1);
    } else if (viewMode === 'years') {
      setYearPageStart((y) => y + 12);
    }
  };

  const handleDaySelect = (day: number) => {
    const mStr = String(calMonth + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    const clickedDateStr = `${calYear}-${mStr}-${dStr}`;
    onSelectDate(clickedDateStr);
  };

  const handleMonthSelect = (monthIndex: number) => {
    setCalMonth(monthIndex);
    setViewMode('days');
  };

  const handleYearSelect = (year: number) => {
    setCalYear(year);
    setViewMode('days');
  };

  const todayStr = formatDateStr(new Date());

  return (
    <View
      style={[
        styles.calendarCard,
        {
          backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
          borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
        },
      ]}
    >
      {/* 1. Header with Clickable Month and Year selectors */}
      <View style={styles.calHeaderRow}>
        <TouchableOpacity
          onPress={handlePrev}
          style={[styles.calNavBtn, { backgroundColor: theme.headerBg }]}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={16} color={theme.text} />
        </TouchableOpacity>

        {/* Center: Month and Year Interactive Buttons */}
        <View style={styles.calCenterPickers}>
          {/* Month Clickable Button */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() =>
              setViewMode((prev) => (prev === 'months' ? 'days' : 'months'))
            }
            style={[
              styles.headerPickerBtn,
              viewMode === 'months' && styles.headerPickerBtnActive,
              {
                backgroundColor:
                  viewMode === 'months'
                    ? isDark
                      ? primaryAlpha(0.18)
                      : Brand.orangeBg
                    : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                borderColor: viewMode === 'months' ? Brand.orange : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.headerPickerText,
                { color: viewMode === 'months' ? Brand.orange : theme.text },
              ]}
            >
              {MONTH_NAMES[calMonth]}
            </Text>
            <Feather
              name={viewMode === 'months' ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={viewMode === 'months' ? Brand.orange : theme.textMuted}
            />
          </TouchableOpacity>

          {/* Year Clickable Button */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() =>
              setViewMode((prev) => (prev === 'years' ? 'days' : 'years'))
            }
            style={[
              styles.headerPickerBtn,
              viewMode === 'years' && styles.headerPickerBtnActive,
              {
                backgroundColor:
                  viewMode === 'years'
                    ? isDark
                      ? primaryAlpha(0.18)
                      : Brand.orangeBg
                    : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#f1f5f9',
                borderColor: viewMode === 'years' ? Brand.orange : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.headerPickerText,
                { color: viewMode === 'years' ? Brand.orange : theme.text },
              ]}
            >
              {calYear}
            </Text>
            <Feather
              name={viewMode === 'years' ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={viewMode === 'years' ? Brand.orange : theme.textMuted}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleNext}
          style={[styles.calNavBtn, { backgroundColor: theme.headerBg }]}
          activeOpacity={0.7}
        >
          <Feather name="chevron-right" size={16} color={theme.text} />
        </TouchableOpacity>
      </View>

      {/* 2. VIEW MODE: ALL MONTHS GRID */}
      {viewMode === 'months' && (
        <View style={styles.gridModeContainer}>
          <Text style={[styles.gridModeNotice, { color: theme.textMuted }]}>
            Select month for {calYear}:
          </Text>
          <View style={styles.monthsGrid}>
            {SHORT_MONTH_NAMES.map((name, idx) => {
              const isSelected = calMonth === idx;
              return (
                <TouchableOpacity
                  key={name}
                  style={[
                    styles.monthGridCell,
                    isSelected && styles.gridCellSelected,
                    {
                      backgroundColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#222222'
                        : '#f8fafc',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                    },
                  ]}
                  activeOpacity={0.75}
                  onPress={() => handleMonthSelect(idx)}
                >
                  <Text
                    style={[
                      styles.monthCellText,
                      { color: isSelected ? '#ffffff' : theme.text },
                    ]}
                  >
                    {name}
                  </Text>
                  <Text
                    style={[
                      styles.monthFullNameSub,
                      { color: isSelected ? 'rgba(255,255,255,0.8)' : theme.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {MONTH_NAMES[idx]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* 3. VIEW MODE: ALL YEARS GRID */}
      {viewMode === 'years' && (
        <View style={styles.gridModeContainer}>
          <Text style={[styles.gridModeNotice, { color: theme.textMuted }]}>
            Select year ({yearPageStart} – {yearPageStart + 11}):
          </Text>
          <View style={styles.yearsGrid}>
            {yearsList.map((yr) => {
              const isSelected = calYear === yr;
              const isCurrentYear = yr === new Date().getFullYear();

              return (
                <TouchableOpacity
                  key={yr}
                  style={[
                    styles.yearGridCell,
                    isSelected && styles.gridCellSelected,
                    {
                      backgroundColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#222222'
                        : '#f8fafc',
                      borderColor: isSelected
                        ? Brand.orange
                        : isDark
                        ? '#2e2e2e'
                        : '#e2e8f0',
                    },
                  ]}
                  activeOpacity={0.75}
                  onPress={() => handleYearSelect(yr)}
                >
                  <Text
                    style={[
                      styles.yearCellText,
                      { color: isSelected ? '#ffffff' : theme.text },
                    ]}
                  >
                    {yr}
                  </Text>
                  {isCurrentYear && !isSelected && (
                    <Text style={styles.currentYearDot}>Current</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* 4. VIEW MODE: STANDARD DAYS GRID */}
      {viewMode === 'days' && (
        <>
          {/* Weekday Header Labels */}
          <View style={styles.calWeekRow}>
            {WEEKDAY_NAMES.map((w, idx) => (
              <Text key={idx} style={[styles.calWeekHeader, { color: theme.textMuted }]}>
                {w}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.calDaysGrid}>
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.calDayCell} />;
              }

              const mStr = String(calMonth + 1).padStart(2, '0');
              const dStr = String(day).padStart(2, '0');
              const thisDateStr = `${calYear}-${mStr}-${dStr}`;

              const isSelected = thisDateStr === selectedDate;
              const isToday = thisDateStr === todayStr;

              // Check minDate / maxDate bounds & holiday / weekend exclusions
              const isBeforeMin = minDate ? new Date(thisDateStr) < new Date(minDate) : false;
              const isAfterMax = maxDate ? new Date(thisDateStr) > new Date(maxDate) : false;
              const isHolidayDisabled = disabledDates ? disabledDates.includes(thisDateStr) : false;
              const cellDayOfWeek = new Date(calYear, calMonth, day).getDay();
              const isWeekendDisabled = !!disableWeekends && (cellDayOfWeek === 0 || cellDayOfWeek === 6);
              const isDisabled = isBeforeMin || isAfterMax || isHolidayDisabled || isWeekendDisabled;

              return (
                <TouchableOpacity
                  key={`day-${day}`}
                  disabled={isDisabled}
                  onPress={() => handleDaySelect(day)}
                  style={[
                    styles.calDayCell,
                    isSelected && styles.calDayCellSelected,
                    isToday && !isSelected && styles.calDayCellToday,
                    isDisabled && { opacity: 0.25 },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.calDayText,
                      { color: isSelected ? '#ffffff' : theme.text },
                      isToday && !isSelected && { color: Brand.orange, fontWeight: '800' },
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {/* 5. Footer */}
      {(title || onClose) && (
        <View style={styles.calFooter}>
          <Text style={[styles.calTargetNotice, { color: theme.textSecondary }]}>
            {viewMode !== 'days' ? `Viewing ${viewMode}` : (title || 'Select Date')}
          </Text>
          {onClose && (
            <TouchableOpacity
              style={styles.calDoneBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.calDoneBtnText}>Done</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginTop: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
      },
    }),
  },
  calHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  calNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calCenterPickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  headerPickerBtnActive: {
    borderWidth: 1.5,
  },
  headerPickerText: {
    fontSize: 13,
    fontWeight: '800',
  },
  gridModeContainer: {
    paddingVertical: 6,
    gap: 10,
  },
  gridModeNotice: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  monthGridCell: {
    width: '31%',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: '800',
  },
  monthFullNameSub: {
    fontSize: 9.5,
    fontWeight: '500',
  },
  yearsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  yearGridCell: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  yearCellText: {
    fontSize: 14,
    fontWeight: '800',
  },
  currentYearDot: {
    fontSize: 8.5,
    color: Brand.orange,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gridCellSelected: {
    borderWidth: 1.5,
  },
  calWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  calWeekHeader: {
    width: 36,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  calDaysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calDayCell: {
    width: '14.28%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    borderRadius: 18,
  },
  calDayCellSelected: {
    backgroundColor: Brand.orange,
  },
  calDayCellToday: {
    borderWidth: 1.5,
    borderColor: Brand.orange,
  },
  calDayText: {
    fontSize: 12,
    fontWeight: '600',
  },
  calFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  calTargetNotice: {
    fontSize: 11,
    fontWeight: '600',
  },
  calDoneBtn: {
    backgroundColor: Brand.orange,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 8,
  },
  calDoneBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
});
