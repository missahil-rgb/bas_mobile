// Breadcrumb: bas_mobile/src/components/admin/asset/AdminAssetFilterBar.tsx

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

export interface AdminAssetFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  categoryFilter: string;
  onCategoryChange: (category: string) => void;
  counts?: {
    all: number;
    available: number;
    assigned: number;
    repair: number;
    scrapped: number;
  };
  activeFilterCount?: number;
  onOpenFilters?: () => void;
  onResetFilters?: () => void;
  isFiltered?: boolean;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

const STATUS_OPTIONS = [
  { key: 'ALL', label: 'All Assets' },
  { key: 'AVAILABLE', label: 'Available' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'UNDER_REPAIR', label: 'In Repair' },
  { key: 'SCRAPPED', label: 'Scrapped' },
];

const CATEGORY_OPTIONS = [
  { key: 'ALL', label: 'All Types' },
  { key: 'LAPTOP', label: 'Laptops' },
  { key: 'DESKTOP', label: 'Desktops' },
  { key: 'MONITOR', label: 'Monitors' },
  { key: 'MOBILE', label: 'Mobiles' },
  { key: 'ACCESSORY', label: 'Accessories' },
  { key: 'FURNITURE', label: 'Furniture' },
  { key: 'OTHER', label: 'Other' },
];

export const AdminAssetFilterBar: React.FC<AdminAssetFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  counts,
  activeFilterCount = 0,
  onOpenFilters,
  onResetFilters,
  isFiltered,
  onInteractionStart,
  onInteractionEnd,
}) => {
  const { isDark } = useTheme();

  const getStatusCount = (key: string) => {
    if (!counts) return null;
    switch (key) {
      case 'ALL':
        return counts.all;
      case 'AVAILABLE':
        return counts.available;
      case 'ASSIGNED':
        return counts.assigned;
      case 'UNDER_REPAIR':
        return counts.repair;
      case 'SCRAPPED':
        return counts.scrapped;
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Input Row + Filter & Reset */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchBox,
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
            value={searchTerm}
            onChangeText={onSearchChange}
            placeholder="Search name, code, serial, holder..."
            placeholderTextColor={isDark ? '#666666' : '#94a3b8'}
            style={[
              styles.input,
              { color: isDark ? '#ffffff' : '#0f172a' },
            ]}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchTerm.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                hapticFeedback.selection();
                onSearchChange('');
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearBtn}
            >
              <Feather
                name="x-circle"
                size={15}
                color={isDark ? '#888888' : '#94a3b8'}
              />
            </TouchableOpacity>
          ) : null}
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
              statusFilter !== 'ALL' ||
              categoryFilter !== 'ALL'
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

      {/* Horizontal Status Filter Chips */}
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
        {STATUS_OPTIONS.map((item) => {
          const isActive = statusFilter === item.key;
          const count = getStatusCount(item.key);

          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#141414'
                    : '#ffffff',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onStatusChange(item.key);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: isActive
                      ? '#ffffff'
                      : isDark
                      ? '#a3a3a3'
                      : '#64748b',
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {item.label}
              </Text>
              {count !== null && count !== undefined ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isActive
                        ? 'rgba(255, 255, 255, 0.28)'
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
                        color: isActive
                          ? '#ffffff'
                          : isDark
                          ? '#888888'
                          : '#64748b',
                      },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
        </ScrollView>
      </View>

      {/* Horizontal Category Filter Chips (Secondary) */}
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
          contentContainerStyle={[styles.chipsScroll, { paddingTop: 6 }]}
          onScrollBeginDrag={onInteractionStart}
          onScrollEndDrag={onInteractionEnd}
          onMomentumScrollEnd={onInteractionEnd}
        >
        {CATEGORY_OPTIONS.map((cat) => {
          const isActive = categoryFilter === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.catChip,
                {
                  backgroundColor: isActive
                    ? isDark
                      ? primaryAlpha(0.18)
                      : Brand.orangeBg
                    : 'transparent',
                  borderColor: isActive
                    ? Brand.orange
                    : isDark
                    ? '#262626'
                    : '#e2e8f0',
                },
              ]}
              onPress={() => {
                hapticFeedback.selection();
                onCategoryChange(cat.key);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.catChipText,
                  {
                    color: isActive
                      ? Brand.orange
                      : isDark
                      ? '#888888'
                      : '#64748b',
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {cat.label}
              </Text>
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
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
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
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  chipsScroll: {
    gap: 6,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 11.5,
  },
  countBadge: {
    marginLeft: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  catChip: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 11,
  },
});
