// Breadcrumb: bas_mobile/src/components/staff/reimbursement/ReimbursementFilterBar.tsx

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
import { Brand, primaryAlpha } from '../../../constants/theme';
import { DateRangeCalendar, DateRange } from '../../common/DateRangeCalendar';

export interface ReimbursementFilterBarProps {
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

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export const ReimbursementFilterBar: React.FC<ReimbursementFilterBarProps> = ({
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
      {/* Search & Date Range Row */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchContainer,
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
            placeholder="Search by description or category..."
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather
                name="x-circle"
                size={16}
                color={isDark ? '#737373' : '#94a3b8'}
              />
            </TouchableOpacity>
          )}
        </View>

        {onDateRangeChange && (
          <View
            style={[
              styles.dateBtn,
              {
                backgroundColor: hasDateFilter
                  ? isDark
                    ? primaryAlpha(0.14)
                    : Brand.orangeBg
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
          >
            <TouchableOpacity
              style={styles.dateBtnTouch}
              onPress={() => setCalendarVisible(true)}
              activeOpacity={0.75}
            >
              <Feather
                name="calendar"
                size={14}
                color={hasDateFilter ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
              />
              <Text
                style={[
                  styles.dateBtnText,
                  {
                    color: hasDateFilter
                      ? Brand.orange
                      : isDark
                      ? '#d4d4d4'
                      : '#475569',
                  },
                ]}
                numberOfLines={1}
              >
                {dateLabel}
              </Text>
            </TouchableOpacity>
            {hasDateFilter && (
              <TouchableOpacity
                onPress={() => onDateRangeChange({ startDate: '', endDate: '' })}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                style={styles.dateClearBtn}
              >
                <Feather name="x" size={13} color={Brand.orange} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Horizontal Status Chips with Count Badges */}
      <View style={styles.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {STATUS_TABS.map((tab) => {
            const isSelected = selectedStatus === tab.key;
            const count = statusCounts[tab.key] || 0;

            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#1a1a1a'
                      : '#f1f5f9',
                    borderColor: isSelected
                      ? Brand.orange
                      : isDark
                      ? '#262626'
                      : '#e2e8f0',
                  },
                ]}
                onPress={() => onSelectStatus(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected
                        ? '#ffffff'
                        : isDark
                        ? '#d4d4d4'
                        : '#475569',
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255,255,255,0.25)'
                        : isDark
                        ? '#2a2a2a'
                        : '#e2e8f0',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color: isSelected
                          ? '#ffffff'
                          : isDark
                          ? '#a3a3a3'
                          : '#64748b',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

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
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    maxWidth: 150,
  },
  dateBtnTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: '100%',
  },
  dateBtnText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  dateClearBtn: {
    marginLeft: 4,
    paddingLeft: 4,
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
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipText: {
    fontSize: 12,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});

