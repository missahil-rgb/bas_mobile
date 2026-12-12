// Breadcrumb: bas_mobile/src/components/admin/clients/AdminClientFilterBar.tsx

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
import { ClientListMeta, ClientStatusFilter } from './adminClientService';

export interface AdminClientFilterBarProps {
  searchTerm: string;
  onSearchChange: (text: string) => void;
  selectedStatus: ClientStatusFilter;
  onSelectStatus: (status: ClientStatusFilter) => void;
  meta: ClientListMeta;
  activeAdvancedCount: number;
  onOpenAdvancedFilters: () => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  sortLabel?: string;
  sortDir?: 'asc' | 'desc';
  onCycleSort?: () => void;
  onChipsTouchStart?: () => void;
  onChipsTouchEnd?: () => void;
}

const STATUS_TABS: { key: ClientStatusFilter; label: string }[] = [
  { key: 'ACTIVE', label: 'Active' },
  { key: 'INACTIVE', label: 'Inactive' },
  { key: 'ALL', label: 'All' },
];

export const AdminClientFilterBar: React.FC<AdminClientFilterBarProps> = ({
  searchTerm,
  onSearchChange,
  selectedStatus,
  onSelectStatus,
  meta,
  activeAdvancedCount,
  onOpenAdvancedFilters,
  hasActiveFilters = false,
  onResetFilters,
  sortLabel,
  sortDir,
  onCycleSort,
  onChipsTouchStart,
  onChipsTouchEnd,
}) => {
  const { isDark } = useTheme();

  const getTabCount = (key: ClientStatusFilter): number => {
    if (key === 'ACTIVE') return meta.activeCount || 0;
    if (key === 'INACTIVE') return meta.inactiveCount || 0;
    return meta.globalTotal || 0;
  };

  return (
    <View style={styles.container}>
      {/* Search Bar + Filter Sliders */}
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
            placeholder="Search company, name, ID, phone, city..."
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

        {hasActiveFilters && onResetFilters ? (
          <TouchableOpacity
            style={[
              styles.resetFilterBtn,
              {
                backgroundColor: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
              },
            ]}
            onPress={() => {
              hapticFeedback.selection();
              onResetFilters();
            }}
            activeOpacity={0.78}
            accessibilityLabel="Reset Filters"
          >
            <Feather name="rotate-ccw" size={14} color="#ef4444" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Horizontal Status & Sort Chips */}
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
            const count = getTabCount(item.key);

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

          {onCycleSort && sortLabel ? (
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
                name={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'}
                size={12}
                color={Brand.orange}
              />
              <Text
                style={[
                  styles.chipLabel,
                  {
                    color: isDark ? '#d4d4d4' : '#334155',
                    fontWeight: '600',
                  },
                ]}
              >
                {sortLabel}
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
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
    paddingHorizontal: 4,
  },
  filterDotText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
  },
  resetFilterBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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

