// Breadcrumb: bas_mobile/src/components/admin/visitor/AdminVisitorFilterBar.tsx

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
import { Brand } from '../../../constants/theme';
import { hapticFeedback } from '../../../utils/haptics';

export interface AdminVisitorFilterBarProps {
  count: number;
  searchTerm: string;
  onSearchChange: (text: string) => void;
  startDate: string;
  endDate: string;
  onOpenDateFilter: () => void;
  onClearDateFilter: () => void;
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
    year: 'numeric',
  });
};

export const AdminVisitorFilterBar: React.FC<AdminVisitorFilterBarProps> = ({
  count,
  searchTerm,
  onSearchChange,
  startDate,
  endDate,
  onOpenDateFilter,
  onClearDateFilter,
  sortLabel,
  onCycleSort,
}) => {
  const { isDark } = useTheme();
  const hasDateFilter = Boolean(startDate || endDate);

  const dateChipLabel = !hasDateFilter
    ? 'Date Filter'
    : startDate && endDate && startDate === endDate
      ? formatShortDate(startDate)
      : `${formatShortDate(startDate) || 'Start'} - ${formatShortDate(endDate) || 'End'}`;

  return (
    <View style={styles.container}>
      {/* Search Bar Wrapper with Result Count matching Users, Office Docs & Department */}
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
          size={16}
          color={isDark ? '#737373' : '#94a3b8'}
          style={styles.searchIcon}
        />
        <TextInput
          style={[styles.searchInput, { color: isDark ? '#ffffff' : '#0f172a' }]}
          placeholder="Search visitor, mobile, company, host..."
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
            <Feather name="x-circle" size={15} color={isDark ? '#737373' : '#94a3b8'} />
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
            {count} Visits
          </Text>
        </View>
      </View>

      {/* Filter Chips & Sort Row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {/* Date Filter Chip (replaces Today option) */}
        <View
          style={[
            styles.chip,
            hasDateFilter
              ? {
                  backgroundColor: isDark
                    ? 'rgba(14, 165, 233, 0.2)'
                    : '#e0f2fe',
                  borderColor: isDark
                    ? 'rgba(14, 165, 233, 0.4)'
                    : '#38bdf8',
                }
              : {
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
              size={12}
              color={
                hasDateFilter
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
                hasDateFilter
                  ? {
                      color: isDark ? '#38bdf8' : '#0284c7',
                      fontWeight: '700',
                    }
                  : { color: isDark ? '#a3a3a3' : '#64748b' },
              ]}
            >
              {dateChipLabel}
            </Text>
          </TouchableOpacity>
          {hasDateFilter ? (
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

        {/* Sort Cycle Button */}
        <TouchableOpacity
          style={[
            styles.chip,
            {
              backgroundColor: isDark ? '#141414' : '#ffffff',
              borderColor: isDark ? '#262626' : '#e2e8f0',
            },
          ]}
          onPress={onCycleSort}
          activeOpacity={0.7}
        >
          <Feather
            name="sliders"
            size={12}
            color={Brand.orange}
            style={{ marginRight: 5 }}
          />
          <Text style={[styles.chipText, { color: Brand.orange, fontWeight: '700' }]}>
            Sort: {sortLabel}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 8,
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
    marginLeft: 6,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
