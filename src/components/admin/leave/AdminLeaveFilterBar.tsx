// Breadcrumb: bas_mobile/src/components/admin/leave/AdminLeaveFilterBar.tsx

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

export interface AdminLeaveFilterBarProps {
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
  activeFilterCount?: number;
  onOpenFilters?: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'In Review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export const AdminLeaveFilterBar: React.FC<AdminLeaveFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  statusCounts,
  activeFilterCount = 0,
  onOpenFilters,
  onResetFilters,
  isFiltered,
  onInteractionStart,
  onInteractionEnd,
}) => {
  const { isDark } = useTheme();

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
            placeholder="Search by staff, leave type, reason..."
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

        {onOpenFilters && (
          <TouchableOpacity
            style={[
              styles.filterBtn,
              {
                backgroundColor:
                  activeFilterCount > 0
                    ? isDark
                      ? primaryAlpha(0.16)
                      : Brand.orangeBg
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                borderColor:
                  activeFilterCount > 0
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onOpenFilters();
            }}
            activeOpacity={0.78}
          >
            <Feather
              name="sliders"
              size={15}
              color={
                activeFilterCount > 0
                  ? Brand.orange
                  : isDark
                  ? '#d4d4d4'
                  : '#475569'
              }
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {onResetFilters &&
          Boolean(
            isFiltered ||
              activeFilterCount > 0 ||
              Boolean(searchTerm.trim()) ||
              selectedStatus !== 'ALL'
          ) ? (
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

      {/* Horizontal Status Chips */}
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onTouchStart={onInteractionStart}
        onTouchEnd={onInteractionEnd}
        onTouchCancel={onInteractionEnd}
      >
        <ScrollView
          horizontal
          nestedScrollEnabled={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
          onScrollBeginDrag={onInteractionStart}
          onScrollEndDrag={onInteractionEnd}
          onMomentumScrollEnd={onInteractionEnd}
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
      </View>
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
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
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
  filterBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  resetBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
