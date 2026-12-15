// Breadcrumb: bas_mobile/src/components/common/DateRangeCalendar.tsx

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand, primaryAlpha } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export interface DateRange {
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
}

export interface DateRangeCalendarProps {
  visible: boolean;
  onClose: () => void;
  startDate?: string;
  endDate?: string;
  onApply: (range: DateRange) => void;
  minDate?: string;
  maxDate?: string;
  title?: string;
}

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

const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const formatDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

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

export const DateRangeCalendar: React.FC<DateRangeCalendarProps> = ({
  visible,
  onClose,
  startDate = '',
  endDate = '',
  onApply,
  title = 'Select Date Range',
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    statusBarTranslucent
    onRequestClose={onClose}
  >
    {visible ? (
      <DateRangeCalendarBody
        onClose={onClose}
        startDate={startDate}
        endDate={endDate}
        onApply={onApply}
        title={title}
      />
    ) : null}
  </Modal>
);

const DateRangeCalendarBody: React.FC<{
  onClose: () => void;
  startDate: string;
  endDate: string;
  onApply: (range: DateRange) => void;
  title: string;
}> = ({ onClose, startDate, endDate, onApply, title }) => {
  const { isDark } = useTheme();

  const initialTarget = startDate || endDate || formatDateStr(new Date());
  const [initYearStr, initMonthStr] = initialTarget.split('-');
  const initYear = Number(initYearStr) || new Date().getFullYear();
  const initMonth =
    Number(initMonthStr) >= 1 && Number(initMonthStr) <= 12
      ? Number(initMonthStr) - 1
      : new Date().getMonth();

  const [tempStart, setTempStart] = useState<string>(startDate);
  const [tempEnd, setTempEnd] = useState<string>(endDate);
  const [pickerMode, setPickerMode] = useState<'days' | 'months' | 'years'>('days');
  const [calYear, setCalYear] = useState<number>(initYear);
  const [calMonth, setCalMonth] = useState<number>(initMonth);
  const [yearPageStart, setYearPageStart] = useState<number>(Math.floor(initYear / 12) * 12);

  const yearsList = useMemo(
    () => Array.from({ length: 12 }, (_, i) => yearPageStart + i),
    [yearPageStart],
  );

  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
    const days: (number | null)[] = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }
    return days;
  }, [calYear, calMonth]);

  const handlePrev = () => {
    if (pickerMode === 'days') {
      if (calMonth === 0) {
        setCalMonth(11);
        setCalYear((y) => y - 1);
      } else {
        setCalMonth((m) => m - 1);
      }
    } else if (pickerMode === 'months') {
      setCalYear((y) => y - 1);
    } else {
      setYearPageStart((y) => y - 12);
    }
  };

  const handleNext = () => {
    if (pickerMode === 'days') {
      if (calMonth === 11) {
        setCalMonth(0);
        setCalYear((y) => y + 1);
      } else {
        setCalMonth((m) => m + 1);
      }
    } else if (pickerMode === 'months') {
      setCalYear((y) => y + 1);
    } else {
      setYearPageStart((y) => y + 12);
    }
  };

  const handleDayPress = (day: number) => {
    const mStr = String(calMonth + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    const clickedStr = `${calYear}-${mStr}-${dStr}`;

    // If both start and end exist, restart selection with clicked date
    if (tempStart && tempEnd) {
      setTempStart(clickedStr);
      setTempEnd('');
      return;
    }

    // If only start exists
    if (tempStart && !tempEnd) {
      if (new Date(clickedStr) < new Date(tempStart)) {
        // Clicked date is before start date -> make it the new start date
        setTempStart(clickedStr);
      } else {
        // Complete the range
        setTempEnd(clickedStr);
      }
      return;
    }

    // If neither exists
    setTempStart(clickedStr);
    setTempEnd('');
  };

  // Quick preset handlers
  const handlePreset = (preset: 'this_month' | 'last_month' | 'last_7' | 'last_30') => {
    const now = new Date();
    if (preset === 'this_month') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setTempStart(formatDateStr(first));
      setTempEnd(formatDateStr(last));
      setCalYear(now.getFullYear());
      setCalMonth(now.getMonth());
    } else if (preset === 'last_month') {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      setTempStart(formatDateStr(first));
      setTempEnd(formatDateStr(last));
      setCalYear(first.getFullYear());
      setCalMonth(first.getMonth());
    } else if (preset === 'last_7') {
      const start = new Date();
      start.setDate(start.getDate() - 6);
      setTempStart(formatDateStr(start));
      setTempEnd(formatDateStr(now));
      setCalYear(now.getFullYear());
      setCalMonth(now.getMonth());
    } else if (preset === 'last_30') {
      const start = new Date();
      start.setDate(start.getDate() - 29);
      setTempStart(formatDateStr(start));
      setTempEnd(formatDateStr(now));
      setCalYear(now.getFullYear());
      setCalMonth(now.getMonth());
    }
  };

  const handleApply = () => {
    if (tempStart && !tempEnd) {
      onApply({ startDate: tempStart, endDate: tempStart });
    } else if (tempStart && tempEnd) {
      onApply({ startDate: tempStart, endDate: tempEnd });
    } else {
      onApply({ startDate: '', endDate: '' });
    }
    onClose();
  };

  const handleClear = () => {
    setTempStart('');
    setTempEnd('');
  };

  const todayStr = formatDateStr(new Date());

  return (
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: isDark
                      ? primaryAlpha(0.15)
                      : Brand.orangeBg,
                  },
                ]}
              >
                <Feather name="calendar" size={16} color={Brand.orange} />
              </View>
              <Text
                style={[
                  styles.titleText,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {title}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
            >
              <Feather
                name="x"
                size={16}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          </View>

          {/* Quick Presets Strip */}
          <View style={styles.presetsRow}>
            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                },
              ]}
              onPress={() => handlePreset('this_month')}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                This Month
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                },
              ]}
              onPress={() => handlePreset('last_month')}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Last Month
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                },
              ]}
              onPress={() => handlePreset('last_7')}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Last 7 Days
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.presetChip,
                {
                  backgroundColor: isDark ? '#1f1f1f' : '#f8fafc',
                  borderColor: isDark ? '#2c2c2c' : '#e2e8f0',
                },
              ]}
              onPress={() => handlePreset('last_30')}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: isDark ? '#d4d4d4' : '#475569' },
                ]}
              >
                Last 30 Days
              </Text>
            </TouchableOpacity>
          </View>

          {/* Active Range Preview */}
          <View
            style={[
              styles.rangePreviewBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
                borderColor: isDark ? '#2a2a2a' : '#e2e8f0',
              },
            ]}
          >
            <View style={styles.rangeCol}>
              <Text
                style={[
                  styles.rangeSub,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                START DATE
              </Text>
              <Text
                style={[
                  styles.rangeVal,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {tempStart ? formatReadable(tempStart) : 'Select Start'}
              </Text>
            </View>

            <Feather
              name="arrow-right"
              size={14}
              color={Brand.orange}
              style={{ marginHorizontal: 8 }}
            />

            <View style={[styles.rangeCol, { alignItems: 'flex-end' }]}>
              <Text
                style={[
                  styles.rangeSub,
                  { color: isDark ? '#737373' : '#94a3b8' },
                ]}
              >
                END DATE
              </Text>
              <Text
                style={[
                  styles.rangeVal,
                  { color: isDark ? '#ffffff' : '#0f172a' },
                ]}
              >
                {tempEnd
                  ? formatReadable(tempEnd)
                  : tempStart
                  ? 'Select End'
                  : '--'}
              </Text>
            </View>
          </View>

          {/* Month / Year Navigator */}
          <View style={styles.monthNavRow}>
            <TouchableOpacity
              style={[
                styles.navBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={handlePrev}
            >
              <Feather
                name="chevron-left"
                size={16}
                color={isDark ? '#ffffff' : '#0f172a'}
              />
            </TouchableOpacity>

            <View style={styles.monthYearDropdownRow}>
              <TouchableOpacity
                style={[
                  styles.dropdownTrigger,
                  {
                    backgroundColor:
                      pickerMode === 'months'
                        ? primaryAlpha(isDark ? 0.2 : 0.12)
                        : isDark
                        ? '#1f1f1f'
                        : '#f8fafc',
                    borderColor:
                      pickerMode === 'months'
                        ? Brand.orange
                        : isDark
                        ? '#2c2c2c'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => setPickerMode((m) => (m === 'months' ? 'days' : 'months'))}
              >
                <Text
                  style={[
                    styles.navMonthTitle,
                    { color: pickerMode === 'months' ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {pickerMode === 'years'
                    ? `${yearPageStart} - ${yearPageStart + 11}`
                    : MONTH_NAMES[calMonth]}
                </Text>
                {pickerMode !== 'years' && (
                  <Feather
                    name={pickerMode === 'months' ? 'chevron-up' : 'chevron-down'}
                    size={13}
                    color={pickerMode === 'months' ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
                  />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.dropdownTrigger,
                  {
                    backgroundColor:
                      pickerMode === 'years'
                        ? primaryAlpha(isDark ? 0.2 : 0.12)
                        : isDark
                        ? '#1f1f1f'
                        : '#f8fafc',
                    borderColor:
                      pickerMode === 'years'
                        ? Brand.orange
                        : isDark
                        ? '#2c2c2c'
                        : '#e2e8f0',
                  },
                ]}
                onPress={() => {
                  setYearPageStart(Math.floor(calYear / 12) * 12);
                  setPickerMode((m) => (m === 'years' ? 'days' : 'years'));
                }}
              >
                <Text
                  style={[
                    styles.navMonthTitle,
                    { color: pickerMode === 'years' ? Brand.orange : isDark ? '#ffffff' : '#0f172a' },
                  ]}
                >
                  {calYear}
                </Text>
                <Feather
                  name={pickerMode === 'years' ? 'chevron-up' : 'chevron-down'}
                  size={13}
                  color={pickerMode === 'years' ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.navBtn,
                { backgroundColor: isDark ? '#222222' : '#f1f5f9' },
              ]}
              onPress={handleNext}
            >
              <Feather
                name="chevron-right"
                size={16}
                color={isDark ? '#ffffff' : '#0f172a'}
              />
            </TouchableOpacity>
          </View>

          {pickerMode === 'months' ? (
            <View style={styles.pickerGrid}>
              {SHORT_MONTH_NAMES.map((mName, idx) => {
                const selected = idx === calMonth;
                return (
                  <TouchableOpacity
                    key={mName}
                    style={[
                      styles.pickerCell,
                      {
                        backgroundColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#1f1f1f'
                          : '#f8fafc',
                        borderColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#2c2c2c'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      setCalMonth(idx);
                      setPickerMode('days');
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerCellText,
                        { color: selected ? '#ffffff' : isDark ? '#e5e5e5' : '#1e293b' },
                      ]}
                    >
                      {mName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : pickerMode === 'years' ? (
            <View style={styles.pickerGrid}>
              {yearsList.map((yr) => {
                const selected = yr === calYear;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[
                      styles.pickerCell,
                      {
                        backgroundColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#1f1f1f'
                          : '#f8fafc',
                        borderColor: selected
                          ? Brand.orange
                          : isDark
                          ? '#2c2c2c'
                          : '#e2e8f0',
                      },
                    ]}
                    onPress={() => {
                      setCalYear(yr);
                      setPickerMode('months');
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerCellText,
                        { color: selected ? '#ffffff' : isDark ? '#e5e5e5' : '#1e293b' },
                      ]}
                    >
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <>
              {/* Weekday Row */}
              <View style={styles.weekdayRow}>
                {WEEKDAY_NAMES.map((name, idx) => (
                  <Text
                    key={idx}
                    style={[
                      styles.weekdayText,
                      { color: isDark ? '#737373' : '#94a3b8' },
                      idx === 0 && { color: '#ef4444' },
                    ]}
                  >
                    {name}
                  </Text>
                ))}
              </View>

              {/* Days Grid */}
              <View style={styles.daysGrid}>
                {calendarDays.map((day, idx) => {
                  if (day === null) {
                    return <View key={`empty-${idx}`} style={styles.dayCell} />;
                  }

                  const mStr = String(calMonth + 1).padStart(2, '0');
                  const dStr = String(day).padStart(2, '0');
                  const currentCellDate = `${calYear}-${mStr}-${dStr}`;

                  const isStart = tempStart === currentCellDate;
                  const isEnd = tempEnd === currentCellDate;
                  const isBetween =
                    tempStart &&
                    tempEnd &&
                    new Date(currentCellDate) > new Date(tempStart) &&
                    new Date(currentCellDate) < new Date(tempEnd);
                  const isToday = currentCellDate === todayStr;

                  return (
                    <View
                      key={`day-${day}`}
                      style={[
                        styles.dayCell,
                        isBetween && [
                          styles.dayCellBetween,
                          {
                            backgroundColor: isDark
                              ? primaryAlpha(0.18)
                              : Brand.orangeBorder,
                          },
                        ],
                        isStart &&
                          tempEnd && [
                            styles.dayCellStartRange,
                            {
                              backgroundColor: isDark
                                ? primaryAlpha(0.18)
                                : Brand.orangeBorder,
                            },
                          ],
                        isEnd &&
                          tempStart && [
                            styles.dayCellEndRange,
                            {
                              backgroundColor: isDark
                                ? primaryAlpha(0.18)
                                : Brand.orangeBorder,
                            },
                          ],
                      ]}
                    >
                      <TouchableOpacity
                        style={[
                          styles.dayBtn,
                          (isStart || isEnd) && {
                            backgroundColor: Brand.orange,
                            borderRadius: 16,
                          },
                          isToday &&
                            !isStart &&
                            !isEnd && {
                              borderWidth: 1,
                              borderColor: Brand.orange,
                              borderRadius: 16,
                            },
                        ]}
                        onPress={() => handleDayPress(day)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            {
                              color:
                                isStart || isEnd
                                  ? '#ffffff'
                                  : isDark
                                  ? '#d4d4d4'
                                  : '#334155',
                              fontWeight:
                                isStart || isEnd || isToday ? '800' : '500',
                            },
                          ]}
                        >
                          {day}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          {/* Bottom Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[
                styles.clearBtn,
                {
                  backgroundColor: isDark ? '#222222' : '#f1f5f9',
                },
              ]}
              onPress={handleClear}
            >
              <Text
                style={[
                  styles.clearBtnText,
                  { color: isDark ? '#a3a3a3' : '#64748b' },
                ]}
              >
                Clear
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.applyBtn,
                { backgroundColor: Brand.orange },
              ]}
              onPress={handleApply}
            >
              <Feather name="check" size={15} color="#ffffff" />
              <Text style={styles.applyBtnText}>Apply Range</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 18,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  presetChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rangePreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  rangeCol: {
    flex: 1,
  },
  rangeSub: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rangeVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearDropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  navMonthTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 8,
  },
  pickerCell: {
    width: '31%',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCellText: {
    fontSize: 13,
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellBetween: {
    borderRadius: 0,
  },
  dayCellStartRange: {
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },
  dayCellEndRange: {
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
  },
  dayBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
});

