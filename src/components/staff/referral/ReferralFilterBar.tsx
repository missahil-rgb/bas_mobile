// Breadcrumb: bas_mobile/src/components/staff/referral/ReferralFilterBar.tsx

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
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export interface ReferralFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  statusCounts: Record<string, number>;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (range: DateRange) => void;
  onReset?: () => void;
}

const formatShortDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
};

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'REFERRED', label: 'Referred' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'INTERVIEWED', label: 'Interviewed' },
  { key: 'OFFERED', label: 'Offered' },
  { key: 'JOINED', label: 'Joined' },
  { key: 'REJECTED', label: 'Rejected' },
];

export const ReferralFilterBar: React.FC<ReferralFilterBarProps> = ({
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
            placeholder="Search by candidate, phone, city..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            clearButtonMode="while-editing"
          />
          {Boolean(searchTerm) && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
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
            onPress={() => setCalendarVisible(true)}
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
              onPress={() => onDateRangeChange({ startDate: '', endDate: '' })}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={13} color={Brand.orange} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Horizontal Status Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {STATUS_FILTERS.map((item) => {
          const isSelected = selectedStatus === item.key;
          const count = statusCounts[item.key] || 0;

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
              onPress={() => onSelectStatus(item.key)}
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
          title="Filter Referrals by Date"
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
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
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: 7,
    right: 7,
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
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

