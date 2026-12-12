// Breadcrumb: bas_mobile/src/components/admin/video/AdminVideoFilterBar.tsx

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
import { VideoMeetingStats, VideoMeetingStatusFilter } from './adminVideoService';

export interface AdminVideoFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: VideoMeetingStatusFilter;
  onSelectStatus: (status: VideoMeetingStatusFilter) => void;
  stats: VideoMeetingStats;
  cancelledCount: number;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  sortLabel: string;
  sortDir: 'asc' | 'desc';
  onCycleSort: () => void;
  onChipsTouchStart?: () => void;
  onChipsTouchEnd?: () => void;
}

const STATUS_TABS: { key: VideoMeetingStatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'TODAY', label: 'Today' },
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const AdminVideoFilterBar: React.FC<AdminVideoFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  stats,
  cancelledCount,
  activeAdvancedCount,
  onOpenAdvancedFilters,
  onResetFilters,
  isFiltered,
  sortLabel,
  sortDir,
  onCycleSort,
  onChipsTouchStart,
  onChipsTouchEnd,
}) => {
  const { isDark } = useTheme();

  const getTabCount = (key: VideoMeetingStatusFilter): number => {
    if (key === 'ALL') return stats.total;
    if (key === 'TODAY') return stats.today;
    if (key === 'UPCOMING') return stats.upcoming;
    if (key === 'COMPLETED') return stats.completed;
    if (key === 'CANCELLED') return cancelledCount;
    return 0;
  };

  return (
    <View style={styles.container}>
      {/* Search Bar + Filter Sliders + Conditional Reset Filter Button */}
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
            placeholder="Search title, host, guest, Zoom ID..."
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
          {activeAdvancedCount > 0 && (
            <View style={styles.filterDot}>
              <Text style={styles.filterDotText}>{activeAdvancedCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {onResetFilters && Boolean(isFiltered) ? (
          <TouchableOpacity
            style={[
              styles.resetBtn,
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
            activeOpacity={0.75}
            accessibilityLabel="Reset all filters"
          >
            <Feather name="rotate-ccw" size={14} color={Brand.orange} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Responder-safe Horizontal Status & Sort Chips */}
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onTouchStart={onChipsTouchStart}
        onTouchEnd={onChipsTouchEnd}
        onTouchCancel={onChipsTouchEnd}
      >
        <ScrollView
          horizontal
          nestedScrollEnabled={true}
          directionalLockEnabled={true}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={onChipsTouchStart}
          onScrollEndDrag={onChipsTouchEnd}
          onMomentumScrollEnd={onChipsTouchEnd}
          contentContainerStyle={styles.chipsScroll}
        >
          {STATUS_TABS.map((item) => {
            const isSelected = selectedStatus === item.key;
            const badgeCount = getTabCount(item.key);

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
                {badgeCount > 0 && (
                  <View
                    style={[
                      styles.chipCount,
                      {
                        backgroundColor: isSelected
                          ? 'rgba(255,255,255,0.22)'
                          : isDark
                            ? '#262626'
                            : '#f1f5f9',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipCountText,
                        {
                          color: isSelected
                            ? '#ffffff'
                            : isDark
                              ? '#d4d4d4'
                              : '#475569',
                        },
                      ]}
                    >
                      {badgeCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* Sort Pill */}
          <TouchableOpacity
            style={[
              styles.chip,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderColor: isDark ? '#262626' : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onCycleSort();
            }}
            activeOpacity={0.75}
          >
            <Feather
              name={sortDir === 'desc' ? 'arrow-down' : 'arrow-up'}
              size={11}
              color={Brand.orange}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.chipLabel,
                { color: isDark ? '#d4d4d4' : '#334155', fontWeight: '700' },
              ]}
            >
              {sortLabel}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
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
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  resetBtn: {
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
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterDotText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 7,
    paddingBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 12,
  },
  chipCount: {
    paddingHorizontal: 5.5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  chipCountText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
