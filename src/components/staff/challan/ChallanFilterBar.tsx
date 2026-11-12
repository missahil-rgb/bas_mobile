// Breadcrumb: bas_mobile/src/components/staff/challan/ChallanFilterBar.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Brand } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { CHALLAN_TYPES, MONTH_NAMES, TYPE_CONFIG } from './challanConstants';
import {
  DateRangeCalendar,
  DateRange,
} from '../../common/DateRangeCalendar';

interface ChallanFilterBarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  selectedType: string;
  onTypeChange: (type: string) => void;
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  selectedYear: string | number;
  onYearChange: (year: string | number) => void;
  startDate: string;
  endDate: string;
  onDateRangeChange: (range: { startDate: string; endDate: string }) => void;
  onReset: () => void;
  onRefresh: () => void;
  loading: boolean;
  isFiltered: boolean;
  typeCounts?: Record<string, number>;
}

export const ChallanFilterBar: React.FC<ChallanFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedType,
  onTypeChange,
  selectedMonth,
  onMonthChange,
  selectedYear,
  onYearChange,
  startDate,
  endDate,
  onDateRangeChange,
  onReset,
  onRefresh,
  loading,
  isFiltered,
  typeCounts = {},
}) => {
  const { theme, isDark } = useTheme();

  // Modals for Month, Year, and DateRange
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [showDateRange, setShowDateRange] = useState(false);

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i);

  // Quick type options
  const TYPE_OPTIONS = [
    { label: 'All', value: '', dotColor: '#94a3b8' },
    ...CHALLAN_TYPES.map((t) => ({
      label: t,
      value: t,
      dotColor: TYPE_CONFIG[t]?.color || '#0284c7',
    })),
  ];

  const hasDateRange = !!startDate && !!endDate;

  return (
    <View style={styles.container}>
      {/* 1. Search Row with Clear, Reset & Refresh */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchWrapper,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={16}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search client, firm, file or ref no..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchQuery}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearSearchBtn}
            >
              <Feather
                name="x"
                size={14}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          )}
        </View>

        {isFiltered && (
          <TouchableOpacity
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark ? '#222222' : '#f1f5f9',
                borderColor: isDark ? '#333333' : '#e2e8f0',
              },
            ]}
            onPress={onReset}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="rotate-ccw"
              size={14}
              color={isDark ? '#ffffff' : '#0f172a'}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.iconBtn,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          activeOpacity={0.7}
          onPress={onRefresh}
        >
          <Feather
            name="refresh-cw"
            size={14}
            color={loading ? Brand.orange : theme.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* 2. Single-line Horizontal Scroll Pill Chips (Matching Penalties/Appointments page) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statusScroll}
      >
        {TYPE_OPTIONS.map((opt) => {
          const isSelected = selectedType === opt.value;
          const count =
            opt.value === ''
              ? typeCounts.all
              : typeCounts[opt.value];

          return (
            <TouchableOpacity
              key={opt.value || 'ALL'}
              style={[
                styles.statusChip,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isSelected
                    ? isDark
                      ? '#ffffff'
                      : '#0f172a'
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => onTypeChange(opt.value)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : opt.dotColor,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusChipText,
                  {
                    color: isSelected
                      ? isDark
                        ? '#0f172a'
                        : '#ffffff'
                      : isDark
                      ? '#d4d4d4'
                      : '#475569',
                    fontWeight: isSelected ? '800' : '600',
                  },
                ]}
              >
                {opt.label}
              </Text>

              {count !== undefined && (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(0,0,0,0.15)'
                          : 'rgba(255,255,255,0.2)'
                        : isDark
                        ? '#222222'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color: isSelected
                          ? isDark
                            ? '#0f172a'
                            : '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 3. Secondary Filters Row: Month, Year & Date Range Pickers */}
      <View style={styles.secondaryFilterRow}>
        {/* Month Dropdown Button */}
        <TouchableOpacity
          style={[
            styles.secFilterBtn,
            {
              backgroundColor: selectedMonth
                ? isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5'
                : isDark
                ? '#141414'
                : '#ffffff',
              borderColor: selectedMonth
                ? '#10b981'
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
          onPress={() => setShowMonthPicker(true)}
          activeOpacity={0.7}
        >
          <Feather
            name="calendar"
            size={12}
            color={selectedMonth ? '#10b981' : theme.textMuted}
          />
          <Text
            style={[
              styles.secFilterBtnText,
              {
                color: selectedMonth
                  ? '#10b981'
                  : theme.textSecondary,
                fontWeight: selectedMonth ? '700' : '500',
              },
            ]}
            numberOfLines={1}
          >
            {selectedMonth || 'Month'}
          </Text>
          {selectedMonth ? (
            <TouchableOpacity
              onPress={() => onMonthChange('')}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="x" size={11} color="#10b981" />
            </TouchableOpacity>
          ) : (
            <Feather name="chevron-down" size={12} color={theme.textMuted} />
          )}
        </TouchableOpacity>

        {/* Year Dropdown Button */}
        <TouchableOpacity
          style={[
            styles.secFilterBtn,
            {
              backgroundColor: selectedYear
                ? isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5'
                : isDark
                ? '#141414'
                : '#ffffff',
              borderColor: selectedYear
                ? '#10b981'
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
          onPress={() => setShowYearPicker(true)}
          activeOpacity={0.7}
        >
          <Feather
            name="filter"
            size={12}
            color={selectedYear ? '#10b981' : theme.textMuted}
          />
          <Text
            style={[
              styles.secFilterBtnText,
              {
                color: selectedYear
                  ? '#10b981'
                  : theme.textSecondary,
                fontWeight: selectedYear ? '700' : '500',
              },
            ]}
            numberOfLines={1}
          >
            {selectedYear ? String(selectedYear) : 'Year'}
          </Text>
          {selectedYear ? (
            <TouchableOpacity
              onPress={() => onYearChange('')}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="x" size={11} color="#10b981" />
            </TouchableOpacity>
          ) : (
            <Feather name="chevron-down" size={12} color={theme.textMuted} />
          )}
        </TouchableOpacity>

        {/* Date Range Button */}
        <TouchableOpacity
          style={[
            styles.secFilterBtn,
            {
              backgroundColor: hasDateRange
                ? isDark
                  ? 'rgba(16, 185, 129, 0.12)'
                  : '#ecfdf5'
                : isDark
                ? '#141414'
                : '#ffffff',
              borderColor: hasDateRange
                ? '#10b981'
                : isDark
                ? '#262626'
                : '#e2e8f0',
            },
          ]}
          onPress={() => setShowDateRange(true)}
          activeOpacity={0.7}
        >
          <Feather
            name="clock"
            size={12}
            color={hasDateRange ? '#10b981' : theme.textMuted}
          />
          <Text
            style={[
              styles.secFilterBtnText,
              {
                color: hasDateRange ? '#10b981' : theme.textSecondary,
                fontWeight: hasDateRange ? '700' : '500',
              },
            ]}
            numberOfLines={1}
          >
            {hasDateRange
              ? `${startDate.substring(5)} to ${endDate.substring(5)}`
              : 'Date Range'}
          </Text>
          {hasDateRange ? (
            <TouchableOpacity
              onPress={() => onDateRangeChange({ startDate: '', endDate: '' })}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather name="x" size={11} color="#10b981" />
            </TouchableOpacity>
          ) : (
            <Feather name="chevron-down" size={12} color={theme.textMuted} />
          )}
        </TouchableOpacity>
      </View>

      {/* Month Picker Sheet Modal */}
      {showMonthPicker && (
        <Modal
          transparent
          animationType="fade"
          visible={showMonthPicker}
          onRequestClose={() => setShowMonthPicker(false)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowMonthPicker(false)}
          >
            <View
              style={[
                styles.modalSheet,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  Select Tax Month
                </Text>
                <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 320 }}>
                <TouchableOpacity
                  style={[
                    styles.pickerItem,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    onMonthChange('');
                    setShowMonthPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      { color: selectedMonth === '' ? '#10b981' : theme.text },
                    ]}
                  >
                    All Months
                  </Text>
                  {selectedMonth === '' && (
                    <Feather name="check" size={16} color="#10b981" />
                  )}
                </TouchableOpacity>
                {MONTH_NAMES.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.pickerItem,
                      { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                    ]}
                    onPress={() => {
                      onMonthChange(m);
                      setShowMonthPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        { color: selectedMonth === m ? '#10b981' : theme.text },
                      ]}
                    >
                      {m}
                    </Text>
                    {selectedMonth === m && (
                      <Feather name="check" size={16} color="#10b981" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Year Picker Sheet Modal */}
      {showYearPicker && (
        <Modal
          transparent
          animationType="fade"
          visible={showYearPicker}
          onRequestClose={() => setShowYearPicker(false)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowYearPicker(false)}
          >
            <View
              style={[
                styles.modalSheet,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                  borderColor: isDark ? '#262626' : '#e2e8f0',
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  Select Tax Year
                </Text>
                <TouchableOpacity onPress={() => setShowYearPicker(false)}>
                  <Feather name="x" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 260 }}>
                <TouchableOpacity
                  style={[
                    styles.pickerItem,
                    { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                  ]}
                  onPress={() => {
                    onYearChange('');
                    setShowYearPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      { color: selectedYear === '' ? '#10b981' : theme.text },
                    ]}
                  >
                    All Years
                  </Text>
                  {selectedYear === '' && (
                    <Feather name="check" size={16} color="#10b981" />
                  )}
                </TouchableOpacity>
                {yearOptions.map((y) => (
                  <TouchableOpacity
                    key={y}
                    style={[
                      styles.pickerItem,
                      { borderBottomColor: isDark ? '#262626' : '#f1f5f9' },
                    ]}
                    onPress={() => {
                      onYearChange(y);
                      setShowYearPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        {
                          color:
                            String(selectedYear) === String(y)
                              ? '#10b981'
                              : theme.text,
                        },
                      ]}
                    >
                      {y}
                    </Text>
                    {String(selectedYear) === String(y) && (
                      <Feather name="check" size={16} color="#10b981" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Date Range Calendar */}
      <DateRangeCalendar
        visible={showDateRange}
        startDate={startDate}
        endDate={endDate}
        onClose={() => setShowDateRange(false)}
        onApply={(range: DateRange) => {
          onDateRangeChange({
            startDate: range.startDate,
            endDate: range.endDate,
          });
          setShowDateRange(false);
        }}
        title="Filter by Date Range"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusScroll: {
    flexDirection: 'row',
    gap: 7,
    paddingRight: 8,
    marginBottom: 10,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  secondaryFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  secFilterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
  },
  secFilterBtnText: {
    fontSize: 11,
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(100, 116, 139, 0.15)',
    marginBottom: 6,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  pickerItemText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

