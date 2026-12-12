// Breadcrumb: bas_mobile/src/components/admin/appointment/AdminAppointmentFilterBar.tsx

import React from 'react';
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
import { hapticFeedback } from '../../../utils/haptics';
import { AppointmentStatusFilter } from './adminAppointmentService';

export interface AdminAppointmentFilterBarProps {
  count: number;
  searchTerm: string;
  onSearchChange: (text: string) => void;
  statusFilter: AppointmentStatusFilter;
  onStatusChange: (status: AppointmentStatusFilter) => void;
  statusCounts: Record<string, number>;
  todayOnly: boolean;
  onToggleToday: () => void;
  todayCount: number;
  startDate: string;
  endDate: string;
  onOpenDateFilter: () => void;
  onClearDateFilter: () => void;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  onResetFilters: () => void;
  isFiltered: boolean;
  sortLabel: string;
  onCycleSort: () => void;
}

const formatShortDate = (ymd: string): string => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const AdminAppointmentFilterBar: React.FC<AdminAppointmentFilterBarProps> = ({
  count,
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  statusCounts,
  todayOnly,
  onToggleToday,
  todayCount,
  startDate,
  endDate,
  onOpenDateFilter,
  onClearDateFilter,
  activeAdvancedCount,
  onOpenAdvancedFilters,
  onResetFilters,
  isFiltered,
  sortLabel,
  onCycleSort,
}) => {
  const { isDark } = useTheme();
  const hasDateRange = Boolean(startDate || endDate);
  const dateChipText = !hasDateRange
    ? 'Date Range'
    : startDate && endDate && startDate === endDate
      ? formatShortDate(startDate)
      : `${formatShortDate(startDate) || 'Start'} - ${formatShortDate(endDate) || 'End'}`;

  return (
    <View style={styles.container}>
      {/* Search Bar + Filter Button + Reset Button (matching AdminMemoFilterBar) */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBarWrapper,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <Feather
            name="search"
            size={15}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
            placeholder="Search title, client, staff, ref..."
            placeholderTextColor={isDark ? '#525252' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {searchTerm ? (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearBtn}
            >
              <Feather name="x-circle" size={14} color={isDark ? '#737373' : '#94a3b8'} />
            </TouchableOpacity>
          ) : null}

          <View
            style={[
              styles.countPill,
              {
                backgroundColor: isDark ? '#1f1f1f' : '#f1f5f9',
              },
            ]}
          >
            <Text style={[styles.countPillText, { color: isDark ? '#a3a3a3' : '#64748b' }]}>
              {count}
            </Text>
          </View>
        </View>

        {/* Filter Button */}
        <TouchableOpacity
          style={[
            styles.filterBtn,
            {
              backgroundColor:
                activeAdvancedCount > 0
                  ? isDark
                    ? primaryAlpha(0.16)
                    : Brand.orangeBg
                  : isDark
                    ? '#141414'
                    : '#ffffff',
              borderColor:
                activeAdvancedCount > 0
                  ? Brand.orange
                  : isDark
                    ? '#262626'
                    : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onOpenAdvancedFilters();
          }}
          activeOpacity={0.78}
          accessibilityLabel="Filter appointments"
        >
          <Feather
            name="sliders"
            size={15}
            color={
              activeAdvancedCount > 0
                ? Brand.orange
                : isDark
                  ? '#d4d4d4'
                  : '#475569'
            }
          />
          {activeAdvancedCount > 0 ? (
            <View style={styles.filterDot}>
              <Text style={styles.filterDotText}>{activeAdvancedCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {/* Reset Filter Button */}
        {isFiltered ? (
          <TouchableOpacity
            style={[
              styles.resetFilterBtn,
              {
                backgroundColor: isDark
                  ? primaryAlpha(0.16)
                  : Brand.orangeBg,
                borderColor: Brand.orange,
              },
            ]}
            onPress={() => {
              hapticFeedback.medium();
              onResetFilters();
            }}
            activeOpacity={0.78}
            accessibilityLabel="Reset filters"
          >
            <Feather name="rotate-ccw" size={14} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Horizontal Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {/* ALL Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'ALL' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'ALL' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusChange('ALL');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              statusFilter === 'ALL'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            All ({statusCounts.ALL ?? 0})
          </Text>
        </TouchableOpacity>

        {/* DATE RANGE Quick Filter Chip (matching Portal) */}
        <View
          style={[
            styles.chip,
            hasDateRange && [
              styles.chipActive,
              {
                backgroundColor: isDark
                  ? 'rgba(14, 165, 233, 0.2)'
                  : '#e0f2fe',
                borderColor: isDark
                  ? 'rgba(14, 165, 233, 0.45)'
                  : '#38bdf8',
              },
            ],
            !hasDateRange && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
        >
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center' }}
            onPress={() => {
              hapticFeedback.selection();
              onOpenDateFilter();
            }}
            activeOpacity={0.7}
          >
            <Feather
              name="calendar"
              size={11}
              color={
                hasDateRange
                  ? isDark
                    ? '#38bdf8'
                    : '#0284c7'
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.chipText,
                hasDateRange
                  ? {
                      color: isDark ? '#38bdf8' : '#0284c7',
                      fontWeight: '700',
                    }
                  : { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {dateChipText}
            </Text>
          </TouchableOpacity>
          {hasDateRange ? (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onClearDateFilter();
              }}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
              style={{ marginLeft: 6 }}
            >
              <Feather
                name="x"
                size={12}
                color={isDark ? '#38bdf8' : '#0284c7'}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* TODAY Toggle Chip */}
        <TouchableOpacity
          style={[
            styles.chip,
            todayOnly && [
              styles.chipActive,
              { backgroundColor: '#06b6d4', borderColor: '#06b6d4' },
            ],
            !todayOnly && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onToggleToday();
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="clock"
            size={11}
            color={todayOnly ? '#ffffff' : isDark ? '#06b6d4' : '#0891b2'}
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.chipText,
              todayOnly
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Today ({todayCount})
          </Text>
        </TouchableOpacity>

        {/* SCHEDULED Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'SCHEDULED' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'SCHEDULED' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusChange('SCHEDULED');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              statusFilter === 'SCHEDULED'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Scheduled ({statusCounts.SCHEDULED ?? 0})
          </Text>
        </TouchableOpacity>

        {/* IN_PROGRESS Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'IN_PROGRESS' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'IN_PROGRESS' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusChange('IN_PROGRESS');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              statusFilter === 'IN_PROGRESS'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            In Progress ({statusCounts.IN_PROGRESS ?? 0})
          </Text>
        </TouchableOpacity>

        {/* COMPLETED Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'COMPLETED' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'COMPLETED' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusChange('COMPLETED');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              statusFilter === 'COMPLETED'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Completed ({statusCounts.COMPLETED ?? 0})
          </Text>
        </TouchableOpacity>

        {/* CANCELLED Filter */}
        <TouchableOpacity
          style={[
            styles.chip,
            statusFilter === 'CANCELLED' && [
              styles.chipActive,
              { backgroundColor: Brand.orange, borderColor: Brand.orange },
            ],
            statusFilter !== 'CANCELLED' && {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onStatusChange('CANCELLED');
          }}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.chipText,
              statusFilter === 'CANCELLED'
                ? styles.chipTextActive
                : { color: isDark ? '#a3a3a3' : '#64748b' },
            ]}
          >
            Cancelled ({statusCounts.CANCELLED ?? 0})
          </Text>
        </TouchableOpacity>

        {/* Sort Pill */}
        <TouchableOpacity
          style={[
            styles.chip,
            styles.sortChip,
            {
              backgroundColor: isDark ? '#1a1a1a' : '#f8fafc',
              borderColor: isDark ? '#333333' : '#cbd5e1',
            },
          ]}
          onPress={() => {
            hapticFeedback.selection();
            onCycleSort();
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="sliders"
            size={11}
            color={Brand.orange}
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.sortChipText, { color: isDark ? '#f1f5f9' : '#1e293b' }]}>
            {sortLabel}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBarWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterDotText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  resetFilterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  clearBtn: {
    padding: 4,
    marginRight: 4,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  filterScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipActive: {
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  sortChip: {
    paddingHorizontal: 10,
  },
  sortChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
