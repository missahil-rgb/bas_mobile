// Breadcrumb: bas_mobile/src/components/admin/reimbursement/AdminReimbursementFilterBar.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export interface AdminReimbursementFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: {
    ALL: number;
    PENDING: number;
    APPROVED: number;
    REJECTED: number;
  };
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (range: DateRange) => void;
}

const formatShortDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
};

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'In Review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export const AdminReimbursementFilterBar: React.FC<AdminReimbursementFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  startDate = '',
  endDate = '',
  onDateRangeChange,
}) => {
  const { isDark } = useTheme();
  const [calendarVisible, setCalendarVisible] = useState(false);

  const hasDateFilter = Boolean(startDate || endDate);
  const dateLabel = hasDateFilter
    ? startDate && endDate && startDate !== endDate
      ? `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`
      : formatShortDate(startDate || endDate)
    : 'Date';

  return (
    <View style={styles.container}>
      {/* Search Bar Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={14}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search by staff, category, notes..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={14}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {onDateRangeChange && (
          <TouchableOpacity
            style={[
              styles.calendarBtn,
              {
                backgroundColor: hasDateFilter
                  ? isDark
                    ? 'rgba(249, 115, 22, 0.15)'
                    : '#fff7ed'
                  : isDark
                    ? '#141414'
                    : '#ffffff',
                borderColor: hasDateFilter
                  ? Brand.orange
                  : isDark
                    ? '#262626'
                    : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              setCalendarVisible(true);
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="calendar"
              size={16}
              color={
                hasDateFilter
                  ? Brand.orange
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
            />
            {hasDateFilter ? <View style={styles.activeDot} /> : null}
          </TouchableOpacity>
        )}
      </View>

      {hasDateFilter && onDateRangeChange ? (
        <View style={styles.activeDateRow}>
          <View
            style={[
              styles.activeDatePill,
              {
                backgroundColor: isDark
                  ? 'rgba(249, 115, 22, 0.12)'
                  : '#fff7ed',
                borderColor: isDark
                  ? 'rgba(249, 115, 22, 0.25)'
                  : '#fed7aa',
              },
            ]}
          >
            <Feather name="calendar" size={11} color={Brand.orange} />
            <Text style={[styles.activeDateText, { color: Brand.orange }]}>
              {dateLabel}
            </Text>
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onDateRangeChange({ startDate: '', endDate: '' });
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={13} color={Brand.orange} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Horizontal Status Chips (All, In Review, Approved, Rejected) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {STATUS_TABS.map((item) => {
          const isSelected = selectedStatus === item.key;
          const count = statusCounts[item.key as keyof typeof statusCounts] || 0;

          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#1a1a1a'
                    : '#ffffff',
                  borderColor: isSelected
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onSelectStatus(item.key);
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color: isSelected
                      ? '#ffffff'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isSelected ? '700' : '600',
                  },
                ]}
              >
                {item.label}
              </Text>
              {count > 0 && (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.25)'
                        : isDark
                        ? '#262626'
                        : '#f1f5f9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                          ? '#737373'
                          : '#94a3b8',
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

      {onDateRangeChange && (
        <DateRangeCalendar
          visible={calendarVisible}
          onClose={() => setCalendarVisible(false)}
          startDate={startDate}
          endDate={endDate}
          onApply={(range) => {
            setCalendarVisible(false);
            onDateRangeChange(range);
          }}
          title="Filter Claims by Date"
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 38,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  calendarBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.orange,
  },
  activeDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeDatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  activeDateText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 7,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
