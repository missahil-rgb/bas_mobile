// Breadcrumb: bas_mobile/src/components/staff/memo/MemoFilterBar.tsx

import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../hooks/useTheme';
import { Brand, primaryAlpha } from '../../../constants/theme';
import { MemoStatus } from './memoService';

export interface MemoFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: MemoStatus;
  onSelectStatus: (status: MemoStatus) => void;
  statusCounts: {
    all: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
  onOpenCalendar?: () => void;
  activeRange?: { startDate: string; endDate: string } | null;
  onClearRange?: () => void;
}

export const MemoFilterBar: React.FC<MemoFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  onOpenCalendar,
  activeRange,
  onClearRange,
}) => {
  const { theme, isDark } = useTheme();

  const filterTabs: {
    key: MemoStatus;
    label: string;
    count: number;
    activeColor: string;
  }[] = [
    {
      key: 'IN_PROGRESS',
      label: 'In Progress',
      count: statusCounts.inProgress,
      activeColor: '#3b82f6',
    },
    {
      key: 'PENDING',
      label: 'Pending',
      count: statusCounts.pending,
      activeColor: Brand.orange,
    },
    {
      key: 'COMPLETED',
      label: 'Completed',
      count: statusCounts.completed,
      activeColor: '#10b981',
    },
    {
      key: 'OVERDUE',
      label: 'Overdue',
      count: statusCounts.overdue,
      activeColor: '#ef4444',
    },
    {
      key: 'ALL',
      label: 'All',
      count: statusCounts.all,
      activeColor: Brand.orange,
    },
  ];

  const formatShortDate = (dStr: string) => {
    if (!dStr) return '';
    const [y, m, d] = dStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (isNaN(dateObj.getTime())) return dStr;
    return dateObj.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
    });
  };

  const rangeDisplayLabel = activeRange
    ? `${formatShortDate(activeRange.startDate)} - ${formatShortDate(
        activeRange.endDate
      )}`
    : '';

  return (
    <View style={styles.container}>
      {/* Search Input Row with Calendar Action */}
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
            size={15}
            color={isDark ? '#737373' : '#94a3b8'}
            style={styles.searchIcon}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            placeholder="Search memo #, client, file #, work..."
            placeholderTextColor={isDark ? '#737373' : '#94a3b8'}
            value={searchTerm}
            onChangeText={onSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity
              onPress={() => onSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearBtn}
            >
              <Feather
                name="x"
                size={14}
                color={isDark ? '#a3a3a3' : '#64748b'}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Date Filter Action Button */}
        {onOpenCalendar && (
          <TouchableOpacity
            style={[
              styles.calendarBtn,
              {
                backgroundColor: activeRange
                  ? isDark
                    ? primaryAlpha(0.18)
                    : Brand.orangeBg
                  : isDark
                  ? '#141414'
                  : '#ffffff',
                borderColor: activeRange
                  ? Brand.orange
                  : isDark
                  ? '#262626'
                  : '#e2e8f0',
              },
            ]}
            onPress={onOpenCalendar}
            activeOpacity={0.7}
          >
            <Feather
              name="calendar"
              size={15}
              color={activeRange ? Brand.orange : isDark ? '#a3a3a3' : '#64748b'}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Active Date Range Tag (if selected) */}
      {activeRange && (
        <View
          style={[
            styles.activeRangeBanner,
            {
              backgroundColor: isDark
                ? primaryAlpha(0.12)
                : Brand.orangeBg,
              borderColor: isDark
                ? primaryAlpha(0.28)
                : '#fed7aa',
            },
          ]}
        >
          <View style={styles.activeRangeLeft}>
            <Feather name="filter" size={12} color={Brand.orange} />
            <Text
              style={[
                styles.activeRangeText,
                { color: isDark ? '#fed7aa' : '#9a3412' },
              ]}
            >
              Filtered by: {rangeDisplayLabel}
            </Text>
          </View>
          {onClearRange && (
            <TouchableOpacity
              onPress={onClearRange}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Feather
                name="x"
                size={13}
                color={isDark ? '#fdba74' : Brand.deepOrange}
              />
            </TouchableOpacity>
          )}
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.textTabsScroll}
        >
          {filterTabs.map((tab) => {
            const isSelected = selectedStatus === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.textTabItem}
                onPress={() => onSelectStatus(tab.key)}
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
                            : tab.activeColor
                          : isDark
                          ? '#8c8c8c'
                          : '#64748b',
                        fontWeight: isSelected ? '800' : '600',
                      },
                    ]}
                  >
                    {tab.label}
                    <Text
                      style={[
                        styles.textTabCount,
                        {
                          color: isSelected
                            ? tab.activeColor
                            : isDark
                            ? '#737373'
                            : '#94a3b8',
                          fontWeight: isSelected ? '800' : '500',
                        },
                      ]}
                    >
                      {' '}
                      {tab.count}
                    </Text>
                  </Text>
                </View>

                {/* Active Indicator Bar right upon the bottom baseline */}
                {isSelected ? (
                  <View
                    style={[
                      styles.activeTabIndicator,
                      { backgroundColor: tab.activeColor },
                    ]}
                  />
                ) : (
                  <View style={styles.inactiveTabIndicator} />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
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
  clearBtn: {
    padding: 4,
  },
  calendarBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRangeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  activeRangeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeRangeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  textTabsContainer: {
    borderBottomWidth: 1.5,
    marginTop: 4,
  },
  textTabsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  textTabItem: {
    position: 'relative',
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
  },
  textTabLabel: {
    fontSize: 12.5,
    letterSpacing: -0.2,
  },
  textTabCount: {
    fontSize: 11,
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: -1.5,
    left: 8,
    right: 8,
    height: 3,
    borderRadius: 2,
  },
  inactiveTabIndicator: {
    height: 0,
  },
});

