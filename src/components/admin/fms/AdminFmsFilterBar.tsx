// Breadcrumb: bas_mobile/src/components/admin/fms/AdminFmsFilterBar.tsx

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
import { FmsSortOrder } from './adminFmsService';

export interface AdminFmsFilterBarProps {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  sortOrder: FmsSortOrder;
  onToggleSort: () => void;
  fromDate: string;
  toDate: string;
  onOpenDateCalendar: () => void;
  onClearAllFilters: () => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

const formatShortChipDate = (ymd: string): string => {
  if (!ymd) return '';
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const AdminFmsFilterBar: React.FC<AdminFmsFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  sortOrder,
  onToggleSort,
  fromDate,
  toDate,
  onOpenDateCalendar,
  onClearAllFilters,
  onInteractionStart,
  onInteractionEnd,
}) => {
  const { isDark } = useTheme();

  const hasDateFilter = Boolean(fromDate.trim() || toDate.trim());
  const hasAnyFilter = Boolean(
    searchTerm.trim() || hasDateFilter || sortOrder !== 'desc'
  );

  const dateChipLabel = hasDateFilter
    ? `${formatShortChipDate(fromDate) || 'Start'} – ${formatShortChipDate(toDate) || 'End'}`
    : 'Date Range';

  return (
    <View style={styles.container}>
      {/* Full-width Search Bar */}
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
          placeholder="Search workflows, creator, fields..."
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

      {/* Sort & DateRangeCalendar Chips */}
      <View
        onTouchStart={onInteractionStart}
        onTouchEnd={onInteractionEnd}
        onTouchCancel={onInteractionEnd}
      >
        <ScrollView
          horizontal
          nestedScrollEnabled={true}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={onInteractionStart}
          onScrollEndDrag={onInteractionEnd}
          onMomentumScrollEnd={onInteractionEnd}
          contentContainerStyle={styles.chipsScroll}
        >
          <TouchableOpacity
            style={[
              styles.chip,
              {
                backgroundColor:
                  sortOrder !== 'desc'
                    ? isDark
                      ? primaryAlpha(0.14)
                      : Brand.orangeBg
                    : isDark
                      ? '#141414'
                      : '#ffffff',
                borderColor:
                  sortOrder !== 'desc'
                    ? Brand.orange
                    : isDark
                      ? '#262626'
                      : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onToggleSort();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name={sortOrder === 'desc' ? 'arrow-down' : 'arrow-up'}
              size={12}
              color={
                sortOrder !== 'desc'
                  ? Brand.orange
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
            />
            <Text
              style={[
                styles.chipLabel,
                {
                  color:
                    sortOrder !== 'desc'
                      ? Brand.orange
                      : isDark
                        ? '#d4d4d4'
                        : '#334155',
                },
              ]}
            >
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chip,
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
            onPress={() => {
              hapticFeedback.selection();
              onOpenDateCalendar();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="calendar"
              size={12}
              color={
                hasDateFilter
                  ? Brand.orange
                  : isDark
                    ? '#a3a3a3'
                    : '#64748b'
              }
            />
            <Text
              style={[
                styles.chipLabel,
                {
                  color: hasDateFilter
                    ? Brand.orange
                    : isDark
                      ? '#d4d4d4'
                      : '#334155',
                },
              ]}
            >
              {dateChipLabel}
            </Text>
          </TouchableOpacity>

          {hasAnyFilter ? (
            <TouchableOpacity
              style={[
                styles.chip,
                {
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.12)'
                    : '#fef2f2',
                  borderColor: isDark ? '#451a1a' : '#fecaca',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onClearAllFilters();
              }}
              activeOpacity={0.78}
            >
              <Feather name="rotate-ccw" size={11} color="#ef4444" />
              <Text style={[styles.chipLabel, { color: '#ef4444' }]}>
                Clear
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
  },
  searchBar: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 0,
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 33,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});
